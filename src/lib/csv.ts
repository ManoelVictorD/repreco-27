/**
 * CSV de catálogo: importação tolerante e exportação em padrão brasileiro.
 *
 * Importação aceita:
 *  - delimitador `;` ou `,`;
 *  - decimal com vírgula (`19,90`) ou ponto (`19.90`);
 *  - campos entre aspas, BOM, linhas em branco;
 *  - cabeçalhos em pt-BR com variações (produto, preco, custo, ncm, nbs,
 *    cclasstrib, reducao, is, federais, icms_iss...).
 *
 * Linhas com erro NÃO quebram a importação: são listadas com o número da
 * linha e o motivo, para o usuário corrigir e reimportar.
 *
 * Limites (A10/A20 — o CSV do usuário é dado não confiável): máx. 5.000
 * linhas; preço/custo até R$ 9.999.999.999,99 (acima disso a linha é
 * rejeitada — evita Infinity em centavos inteiros).
 */
import { reaisParaCentavos } from './calc'
import type { CatalogItem, ItemResultado, Reducao } from './calc'

export interface LinhaErro {
  linha: number
  motivo: string
}

export interface ResultadoImportacao {
  itens: CatalogItem[]
  erros: LinhaErro[]
  totalLinhas: number
}

const CABECALHOS: Record<string, string> = {
  produto: 'produto',
  item: 'produto',
  nome: 'produto',
  descricao: 'produto',
  preco: 'preco',
  precoatual: 'preco',
  preco_atual: 'preco',
  valor: 'preco',
  custo: 'custo',
  custounitario: 'custo',
  custo_unitario: 'custo',
  ncm: 'ncmNbs',
  nbs: 'ncmNbs',
  ncmnbs: 'ncmNbs',
  ncm_nbs: 'ncmNbs',
  cclasstrib: 'cClassTrib',
  cclass_trib: 'cClassTrib',
  classtrib: 'cClassTrib',
  reducao: 'reducao',
  reducaoaliquota: 'reducao',
  is: 'isPct',
  impostoseletivo: 'isPct',
  is_pct: 'isPct',
  federais: 'federaisAntigosPct',
  federaisantigos: 'federaisAntigosPct',
  federais_antigos: 'federaisAntigosPct',
  pis_cofins_ipi: 'federaisAntigosPct',
  icmsiss: 'icmsIssPct',
  icms_iss: 'icmsIssPct',
  icms: 'icmsIssPct',
  iss: 'icmsIssPct',
}

export function normalizarCabecalho(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

function dividirLinha(linha: string, delimitador: string): string[] {
  const campos: string[] = []
  let atual = ''
  let entreAspas = false
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i]
    if (ch === '"') {
      if (entreAspas && linha[i + 1] === '"') {
        atual += '"'
        i++
      } else {
        entreAspas = !entreAspas
      }
    } else if (ch === delimitador && !entreAspas) {
      campos.push(atual)
      atual = ''
    } else {
      atual += ch
    }
  }
  campos.push(atual)
  return campos.map((c) => c.trim().replace(/^"(.*)"$/, '$1'))
}

function detectarDelimitador(cabecalho: string): string {
  const pontoVirgula = (cabecalho.match(/;/g) ?? []).length
  const virgula = (cabecalho.match(/,/g) ?? []).length
  return pontoVirgula >= virgula ? ';' : ','
}

/** "19,90" | "19.90" | "1.234,56" | "R$ 19,90" → 19.9 (number). */
export function parseNumeroBr(texto: string): number | null {
  const limpo = texto.trim().replace(/^R\$\s*/i, '').replace(/\s/g, '')
  if (limpo === '') return null
  let normalizado = limpo
  if (limpo.includes(',')) {
    normalizado = limpo.replace(/\./g, '').replace(',', '.')
  }
  const n = Number(normalizado)
  return Number.isFinite(n) ? n : null
}

