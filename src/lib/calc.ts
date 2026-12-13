/**
 * repreco-27 — matemática da reprecificação (funções puras, sem navegador).
 *
 * Modelo (v1, documentado em docs/architecture.md e em src/data/aliquotas.json):
 *
 *  1. Base líquida B: o preço atual, sem os tributos antigos embutidos.
 *     B = preçoAtual / (1 + federaisAntigos% + icmsIss%)
 *     Os tributos antigos são tratados como "por dentro" do preço atual.
 *  2. Imposto novo (CBS + IBS + IS), calculado "por fora" sobre B:
 *     alíquota efetiva = (CBS + IBS) × fatorRedução + IS
 *     (o IS não sofre as reduções de 30%/60%/zero).
 *  3. ICMS/ISS remanescente: a parcela de ICMS/ISS embutida no preço atual
 *     encolhe ano a ano (fator 1,0 em 2027–2028; 0,9 em 2029; …; 0 em 2033).
 *     PIS/Cofins/IPI já saem integralmente em 2027 (extintos em 01/01/2027).
 *  4. Preço novo com margem preservada:
 *     preçoNovo = B × (1 + alíquotaEfetiva% + icmsIssRemanescente%)
 *     A margem em R$ (B − custo) é exatamente a mesma de antes.
 *  5. Impacto se o preço for mantido: a base líquida cai para
 *     preçoAtual / (1 + alíquotaEfetiva% + icmsIssRemanescente%)
 *     e a margem encolhe — é o custo de NÃO reprecificar.
 *
 * Tudo em centavos inteiros (nunca float de reais). Percentuais com 2 casas.
 * Este arquivo NÃO dá consultoria tributária: simula cenários com os dados
 * de src/data/aliquotas.json, que são versionados e editáveis.
 */

export type Reducao = 'zero' | 'reducao60' | 'reducao30' | 'nenhuma'

export const REDUCOES: Record<Reducao, { fator: number; rotulo: string }> = {
  zero: { fator: 0, rotulo: 'Alíquota zero' },
  reducao60: { fator: 0.4, rotulo: 'Redução de 60%' },
  reducao30: { fator: 0.7, rotulo: 'Redução de 30%' },
  nenhuma: { fator: 1, rotulo: 'Sem redução' },
}

export interface AnoRates {
  cbsPct: number
  ibsPct: number
  /** Fração do ICMS/ISS que ainda existe neste ano (1,0 → 0). */
  fatorIcmsIss: number
}

export interface CatalogItem {
  id: string
  produto: string
  /** Preço atual de venda, em centavos. */
  precoAtualCents: number
  /** Custo unitário em centavos; null quando não informado. */
  custoCents: number | null
  ncmNbs: string
  cClassTrib: string
  reducao: Reducao
  /** Alíquota do Imposto Seletivo em % (0 quando não aplicável). */
  isPct: number
  /** PIS/Cofins/IPI embutidos no preço atual, em % (extintos em 2027). */
  federaisAntigosPct: number
  /** ICMS/ISS embutidos no preço atual, em % (transição gradual). */
  icmsIssPct: number
}

/** Teto total do catálogo (importações repetidas não acumulam sem fim). */
export const MAX_ITENS_CATALOGO = 5000
/** Preço/custo máximos em centavos: R$ 9.999.999.999,99 (mesmo teto do CSV). */
export const MAX_CENTS = 999_999_999_999

export interface ItemResultado {
  item: CatalogItem
  baseLiquidaCents: number
  aliquotaEfetivaNovaPct: number
  icmsIssRemanescentePct: number
  impostoNovoCents: number
  icmsIssRemanescenteCents: number
  precoNovoCents: number
  variacaoPrecoPct: number | null
  margemAtualPct: number | null
  margemSeManterPrecoPct: number | null
  impactoMargemPp: number | null
}

export function arredondar2(valor: number): number {
  return Math.round(valor * 100) / 100
}

