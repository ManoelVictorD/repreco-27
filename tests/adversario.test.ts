// Teste adversário (A21) — repreco-27.
//
// Vetores tentados contra a importação/exportação de CSV e a matemática
// de reprecificação: injeção de fórmula (CSV injection), XSS armazenado
// via nome de produto, CSV gigante, preços absurdos, poluição de
// protótipo via `reducao` e via cabeçalho, alíquotas hostis. O sistema
// deve REJEITAR a linha (sem quebrar a importação) ou lançar erro
// estruturado — nunca produzir NaN/Infinity silencioso, nunca executar
// nada e nunca vazar o conteúdo para outro contexto.
//
// Executado com `npm test` (inclui este arquivo).
import { describe, expect, it } from 'vitest'
import {
  exportarCsv,
  parseCsvCatalogo,
  MAX_LINHAS_CSV,
} from '../src/lib/csv'
import {
  aliquotaEfetivaNovaPct,
  reaisParaCentavos,
  reprecificar,
  validarItem,
  type AnoRates,
  type CatalogItem,
} from '../src/lib/calc'
import { validarAliquotas } from '../src/lib/rates'

const R2027: AnoRates = { cbsPct: 11.2, ibsPct: 0.1, fatorIcmsIss: 1.0 }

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

const CABECALHO = 'produto;preco;custo;ncm_nbs;cclasstrib;reducao;is;federais_antigos;icms_iss'

describe('vetores 1–2: injeção de fórmula na exportação (CSV injection)', () => {
  it('produto que começa com =, +, - ou @ sai neutralizado com apóstrofo', () => {
    for (const perigoso of ['=2+5+cmd|\' /C calc\'!A0', '+2+5', '-2+5', '@SUM(1+1)', '\t=2+5', '=COMANDO()']) {
      const csv = exportarCsv(
        [{ ...reprecificar(item({ produto: perigoso }), R2027) }],
        2027,
      )
      const linha = csv.split('\n')[1] ?? ''
      const primeiraCelula = linha.split(';')[0] ?? ''
      // Neutralizado: começa com apóstrofo (marcador de texto do Excel) —
      // nunca com =, +, - ou @ nus, que virariam fórmula na planilha.
      expect(primeiraCelula.startsWith("'")).toBe(true)
      expect(primeiraCelula).not.toMatch(/^[=+\-@]/)
    }
  })

  it('NCM e cClassTrib com fórmula também são neutralizados', () => {
    const csv = exportarCsv(
      [reprecificar(item({ ncmNbs: '=1+1', cClassTrib: '@x' }), R2027)],
      2027,
    )
    const celulas = (csv.split('\n')[1] ?? '').split(';')
    expect(celulas[3]?.startsWith("'")).toBe(true)
    expect(celulas[4]?.startsWith("'")).toBe(true)
  })
})

describe('vetores 3–4: XSS armazenado e quebra de estrutura do CSV', () => {
  it('nome com <script> fica como dado: não quebra as 18 colunas da linha', () => {
    const resultado = reprecificar(item({ produto: '<script>alert(1)</script>' }), R2027)
    const csv = exportarCsv([resultado], 2027)
    const linha = csv.split('\n')[1] ?? ''
    expect(linha.split(';').length).toBe(18)
    expect(linha).toContain('<script>alert(1)</script>')
  })

  it('produto com aspas e ponto-e-vírgula não quebra a estrutura do CSV', () => {
    const resultado = reprecificar(item({ produto: 'Arroz "premium"; 5kg' }), R2027)
    const csv = exportarCsv([resultado], 2027)
    const linha = csv.split('\n')[1] ?? ''
    expect(linha).toContain('"Arroz ""premium""; 5kg"')
  })
})

