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

export function validarAliquotas(dados: unknown): AliquotasData {
  if (typeof dados !== 'object' || dados === null) {
    throw new Error('Os dados de alíquotas precisam ser um objeto JSON.')
  }
  const d = dados as Record<string, unknown>
  if (typeof d.versao !== 'string' || !d.versao) throw new Error('Alíquotas sem versão.')
  if (typeof d.anos !== 'object' || d.anos === null) throw new Error('Alíquotas sem a tabela por ano.')
  const anos = d.anos as Record<string, unknown>
  for (const ano of ANOS) {
    const r = anos[String(ano)] as Record<string, unknown> | undefined
    if (!r) throw new Error(`Falta a alíquota do ano ${ano}.`)
    for (const campo of ['cbsPct', 'ibsPct', 'fatorIcmsIss'] as const) {
      const v = r[campo]
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100) {
        throw new Error(`Alíquota inválida em ${ano}.${campo}: ${String(v)}.`)
      }
    }
  }
  return structuredClone(d) as unknown as AliquotasData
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
