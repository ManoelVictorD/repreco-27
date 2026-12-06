/** Persistência local (IndexedDB via Dexie). Nada sai do navegador. */
import Dexie, { type Table } from 'dexie'
import type { AliquotasData } from './rates'
import type { CatalogItem } from './calc'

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
  return db.itens.toArray()
}

export async function salvarItens(itens: CatalogItem[]): Promise<void> {
  await db.transaction('rw', db.itens, async () => {
    await db.itens.clear()
    if (itens.length > 0) await db.itens.bulkPut(itens)
  })
}

export async function carregarAliquotasEditadas(): Promise<AliquotasData | null> {
  const row = await db.meta.get('aliquotas')
  if (!row) return null
  try {
    return JSON.parse(row.valor) as AliquotasData
  } catch {
    return null
  }
}

export async function salvarAliquotasEditadas(dados: AliquotasData): Promise<void> {
  await db.meta.put({ chave: 'aliquotas', valor: JSON.stringify(dados) })
}

export async function limparAliquotasEditadas(): Promise<void> {
  await db.meta.delete('aliquotas')
}
