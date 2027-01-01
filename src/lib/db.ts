/** Persistência local (IndexedDB via Dexie). Nada sai do navegador. */
import Dexie, { type Table } from 'dexie'
import type { AliquotasData } from './rates'
import { MAX_ITENS_CATALOGO, sanearItensPersistidos, type CatalogItem } from './calc'

interface MetaRow {
  chave: string
  valor: string
}

class ReprecoDb extends Dexie {
  itens!: Table<CatalogItem, string>
  meta!: Table<MetaRow, string>

  constructor() {
    super('repreco-27')
    this.version(1).stores({
      itens: 'id',
      meta: 'chave',
    })
  }
}

export const db = new ReprecoDb()

export async function carregarItens(): Promise<CatalogItem[]> {
  // O IndexedDB é dado não confiável na leitura (corrompido, schema de
  // outra versão, outro script na origem): lê no máximo o teto do
  // catálogo e saneia item a item — inválido é descartado aqui, nunca
  // chega ao render para derrubar o app (auditoria 13/12, item 5).
  const brutos: unknown = await db.itens.limit(MAX_ITENS_CATALOGO).toArray()
  return sanearItensPersistidos(brutos)
}

export async function salvarItens(itens: CatalogItem[]): Promise<void> {
  // Defesa em profundidade: só grava item válido e até o teto total.
  const saneados = sanearItensPersistidos(itens)
  await db.transaction('rw', db.itens, async () => {
    await db.itens.clear()
    if (saneados.length > 0) await db.itens.bulkPut(saneados)
  })
}

export async function carregarAliquotasEditadas(): Promise<AliquotasData | null> {
  const row = await db.meta.get('aliquotas')
  if (!row) return null
  try {
    return JSON.parse(row.valor) as AliquotasData
  } catch {
    // Aliquota editada corrompida no banco local: voltar a oficial
    // e mais seguro que precificar com numero ilegivel.
    return null
  }
}

export async function salvarAliquotasEditadas(dados: AliquotasData): Promise<void> {
  await db.meta.put({ chave: 'aliquotas', valor: JSON.stringify(dados) })
}

export async function limparAliquotasEditadas(): Promise<void> {
  await db.meta.delete('aliquotas')
}