export function parseReducao(texto: string): Reducao | null {
  const t = texto.trim().toLowerCase().replace(/%/g, '').replace(/\s/g, '')
  if (t === '' || t === 'nenhuma' || t === '0' || t === 'semreducao' || t === 'cheia') return 'nenhuma'
  if (t === 'zero' || t === 'aliquotazero') return 'zero'
  if (t === '60' || t === 'reducao60' || t === 'reducaode60') return 'reducao60'
  if (t === '30' || t === 'reducao30' || t === 'reducaode30') return 'reducao30'
  return null
}

let contadorId = 0
export function novoId(): string {
  contadorId += 1
  return `item-${Date.now().toString(36)}-${contadorId}`
}

export const MAX_LINHAS_CSV = 5000
/** Teto do texto CSV (arquivo ou colado): 2 MB, conferido ANTES do split. */
export const MAX_TEXTO_CSV = 2 * 1024 * 1024

export function parseCsvCatalogo(texto: string): ResultadoImportacao {
  if (texto.length > MAX_TEXTO_CSV) {
    return {
      itens: [],
      erros: [{ linha: 0, motivo: `Texto muito grande (limite de ${MAX_TEXTO_CSV / (1024 * 1024)} MB). Divida o catálogo em partes.` }],
      totalLinhas: 0,
    }
  }
  const semBom = texto.replace(/^\uFEFF/, '')
  const linhas = semBom.split(/\r\n|\r|\n/).filter((l) => l.trim() !== '')
  if (linhas.length === 0) return { itens: [], erros: [], totalLinhas: 0 }
  if (linhas.length - 1 > MAX_LINHAS_CSV) {
    return {
      itens: [],
      erros: [{ linha: 1, motivo: `Limite de ${MAX_LINHAS_CSV} linhas excedido (${linhas.length - 1} linhas).` }],
      totalLinhas: linhas.length,
    }
  }
  const delimitador = detectarDelimitador(linhas[0])
  const cabecalhos = dividirLinha(linhas[0], delimitador).map((c) => CABECALHOS[normalizarCabecalho(c)] ?? '')
  if (!cabecalhos.includes('produto') || !cabecalhos.includes('preco')) {
    return {
      itens: [],
      erros: [{ linha: 1, motivo: 'Cabeçalho sem as colunas obrigatórias "produto" e "preco". Veja o CSV de exemplo.' }],
      totalLinhas: linhas.length,
    }
  }
  const itens: CatalogItem[] = []
  const erros: LinhaErro[] = []
  for (let i = 1; i < linhas.length; i++) {
    const numeroLinha = i + 1
    const campos = dividirLinha(linhas[i], delimitador)
    const get = (campo: string): string => {
      const idx = cabecalhos.indexOf(campo)
      return idx >= 0 && idx < campos.length ? campos[idx] : ''
    }
    const produto = get('produto')
    const precoTexto = get('preco')
    if (!produto) {
      erros.push({ linha: numeroLinha, motivo: 'Produto sem nome.' })
      continue
    }
    const preco = parseNumeroBr(precoTexto)
    if (preco === null || preco < 0 || preco > 9_999_999_999) {
      erros.push({ linha: numeroLinha, motivo: `Preço inválido: "${precoTexto}". Use número, ex.: 19,90.` })
      continue
    }
    const custoTexto = get('custo')
    const custo = custoTexto === '' ? null : parseNumeroBr(custoTexto)
    if (custoTexto !== '' && (custo === null || custo < 0 || custo > 9_999_999_999)) {
      erros.push({ linha: numeroLinha, motivo: `Custo inválido: "${custoTexto}".` })
      continue
    }
    const reducaoTexto = get('reducao')
    const reducao = reducaoTexto === '' ? 'nenhuma' : parseReducao(reducaoTexto)
    if (reducao === null) {
      erros.push({ linha: numeroLinha, motivo: `Redução inválida: "${reducaoTexto}". Use zero, 60, 30 ou deixe em branco.` })
      continue
    }
    const numeroOuZero = (campo: string, rotulo: string): number | null => {
      const t = get(campo)
      if (t === '') return 0
      const n = parseNumeroBr(t)
      if (n === null || n < 0 || n > 100) {
        erros.push({ linha: numeroLinha, motivo: `${rotulo} inválido: "${t}". Use um percentual de 0 a 100.` })
        return null
      }
      return n
    }
    const isPct = numeroOuZero('isPct', 'IS')
    if (isPct === null) continue
    const federais = numeroOuZero('federaisAntigosPct', 'Tributos federais antigos')
    if (federais === null) continue
    const icmsIss = numeroOuZero('icmsIssPct', 'ICMS/ISS embutido')
    if (icmsIss === null) continue
    itens.push({
      id: novoId(),
      produto,
      precoAtualCents: reaisParaCentavos(preco),
      custoCents: custo === null ? null : reaisParaCentavos(custo),
      ncmNbs: get('ncmNbs'),
      cClassTrib: get('cClassTrib'),
      reducao,
      isPct,
      federaisAntigosPct: federais,
      icmsIssPct: icmsIss,
    })
  }
  return { itens, erros, totalLinhas: linhas.length }
}

