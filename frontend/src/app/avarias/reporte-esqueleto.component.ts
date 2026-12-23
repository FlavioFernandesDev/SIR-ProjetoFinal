import { Component } from '@angular/core';
import { IonSkeletonText } from '@ionic/angular';

/** Cartão a cinzento com a forma do app-reporte-card, para mostrar enquanto a lista carrega. */
@Component({
  selector: 'app-reporte-esqueleto',
  template: `
    <div class="fmc-surface esqueleto" aria-hidden="true">
      <ion-skeleton-text [animated]="true" class="foto" />
      <div class="corpo">
        <ion-skeleton-text [animated]="true" style="width: 30%; height: 20px" />
        <ion-skeleton-text [animated]="true" style="width: 85%; height: 18px" />
        <ion-skeleton-text [animated]="true" style="width: 100%; height: 14px" />
        <ion-skeleton-text [animated]="true" style="width: 55%; height: 14px" />
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .esqueleto {
      overflow: hidden;
    }

    .foto {
      display: block;
      margin: 0;
      aspect-ratio: 16 / 9;
      height: auto;
      --border-radius: 0;
    }

    .corpo {
      display: flex;
      flex-direction: column;
      gap: var(--fmc-space-2);
      padding: var(--fmc-space-4);

      ion-skeleton-text {
        margin: 0;
      }
    }
  `,
  imports: [IonSkeletonText],
})
export class ReporteEsqueletoComponent {}
