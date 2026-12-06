import { describe, expect, it } from 'vitest'
import { CSV_EXEMPLO, exportarCsv, parseCsvCatalogo, parseNumeroBr, parseReducao } from '../src/lib/csv'
import { reprecificar, type AnoRates } from '../src/lib/calc'

const R2027: AnoRates = { cbsPct: 11.2, ibsPct: 0.1, fatorIcmsIss: 1.0 }

describe('parseNumeroBr', () => {
  it('lê vírgula decimal', () => {
    expect(parseNumeroBr('19,90')).toBe(19.9)
  })

  it('lê ponto decimal', () => {
    expect(parseNumeroBr('19.90')).toBe(19.9)
  })

  it('lê milhar com ponto e decimal com vírgula', () => {
    expect(parseNumeroBr('1.234,56')).toBe(1234.56)
  })

  it('lê com símbolo de real', () => {
    expect(parseNumeroBr('R$ 19,90')).toBe(19.9)
  })

  it('retorna null para texto inválido e vazio', () => {
    expect(parseNumeroBr('abc')).toBeNull()
    expect(parseNumeroBr('')).toBeNull()
  })
})

describe('parseReducao', () => {
  it('aceita zero, 60, 30 e vazio', () => {
    expect(parseReducao('zero')).toBe('zero')
    expect(parseReducao('60')).toBe('reducao60')
    expect(parseReducao('60%')).toBe('reducao60')
    expect(parseReducao('30')).toBe('reducao30')
    expect(parseReducao('')).toBe('nenhuma')
    expect(parseReducao('nenhuma')).toBe('nenhuma')
  })

  it('rejeita valor desconhecido', () => {
    expect(parseReducao('45')).toBeNull()
    expect(parseReducao('metade')).toBeNull()
  })
})

describe('parseCsvCatalogo', () => {
  it('importa o CSV de exemplo com 5 itens', () => {
    const r = parseCsvCatalogo(CSV_EXEMPLO)
    expect(r.erros).toEqual([])
    expect(r.itens).toHaveLength(5)
    expect(r.itens[0].produto).toBe('Arroz branco 5kg')
    expect(r.itens[0].precoAtualCents).toBe(2490)
    expect(r.itens[0].reducao).toBe('zero')
    expect(r.itens[2].reducao).toBe('reducao30')
    expect(r.itens[3].isPct).toBe(10)
    expect(r.itens[4].icmsIssPct).toBe(18)
  })

  it('aceita delimitador vírgula e decimal com ponto', () => {
    const csv = 'produto,preco,custo\nCaneta,2.50,1.00\nLápis,1.20,\n'
    const r = parseCsvCatalogo(csv)
    expect(r.erros).toEqual([])
    expect(r.itens).toHaveLength(2)
    expect(r.itens[0].precoAtualCents).toBe(250)
    expect(r.itens[1].custoCents).toBeNull()
  })

  it('aceita campo entre aspas com ponto e vírgula dentro', () => {
    const csv = 'produto;preco\n"Caneta; azul";2,50\n'
    const r = parseCsvCatalogo(csv)
    expect(r.erros).toEqual([])
    expect(r.itens[0].produto).toBe('Caneta; azul')
  })

  it('linhas com erro são listadas com o número da linha e as boas entram', () => {
    const csv = 'produto;preco;reducao\nBom;10,00;\nRuim;abc;\nOutro;5,00;45\n'
    const r = parseCsvCatalogo(csv)
    expect(r.itens).toHaveLength(1)
    expect(r.itens[0].produto).toBe('Bom')
    expect(r.erros).toHaveLength(2)
    expect(r.erros[0].linha).toBe(3)
    expect(r.erros[1].linha).toBe(4)
  })

  it('cabeçalho sem produto/preço é erro', () => {
    const r = parseCsvCatalogo('codigo;quantidade\nA;1\n')
    expect(r.itens).toHaveLength(0)
    expect(r.erros).toHaveLength(1)
  })

  it('texto vazio não quebra', () => {
    const r = parseCsvCatalogo('')
    expect(r.itens).toEqual([])
    expect(r.erros).toEqual([])
  })

  it('ignora BOM e linhas em branco', () => {
    const r = parseCsvCatalogo('\uFEFFproduto;preco\n\nA;1,00\n\n')
    expect(r.erros).toEqual([])
    expect(r.itens).toHaveLength(1)
  })
})

describe('exportarCsv', () => {
  it('exporta e reimporta sem perder produto e preço novo', () => {
    const importado = parseCsvCatalogo(CSV_EXEMPLO)
    const resultados = importado.itens.map((it) => reprecificar(it, R2027))
    const csv = exportarCsv(resultados, 2027)
    expect(csv).toContain('preco_novo_2027')
    const reimportado = parseCsvCatalogo(csv)
    expect(reimportado.erros).toEqual([])
    expect(reimportado.itens).toHaveLength(5)
    expect(reimportado.itens[0].produto).toBe('Arroz branco 5kg')
    // O preço atual reimportado é o preço atual original.
    expect(reimportado.itens[0].precoAtualCents).toBe(2490)
  })

  it('neutraliza injeção de fórmula na exportação (produto começando com =)', () => {
    const importado = parseCsvCatalogo(
      'produto;preco;custo;ncm_nbs;cclasstrib;reducao;is;federais_antigos;icms_iss\n=2+5;10,00;5,00;;;;0;0;0',
    )
    expect(importado.erros).toEqual([])
    const resultados = importado.itens.map((it) => reprecificar(it, R2027))
    const csv = exportarCsv(resultados, 2027)
    // A célula do produto não pode começar com "=" crua (viraria fórmula no Excel).
    const linha = csv.split('\n').find((l) => l.includes('2+5'))
    expect(linha).toBeDefined()
    expect(linha!.split(';')[0]).toBe("'=2+5")
  })
})
