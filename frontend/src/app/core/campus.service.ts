import { HttpClient, httpResource } from '@angular/common/http';
import { Injectable, computed, inject, linkedSignal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';
import { ICONES_POR_CHAVE } from '../shared/categorias';

import {
  BLOCOS_INICIAIS,
  CATEGORIAS_INICIAIS,
  PISOS_INICIAIS,
  type Campus,
  type DadosOpcao,
  type TipoOpcao,
} from './modelos';
import { ReportesService } from './reportes.service';

interface RespostaCampus {
  campus: Campus;
}

/** Categorias, blocos, pisos e salas do campus. Os técnicos mudam-nos nas Definições. */
@Injectable({ providedIn: 'root' })
export class CampusService {
  private readonly http = inject(HttpClient);
  private readonly reportes = inject(ReportesService);
  readonly url = `${environment.apiUrl}/campus`;

  private readonly pedido = httpResource<RespostaCampus>(() => this.url);
  readonly falhou = computed(() => !!this.pedido.error() && !this.pedido.isLoading());

  /** O último recebido: mantém-se enquanto se volta a pedir. */
  readonly campus = linkedSignal<Campus | undefined, Campus | undefined>({
    source: () => (this.pedido.hasValue() ? this.pedido.value().campus : undefined),
    computation: (novo, anterior) => novo ?? anterior?.value,
  });

  // Até a resposta chegar usam-se os valores iniciais, para o formulário e os filtros não aparecerem vazios.
  readonly categorias = computed(() => (this.campus()?.categorias ?? CATEGORIAS_INICIAIS).map((c) => c.nome));
  readonly blocos = computed(() => this.campus()?.blocos.map((b) => b.nome) ?? BLOCOS_INICIAIS);
  readonly salas = computed(() => this.campus()?.salas ?? []);

  /** Os pisos de um bloco, por ordem. */
  pisosDe(bloco: string): readonly number[] {
    const campus = this.campus();
    if (!campus) return PISOS_INICIAIS;
    return campus.pisos
      .filter((p) => p.bloco === bloco)
      .map((p) => p.numero)
      .sort((a, b) => a - b);
  }

  /** Nome do ícone de uma categoria. As que os técnicos criam, e as que já não existem, têm o de "Outro". */
  icone(categoria: string): string {
    const comNome = (c: { nome: string; icone?: string }) => c.nome === categoria && !!c.icone;
    const chave = (this.campus()?.categorias.find(comNome) ?? CATEGORIAS_INICIAIS.find(comNome))?.icone;
    return (chave && ICONES_POR_CHAVE[chave]) || 'lucideWrench';
  }

  atualizar(): void {
    this.pedido.reload();
  }

  async adicionar(tipo: TipoOpcao, dados: DadosOpcao): Promise<void> {
    await this.guardar(this.http.post<RespostaCampus>(`${this.url}/${tipo}`, dados));
  }

  /** Os reportes que usavam o valor antigo passam a ter o novo, por isso as listas voltam a pedir-se. */
  async alterar(tipo: TipoOpcao, id: string, dados: DadosOpcao): Promise<void> {
    await this.guardar(this.http.patch<RespostaCampus>(`${this.url}/${tipo}/${id}`, dados));
    this.reportes.atualizarListas();
  }

  async remover(tipo: TipoOpcao, id: string): Promise<void> {
    await this.guardar(this.http.delete<RespostaCampus>(`${this.url}/${tipo}/${id}`));
  }

  private async guardar(pedido: ReturnType<typeof this.http.post<RespostaCampus>>): Promise<void> {
    try {
      this.campus.set((await firstValueFrom(pedido)).campus);
    } catch (erro) {
      this.atualizar(); // o mais provável é outro técnico já ter mudado as opções
      throw erro;
    }
  }
}