function validarPct(valor: number, nome: string): void {
  if (!Number.isFinite(valor) || valor < 0 || valor > 100) {
    throw new Error(`${nome} deve estar entre 0 e 100 (recebido: ${valor}).`)
  }
}

export function validarItem(item: CatalogItem): void {
  if (!item.produto.trim()) throw new Error('O produto precisa de um nome.')
  if (!Number.isInteger(item.precoAtualCents) || item.precoAtualCents < 0 || item.precoAtualCents > MAX_CENTS) {
    throw new Error(`Preço de "${item.produto}" deve ser um valor em centavos maior ou igual a zero.`)
  }
  if (item.custoCents !== null && (!Number.isInteger(item.custoCents) || item.custoCents < 0 || item.custoCents > MAX_CENTS)) {
    throw new Error(`Custo de "${item.produto}" deve ser um valor em centavos maior ou igual a zero.`)
  }
  validarPct(item.isPct, `IS de "${item.produto}"`)
  validarPct(item.federaisAntigosPct, `Tributos federais antigos de "${item.produto}"`)
  validarPct(item.icmsIssPct, `ICMS/ISS embutido de "${item.produto}"`)
  // Checagem por propriedade PRÓPRIA, nunca por `in` nem por acesso
  // direto: `"__proto__" in REDUCOES` é true pela cadeia de protótipo e
  // `REDUCOES["__proto__"]` devolve `Object.prototype` (não undefined) —
  // sem este guarda, `.fator` seria undefined e a conta inteira viraria
  // NaN silencioso (achado do teste adversário de 2026-12-07, vetor 9).
  if (!Object.prototype.hasOwnProperty.call(REDUCOES, item.reducao)) {
    throw new Error(`Redução inválida em "${item.produto}": ${item.reducao}.`)
  }
}

/** Base líquida: preço atual sem os tributos antigos embutidos. */
export function baseLiquidaCents(item: CatalogItem): number {
  validarItem(item)
  const divisor = 1 + (item.federaisAntigosPct + item.icmsIssPct) / 100
  return Math.round(item.precoAtualCents / divisor)
}

/** Alíquota efetiva nova (CBS + IBS com redução, mais IS sem redução). */
export function aliquotaEfetivaNovaPct(rates: AnoRates, reducao: Reducao, isPct: number): number {
  validarPct(isPct, 'IS')
  // Mesmo guarda do validarItem (defesa em profundidade): sem ele,
  // REDUCOES["__proto__"].fator é undefined e a alíquota vira NaN.
  if (!Object.prototype.hasOwnProperty.call(REDUCOES, reducao)) {
    throw new Error(`Redução inválida: ${reducao}.`)
  }
  const red = REDUCOES[reducao]
  const fator = red.fator
  return arredondar2((rates.cbsPct + rates.ibsPct) * fator + isPct)
}

/** Parcela de ICMS/ISS que ainda existe no ano, em % sobre a base. */
export function icmsIssRemanescentePct(item: CatalogItem, rates: AnoRates): number {
  return arredondar2(item.icmsIssPct * rates.fatorIcmsIss)
}

/**
 * Margem percentual: (preço − custo − tributos) / preço × 100.
 * Sem custo informado, custo = 0 e a margem é a fração do preço que fica
 * líquida de tributos. Retorna null quando o preço é zero.
 */
export function margemPct(precoCents: number, custoCents: number | null, tributosCents: number): number | null {
  if (precoCents <= 0) return null
  const custo = custoCents ?? 0
  return arredondar2(((precoCents - custo - tributosCents) / precoCents) * 100)
}

