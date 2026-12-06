import { describe, expect, it } from 'vitest'
import { aliquotasPadrao, linhaDoTempo, ratesDoAno, validarAliquotas, ANOS } from '../src/lib/rates'

describe('aliquotas versionadas', () => {
  it('tem versão, data e fontes', () => {
    const d = aliquotasPadrao()
    expect(d.versao).toBeTruthy()
    expect(d.atualizadoEm).toBeTruthy()
    expect(d.fontes.length).toBeGreaterThan(0)
  })

  it('cobre todos os anos de 2027 a 2033', () => {
    const d = aliquotasPadrao()
    expect(ANOS).toEqual([2027, 2028, 2029, 2030, 2031, 2032, 2033])
    for (const ano of ANOS) {
      expect(d.anos[String(ano)]).toBeDefined()
    }
  })

  it('2027: CBS 11,2% (referência 11,3% menos 0,1 p.p.) e IBS 0,1%', () => {
    const r = ratesDoAno(aliquotasPadrao(), 2027)
    expect(r.cbsPct).toBe(11.2)
    expect(r.ibsPct).toBe(0.1)
    expect(r.fatorIcmsIss).toBe(1.0)
  })

  it('2028 repete 2027', () => {
    expect(ratesDoAno(aliquotasPadrao(), 2028)).toEqual(ratesDoAno(aliquotasPadrao(), 2027))
  })

  it('2029 em diante: CBS de referência cheia e ICMS/ISS em queda', () => {
    const d = aliquotasPadrao()
    expect(ratesDoAno(d, 2029).cbsPct).toBe(11.3)
    expect(ratesDoAno(d, 2029).fatorIcmsIss).toBe(0.9)
    expect(ratesDoAno(d, 2030).fatorIcmsIss).toBe(0.8)
    expect(ratesDoAno(d, 2031).fatorIcmsIss).toBe(0.7)
    expect(ratesDoAno(d, 2032).fatorIcmsIss).toBe(0.6)
    expect(ratesDoAno(d, 2033).fatorIcmsIss).toBe(0)
  })

  it('2033: IBS pleno (estimativa) e ICMS/ISS extintos', () => {
    const r = ratesDoAno(aliquotasPadrao(), 2033)
    expect(r.ibsPct).toBe(16.6)
    expect(r.fatorIcmsIss).toBe(0)
  })

  it('o IBS pleno é marcado como estimativa, não fato', () => {
    const d = aliquotasPadrao()
    expect(d.avisos.ibsPleno).toMatch(/ESTIMATIVA/i)
    expect(d.avisos.ibsPleno).toMatch(/NÃO (é )?NÚMERO OFICIAL/i)
  })

  it('a linha do tempo cobre os 7 anos', () => {
    expect(linhaDoTempo()).toHaveLength(7)
    expect(linhaDoTempo()[0].ano).toBe(2027)
    expect(linhaDoTempo()[6].ano).toBe(2033)
  })
})

describe('validarAliquotas', () => {
  it('aceita o arquivo padrão', () => {
    expect(() => validarAliquotas(aliquotasPadrao())).not.toThrow()
  })

  it('rejeita ano faltando', () => {
    const d = aliquotasPadrao()
    delete (d.anos as Record<string, unknown>)['2030']
    expect(() => validarAliquotas(d)).toThrow(/2030/)
  })

  it('rejeita alíquota fora de 0–100', () => {
    const d = aliquotasPadrao()
    d.anos['2027'].cbsPct = 150
    expect(() => validarAliquotas(d)).toThrow()
  })

  it('rejeita dado que não é objeto', () => {
    expect(() => validarAliquotas(null)).toThrow()
    expect(() => validarAliquotas('texto')).toThrow()
  })
})
