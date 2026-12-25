/**
 * Alíquotas como dados versionados — nunca fixas no código.
 * O arquivo-fonte é src/data/aliquotas.json (versão + fontes + data).
 * A UI permite editar os valores; as edições ficam salvas no navegador
 * (IndexedDB) e podem ser exportadas/importadas como JSON.
 */
import aliquotasJson from '../data/aliquotas.json'
import type { AnoRates, Reducao } from './calc'

export const ANOS = [2027, 2028, 2029, 2030, 2031, 2032, 2033] as const
export type Ano = (typeof ANOS)[number]

export interface AliquotasData {
  versao: string
  atualizadoEm: string
  cbsReferenciaPct: number
  cbsDesconto2027_2028Pp: number
  ibs2027_2028Pct: number
  ibsPlenoEstimativaPct: number
  fontes: string[]
  avisos: Record<string, string>
  impostoSeletivo: { inicio: string; status: string; nota: string }
  reducoes: Record<Reducao, { fator: number; rotulo: string }>
  anos: Record<string, AnoRates>
}

export function aliquotasPadrao(): AliquotasData {
  return structuredClone(aliquotasJson) as unknown as AliquotasData
}

const REDUCAO_CHAVES: Reducao[] = ['zero', 'reducao60', 'reducao30', 'nenhuma']
const AVISO_CHAVES = ['cbsReferencia', 'ibsPleno', 'impostoSeletivo'] as const

function objeto(valor: unknown, campo: string): Record<string, unknown> {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    throw new Error(`Alíquotas sem ${campo} válido.`)
  }
  return valor as Record<string, unknown>
}

function texto(valor: unknown, campo: string, max: number): string {
  if (typeof valor !== 'string' || !valor.trim() || valor.length > max) {
    throw new Error(`Alíquotas com ${campo} inválido.`)
  }
  return valor
}

function pct(valor: unknown, campo: string): number {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0 || valor > 100) {
    throw new Error(`Alíquota inválida em ${campo}: ${String(valor)}.`)
  }
  return valor
}

function fator(valor: unknown, campo: string): number {
  // Fator é fração (0–1), nunca percentual: 90 aqui seria 9000% do ICMS/ISS.
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0 || valor > 1) {
    throw new Error(`Alíquota inválida em ${campo}: fator fora de 0 a 1 (${String(valor)}).`)
  }
  return valor
}

/**
 * Valida o objeto INTEIRO (auditoria 14/12/2026): a UI usa avisos, fontes,
 * referências e reduções sem guarda — dado editado/corrompido no IndexedDB
 * que passasse só em versao/anos derrubava o render. Devolve objeto
 * reconstruído e saneado, sem campos extras (nem __proto__).
 */
export function validarAliquotas(dados: unknown): AliquotasData {
  const d = objeto(dados, 'objeto JSON')
  const versao = texto(d.versao, 'versão', 64)
  const anosBrutos = objeto(d.anos, 'a tabela por ano')
  const anos: Record<string, AnoRates> = {}
  for (const ano of ANOS) {
    const bruto = anosBrutos[String(ano)]
    if (bruto === undefined) throw new Error(`Falta a alíquota do ano ${ano}.`)
    const r = objeto(bruto, `a alíquota do ano ${ano}`)
    anos[String(ano)] = {
      cbsPct: pct(r.cbsPct, `${ano}.cbsPct`),
      ibsPct: pct(r.ibsPct, `${ano}.ibsPct`),
      fatorIcmsIss: fator(r.fatorIcmsIss, `${ano}.fatorIcmsIss`),
    }
  }
  if (!Array.isArray(d.fontes) || d.fontes.length > 50) {
    throw new Error('Alíquotas com fontes inválidas.')
  }
  const fontes = d.fontes.map((f, i) => texto(f, `fontes[${i}]`, 2000))
  const avisosBrutos = objeto(d.avisos, 'avisos')
  const avisos: Record<string, string> = {}
  for (const chave of AVISO_CHAVES) {
    avisos[chave] = texto(avisosBrutos[chave], `avisos.${chave}`, 4000)
  }
  if (avisosBrutos.mei !== undefined) avisos.mei = texto(avisosBrutos.mei, 'avisos.mei', 4000)
  const seletivo = objeto(d.impostoSeletivo, 'impostoSeletivo')
  const reducoesBrutas = objeto(d.reducoes, 'reducoes')
  const reducoes = {} as AliquotasData['reducoes']
  for (const chave of REDUCAO_CHAVES) {
    const r = objeto(reducoesBrutas[chave], `reducoes.${chave}`)
    reducoes[chave] = {
      fator: fator(r.fator, `reducoes.${chave}.fator`),
      rotulo: texto(r.rotulo, `reducoes.${chave}.rotulo`, 200),
    }
  }
  return {
    versao,
    atualizadoEm: texto(d.atualizadoEm, 'atualizadoEm', 64),
    cbsReferenciaPct: pct(d.cbsReferenciaPct, 'cbsReferenciaPct'),
    cbsDesconto2027_2028Pp: pct(d.cbsDesconto2027_2028Pp, 'cbsDesconto2027_2028Pp'),
    ibs2027_2028Pct: pct(d.ibs2027_2028Pct, 'ibs2027_2028Pct'),
    ibsPlenoEstimativaPct: pct(d.ibsPlenoEstimativaPct, 'ibsPlenoEstimativaPct'),
    fontes,
    avisos,
    impostoSeletivo: {
      inicio: texto(seletivo.inicio, 'impostoSeletivo.inicio', 64),
      status: texto(seletivo.status, 'impostoSeletivo.status', 500),
      nota: texto(seletivo.nota, 'impostoSeletivo.nota', 4000),
    },
    reducoes,
    anos,
  }
}

export function ratesDoAno(dados: AliquotasData, ano: Ano): AnoRates {
  const r = dados.anos[String(ano)]
  if (!r) throw new Error(`Sem alíquotas para o ano ${ano}.`)
  return { ...r }
}

/** Linha do tempo da transição, para exibição na UI. */
export function linhaDoTempo(): { ano: Ano; texto: string }[] {
  return [
    { ano: 2027, texto: 'CBS passa a ser cobrada (11,2%); PIS/Cofins extintos; IPI zerado; IBS 0,1%; ICMS e ISS integrais.' },
    { ano: 2028, texto: 'CBS 11,2%; IBS 0,1%; ICMS e ISS integrais.' },
    { ano: 2029, texto: 'ICMS e ISS caem para 90%; IBS assume 10% (estimativa).' },
    { ano: 2030, texto: 'ICMS e ISS em 80%; IBS 20% (estimativa).' },
    { ano: 2031, texto: 'ICMS e ISS em 70%; IBS 30% (estimativa).' },
    { ano: 2032, texto: 'ICMS e ISS em 60%; IBS 40% (estimativa).' },
    { ano: 2033, texto: 'ICMS e ISS extintos; novo modelo em vigor integral.' },
  ]
}
