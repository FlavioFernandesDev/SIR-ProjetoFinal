import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonCard, IonRouterLink } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideClock, lucideImageOff, lucideMapPin, lucideUsers } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import { IdiomaService } from '../core/idioma.service';
import type { Reporte } from '../core/modelos';
import { ICONE_CATEGORIA, ICONES_CATEGORIAS } from '../shared/categorias';
import { fotoParaCartao, haQuantoTempo, textoLocal } from '../shared/formatos';

/** Cartão de uma avaria: foto em cima e os detalhes por baixo. Ao tocar abre a página da avaria. */
@Component({
  selector: 'app-reporte-card',
  templateUrl: 'reporte-card.component.html',
  styleUrls: ['reporte-card.component.scss'],
  imports: [RouterLink, IonCard, IonRouterLink, NgIcon, TranslatePipe],
  viewProviders: [provideIcons({ ...ICONES_CATEGORIAS, lucideClock, lucideImageOff, lucideMapPin, lucideUsers })],
})
export class ReporteCardComponent {
  private readonly idioma = inject(IdiomaService);
  readonly reporte = input.required<Reporte>();

  /** Se a foto não carregar, mostra-se o mesmo marcador de quando não há foto. */
  protected readonly fotoFalhou = signal(false);

  protected readonly foto = computed(() => {
    const url = this.reporte().foto;
    return url && !this.fotoFalhou() ? fotoParaCartao(url) : null;
  });
  protected readonly iconeCategoria = computed(() => ICONE_CATEGORIA[this.reporte().categoria]);
  protected readonly local = computed(() => textoLocal(this.reporte().local, this.idioma.t));
  protected readonly quando = computed(() => haQuantoTempo(this.reporte().createdAt, this.idioma.locale()));
  protected readonly afetados = computed(() => this.idioma.plural('afetados', this.reporte().totalVotos));
}
