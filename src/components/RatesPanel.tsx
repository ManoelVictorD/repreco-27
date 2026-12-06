import { useState } from 'react'
import type { AliquotasData } from '../lib/rates'
import { ANOS, type Ano } from '../lib/rates'
import { formatarPct } from '../lib/format'

interface Props {
  dados: AliquotasData
  onChange: (dados: AliquotasData) => void
  onRestaurar: () => void
}

export default function RatesPanel({ dados, onChange, onRestaurar }: Props) {
  const [aberto, setAberto] = useState(false)

  const editar = (ano: Ano, campo: 'cbsPct' | 'ibsPct' | 'fatorIcmsIss', valor: string) => {
    const n = Number(valor.replace(',', '.'))
    if (!Number.isFinite(n) || n < 0 || n > 100) return
    const copia: AliquotasData = structuredClone(dados)
    copia.anos[String(ano)][campo] = n
    onChange(copia)
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className="flex w-full items-center justify-between px-5 py-4 text-left"
        aria-expanded={aberto}
      >
        <span>
          <span className="block text-base font-bold text-navy-900">
            Alíquotas — dados versionados (v{dados.versao}, atualizados em {dados.atualizadoEm})
          </span>
          <span className="block text-sm text-slate-500">
            CBS de referência {formatarPct(dados.cbsReferenciaPct)} · IBS 2027–2028{' '}
            {formatarPct(dados.ibs2027_2028Pct)} · IBS pleno {formatarPct(dados.ibsPlenoEstimativaPct)}{' '}
            (estimativa — não é número oficial). Toque para ver e editar ano a ano.
          </span>
        </span>
        <span className="ml-4 rounded-full bg-teal2/15 px-3 py-1 text-sm font-semibold text-teal-700">
          {aberto ? 'Ocultar' : 'Editar'}
        </span>
      </button>

      {aberto && (
        <div className="border-t border-slate-200 px-5 py-4">
          <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
            <p className="font-semibold">Atenção — leia antes de confiar nos números</p>
            <ul className="mt-1 list-disc pl-5 space-y-1">
              <li>{dados.avisos.cbsReferencia}</li>
              <li>{dados.avisos.ibsPleno}</li>
              <li>{dados.avisos.impostoSeletivo}</li>
            </ul>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="py-2 pr-2">Ano</th>
                  <th className="py-2 pr-2">CBS (%)</th>
                  <th className="py-2 pr-2">IBS (%)</th>
                  <th className="py-2 pr-2">ICMS/ISS restante (%)</th>
                  <th className="py-2">O que muda</th>
                </tr>
              </thead>
              <tbody>
                {ANOS.map((ano) => (
                  <tr key={ano} className="border-t border-slate-100">
                    <td className="py-2 pr-2 font-bold text-navy-900">{ano}</td>
                    <td className="py-2 pr-2">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={dados.anos[String(ano)].cbsPct}
                        onChange={(e) => editar(ano, 'cbsPct', e.target.value)}
                        className="w-20 rounded border border-slate-300 px-2 py-1"
                        aria-label={`CBS ${ano} em percentual`}
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={dados.anos[String(ano)].ibsPct}
                        onChange={(e) => editar(ano, 'ibsPct', e.target.value)}
                        className="w-20 rounded border border-slate-300 px-2 py-1"
                        aria-label={`IBS ${ano} em percentual`}
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="1"
                        value={dados.anos[String(ano)].fatorIcmsIss}
                        onChange={(e) => editar(ano, 'fatorIcmsIss', e.target.value)}
                        className="w-20 rounded border border-slate-300 px-2 py-1"
                        aria-label={`Fator de ICMS/ISS restante em ${ano}`}
                      />
                    </td>
                    <td className="py-2 text-slate-600">
                      {ano <= 2028
                        ? 'CBS 11,2% (ref. − 0,1 p.p.); ICMS/ISS integrais'
                        : ano === 2033
                          ? 'ICMS/ISS extintos; modelo novo integral'
                          : `ICMS/ISS em ${Math.round(dados.anos[String(ano)].fatorIcmsIss * 100)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Os valores acima são os dados de trabalho do simulador. Eles ficam salvos só no seu
            navegador e podem ser restaurados a qualquer momento. Fonte dos dados:{' '}
            {dados.fontes.slice(0, 2).join(' · ')} — lista completa no README.
          </p>
          <button
            type="button"
            onClick={onRestaurar}
            className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50"
          >
            Restaurar alíquotas-padrão
          </button>
        </div>
      )}
    </section>
  )
}