describe('vetores 5–8: CSV hostil na importação', () => {
  it('CSV com mais de 5000 linhas é rejeitado inteiro (sem importar nada)', () => {
    const linhas = [CABECALHO]
    for (let i = 0; i < MAX_LINHAS_CSV + 1; i++) {
      linhas.push(`Produto ${i};10,00;;;;;0;0;0`)
    }
    const r = parseCsvCatalogo(linhas.join('\n'))
    expect(r.itens).toHaveLength(0)
    expect(r.erros.length).toBeGreaterThan(0)
    expect(r.erros[0]?.motivo).toMatch(/Limite de 5000 linhas/)
  })

  it('preço absurdo, negativo, NaN e infinito viram erro de linha — nunca item', () => {
    const csv = [
      CABECALHO,
      'Caro demais;99999999999999,00;;;;;0;0;0',
      'Negativo;-5,00;;;;;0;0;0',
      'Texto;abc;;;;;0;0;0',
      'Infinito;1e999;;;;;0;0;0',
      'Percentual;10,00;;;;;150;0;0',
      'Ok;10,00;;;;;0;0;0',
    ].join('\n')
    const r = parseCsvCatalogo(csv)
    expect(r.itens).toHaveLength(1)
    expect(r.itens[0]?.produto).toBe('Ok')
    expect(r.erros).toHaveLength(5)
  })

  it('CSV vazio e CSV sem colunas obrigatórias não importam nada', () => {
    expect(parseCsvCatalogo('').itens).toHaveLength(0)
    // 'cidade'/'estado' não são aliases de produto/preço — faltam as
    // colunas obrigatórias. ('nome'/'valor' SERIAM aliases válidos.)
    const semColunas = parseCsvCatalogo('cidade;estado\nSão Paulo;SP')
    expect(semColunas.itens).toHaveLength(0)
    expect(semColunas.erros[0]?.motivo).toMatch(/obrigatórias/)
  })

  it('cabeçalho __proto__ é ignorado e não polui o protótipo', () => {
    const csv = ['__proto__;produto;preco', 'x;Arroz;10,00'].join('\n')
    const r = parseCsvCatalogo(csv)
    expect(r.itens).toHaveLength(1)
    expect(({} as Record<string, unknown>).poluido).toBeUndefined()
    expect((Object.prototype as Record<string, unknown>).poluido).toBeUndefined()
  })
})

describe('vetores 9–11: poluição de protótipo via reducao (cadeia de protótipo)', () => {
  it('reducao __proto__/constructor/toString é rejeitada, não vira NaN', () => {
    for (const hostil of ['__proto__', 'constructor', 'toString'] as const) {
      expect(() =>
        validarItem(item({ reducao: hostil as CatalogItem['reducao'] })),
      ).toThrow(/Redução inválida/)
      expect(() =>
        reprecificar(item({ reducao: hostil as CatalogItem['reducao'] }), R2027),
      ).toThrow(/Redução inválida/)
    }
    expect(() => aliquotaEfetivaNovaPct(R2027, '__proto__' as never, 0)).toThrow()
  })

  it('reprecificar nunca devolve NaN/Infinity com entrada válida', () => {
    const r = reprecificar(item(), R2027)
    for (const v of Object.values(r)) {
      if (typeof v === 'number') {
        expect(Number.isFinite(v)).toBe(true)
      }
    }
  })

  it('reaisParaCentavos rejeita NaN, Infinity e negativo', () => {
    expect(() => reaisParaCentavos(Number.NaN)).toThrow()
    expect(() => reaisParaCentavos(Number.POSITIVE_INFINITY)).toThrow()
    expect(() => reaisParaCentavos(-1)).toThrow()
  })
})

describe('vetores 12–13: alíquotas hostis (JSON importado)', () => {
  it('alíquota NaN, Infinity, negativa ou acima de 100 é rejeitada', () => {
    const base = {
      versao: '1',
      atualizadoEm: '2026-12-07',
      cbsReferenciaPct: 11.2,
      cbsDesconto2027_2028Pp: 0,
      ibs2027_2028Pct: 0.1,
      ibsPlenoEstimativaPct: 16.6,
      fontes: [],
      avisos: {},
      impostoSeletivo: { inicio: '2027', status: 'x', nota: '' },
      reducoes: {},
      anos: { 2027: { cbsPct: 11.2, ibsPct: 0.1, fatorIcmsIss: 1 } },
    }
    for (const hostil of [Number.NaN, Number.POSITIVE_INFINITY, -1, 101, '11.2']) {
      const dados = structuredClone(base) as Record<string, unknown>
      const anos = dados.anos as Record<string, Record<string, unknown>>
      anos['2027'] = { ...anos['2027'], cbsPct: hostil }
      expect(() => validarAliquotas(dados)).toThrow(/Alíquota inválida/)
    }
  })

  it('JSON que não é objeto ou sem ano é rejeitado', () => {
    expect(() => validarAliquotas(null)).toThrow()
    expect(() => validarAliquotas('texto')).toThrow()
    expect(() => validarAliquotas({ versao: '1', anos: {} })).toThrow(/Falta a alíquota/)
  })
})
