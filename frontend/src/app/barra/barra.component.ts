import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import {
  IonBadge,
  IonButton,
  IonItem,
  IonLabel,
  IonList,
  IonPopover,
  IonRouterLink,
  IonRouterLinkWithHref,
  IonSearchbar,
  NavController,
} from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCirclePlus, lucideLogOut, lucideSettings, lucideUser } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';
import { filter, map } from 'rxjs';

import { AuthService } from '../core/auth.service';
import { PesquisaService } from '../core/pesquisa.service';
import { ReportesService } from '../core/reportes.service';
import { AvatarComponent } from '../shared/avatar.component';
import { IndicadorDirective } from '../shared/indicador.directive';
import { MarcaComponent } from '../shared/marca.component';
import { NotificacoesComponent } from '../shared/notificacoes.component';

const AVARIAS = '/tabs/avarias';

interface Ligacao {
  url: string;
  texto: string;
  /** Mostra ao lado quantos reportes há por aprovar. */
  contador?: boolean;
}

/** Navegação de desktop: uma barra no topo, igual em todas as páginas (no telemóvel são as tabs em baixo). */
@Component({
  selector: 'app-barra',
  templateUrl: 'barra.component.html',
  styleUrls: ['barra.component.scss'],
  imports: [
    RouterLink,
    IonBadge,
    IonButton,
    IonItem,
    IonLabel,
    IonList,
    IonPopover,
    IonRouterLink,
    IonRouterLinkWithHref,
    IonSearchbar,
    NgIcon,
    TranslatePipe,
    AvatarComponent,
    IndicadorDirective,
    MarcaComponent,
    NotificacoesComponent,
  ],
  viewProviders: [provideIcons({ lucideCirclePlus, lucideLogOut, lucideSettings, lucideUser })],
})
export class BarraComponent {
  protected readonly auth = inject(AuthService);
  protected readonly reportes = inject(ReportesService);
  protected readonly pesquisa = inject(PesquisaService);
  private readonly router = inject(Router);
  private readonly nav = inject(NavController);

  /** Endereço atual, sem os parâmetros. */
  protected readonly caminho = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.lerCaminho()),
    ),
    { initialValue: this.lerCaminho() },
  );

  /** Os meus reportes e os guardados só existem com sessão; os técnicos aprovam reportes em vez de os criar. */
  protected readonly ligacoes = computed((): Ligacao[] => {
    const avarias = { url: AVARIAS, texto: 'tabs.avarias' };
    if (this.auth.tecnico()) {
      return [{ url: '/tabs/aprovar', texto: 'tabs.aprovar', contador: true }, avarias];
    }
    if (!this.auth.autenticado()) return [avarias];
    return [
      avarias,
      { url: '/definicoes/meus-reportes', texto: 'definicoes.meusReportes' },
      { url: '/definicoes/guardados', texto: 'definicoes.guardados' },
    ];
  });
  /** O detalhe de uma avaria conta como estar nas avarias. */
  protected readonly ativa = computed(() => (this.caminho().startsWith('/avarias/') ? AVARIAS : this.caminho()));

  /** Enter: mostra os resultados, que estão na página Avarias (nela a lista já muda ao escrever). */
  protected procurar(evento: Event): void {
    // Lido do campo, porque o ionInput chega um pouco depois de se escrever.
    this.pesquisa.termo.set((evento.target as HTMLInputElement).value ?? '');
    if (this.caminho() !== AVARIAS) void this.nav.navigateRoot(AVARIAS);
  }

  /** Depois de entrar, ou de desistir, volta à página atual. */
  protected entrar(): void {
    const url = this.router.url;
    void this.nav.navigateForward('/login', { queryParams: { voltar: url, origem: url } });
  }

  /** As páginas que exigem sessão deixam de fazer sentido: volta às avarias. */
  protected sair(): void {
    this.auth.sair();
    const publica = this.ativa() === AVARIAS || this.caminho() === '/tabs/definicoes';
    if (!publica) void this.nav.navigateRoot(AVARIAS);
  }

  private lerCaminho(): string {
    return this.router.url.split(/[?#]/)[0];
  }
}
