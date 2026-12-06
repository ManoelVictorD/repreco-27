import { describe, expect, it } from 'vitest'
import {
  aliquotaEfetivaNovaPct,
  baseLiquidaCents,
  margemPct,
  reaisParaCentavos,
  reprecificar,
  resumir,
  type AnoRates,
  type CatalogItem,
} from '../src/lib/calc'

const R2027: AnoRates = { cbsPct: 11.2, ibsPct: 0.1, fatorIcmsIss: 1.0 }
const R2033: AnoRates = { cbsPct: 11.3, ibsPct: 16.6, fatorIcmsIss: 0.0 }

function item(parcial: Partial<CatalogItem> = {}): CatalogItem {
  return {
    id: 't1',
    produto: 'Produto teste',
    precoAtualCents: 12725,
    custoCents: 5000,
    ncmNbs: '0000.00.00',
    cClassTrib: '000001',
    reducao: 'nenhuma',
    isPct: 0,
    federaisAntigosPct: 9.25,
    icmsIssPct: 18,
    ...parcial,
  }
}

describe('baseLiquidaCents', () => {
  it('remove os tributos antigos embutidos do preço', () => {
    // 127,25 com 9,25% federais + 18% ICMS/ISS embutidos → base 100,00
    expect(baseLiquidaCents(item())).toBe(10000)
  })

  it('sem tributos antigos, a base é o próprio preço', () => {
    expect(baseLiquidaCents(item({ federaisAntigosPct: 0, icmsIssPct: 0 }))).toBe(12725)
  })

  it('arredonda para o centavo mais próximo', () => {
    expect(baseLiquidaCents(item({ precoAtualCents: 1000, federaisAntigosPct: 0, icmsIssPct: 0 }))).toBe(1000)
  })

  it('rejeita preço negativo', () => {
    expect(() => baseLiquidaCents(item({ precoAtualCents: -1 }))).toThrow()
  })

  it('rejeita percentual fora de 0–100', () => {
    expect(() => baseLiquidaCents(item({ icmsIssPct: 101 }))).toThrow()
    expect(() => baseLiquidaCents(item({ isPct: -1 }))).toThrow()
  })
})

describe('aliquotaEfetivaNovaPct', () => {
  it('2027 sem redução: CBS 11,2% + IBS 0,1% = 11,3%', () => {
    expect(aliquotaEfetivaNovaPct(R2027, 'nenhuma', 0)).toBe(11.3)
  })

  it('redução de 60% paga 40% da alíquota', () => {
    expect(aliquotaEfetivaNovaPct(R2027, 'reducao60', 0)).toBe(4.52)
  })

  it('redução de 30% paga 70% da alíquota', () => {
    expect(aliquotaEfetivaNovaPct(R2027, 'reducao30', 0)).toBe(7.91)
  })

  it('alíquota zero zera CBS/IBS mas NÃO zera o IS', () => {
    expect(aliquotaEfetivaNovaPct(R2027, 'zero', 0)).toBe(0)
    expect(aliquotaEfetivaNovaPct(R2027, 'zero', 10)).toBe(10)
  })

  it('IS soma por fora, sem redução', () => {
    expect(aliquotaEfetivaNovaPct(R2027, 'reducao60', 10)).toBe(14.52)
  })
})

