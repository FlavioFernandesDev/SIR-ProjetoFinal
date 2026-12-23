import { Component, input } from '@angular/core';
import { IonItem, IonLabel, IonList } from '@ionic/angular';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTriangleAlert } from '@ng-icons/lucide';
import { TranslatePipe } from '@ngx-translate/core';

import type { Flag } from '../core/modelos';

/** Só para técnicos: porque é que a IA não aprovou o reporte. */
@Component({
  selector: 'app-flags',
  template: `
    <ion-list inset lines="full" [attr.aria-label]="'flags.titulo' | translate">
      @for (flag of flags(); track flag.motivo) {
        <ion-item [lines]="$last ? 'none' : 'full'">
          <ng-icon slot="start" name="lucideTriangleAlert" size="20" aria-hidden="true" />
          <ion-label class="ion-text-wrap">
            {{ 'flags.' + flag.motivo | translate }}
            @if (flag.descricao) {
              <p>{{ flag.descricao }}</p>
            }
          </ion-label>
        </ion-item>
      } @empty {
        <ion-item lines="none">
          <ion-label class="ion-text-wrap">
            <p>{{ 'flags.naoVerificado' | translate }}</p>
          </ion-label>
        </ion-item>
      }
    </ion-list>
  `,
  styles: `
    :host {
      display: block;
    }

    ion-list {
      margin: 0;
    }

    ng-icon {
      color: var(--fmc-revisao-dot);
    }
  `,
  imports: [IonItem, IonLabel, IonList, NgIcon, TranslatePipe],
  viewProviders: [provideIcons({ lucideTriangleAlert })],
})
export class FlagsComponent {
  readonly flags = input.required<readonly Flag[]>();
}
