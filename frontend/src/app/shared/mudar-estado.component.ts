import { Component, computed, inject, input, output, signal } from '@angular/core';
import { AlertController, IonButton, IonItem, IonLabel, IonList, IonPopover, ToastController } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCheck,
  lucideCircleCheck,
  lucideEllipsisVertical,
  lucidePlay,
  lucideTrash2,
  lucideUndo2,
} from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { IdiomaService } from '../core/idioma.service';
import type { Estado, Reporte, ReporteDetalhe } from '../core/modelos';
import { ReportesService } from '../core/reportes.service';

import { mensagemDeErro } from './erros';

interface Passo {
  para: Estado;
  chave: 'aprovar' | 'comecar' | 'resolver' | 'rejeitar' | 'reabrir' | 'voltar' | 'rever';
  icone: string;
}

/** O passo seguinte de cada estado. Um reporte resolvido ou rejeitado já não tem. */
const PASSOS: Partial<Record<Estado, Passo>> = {
  'Em Revisão': { para: 'Pendente', chave: 'aprovar', icone: 'lucideCheck' },
  Pendente: { para: 'Em Curso', chave: 'comecar', icone: 'lucidePlay' },
  'Em Curso': { para: 'Resolvido', chave: 'resolver', icone: 'lucideCircleCheck' },
};

const REJEITAR: Passo = { para: 'Rejeitado', chave: 'rejeitar', icone: 'lucideTrash2' };

/** Voltar atrás, se a avaria voltou ou foi engano. A API exige o motivo, por isso não se faz a várias de uma vez. */
const RECUOS: Partial<Record<Estado, Passo>> = {
  'Em Curso': { para: 'Pendente', chave: 'voltar', icone: 'lucideUndo2' },
  Resolvido: { para: 'Em Curso', chave: 'reabrir', icone: 'lucideUndo2' },
  Rejeitado: { para: 'Em Revisão', chave: 'rever', icone: 'lucideUndo2' },
};

/** O estado para onde um técnico pode passar o reporte, se houver. */
export const seguinte = (estado: Estado): Estado | undefined => PASSOS[estado]?.para;

/** Também em Pendente, para o caso de a IA ter aprovado um reporte falso. */
export const podeRejeitar = (estado: Estado): boolean => estado === 'Em Revisão' || estado === 'Pendente';

/** Pede confirmação e uma nota. Devolve a nota (só pode ficar vazia se não for obrigatória), ou null se desistir. */
export async function pedirNota(
  alertas: AlertController,
  t: IdiomaService['t'],
  header: string,
  message: string,
  obrigatoria = false,
): Promise<string | null> {
  const alerta = await alertas.create({
    header,
    message,
    inputs: [
      {
        name: 'nota',
        type: 'textarea',
        placeholder: t(obrigatoria ? 'tecnico.motivo' : 'tecnico.nota'),
        attributes: { maxlength: 300 },
      },
    ],
    buttons: [
      { text: t('comum.cancelar'), role: 'cancel' },
      {
        text: t('comum.continuar'),
        role: 'confirm',
        // Devolver false deixa o alerta aberto até haver motivo.
        handler: (valores: { nota?: string }) => !obrigatoria || !!valores.nota?.trim(),
      },
    ],
  });
  await alerta.present();
  const { role, data } = await alerta.onDidDismiss<{ values?: { nota?: string } }>();
  return role === 'confirm' ? (data?.values?.nota ?? '').trim() : null;
}

/**
 * Botões dos técnicos para passar um reporte ao estado seguinte, para voltar atrás ou, antes de começar, para o rejeitar.
 * Só aprovar é imediato; os outros pedem confirmação e uma nota, obrigatória para voltar atrás.
 * Com `menu`, as mesmas ações ficam num menu que abre num botão de três pontos (para os cartões).
 */