export function reprecificar(item: CatalogItem, rates: AnoRates): ItemResultado {
  const base = baseLiquidaCents(item)
  const aliquotaEfetiva = aliquotaEfetivaNovaPct(rates, item.reducao, item.isPct)
  const icmsRemPct = icmsIssRemanescentePct(item, rates)
  const impostoNovo = Math.round((base * aliquotaEfetiva) / 100)
  const icmsRem = Math.round((base * icmsRemPct) / 100)
  const precoNovo = base + impostoNovo + icmsRem

  const tributosAtuais = item.precoAtualCents - base
  const margemAtual = margemPct(item.precoAtualCents, item.custoCents, tributosAtuais)

  // Se o preço for mantido, a base líquida encolhe e a margem também.
  const baseSeManter = Math.round(item.precoAtualCents / (1 + (aliquotaEfetiva + icmsRemPct) / 100))
  const tributosSeManter = item.precoAtualCents - baseSeManter
  const margemSeManter = margemPct(item.precoAtualCents, item.custoCents, tributosSeManter)

  const impacto =
    margemAtual !== null && margemSeManter !== null ? arredondar2(margemSeManter - margemAtual) : null
  const variacao =
    item.precoAtualCents > 0
      ? arredondar2(((precoNovo - item.precoAtualCents) / item.precoAtualCents) * 100)
      : null

  return {
    item,
    baseLiquidaCents: base,
    aliquotaEfetivaNovaPct: aliquotaEfetiva,
    icmsIssRemanescentePct: icmsRemPct,
    impostoNovoCents: impostoNovo,
    icmsIssRemanescenteCents: icmsRem,
    precoNovoCents: precoNovo,
    variacaoPrecoPct: variacao,
    margemAtualPct: margemAtual,
    margemSeManterPrecoPct: margemSeManter,
    impactoMargemPp: impacto,
  }
}

export interface ResumoCatalogo {
  totalItens: number
  somaPrecoAtualCents: number
  somaPrecoNovoCents: number
  somaImpostoNovoCents: number
  variacaoMediaPct: number | null
  impactoMedioMargemPp: number | null
  itensComQuedaDeMargem: number
  maiorAumentoPct: number | null
}

export function resumir(resultados: ItemResultado[]): ResumoCatalogo {
  const totalItens = resultados.length
  const somaPrecoAtualCents = resultados.reduce((s, r) => s + r.item.precoAtualCents, 0)
  const somaPrecoNovoCents = resultados.reduce((s, r) => s + r.precoNovoCents, 0)
  const somaImpostoNovoCents = resultados.reduce((s, r) => s + r.impostoNovoCents, 0)
  const variacoes = resultados.map((r) => r.variacaoPrecoPct).filter((v): v is number => v !== null)
  const impactos = resultados.map((r) => r.impactoMargemPp).filter((v): v is number => v !== null)
  const media = (xs: number[]): number | null =>
    xs.length === 0 ? null : arredondar2(xs.reduce((a, b) => a + b, 0) / xs.length)
  return {
    totalItens,
    somaPrecoAtualCents,
    somaPrecoNovoCents,
    somaImpostoNovoCents,
    variacaoMediaPct: media(variacoes),
    impactoMedioMargemPp: media(impactos),
    itensComQuedaDeMargem: resultados.filter((r) => (r.impactoMargemPp ?? 0) < 0).length,
    maiorAumentoPct: variacoes.length === 0 ? null : Math.max(...variacoes),
  }
}

/** Converte reais (ex.: 19.9) para centavos inteiros. */
export function reaisParaCentavos(valor: number): number {
  if (!Number.isFinite(valor) || valor < 0) {
    throw new Error(`Valor em reais inválido: ${valor}.`)
  }
  return Math.round(valor * 100)
}

/** Converte centavos inteiros para reais. */
export function centavosParaReais(cents: number): number {
  return cents / 100
}

/**
 * Saneia UM item vindo de fora do app (IndexedDB lido na abertura).
 * O que está gravado pode estar corrompido, vir de outra versão do
 * schema ou de outro script na mesma origem — nunca confiar no formato:
 * campo a campo, tipo e faixa conferidos, objeto NOVO só com os campos
 * conhecidos (nada de __proto__/campo extra atravessando). Item inválido
 * devolve null e é descartado pelo chamador, em vez de derrubar o render
 * inteiro via validarItem (auditoria 13/12, item 5). Campos de texto
 * opcionais ausentes (schema antigo) viram '' — fallback, não descarte.
 */
