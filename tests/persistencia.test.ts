// Auditoria 13/12, item 5 — o IndexedDB é dado não confiável na leitura:
// item corrompido/schema antigo não pode derrubar o app no render, texto
// colado tem teto de tamanho e o catálogo tem teto total de itens.
import { describe, expect, it } from 'vitest'
import {
  MAX_ITENS_CATALOGO,
  mesclarItens,
  reprecificar,
  sanearItensPersistidos,
  type AnoRates,
  type CatalogItem,
} from '../src/lib/calc'
import { MAX_TEXTO_CSV, parseCsvCatalogo } from '../src/lib/csv'

const R2027: AnoRates = { cbsPct: 11.2, ibsPct: 0.1, fatorIcmsIss: 1.0 }

function itemValido(parcial: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'item-1',
    produto: 'Arroz branco 5kg',
    precoAtualCents: 2490,
    custoCents: 1400,
    ncmNbs: '1006.30.00',
    cClassTrib: '000001',
    reducao: 'zero',
    isPct: 0,
    federaisAntigosPct: 9.25,
    icmsIssPct: 18,
    ...parcial,
  }
}

describe('sanearItensPersistidos — leitura do IndexedDB', () => {
  it('item válido atravessa e continua reprecificável', () => {
    const itens = sanearItensPersistidos([itemValido()])
    expect(itens).toHaveLength(1)
    expect(() => reprecificar(itens[0] as CatalogItem, R2027)).not.toThrow()
  })

  it('descarta item corrompido em vez de derrubar o app', () => {
    const corrompidos: unknown[] = [
      itemValido({ id: 'a', reducao: '__proto__' }),
      itemValido({ id: 'b', reducao: 'reducao99' }),
      itemValido({ id: 'c', precoAtualCents: 19.9 }),
      itemValido({ id: 'd', precoAtualCents: -1 }),
      itemValido({ id: 'e', precoAtualCents: Number.NaN }),
      itemValido({ id: 'f', custoCents: '1400' }),
      itemValido({ id: 'g', isPct: 101 }),
      itemValido({ id: 'h', produto: '' }),
      itemValido({ id: 'i', produto: 42 }),
      itemValido({ id: '' }),
      null,
      'texto solto',
      42,
      ['array'],
      { id: 'j' },
    ]
    expect(sanearItensPersistidos(corrompidos)).toEqual([])
  })

  it('mistura válido + corrompido mantém só o válido', () => {
    const itens = sanearItensPersistidos([
      itemValido({ id: 'ok' }),
      itemValido({ id: 'ruim', icmsIssPct: 'dezoito' }),
    ])
    expect(itens.map((it) => it.id)).toEqual(['ok'])
  })

  it('schema antigo sem campos opcionais ganha fallback, não descarte', () => {
    const antigo = itemValido()
    delete antigo.ncmNbs
    delete antigo.cClassTrib
    delete antigo.custoCents
    const itens = sanearItensPersistidos([antigo])
    expect(itens).toHaveLength(1)
    expect(itens[0]?.ncmNbs).toBe('')
    expect(itens[0]?.custoCents).toBeNull()
  })

  it('campo extra/__proto__ não atravessa para o objeto saneado', () => {
    const hostil = JSON.parse(
      '{"id":"x","produto":"P","precoAtualCents":100,"custoCents":null,"ncmNbs":"","cClassTrib":"","reducao":"nenhuma","isPct":0,"federaisAntigosPct":0,"icmsIssPct":0,"__proto__":{"poluido":true},"extra":"y"}',
    ) as unknown
    const itens = sanearItensPersistidos([hostil])
    expect(itens).toHaveLength(1)
    expect(Object.keys(itens[0] as object).sort()).toEqual(
      [
        'cClassTrib',
        'custoCents',
        'federaisAntigosPct',
        'icmsIssPct',
        'id',
        'isPct',
        'ncmNbs',
        'precoAtualCents',
        'produto',
        'reducao',
      ].sort(),
    )
    expect(({} as Record<string, unknown>).poluido).toBeUndefined()
  })

  it('id duplicado: o primeiro vence; entrada não-lista vira []', () => {
    const itens = sanearItensPersistidos([
      itemValido({ id: 'dup', produto: 'Primeiro' }),
      itemValido({ id: 'dup', produto: 'Segundo' }),
    ])
    expect(itens).toHaveLength(1)
    expect(itens[0]?.produto).toBe('Primeiro')
    expect(sanearItensPersistidos('não é lista')).toEqual([])
    expect(sanearItensPersistidos(null)).toEqual([])
    expect(sanearItensPersistidos(undefined)).toEqual([])
  })

  it('corta no teto total de itens', () => {
    const muitos = Array.from({ length: MAX_ITENS_CATALOGO + 10 }, (_, i) =>
      itemValido({ id: `item-${i}` }),
    )
    expect(sanearItensPersistidos(muitos)).toHaveLength(MAX_ITENS_CATALOGO)
  })
})

describe('mesclarItens — teto total nas importações repetidas', () => {
  const comoItem = (id: string): CatalogItem =>
    sanearItensPersistidos([itemValido({ id })])[0] as CatalogItem

  it('importação repetida não passa do teto e avisa quantos ficaram fora', () => {
    const atuais = Array.from({ length: MAX_ITENS_CATALOGO - 2 }, (_, i) => comoItem(`a-${i}`))
    const novos = [comoItem('n-1'), comoItem('n-2'), comoItem('n-3'), comoItem('n-4')]
    const mescla = mesclarItens(atuais, novos)
    expect(mescla.itens).toHaveLength(MAX_ITENS_CATALOGO)
    expect(mescla.aceitos).toBe(2)
    expect(mescla.recusadosPorTeto).toBe(2)
  })

  it('id já existente não duplica nem conta como recusado', () => {
    const mescla = mesclarItens([comoItem('x')], [comoItem('x'), comoItem('y')])
    expect(mescla.itens.map((it) => it.id)).toEqual(['x', 'y'])
    expect(mescla.aceitos).toBe(1)
    expect(mescla.recusadosPorTeto).toBe(0)
  })
})

describe('parseCsvCatalogo — teto do texto colado', () => {
  it('texto acima de 2 MB é rejeitado antes de processar', () => {
    const gigante = 'produto;preco\n' + 'x'.repeat(MAX_TEXTO_CSV)
    const r = parseCsvCatalogo(gigante)
    expect(r.itens).toEqual([])
    expect(r.erros[0]?.motivo).toMatch(/Texto muito grande/)
  })

  it('texto normal continua importando', () => {
    const r = parseCsvCatalogo('produto;preco\nArroz;24,90')
    expect(r.itens).toHaveLength(1)
    expect(r.erros).toEqual([])
  })
})
