import { Component, computed, input, linkedSignal } from '@angular/core';
import { IonAvatar } from '@ionic/angular';

import { fotoQuadrada } from './formatos';

/** Foto de perfil redonda; sem foto (ou se ela não carregar) mostra a imagem provisória. O tamanho vem de `--tamanho`. */
@Component({
  selector: 'app-avatar',
  template: `<ion-avatar><img [src]="src()" [alt]="alt()" (error)="falhou.set(true)" /></ion-avatar>`,
  styles: `
    ion-avatar {
      width: var(--tamanho, 32px);
      height: var(--tamanho, 32px);
    }
  `,
  imports: [IonAvatar],
})
export class AvatarComponent {
  readonly foto = input<string | null | undefined>();
  /** Vazio quando o que está à volta já diz de quem é. */
  readonly alt = input('');

  /** Volta a tentar quando a foto muda. */
  protected readonly falhou = linkedSignal<unknown, boolean>({ source: this.foto, computation: () => false });
  protected readonly src = computed(() => {
    const foto = this.foto();
    return foto && !this.falhou() ? fotoQuadrada(foto) : 'assets/perfil/sem-foto.svg';
  });
}
