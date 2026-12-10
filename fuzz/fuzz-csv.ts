// fuzz-csv.ts — A46 (fast-check): o parser de CSV do catálogo
// (src/lib/csv.ts) recebe arquivo do usuário — entrada não confiável.
// Propriedades (do contrato documentado em csv.ts):
// - parseCsvCatalogo NUNCA lança exceção, qualquer que seja o texto;
// - todo item aceito tem precoAtualCents inteiro, finito, >= 0 e
//   <= 999_999_999_900 (R$ 9.999.999.999,99 em centavos), custo igual
//   ou null, percentuais entre 0 e 100 e redução válida;
// - todo erro tem linha >= 1 e motivo não vazio;
// - totalLinhas é o número de linhas não vazias do texto.
// Roda SÓ no job `fuzz` (fuzz/vitest.fuzz.config.ts): o `npm test`
// padrão não pega este arquivo (sem sufixo .test).
import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import {
  MAX_LINHAS_CSV,
  parseCsvCatalogo,
  parseNumeroBr,
  parseReducao,
} from '../src/lib/csv'

const NUM_RUNS = Number(process.env.FUZZ_RUNS ?? 1000)
const REDUCOES_VALIDAS = new Set(['nenhuma', 'zero', 'reducao60', 'reducao30'])

const cabecalhoArb = fc.constantFrom(
  'produto;preco;custo;ncm_nbs;cclasstrib;reducao;is;federais_antigos;icms_iss',
  'produto,preco,custo',
  'nome;valor',
)

const campoArb = fc.string({ minLength: 0, maxLength: 30 })
const linhaArb = fc
  .tuple(fc.array(campoArb, { minLength: 0, maxLength: 9 }), fc.constantFrom(';', ','))
  .map(([campos, sep]) => campos.join(sep))

const csvArb = fc
  .tuple(cabecalhoArb, fc.array(linhaArb, { minLength: 0, maxLength: 10 }))
  .map(([cabecalho, linhas]) => [cabecalho, ...linhas].join('\n'))

function checkResult(texto: string): void {
  // Invariante central: o parser nunca lança — linha com erro vira
  // entrada em `erros`, nunca exceção (documentado em csv.ts).
  const r = parseCsvCatalogo(texto)
  const linhasNaoVazias = texto
    .replace(/^\uFEFF/, '')
    .split(/\r\n|\r|\n/)
    .filter((l) => l.trim() !== '').length
  expect(r.totalLinhas).toBe(linhasNaoVazias)
  expect(r.itens.length).toBeLessThanOrEqual(MAX_LINHAS_CSV)
  for (const item of r.itens) {
    expect(typeof item.produto).toBe('string')
    expect(item.produto.length).toBeGreaterThan(0)
    expect(Number.isInteger(item.precoAtualCents)).toBe(true)
    expect(item.precoAtualCents).toBeGreaterThanOrEqual(0)
    expect(item.precoAtualCents).toBeLessThanOrEqual(999_999_999_900)
    if (item.custoCents !== null) {
      expect(Number.isInteger(item.custoCents)).toBe(true)
      expect(item.custoCents).toBeGreaterThanOrEqual(0)
      expect(item.custoCents).toBeLessThanOrEqual(999_999_999_900)
    }
    expect(REDUCOES_VALIDAS.has(item.reducao)).toBe(true)
    for (const pct of [item.isPct, item.federaisAntigosPct, item.icmsIssPct]) {
      expect(Number.isFinite(pct)).toBe(true)
      expect(pct).toBeGreaterThanOrEqual(0)
      expect(pct).toBeLessThanOrEqual(100)
    }
  }
  for (const erro of r.erros) {
    expect(Number.isInteger(erro.linha)).toBe(true)
    expect(erro.linha).toBeGreaterThanOrEqual(1)
    expect(erro.linha).toBeLessThanOrEqual(Math.max(1, r.totalLinhas))
    expect(typeof erro.motivo).toBe('string')
    expect(erro.motivo.length).toBeGreaterThan(0)
  }
}

describe('fuzz: parseCsvCatalogo', () => {
  it('nunca lança e respeita o contrato, para texto arbitrário', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 5000 }), (texto) => {
        checkResult(texto)
      }),
      { numRuns: NUM_RUNS },
    )
  })

  it('nunca lança e respeita o contrato, para CSV quase-válido', () => {
    fc.assert(
      fc.property(csvArb, (texto) => {
        checkResult(texto)
      }),
      { numRuns: NUM_RUNS },
    )
  })

  it('nunca lança nas funções auxiliares, para texto arbitrário', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 200 }), (texto) => {
        const n = parseNumeroBr(texto)
        expect(n === null || Number.isFinite(n)).toBe(true)
        const r = parseReducao(texto)
        expect(r === null || REDUCOES_VALIDAS.has(r)).toBe(true)
      }),
      { numRuns: NUM_RUNS },
    )
  })

  it('aceita o exemplo e rejeita vazio (sanidade)', () => {
    const ok = parseCsvCatalogo(
      'produto;preco;custo\nArroz branco 5kg;24,90;14,00\n',
    )
    expect(ok.itens).toHaveLength(1)
    expect(ok.erros).toEqual([])
    expect(parseCsvCatalogo('').itens).toEqual([])
  })
})
