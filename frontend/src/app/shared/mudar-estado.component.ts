import { Component, computed, inject, input, output, signal } from '@angular/core';
import { AlertController, IonButton, ToastController } from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';

import { IdiomaService } from '../core/idioma.service';
import type { Estado, Reporte, ReporteDetalhe } from '../core/modelos';
import { ReportesService } from '../core/reportes.service';

import { mensagemDeErro } from './erros';

interface Passo {
  para: Estado;
  chave: 'aprovar' | 'comecar' | 'resolver' | 'rejeitar';
}

/** O passo seguinte de cada estado. Um reporte resolvido ou rejeitado já não tem. */
const PASSOS: Partial<Record<Estado, Passo>> = {
  'Em Revisão': { para: 'Pendente', chave: 'aprovar' },
  Pendente: { para: 'Em Curso', chave: 'comecar' },
  'Em Curso': { para: 'Resolvido', chave: 'resolver' },
};

const REJEITAR: Passo = { para: 'Rejeitado', chave: 'rejeitar' };

/**
 * Botões dos técnicos para passar um reporte ao estado seguinte ou, antes de começar, para o rejeitar.
 * Só aprovar é imediato; os outros pedem confirmação e uma nota opcional.
 */
@Component({
  selector: 'app-mudar-estado',
  template: `
    @if (passo(); as p) {
      <ion-button expand="block" [size]="tamanho()" [disabled]="aEnviar()" (click)="mudar(p)">
        {{ 'tecnico.' + p.chave + '.botao' | translate }}
      </ion-button>
    }
    @if (podeRejeitar()) {
      <ion-button expand="block" fill="outline" [size]="tamanho()" [disabled]="aEnviar()" (click)="mudar(rejeitar)">
        {{ 'tecnico.rejeitar.botao' | translate }}
      </ion-button>
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: var(--fmc-space-2);
    }

    ion-button {
      flex: 1;
      margin: 0;
    }
  `,
  imports: [IonButton, TranslatePipe],
})
export class MudarEstadoComponent {
  private readonly alertas = inject(AlertController);
  private readonly idioma = inject(IdiomaService);
  private readonly reportes = inject(ReportesService);
  private readonly toasts = inject(ToastController);

  readonly reporte = input.required<Reporte>();
  readonly tamanho = input<'default' | 'large'>('default');
  /** O reporte já atualizado, com o histórico. */
  readonly mudou = output<ReporteDetalhe>();

  protected readonly passo = computed(() => PASSOS[this.reporte().estado]);
  protected readonly rejeitar = REJEITAR;
  /** Também em Pendente, para o caso de a IA ter aprovado um reporte falso. */
  protected readonly podeRejeitar = computed(() => ['Em Revisão', 'Pendente'].includes(this.reporte().estado));
  protected readonly aEnviar = signal(false);

  protected async mudar(passo: Passo): Promise<void> {
    if (this.aEnviar()) return;
    this.aEnviar.set(true);
    try {
      let nota: string | undefined;
      if (passo.chave !== 'aprovar') {
        const resposta = await this.pedirNota(passo.chave);
        if (resposta === null) return;
        nota = resposta || undefined;
      }
      const reporte = await this.reportes.mudarEstado(this.reporte().id, passo.para, nota);
      this.mudou.emit(reporte);
      await this.mostrarToast(this.idioma.t(`tecnico.${passo.chave}.feito`));
    } catch (erro) {
      await this.mostrarToast(mensagemDeErro(erro, this.idioma.t));
    } finally {
      this.aEnviar.set(false);
    }
  }

  /** A nota (pode ficar vazia), ou null se desistir. */
  private async pedirNota(chave: Exclude<Passo['chave'], 'aprovar'>): Promise<string | null> {
    const t = this.idioma.t;
    const alerta = await this.alertas.create({
      header: t(`tecnico.${chave}.titulo`),
      message: this.reporte().titulo,
      inputs: [{ name: 'nota', type: 'textarea', placeholder: t('tecnico.nota'), attributes: { maxlength: 300 } }],
      buttons: [
        { text: t('comum.cancelar'), role: 'cancel' },
        { text: t('comum.continuar'), role: 'confirm' },
      ],
    });
    await alerta.present();
    const { role, data } = await alerta.onDidDismiss<{ values?: { nota?: string } }>();
    return role === 'confirm' ? (data?.values?.nota ?? '').trim() : null;
  }

  private async mostrarToast(message: string): Promise<void> {
    const toast = await this.toasts.create({ message, duration: 3000, position: 'top', swipeGesture: 'vertical' });
    await toast.present();
  }
}