@Component({
  selector: 'app-mudar-estado',
  template: `
    @if (menu()) {
      @if (passo() || recuo()) {
        <ion-button
          class="pontos"
          fill="clear"
          shape="round"
          aria-haspopup="true"
          [id]="'acoes-' + reporte().id"
          [disabled]="aEnviar()"
          [attr.aria-label]="'tecnico.acoes' | translate: { titulo: reporte().titulo }"
        >
          <ng-icon slot="icon-only" name="lucideEllipsisVertical" size="20" aria-hidden="true" />
        </ion-button>
        <ion-popover [trigger]="'acoes-' + reporte().id" side="bottom" alignment="end" [dismissOnSelect]="true">
          <ng-template>
            <ion-list lines="none">
              @if (passo(); as p) {
                <ion-item button [detail]="false" (click)="mudar(p)">
                  <ng-icon slot="start" [name]="p.icone" size="18" aria-hidden="true" />
                  <ion-label>
                    @if (p.chave === 'aprovar') {
                      {{ 'tecnico.aprovar.botao' | translate }}
                    } @else {
                      {{ 'tecnico.passarA' | translate: { estado: 'estados.' + p.para | translate } }}
                    }
                  </ion-label>
                </ion-item>
              }
              @if (recuo(); as p) {
                <ion-item button [detail]="false" (click)="mudar(p)">
                  <ng-icon slot="start" [name]="p.icone" size="18" aria-hidden="true" />
                  <ion-label>{{ 'tecnico.' + p.chave + '.botao' | translate }}</ion-label>
                </ion-item>
              }
              @if (podeRejeitar()) {
                <ion-item button class="rejeitar" [detail]="false" (click)="mudar(rejeitar)">
                  <ng-icon slot="start" [name]="rejeitar.icone" size="18" aria-hidden="true" />
                  <ion-label>{{ 'tecnico.rejeitar.botao' | translate }}</ion-label>
                </ion-item>
              }
            </ion-list>
          </ng-template>
        </ion-popover>
      }
    } @else {
      @if (passo(); as p) {
        <ion-button expand="block" [size]="tamanho()" [disabled]="aEnviar()" (click)="mudar(p)">
          {{ 'tecnico.' + p.chave + '.botao' | translate }}
        </ion-button>
      }
      @if (recuo(); as p) {
        <ion-button expand="block" fill="outline" [size]="tamanho()" [disabled]="aEnviar()" (click)="mudar(p)">
          {{ 'tecnico.' + p.chave + '.botao' | translate }}
        </ion-button>
      }
      @if (podeRejeitar()) {
        <ion-button expand="block" fill="outline" [size]="tamanho()" [disabled]="aEnviar()" (click)="mudar(rejeitar)">
          {{ 'tecnico.rejeitar.botao' | translate }}
        </ion-button>
      }
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap; /* dois botões com texto longo ficam um por cima do outro */
      gap: var(--fmc-space-2);
    }

    ion-button {
      flex: 1 1 auto;
      margin: 0;
    }

    /* Sem fundo, como o botão de guardar: o contorno na cor da superfície deixa ver os pontos por cima de qualquer foto. */
    .pontos {
      --color: var(--fmc-text);
      --border-radius: 50%;
      --background-hover: transparent;
      --padding-start: 0;
      --padding-end: 0;
      flex: none;
      width: 40px;
      height: 40px;
      min-height: 40px;
      filter: drop-shadow(0 0 0.5px var(--fmc-surface)) drop-shadow(0 0 0.5px var(--fmc-surface))
        drop-shadow(0 0 1px var(--fmc-surface));
    }

    ion-item ng-icon {
      margin-inline-end: var(--fmc-space-3);
    }

    .rejeitar {
      --color: var(--ion-color-danger);
    }
  `,
  imports: [IonButton, IonItem, IonLabel, IonList, IonPopover, NgIcon, TranslatePipe],
  viewProviders: [
    provideIcons({
      lucideCheck,
      lucideCircleCheck,
      lucideEllipsisVertical,
      lucidePlay,
      lucideTrash2,
      lucideUndo2,
    }),
  ],
})
export class MudarEstadoComponent {
  private readonly alertas = inject(AlertController);
  private readonly idioma = inject(IdiomaService);
  private readonly reportes = inject(ReportesService);
  private readonly toasts = inject(ToastController);

  readonly reporte = input.required<Reporte>();
  readonly tamanho = input<'default' | 'large'>('default');
  readonly menu = input(false);
  /** O reporte já atualizado, com o histórico. */
  readonly mudou = output<ReporteDetalhe>();

  protected readonly passo = computed(() => PASSOS[this.reporte().estado]);
  protected readonly recuo = computed(() => RECUOS[this.reporte().estado]);
  protected readonly rejeitar = REJEITAR;
  protected readonly podeRejeitar = computed(() => podeRejeitar(this.reporte().estado));
  protected readonly aEnviar = signal(false);

  protected async mudar(passo: Passo): Promise<void> {
    if (this.aEnviar()) return;
    this.aEnviar.set(true);
    try {
      let nota: string | undefined;
      if (passo.chave !== 'aprovar') {
        const resposta = await pedirNota(
          this.alertas,
          this.idioma.t,
          this.idioma.t(`tecnico.${passo.chave}.titulo`),
          this.reporte().titulo,
          passo === this.recuo(),
        );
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

  private async mostrarToast(message: string): Promise<void> {
    const toast = await this.toasts.create({ message, duration: 3000, position: 'top', swipeGesture: 'vertical' });
    await toast.present();
  }
}