export function sanearItemPersistido(valor: unknown): CatalogItem | null {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return null
  const bruto = valor as Record<string, unknown>
  const texto = (campo: string, max: number, obrigatorio: boolean): string | null => {
    const v = bruto[campo]
    if (v === undefined && !obrigatorio) return ''
    if (typeof v !== 'string' || v.length > max) return null
    return v
  }
  const cents = (campo: string): number | null => {
    const v = bruto[campo]
    return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= MAX_CENTS ? v : null
  }
  const pct = (campo: string): number | null => {
    const v = bruto[campo]
    return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100 ? v : null
  }

  const id = texto('id', 128, true)
  const produto = texto('produto', 500, true)
  const precoAtualCents = cents('precoAtualCents')
  const custoBruto = bruto.custoCents
  const custoCents = custoBruto === null || custoBruto === undefined ? null : cents('custoCents')
  const ncmNbs = texto('ncmNbs', 64, false)
  const cClassTrib = texto('cClassTrib', 64, false)
  const reducao = bruto.reducao
  const isPct = pct('isPct')
  const federaisAntigosPct = pct('federaisAntigosPct')
  const icmsIssPct = pct('icmsIssPct')

  if (
    id === null || id.trim() === '' ||
    produto === null || produto.trim() === '' ||
    precoAtualCents === null ||
    (custoBruto !== null && custoBruto !== undefined && custoCents === null) ||
    ncmNbs === null || cClassTrib === null ||
    typeof reducao !== 'string' ||
    !Object.prototype.hasOwnProperty.call(REDUCOES, reducao) ||
    isPct === null || federaisAntigosPct === null || icmsIssPct === null
  ) {
    return null
  }
  return {
    id,
    produto,
    precoAtualCents,
    custoCents,
    ncmNbs,
    cClassTrib,
    reducao: reducao as Reducao,
    isPct,
    federaisAntigosPct,
    icmsIssPct,
  }
}

/**
 * Saneia a lista inteira lida do IndexedDB: descarta inválidos e ids
 * duplicados (o primeiro vence) e corta no teto total do catálogo.
 * Entrada que nem lista é devolve [] — o app cai no catálogo de exemplo.
 */
export function sanearItensPersistidos(valor: unknown): CatalogItem[] {
  if (!Array.isArray(valor)) return []
  const vistos = new Set<string>()
  const itens: CatalogItem[] = []
  for (const bruto of valor) {
    if (itens.length >= MAX_ITENS_CATALOGO) break
    const item = sanearItemPersistido(bruto)
    if (item === null || vistos.has(item.id)) continue
    vistos.add(item.id)
    itens.push(item)
  }
  return itens
}

/**
 * Mescla itens importados no catálogo respeitando o teto total e sem
 * duplicar id (Set — O(n+m), não o O(n·m) anterior). Devolve quantos
 * entraram e quantos ficaram de fora pelo teto, para a UI avisar.
 */
export function mesclarItens(
  atuais: CatalogItem[],
  novos: CatalogItem[],
): { itens: CatalogItem[]; aceitos: number; recusadosPorTeto: number } {
  const vistos = new Set(atuais.map((it) => it.id))
  const itens = [...atuais]
  let aceitos = 0
  let recusadosPorTeto = 0
  for (const novo of novos) {
    if (vistos.has(novo.id)) continue
    if (itens.length >= MAX_ITENS_CATALOGO) {
      recusadosPorTeto += 1
      continue
    }
    vistos.add(novo.id)
    itens.push(novo)
    aceitos += 1
  }
  return { itens, aceitos, recusadosPorTeto }
}
