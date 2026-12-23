import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonCard, IonCheckbox, IonRouterLink } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideClock, lucideImageOff, lucideMapPin } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../core/auth.service';
import { CampusService } from '../core/campus.service';
import { IdiomaService } from '../core/idioma.service';
import type { Reporte } from '../core/modelos';
import { ICONES_CATEGORIAS } from '../shared/categorias';
import { ContadoresComponent } from '../shared/contadores.component';
import { fotoParaCartao, haQuantoTempo, textoLocal } from '../shared/formatos';
import { GuardarComponent } from '../shared/guardar.component';
import { MudarEstadoComponent, seguinte } from '../shared/mudar-estado.component';

/** Cartão de uma avaria: foto em cima e os detalhes por baixo. Ao tocar abre a página da avaria. */
@Component({
  selector: 'app-reporte-card',
  templateUrl: 'reporte-card.component.html',
  styleUrls: ['reporte-card.component.scss'],
  imports: [
    RouterLink,
    IonCard,
    IonCheckbox,
    IonRouterLink,
    NgIcon,
    TranslatePipe,
    ContadoresComponent,
    GuardarComponent,
    MudarEstadoComponent,
  ],
  viewProviders: [provideIcons({ ...ICONES_CATEGORIAS, lucideClock, lucideImageOff, lucideMapPin })],
})
export class ReporteCardComponent {
  protected readonly auth = inject(AuthService);
  private readonly campus = inject(CampusService);
  protected readonly idioma = inject(IdiomaService);
  readonly reporte = input.required<Reporte>();
  /** Mostra aos técnicos o menu para mudar o estado. */
  readonly acoes = input(false);
  /** Em vez do menu mostra a caixa de seleção, e tocar em qualquer parte do cartão seleciona. */
  readonly aSelecionar = input(false);
  readonly selecionado = input(false);
  readonly selecionar = output<boolean>();

  /** Uma avaria resolvida já não tem ações, por isso não se seleciona. */
  protected readonly selecionavel = computed(() => seguinte(this.reporte().estado) !== undefined);

  /** Se a foto não carregar, mostra-se o mesmo marcador de quando não há foto. */
  protected readonly fotoFalhou = signal(false);

  protected readonly foto = computed(() => {
    const url = this.reporte().foto;
    return url && !this.fotoFalhou() ? fotoParaCartao(url) : null;
  });
  protected readonly iconeCategoria = computed(() => this.campus.icone(this.reporte().categoria));
  protected readonly local = computed(() => textoLocal(this.reporte().local, this.idioma.t));
  protected readonly quando = computed(() => haQuantoTempo(this.reporte().createdAt, this.idioma.locale()));
}
