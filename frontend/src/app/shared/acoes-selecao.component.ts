import { Component, computed, inject, input, output, signal } from '@angular/core';
import {
  ActionSheetController,
  AlertController,
  IonButton,
  IonButtons,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { IdiomaService } from '../core/idioma.service';
import type { Estado, Reporte } from '../core/modelos';
import { ReportesService } from '../core/reportes.service';

import { pedirNota, podeRejeitar, seguinte } from './mudar-estado.component';

/** Barra dos técnicos para mudar o estado de várias avarias de uma vez, com uma nota comum opcional. */
@Component({
  selector: 'app-acoes-selecao',
  template: `
    <ion-toolbar>
      <ion-buttons slot="start">
        <ion-button
          [disabled]="aEnviar()"
          [attr.aria-label]="'tecnico.limparSelecao' | translate"
          (click)="selecao.emit([])"
        >
          <ng-icon slot="icon-only" name="lucideX" size="20" aria-hidden="true" />
        </ion-button>
      </ion-buttons>
      <ion-title aria-live="polite">{{ total() }}</ion-title>
      <ion-button slot="end" [disabled]="aEnviar()" (click)="escolher()">
        {{ 'tecnico.mudarEstado' | translate }}
      </ion-button>
    </ion-toolbar>
  `,
  styles: `
    ion-toolbar {
      --border-width: 1px 0 0;
    }
  `,
  imports: [IonButton, IonButtons, IonTitle, IonToolbar, NgIcon, TranslatePipe],
  viewProviders: [provideIcons({ lucideX })],
})
export class AcoesSelecaoComponent {
  private readonly alertas = inject(AlertController);
  private readonly folhas = inject(ActionSheetController);
  private readonly idioma = inject(IdiomaService);
  private readonly servico = inject(ReportesService);
  private readonly toasts = inject(ToastController);

  readonly reportes = input.required<readonly Reporte[]>();
  /** Os ids que ficam selecionados: nenhum ou, se a API falhar, os que não mudaram. */
  readonly selecao = output<string[]>();

  protected readonly aEnviar = signal(false);
  protected readonly total = computed(() => this.idioma.plural('tecnico.selecionadas', this.reportes().length));

  /** Os estados podem ser diferentes: cada ação diz a quantas das avarias selecionadas se aplica. */
  protected async escolher(): Promise<void> {
    const t = this.idioma.t;
    const reportes = this.reportes();
    const acoes = [
      ...(['Em Curso', 'Resolvido'] as const).map((para) => ({
        para: para as Estado,
        texto: t('tecnico.passarA', { estado: t(`estados.${para}`) }),
        alvos: reportes.filter((r) => seguinte(r.estado) === para),
      })),
      {
        para: 'Rejeitado' as Estado,
        texto: t('tecnico.rejeitar.botao'),
        alvos: reportes.filter((r) => podeRejeitar(r.estado)),
      },
    ].filter((a) => a.alvos.length);

    const folha = await this.folhas.create({
      header: this.total(),
      buttons: [
        ...acoes.map((a) => ({
          text: `${a.texto} (${a.alvos.length})`,
          role: a.para === 'Rejeitado' ? 'destructive' : undefined,
          data: a,
        })),
        { text: t('comum.cancelar'), role: 'cancel' },
      ],
    });
    await folha.present();
    const { data } = await folha.onDidDismiss<(typeof acoes)[number]>();
    if (data) await this.mudar(data.para, data.texto, data.alvos);
  }

  private async mudar(para: Estado, texto: string, alvos: readonly Reporte[]): Promise<void> {
    const nota = await pedirNota(
      this.alertas,
      this.idioma.t,
      texto,
      this.idioma.plural('avarias.resumo', alvos.length),
    );
    if (nota === null) return;
    this.aEnviar.set(true);
    const falhados = await this.servico.mudarEstados(
      alvos.map((r) => r.id),
      para,
      nota || undefined,
    );
    this.aEnviar.set(false);
    this.selecao.emit(falhados);
    const toast = await this.toasts.create({
      message: falhados.length
        ? this.idioma.plural('tecnico.naoAlteradas', falhados.length)
        : this.idioma.plural('tecnico.alteradas', alvos.length),
      duration: 3000,
      position: 'top',
      swipeGesture: 'vertical',
    });
    await toast.present();
  }
}
