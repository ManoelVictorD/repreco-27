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

const INPUT_CLS = 'campo'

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
    <section className="ficha">
      <div className="px-5 pt-5">
        <p className="ficha-rotulo">Ficha 04 — Livro-caixa</p>
        <h2 className="ficha-titulo mt-1">
          Catálogo reprecificado — {ano} ({resultados.length} {resultados.length === 1 ? 'item' : 'itens'})
        </h2>
        <p className="mt-1 text-sm text-tinta-suave">
          O <strong>preço novo</strong> preserva a margem em R$ de hoje. O{' '}
          <strong>impacto de margem</strong> mostra o que acontece com a margem se o preço for mantido.
          Valores em R$, alinhados à direita, como no livro-caixa.
        </p>
      </div>

      {resultados.length === 0 ? (
        <p className="px-5 py-8 text-center font-serif text-sm italic text-tinta-fraca">
          Nenhum item ainda. Importe um CSV ou adicione um item abaixo.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="livro-tabela w-full min-w-[860px] text-sm">
            <thead>
              <tr>
                <th>Produto</th>
                <th className="text-right">Preço atual</th>
                <th className="text-right">Base líquida</th>
                <th className="text-right">Imposto novo</th>
                <th className="text-right">Preço novo {ano}</th>
                <th className="text-right">Variação</th>
                <th className="text-right">Margem hoje</th>
                <th className="text-right">Margem se manter o preço</th>
                <th className="text-right">Impacto</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {resultados.map((r) => (
                <tr key={r.item.id}>
                  <td className="px-3 py-2">
                    <span className="block font-semibold text-tinta">{r.item.produto}</span>
                    <span className="block text-xs text-tinta-fraca">
                      {REDUCOES[r.item.reducao].rotulo}
                      {r.item.ncmNbs ? ` · NCM/NBS ${r.item.ncmNbs}` : ''}
                      {r.item.cClassTrib ? ` · cClassTrib ${r.item.cClassTrib}` : ''}
                      {r.item.isPct > 0 ? ` · IS ${formatarPct(r.item.isPct)}` : ''}
                    </span>
                  </td>
                  <td className="livro-num px-3 py-2">{formatarBRL(r.item.precoAtualCents)}</td>
                  <td className="livro-num px-3 py-2">{formatarBRL(r.baseLiquidaCents)}</td>
                  <td className="livro-num px-3 py-2">
                    {formatarBRL(r.impostoNovoCents + r.icmsIssRemanescenteCents)}
                    <span className="block text-xs text-tinta-fraca">
                      alíquota efetiva {formatarPct(r.aliquotaEfetivaNovaPct)}
                    </span>
                  </td>
                  <td className="livro-num px-3 py-2 font-serif text-base font-bold text-razao-900">
                    {formatarBRL(r.precoNovoCents)}
                  </td>
                  <td className="livro-num px-3 py-2">
                    {r.variacaoPrecoPct === null ? (
                      <span className="delta-neutro">—</span>
                    ) : r.variacaoPrecoPct > 0 ? (
                      <span className="delta-tijolo">▲ +{formatarPct(r.variacaoPrecoPct)}</span>
                    ) : r.variacaoPrecoPct < 0 ? (
                      <span className="delta-razao">▼ {formatarPct(r.variacaoPrecoPct)}</span>
                    ) : (
                      <span className="delta-neutro">— sem variação</span>
                    )}
                  </td>
                  <td className="livro-num px-3 py-2">{r.margemAtualPct === null ? '—' : formatarPct(r.margemAtualPct)}</td>
                  <td className="livro-num px-3 py-2">
                    {r.margemSeManterPrecoPct === null ? '—' : formatarPct(r.margemSeManterPrecoPct)}
                  </td>
                  <td className="livro-num px-3 py-2">
                    {r.impactoMargemPp === null ? (
                      <span className="delta-neutro">—</span>
                    ) : r.impactoMargemPp < 0 ? (
                      <span className="delta-tijolo">
                        ▼ {formatarPp(r.impactoMargemPp)} <span className="text-xs font-normal">· queda</span>
                      </span>
                    ) : r.impactoMargemPp > 0 ? (
                      <span className="delta-razao">
                        ▲ +{formatarPp(r.impactoMargemPp)} <span className="text-xs font-normal">· ganho</span>
                      </span>
                    ) : (
                      <span className="delta-neutro">— sem variação</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => onRemover(r.item.id)}
                      className="btn-perigo-contorno no-print px-2 py-1 text-xs"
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

      <div className="no-print border-t border-papel-linha px-5 py-4">
        <h3 className="font-serif text-sm font-bold text-razao-900">Adicionar item manualmente</h3>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <label className="col-span-2 block text-xs font-semibold text-tinta-suave">
            Produto *
            <input value={produto} onChange={(e) => setProduto(e.target.value)} className={INPUT_CLS} placeholder="Arroz branco 5kg" />
          </label>
          <label className="block text-xs font-semibold text-tinta-suave">
            Preço atual (R$) *
            <input value={preco} onChange={(e) => setPreco(e.target.value)} className={INPUT_CLS} placeholder="24,90" inputMode="decimal" />
          </label>
          <label className="block text-xs font-semibold text-tinta-suave">
            Custo (R$, opcional)
            <input value={custo} onChange={(e) => setCusto(e.target.value)} className={INPUT_CLS} placeholder="14,00" inputMode="decimal" />
          </label>
          <label className="block text-xs font-semibold text-tinta-suave">
            NCM/NBS
            <input value={ncmNbs} onChange={(e) => setNcmNbs(e.target.value)} className={INPUT_CLS} placeholder="1006.30.00" />
          </label>
          <label className="block text-xs font-semibold text-tinta-suave">
            cClassTrib
            <input value={cClassTrib} onChange={(e) => setCClassTrib(e.target.value)} className={INPUT_CLS} placeholder="000001" />
          </label>
          <label className="block text-xs font-semibold text-tinta-suave">
            Redução
            <select value={reducao} onChange={(e) => setReducao(e.target.value as Reducao)} className={INPUT_CLS}>
              <option value="nenhuma">Sem redução</option>
              <option value="reducao30">Redução de 30%</option>
              <option value="reducao60">Redução de 60%</option>
              <option value="zero">Alíquota zero</option>
            </select>
          </label>
          <label className="block text-xs font-semibold text-tinta-suave">
            IS (%) — 0 se não aplicável
            <input value={isPct} onChange={(e) => setIsPct(e.target.value)} className={INPUT_CLS} placeholder="0" inputMode="decimal" />
          </label>
          <label className="block text-xs font-semibold text-tinta-suave">
            Federais antigos embutidos (%)
            <input value={federais} onChange={(e) => setFederais(e.target.value)} className={INPUT_CLS} placeholder="9,25" inputMode="decimal" />
          </label>
          <label className="block text-xs font-semibold text-tinta-suave">
            ICMS/ISS embutido (%)
            <input value={icmsIss} onChange={(e) => setIcmsIss(e.target.value)} className={INPUT_CLS} placeholder="18" inputMode="decimal" />
          </label>
        </div>
        {erroForm && (
          <p className="mt-2 text-sm font-semibold text-tijolo-700" role="alert">
            {erroForm}
          </p>
        )}
        <button type="button" onClick={adicionar} className="btn-razao mt-3">
          Adicionar item
        </button>
      </div>
    </section>
  )
}
