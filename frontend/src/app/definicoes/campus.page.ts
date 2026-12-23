import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDoorOpen, lucidePencil, lucidePlus, lucideTrash2, lucideTriangleAlert } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { CampusService } from '../core/campus.service';
import { IdiomaService } from '../core/idioma.service';
import { LIMITES, type DadosOpcao, type TipoOpcao } from '../core/modelos';
import { mensagemDeErro } from '../shared/erros';
import { textoPiso } from '../shared/formatos';

interface Opcao {
  id: string;
  /** O que se escreve ao mudar: o nome, ou o número do piso. */
  valor: string;
  /** O que aparece na lista. */
  texto: string;
}

/** Definições > Categorias, Blocos, Pisos ou Salas (só técnicos): adicionar, mudar e remover. */
@Component({
  selector: 'app-campus',
  templateUrl: 'campus.page.html',
  styles: `
    .intro {
      margin: 0 0 var(--fmc-space-4);
      font-size: var(--fmc-text-sm);
    }

    .onde {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--fmc-space-3);
      margin-bottom: var(--fmc-space-4);
    }
  `,
  imports: [
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonTitle,
    IonToolbar,
    NgIcon,
    TranslatePipe,
  ],
  viewProviders: [provideIcons({ lucideDoorOpen, lucidePencil, lucidePlus, lucideTrash2, lucideTriangleAlert })],
})
export class CampusPage {
  protected readonly servico = inject(CampusService);
  protected readonly idioma = inject(IdiomaService);
  private readonly alertas = inject(AlertController);
  private readonly toasts = inject(ToastController);

  protected readonly tipo = inject(ActivatedRoute).snapshot.data['tipo'] as TipoOpcao;
  protected readonly textoPiso = textoPiso;
  protected readonly aGuardar = signal(false);

  /** As salas veem-se por bloco e piso. Mantém-se a escolha enquanto existir. */
  protected readonly bloco = linkedSignal<readonly string[], string>({
    source: this.servico.blocos,
    computation: (blocos, anterior) => (anterior && blocos.includes(anterior.value) ? anterior.value : blocos[0]),
  });
  protected readonly piso = linkedSignal<readonly number[], number>({
    source: this.servico.pisos,
    computation: (pisos, anterior) => (anterior && pisos.includes(anterior.value) ? anterior.value : pisos[0]),
  });

  protected readonly opcoes = computed<Opcao[]>(() => {
    const campus = this.servico.campus();
    if (!campus) return [];
    switch (this.tipo) {
      // Com o nome guardado e não o traduzido: é esse que se muda.
      case 'categorias':
        return campus.categorias.map(({ id, nome }) => ({ id, valor: nome, texto: nome }));
      case 'blocos':
        return campus.blocos.map(({ id, nome }) => ({
          id,
          valor: nome,
          texto: this.idioma.t('local.bloco', { bloco: nome }),
        }));
      case 'pisos':
        return [...campus.pisos]
          .sort((a, b) => a.numero - b.numero)
          .map(({ id, numero }) => ({ id, valor: String(numero), texto: textoPiso(numero, this.idioma.t) }));
      case 'salas':
        return campus.salas
          .filter((s) => s.bloco === this.bloco() && s.piso === this.piso())
          .sort((a, b) => a.nome.localeCompare(b.nome, 'pt', { numeric: true }))
          .map(({ id, nome }) => ({ id, valor: nome, texto: nome }));
    }
  });

  protected async adicionar(): Promise<void> {
    const local = this.tipo === 'salas' ? { bloco: this.bloco(), piso: this.piso() } : {};
    const valor = await this.pedirValor(`campus.novo.${this.tipo}`);
    if (valor === null) return;
    await this.guardar(
      () => this.servico.adicionar(this.tipo, { ...this.dados(valor), ...local }),
      'campus.adicionada',
    );
  }

  protected async mudar(opcao: Opcao): Promise<void> {
    const valor = await this.pedirValor(`campus.mudar.${this.tipo}`, opcao.valor);
    if (valor === null || valor === opcao.valor) return;
    await this.guardar(() => this.servico.alterar(this.tipo, opcao.id, this.dados(valor)), 'campus.alterada');
  }

  protected async remover(opcao: Opcao): Promise<void> {
    const alerta = await this.alertas.create({
      header: this.idioma.t('campus.removerTitulo', { nome: opcao.texto }),
      message: this.idioma.t(`campus.removerTexto.${this.tipo}`),
      buttons: [
        { text: this.idioma.t('comum.cancelar'), role: 'cancel' },
        { text: this.idioma.t('campus.remover'), role: 'destructive' },
      ],
    });
    await alerta.present();
    if ((await alerta.onDidDismiss()).role !== 'destructive') return;
    await this.guardar(() => this.servico.remover(this.tipo, opcao.id), 'campus.removida');
  }

  private dados(valor: string): DadosOpcao {
    return this.tipo === 'pisos' ? { numero: Number(valor) } : { nome: valor };
  }

  /** Devolve o texto escrito, ou null se desistir. Não fecha enquanto o valor não for válido. */
  private async pedirValor(titulo: string, atual = ''): Promise<string | null> {
    const pisos = this.tipo === 'pisos';
    const { min, max } = LIMITES.piso;
    const valido = (valor: string) =>
      valor !== '' && (!pisos || (Number.isInteger(Number(valor)) && Number(valor) >= min && Number(valor) <= max));
    const alerta = await this.alertas.create({
      header: this.idioma.t(titulo),
      message: atual ? this.idioma.t('campus.mudarTexto') : undefined,
      inputs: [
        {
          name: 'valor',
          type: pisos ? 'number' : 'text',
          value: atual,
          placeholder: this.idioma.t(`campus.exemplo.${this.tipo}`),
          attributes: pisos ? { min, max, step: 1 } : { maxlength: LIMITES.opcao.max },
        },
      ],
      buttons: [
        { text: this.idioma.t('comum.cancelar'), role: 'cancel' },
        {
          text: this.idioma.t('comum.guardar'),
          role: 'confirm',
          handler: (valores: { valor?: string }) => valido((valores.valor ?? '').trim()),
        },
      ],
    });
    await alerta.present();
    const { role, data } = await alerta.onDidDismiss<{ values?: { valor?: string } }>();
    return role === 'confirm' ? (data?.values?.valor ?? '').trim() : null;
  }

  private async guardar(acao: () => Promise<void>, feito: string): Promise<void> {
    if (this.aGuardar()) return;
    this.aGuardar.set(true);
    let message = this.idioma.t(feito);
    try {
      await acao();
    } catch (erro) {
      message = mensagemDeErro(erro, this.idioma.t);
    } finally {
      this.aGuardar.set(false);
    }
    const toast = await this.toasts.create({ message, duration: 3000, position: 'top', swipeGesture: 'vertical' });
    await toast.present();
  }
}