describe('reprecificar', () => {
  it('preço novo = base + imposto novo + ICMS/ISS remanescente', () => {
    const r = reprecificar(item(), R2027)
    expect(r.baseLiquidaCents).toBe(10000)
    expect(r.impostoNovoCents).toBe(1130) // 11,3% de 10.000
    expect(r.icmsIssRemanescenteCents).toBe(1800) // 18% de 10.000
    expect(r.precoNovoCents).toBe(12930)
  })

  it('preserva a margem em R$ (base − custo) no preço novo', () => {
    const r = reprecificar(item(), R2027)
    const margemAntes = 10000 - 5000
    const margemDepois = r.precoNovoCents - 5000 - r.impostoNovoCents - r.icmsIssRemanescenteCents
    expect(margemDepois).toBe(margemAntes)
  })

  it('preserva a margem em R$ em 2033, sem ICMS/ISS', () => {
    const r = reprecificar(item(), R2033)
    expect(r.icmsIssRemanescenteCents).toBe(0)
    expect(r.aliquotaEfetivaNovaPct).toBe(27.9)
    const margemDepois = r.precoNovoCents - 5000 - r.impostoNovoCents
    expect(margemDepois).toBe(10000 - 5000)
  })

  it('cesta básica (alíquota zero) fica mais barata que o preço atual', () => {
    const arroz = item({ precoAtualCents: 2490, custoCents: 1400, reducao: 'zero' })
    const r = reprecificar(arroz, R2027)
    expect(r.aliquotaEfetivaNovaPct).toBe(0)
    expect(r.precoNovoCents).toBeLessThan(arroz.precoAtualCents)
    expect(r.variacaoPrecoPct).not.toBeNull()
    expect(r.variacaoPrecoPct as number).toBeLessThan(0)
  })

  it('manter o preço em 2027 corrói a margem (impacto negativo)', () => {
    const r = reprecificar(item(), R2027)
    expect(r.impactoMargemPp).not.toBeNull()
    expect(r.impactoMargemPp as number).toBeLessThan(0)
    expect(r.margemSeManterPrecoPct as number).toBeLessThan(r.margemAtualPct as number)
  })

  it('alíquota zero com IS zero não corrói a margem de quem mantém o preço', () => {
    // Com redução zero e ICMS/ISS remanescente, ainda há imposto antigo:
    // o impacto existe por causa do ICMS/ISS que continua. Com icms 0, zera.
    const r = reprecificar(item({ reducao: 'zero', icmsIssPct: 0, federaisAntigosPct: 0 }), R2027)
    expect(r.impactoMargemPp).toBe(0)
  })

  it('item gratuito tem preço novo zero e margem nula', () => {
    const r = reprecificar(item({ precoAtualCents: 0, custoCents: 0 }), R2027)
    expect(r.precoNovoCents).toBe(0)
    expect(r.margemAtualPct).toBeNull()
    expect(r.variacaoPrecoPct).toBeNull()
  })

  it('sem custo informado, a margem é a fração líquida de tributos', () => {
    const r = reprecificar(item({ custoCents: null }), R2027)
    expect(r.margemAtualPct).not.toBeNull()
    expect(r.margemAtualPct as number).toBeGreaterThan(0)
  })
})

describe('margemPct', () => {
  it('calcula (preço − custo − tributos) / preço', () => {
    expect(margemPct(10000, 5000, 1000)).toBe(40)
  })

  it('retorna null com preço zero', () => {
    expect(margemPct(0, 0, 0)).toBeNull()
  })
})

describe('resumir', () => {
  it('soma totais e conta itens com queda de margem', () => {
    const resultados = [reprecificar(item(), R2027), reprecificar(item({ id: 't2' }), R2027)]
    const s = resumir(resultados)
    expect(s.totalItens).toBe(2)
    expect(s.somaPrecoAtualCents).toBe(25450)
    expect(s.somaPrecoNovoCents).toBe(25860)
    expect(s.itensComQuedaDeMargem).toBe(2)
    expect(s.variacaoMediaPct).not.toBeNull()
  })

  it('catálogo vazio não quebra', () => {
    const s = resumir([])
    expect(s.totalItens).toBe(0)
    expect(s.variacaoMediaPct).toBeNull()
    expect(s.maiorAumentoPct).toBeNull()
  })
})

describe('reaisParaCentavos', () => {
  it('converte sem erro de float', () => {
    expect(reaisParaCentavos(19.9)).toBe(1990)
    expect(reaisParaCentavos(0.1)).toBe(10)
  })

  it('rejeita valores inválidos', () => {
    expect(() => reaisParaCentavos(-5)).toThrow()
    expect(() => reaisParaCentavos(Number.NaN)).toThrow()
  })
})
