import { useState } from 'react'
import { REDUCOES, type CatalogItem, type ItemResultado, type Reducao } from '../lib/calc'
import { formatarBRL, formatarPct, formatarPp } from '../lib/format'
import { novoId, parseNumeroBr } from '../lib/csv'
import { reaisParaCentavos } from '../lib/calc'

interface Props {
  resultados: ItemResultado[]
  ano: number
  onRemover: (id: string) => void
  onAdicionar: (item: CatalogItem) => void
}

const INPUT_CLS = 'w-full rounded border border-slate-300 px-2 py-1 text-sm'

export default function ItemsTable({ resultados, ano, onRemover, onAdicionar }: Props) {
  const [produto, setProduto] = useState('')
  const [preco, setPreco] = useState('')
  const [custo, setCusto] = useState('')
  const [ncmNbs, setNcmNbs] = useState('')
  const [cClassTrib, setCClassTrib] = useState('')
  const [reducao, setReducao] = useState<Reducao>('nenhuma')
  const [isPct, setIsPct] = useState('')
  const [federais, setFederais] = useState('9,25')
  const [icmsIss, setIcmsIss] = useState('18')
  const [erroForm, setErroForm] = useState('')

  const adicionar = () => {
    const precoN = parseNumeroBr(preco)
    if (!produto.trim()) return setErroForm('Informe o nome do produto.')
    if (precoN === null || precoN < 0) return setErroForm('Informe um preço válido, ex.: 19,90.')
    const custoN = custo.trim() === '' ? null : parseNumeroBr(custo)
    if (custo.trim() !== '' && (custoN === null || custoN < 0)) return setErroForm('Custo inválido.')
    const isN = isPct.trim() === '' ? 0 : parseNumeroBr(isPct)
    const fedN = federais.trim() === '' ? 0 : parseNumeroBr(federais)
    const icmsN = icmsIss.trim() === '' ? 0 : parseNumeroBr(icmsIss)
    if (isN === null || fedN === null || icmsN === null) return setErroForm('Percentuais inválidos.')
    setErroForm('')
    onAdicionar({
      id: novoId(),
      produto: produto.trim(),
      precoAtualCents: reaisParaCentavos(precoN),
      custoCents: custoN === null ? null : reaisParaCentavos(custoN),
      ncmNbs: ncmNbs.trim(),
      cClassTrib: cClassTrib.trim(),
      reducao,
      isPct: isN,
      federaisAntigosPct: fedN,
      icmsIssPct: icmsN,
    })
    setProduto('')
    setPreco('')
    setCusto('')
    setNcmNbs('')
    setCClassTrib('')
    setIsPct('')
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="px-5 pt-5">
        <h2 className="text-base font-bold text-navy-900">
          Catálogo reprecificado — {ano} ({resultados.length} {resultados.length === 1 ? 'item' : 'itens'})
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          O <strong>preço novo</strong> preserva a margem em R$ de hoje. O{' '}
          <strong>impacto de margem</strong> mostra o que acontece com a margem se o preço for mantido.
        </p>
      </div>

      {resultados.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-slate-500">
          Nenhum item ainda. Importe um CSV ou adicione um item abaixo.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-left text-slate-500">
                <th className="px-4 py-2">Produto</th>
                <th className="px-2 py-2">Preço atual</th>
                <th className="px-2 py-2">Base líquida</th>
                <th className="px-2 py-2">Imposto novo</th>
                <th className="px-2 py-2">Preço novo {ano}</th>
                <th className="px-2 py-2">Variação</th>
                <th className="px-2 py-2">Margem hoje</th>
                <th className="px-2 py-2">Margem se manter o preço</th>
                <th className="px-2 py-2">Impacto</th>
                <th className="px-2 py-2" aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {resultados.map((r) => (
                <tr key={r.item.id} className="border-b border-slate-100">
                  <td className="px-4 py-2">
                    <span className="block font-semibold text-navy-900">{r.item.produto}</span>
                    <span className="block text-xs text-slate-500">
                      {REDUCOES[r.item.reducao].rotulo}
                      {r.item.ncmNbs ? ` · NCM/NBS ${r.item.ncmNbs}` : ''}
                      {r.item.cClassTrib ? ` · cClassTrib ${r.item.cClassTrib}` : ''}
                      {r.item.isPct > 0 ? ` · IS ${formatarPct(r.item.isPct)}` : ''}
                    </span>
                  </td>
                  <td className="px-2 py-2">{formatarBRL(r.item.precoAtualCents)}</td>
                  <td className="px-2 py-2">{formatarBRL(r.baseLiquidaCents)}</td>
                  <td className="px-2 py-2">
                    {formatarBRL(r.impostoNovoCents + r.icmsIssRemanescenteCents)}
                    <span className="block text-xs text-slate-500">
                      alíquota efetiva {formatarPct(r.aliquotaEfetivaNovaPct)}
                    </span>
                  </td>
                  <td className="px-2 py-2 font-bold text-navy-900">{formatarBRL(r.precoNovoCents)}</td>
                  <td className="px-2 py-2">
                    {r.variacaoPrecoPct === null
                      ? '—'
                      : `${r.variacaoPrecoPct > 0 ? '+' : ''}${formatarPct(r.variacaoPrecoPct)}`}
                  </td>
                  <td className="px-2 py-2">{r.margemAtualPct === null ? '—' : formatarPct(r.margemAtualPct)}</td>
                  <td className="px-2 py-2">
                    {r.margemSeManterPrecoPct === null ? '—' : formatarPct(r.margemSeManterPrecoPct)}
                  </td>
                  <td className="px-2 py-2">
                    {r.impactoMargemPp === null ? (
                      '—'
                    ) : (
                      <span
                        className={
                          r.impactoMargemPp < 0
                            ? 'font-semibold text-red-700'
                            : r.impactoMargemPp > 0
                              ? 'font-semibold text-teal-700'
                              : 'text-slate-600'
                        }
                      >
                        {formatarPp(r.impactoMargemPp)}
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-2">
                    <button
                      type="button"
                      onClick={() => onRemover(r.item.id)}
                      className="no-print rounded border border-red-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                      aria-label={`Remover ${r.item.produto}`}
                    >
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="no-print border-t border-slate-200 px-5 py-4">
        <h3 className="text-sm font-bold text-navy-900">Adicionar item manualmente</h3>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <label className="col-span-2 block text-xs font-semibold text-slate-600">
            Produto *
            <input value={produto} onChange={(e) => setProduto(e.target.value)} className={INPUT_CLS} placeholder="Arroz branco 5kg" />
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            Preço atual (R$) *
            <input value={preco} onChange={(e) => setPreco(e.target.value)} className={INPUT_CLS} placeholder="24,90" inputMode="decimal" />
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            Custo (R$, opcional)
            <input value={custo} onChange={(e) => setCusto(e.target.value)} className={INPUT_CLS} placeholder="14,00" inputMode="decimal" />
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            NCM/NBS
            <input value={ncmNbs} onChange={(e) => setNcmNbs(e.target.value)} className={INPUT_CLS} placeholder="1006.30.00" />
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            cClassTrib
            <input value={cClassTrib} onChange={(e) => setCClassTrib(e.target.value)} className={INPUT_CLS} placeholder="000001" />
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            Redução
            <select value={reducao} onChange={(e) => setReducao(e.target.value as Reducao)} className={INPUT_CLS}>
              <option value="nenhuma">Sem redução</option>
              <option value="reducao30">Redução de 30%</option>
              <option value="reducao60">Redução de 60%</option>
              <option value="zero">Alíquota zero</option>
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            IS (%) — 0 se não aplicável
            <input value={isPct} onChange={(e) => setIsPct(e.target.value)} className={INPUT_CLS} placeholder="0" inputMode="decimal" />
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            Federais antigos embutidos (%)
            <input value={federais} onChange={(e) => setFederais(e.target.value)} className={INPUT_CLS} placeholder="9,25" inputMode="decimal" />
          </label>
          <label className="block text-xs font-semibold text-slate-600">
            ICMS/ISS embutido (%)
            <input value={icmsIss} onChange={(e) => setIcmsIss(e.target.value)} className={INPUT_CLS} placeholder="18" inputMode="decimal" />
          </label>
        </div>
        {erroForm && (
          <p className="mt-2 text-sm text-red-700" role="alert">
            {erroForm}
          </p>
        )}
        <button
          type="button"
          onClick={adicionar}
          className="mt-3 rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
        >
          Adicionar item
        </button>
      </div>
    </section>
  )
}
