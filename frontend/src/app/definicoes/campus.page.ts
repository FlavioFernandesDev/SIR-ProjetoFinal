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
  /** Texto pequeno por baixo. */
  nota?: string;
  /** Quantos pisos tem (só nos blocos). */
  pisos?: string;
}

/** Os campos do alerta. */
interface Valores {
  valor?: string;
  pisos?: string;
}

function inteiroEntre(texto: string, { min, max }: { min: number; max: number }): boolean {
  const n = Number(texto);
  return texto !== '' && Number.isInteger(n) && n >= min && n <= max;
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

    /* O ion-buttons muda os cantos e o espaço dos botões: volta a pôr os dos outros botões da app. */
    ion-toolbar ion-buttons ion-button.adicionar.button-solid {
      --border-radius: var(--fmc-radius);
      --padding-start: var(--fmc-space-4);
      --padding-end: var(--fmc-space-4);
      min-height: 40px;
      margin-inline-end: var(--fmc-space-2);
    }

    ion-button [slot='end'] {
      margin-inline-start: var(--fmc-space-1);
    }

    .onde {
      display: grid;
      grid-auto-columns: minmax(0, 1fr);
      grid-auto-flow: column;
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

  /** Os pisos veem-se por bloco, e as salas por bloco e piso. Mantém-se a escolha enquanto existir. */
  protected readonly bloco = linkedSignal<readonly string[], string>({
    source: this.servico.blocos,
    computation: (blocos, anterior) => (anterior && blocos.includes(anterior.value) ? anterior.value : blocos[0]),
  });
  protected readonly piso = linkedSignal<readonly number[], number>({
    source: () => this.servico.pisosDe(this.bloco()),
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
          pisos: String(this.servico.pisosDe(nome).length),
          nota: this.idioma.plural('campus.totalPisos', this.servico.pisosDe(nome).length),
        }));
      case 'pisos':
        return campus.pisos
          .filter((p) => p.bloco === this.bloco())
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
    const extra: DadosOpcao = {};
    if (this.tipo === 'pisos' || this.tipo === 'salas') extra.bloco = this.bloco();
    if (this.tipo === 'salas') extra.piso = this.piso();
    const valores = await this.pedirValores(`campus.novo.${this.tipo}`);
    if (!valores) return;
    if (this.tipo === 'blocos') extra.pisos = Number(valores.pisos);
    await this.guardar(
      () => this.servico.adicionar(this.tipo, { ...this.dados(valores.valor), ...extra }),
      'campus.adicionada',
    );
  }

  protected async mudar(opcao: Opcao): Promise<void> {
    const valores = await this.pedirValores(`campus.mudar.${this.tipo}`, opcao);
    if (!valores) return;
    const mudouPisos = this.tipo === 'blocos' && Number(valores.pisos) !== Number(opcao.pisos);
    if (valores.valor === opcao.valor && !mudouPisos) return;
    const dados = this.dados(valores.valor);
    if (mudouPisos) dados.pisos = Number(valores.pisos);
    await this.guardar(() => this.servico.alterar(this.tipo, opcao.id, dados), 'campus.alterada');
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

  /**
   * Devolve o que se escreveu, ou null se desistir. Não fecha enquanto não for válido.
   * Um bloco pede também quantos pisos tem.
   */
  private async pedirValores(titulo: string, atual?: Opcao): Promise<{ valor: string; pisos: string } | null> {
    const pisos = this.tipo === 'pisos';
    const bloco = this.tipo === 'blocos';
    const { min, max } = LIMITES.piso;
    const limpar = (v?: Valores) => ({ valor: (v?.valor ?? '').trim(), pisos: (v?.pisos ?? '').trim() });
    const valido = (v: { valor: string; pisos: string }) =>
      (pisos ? inteiroEntre(v.valor, LIMITES.piso) : v.valor !== '') &&
      (!bloco || v.pisos === atual?.pisos || inteiroEntre(v.pisos, LIMITES.totalPisos));
    let texto = atual ? 'campus.mudarTexto' : undefined;
    if (bloco) texto = atual ? 'campus.mudarBlocoTexto' : 'campus.novoBlocoTexto';
    const alerta = await this.alertas.create({
      header: this.idioma.t(titulo),
      message: texto && this.idioma.t(texto),
      inputs: [
        {
          name: 'valor',
          type: pisos ? 'number' : 'text',
          value: atual?.valor ?? '',
          placeholder: this.idioma.t(`campus.exemplo.${this.tipo}`),
          attributes: pisos ? { min, max, step: 1 } : { maxlength: LIMITES.opcao.max },
        },
        ...(bloco
          ? [
              {
                name: 'pisos',
                type: 'number' as const,
                value: atual?.pisos ?? '',
                placeholder: this.idioma.t('campus.exemplo.totalPisos'),
                attributes: { ...LIMITES.totalPisos, step: 1 },
              },
            ]
          : []),
      ],
      buttons: [
        { text: this.idioma.t('comum.cancelar'), role: 'cancel' },
        {
          text: this.idioma.t('comum.guardar'),
          role: 'confirm',
          handler: (valores: Valores) => valido(limpar(valores)),
        },
      ],
    });
    await alerta.present();
    const { role, data } = await alerta.onDidDismiss<{ values?: Valores }>();
    return role === 'confirm' ? limpar(data?.values) : null;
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
