import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';

import { CampusService } from '../core/campus.service';
import type { Campus, TipoOpcao } from '../core/modelos';

import { CampusPage } from './campus.page';

const CAMPUS: Campus = {
  categorias: [{ id: 'c1', nome: 'Projetor', icone: 'projetor' }],
  blocos: [
    { id: 'b1', nome: 'A' },
    { id: 'b2', nome: 'B' },
  ],
  pisos: [
    { id: 'p1', numero: 1, bloco: 'A' },
    { id: 'p0', numero: 0, bloco: 'A' },
    { id: 'p2', numero: 1, bloco: 'B' },
  ],
  salas: [
    { id: 's1', nome: 'A.0.1', bloco: 'A', piso: 0 },
    { id: 's2', nome: 'B.1.1', bloco: 'B', piso: 1 },
  ],
};

describe('CampusPage', () => {
  let fixture: ComponentFixture<CampusPage>;
  let http: HttpTestingController;
  let url: string;
  const el = (): HTMLElement => fixture.nativeElement;
  const linhas = () => [...el().querySelectorAll('ion-item ion-label > span')].map((l) => l.textContent?.trim());

  async function abrir(tipo: TipoOpcao): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        CampusService,
        { provide: ActivatedRoute, useValue: { snapshot: { data: { tipo } } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CampusPage);
    url = TestBed.inject(CampusService).url;
    fixture.detectChanges();
    http.expectOne(url).flush({ campus: CAMPUS });
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** Responde ao alerta seguinte e guarda a mensagem do toast. */
  function responder(role: string, valor?: string, pisos?: string) {
    vi.spyOn(TestBed.inject(AlertController), 'create').mockResolvedValue({
      present: () => Promise.resolve(),
      onDidDismiss: () => Promise.resolve({ role, data: { values: { valor, pisos } } }),
    } as unknown as HTMLIonAlertElement);
    return vi
      .spyOn(TestBed.inject(ToastController), 'create')
      .mockResolvedValue({ present: () => Promise.resolve() } as HTMLIonToastElement);
  }

  const esperar = () => new Promise((r) => setTimeout(r));

  const adicionar = () => el().querySelector<HTMLElement>('ion-toolbar ion-buttons[slot="end"] ion-button')?.click();

  it('mostra os pisos do bloco escolhido por ordem, com o 0 como R/C, e os novos ficam nele', async () => {
    await abrir('pisos');
    expect(linhas()).toEqual(['R/C', 'Piso 1']);
    el()
      .querySelector('ion-select')
      ?.dispatchEvent(new CustomEvent('ionChange', { detail: { value: 'B' } }));
    fixture.detectChanges();
    expect(linhas()).toEqual(['Piso 1']);
    responder('confirm', '2');
    adicionar();
    await esperar();
    const pedido = http.expectOne(`${url}/pisos`);
    expect(pedido.request.body).toEqual({ numero: 2, bloco: 'B' });
    pedido.flush({ campus: CAMPUS });
  });

  it('um bloco novo diz quantos pisos tem', async () => {
    await abrir('blocos');
    expect(linhas()).toEqual(['Bloco A', 'Bloco B']);
    expect([...el().querySelectorAll('ion-item p')].map((n) => n.textContent)).toEqual(['2 pisos', '1 piso']);
    responder('confirm', 'D', '3');
    adicionar();
    await esperar();
    const pedido = http.expectOne(`${url}/blocos`);
    expect(pedido.request.body).toEqual({ nome: 'D', pisos: 3 });
    pedido.flush({ campus: CAMPUS });
  });

  it('muda o nome de uma categoria e mostra o que a API devolve', async () => {
    await abrir('categorias');
    const toast = responder('confirm', ' Videoprojetor ');
    el().querySelector<HTMLElement>('.mudar')?.click();
    await esperar();
    const pedido = http.expectOne(`${url}/categorias/c1`);
    expect(pedido.request.method).toBe('PATCH');
    expect(pedido.request.body).toEqual({ nome: 'Videoprojetor' });
    pedido.flush({ campus: { ...CAMPUS, categorias: [{ id: 'c1', nome: 'Videoprojetor', icone: 'projetor' }] } });
    await esperar();
    fixture.detectChanges();
    expect(linhas()).toEqual(['Videoprojetor']);
    expect(TestBed.inject(CampusService).icone('Videoprojetor')).toBe('lucideProjector');
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ message: 'Alterado com sucesso.' }));
  });

  it('ao mudar um bloco pode mudar-se o número de pisos', async () => {
    await abrir('blocos');
    const mudar = () => el().querySelector<HTMLElement>('.mudar')?.click();
    responder('confirm', 'A', '2'); // tudo igual: não pede nada
    mudar();
    await esperar();
    http.expectNone(`${url}/blocos/b1`);
    responder('confirm', 'A', '5');
    mudar();
    await esperar();
    const pedido = http.expectOne(`${url}/blocos/b1`);
    expect(pedido.request.body).toEqual({ nome: 'A', pisos: 5 });
    pedido.flush({ campus: CAMPUS });
  });

  it('as salas são as do bloco e do piso escolhidos, e as novas ficam aí', async () => {
    await abrir('salas');
    expect(linhas()).toEqual(['A.0.1']);
    responder('confirm', 'A.0.2');
    adicionar();
    await esperar();
    const pedido = http.expectOne(`${url}/salas`);
    expect(pedido.request.body).toEqual({ nome: 'A.0.2', bloco: 'A', piso: 0 });
    pedido.flush({ campus: CAMPUS });
  });

  it('só remove depois de confirmar e mostra o erro da API', async () => {
    await abrir('blocos');
    responder('cancel');
    el().querySelector<HTMLElement>('.remover')?.click();
    await esperar();
    http.expectNone(`${url}/blocos/b1`);

    const toast = responder('destructive');
    el().querySelector<HTMLElement>('.remover')?.click();
    await esperar();
    http
      .expectOne(`${url}/blocos/b1`)
      .flush({ erro: 'Tem de ficar pelo menos uma opção' }, { status: 409, statusText: 'x' });
    await esperar();
    expect(toast).toHaveBeenLastCalledWith(expect.objectContaining({ message: 'Tem de ficar pelo menos uma opção.' }));
  });
});