function escaparCsv(valor: string): string {
  // Neutraliza injeção de fórmula (CSV injection, OWASP): valor que começa
  // com =, +, -, @, tab ou CR pode virar fórmula ao abrir no Excel/Sheets.
  // O apóstrofo inicial é o marcador de texto do Excel (não aparece na célula).
  const seguro = /^\s*[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor
  return /[";\n]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro
}

function brl(valorCents: number): string {
  return (valorCents / 100).toFixed(2).replace('.', ',')
}

function pct(valor: number): string {
  return valor.toFixed(2).replace('.', ',')
}

/** Exporta o resultado da reprecificação em CSV (padrão BR: `;` + vírgula decimal). */
export function exportarCsv(resultados: ItemResultado[], ano: number): string {
  const cabecalho = [
    'produto',
    'preco_atual',
    'custo',
    'ncm_nbs',
    'cclasstrib',
    'reducao',
    'is_pct',
    'federais_antigos_pct',
    'icms_iss_pct',
    'base_liquida',
    'aliquota_efetiva_nova_pct',
    'imposto_novo',
    'icms_iss_remanescente',
    `preco_novo_${ano}`,
    'variacao_preco_pct',
    'margem_atual_pct',
    'margem_se_manter_preco_pct',
    'impacto_margem_pp',
  ].join(';')
  const linhas = resultados.map((r) => {
    const it = r.item
    return [
      escaparCsv(it.produto),
      brl(it.precoAtualCents),
      it.custoCents === null ? '' : brl(it.custoCents),
      escaparCsv(it.ncmNbs),
      escaparCsv(it.cClassTrib),
      it.reducao,
      pct(it.isPct),
      pct(it.federaisAntigosPct),
      pct(it.icmsIssPct),
      brl(r.baseLiquidaCents),
      pct(r.aliquotaEfetivaNovaPct),
      brl(r.impostoNovoCents),
      brl(r.icmsIssRemanescenteCents),
      brl(r.precoNovoCents),
      r.variacaoPrecoPct === null ? '' : pct(r.variacaoPrecoPct),
      r.margemAtualPct === null ? '' : pct(r.margemAtualPct),
      r.margemSeManterPrecoPct === null ? '' : pct(r.margemSeManterPrecoPct),
      r.impactoMargemPp === null ? '' : pct(r.impactoMargemPp),
    ].join(';')
  })
  return [cabecalho, ...linhas].join('\n')
}

export const CSV_EXEMPLO = `produto;preco;custo;ncm_nbs;cclasstrib;reducao;is;federais_antigos;icms_iss
Arroz branco 5kg;24,90;14,00;1006.30.00;000001;zero;0;9,25;18
Café torrado 500g;18,50;9,80;0901.21.00;000001;zero;0;9,25;18
Consulta contábil (hora);220,00;90,00;9999.99.99;000003;30;0;9,25;5
Refrigerante lata 350ml;4,99;2,10;2202.10.00;000002;nenhuma;10;9,25;18
Camiseta básica;59,90;22,00;6109.10.00;000001;nenhuma;0;9,25;18
`
