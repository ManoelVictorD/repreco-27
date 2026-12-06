import { useEffect, useMemo, useState } from 'react'
import { reprecificar, resumir, type CatalogItem } from './lib/calc'
import { aliquotasPadrao, linhaDoTempo, ratesDoAno, validarAliquotas, ANOS, type AliquotasData, type Ano } from './lib/rates'
import { CSV_EXEMPLO, exportarCsv, parseCsvCatalogo } from './lib/csv'
import { formatarBRL, formatarPct, formatarPp } from './lib/format'
import {
  carregarAliquotasEditadas,
  carregarItens,
  limparAliquotasEditadas,
  salvarAliquotasEditadas,
  salvarItens,
} from './lib/db'
import RatesPanel from './components/RatesPanel'
import ImportPanel from './components/ImportPanel'
import ItemsTable from './components/ItemsTable'

const AVISO_CONTADOR =
  'Simulador informativo — não é consultoria tributária. Confirme com o seu contador antes de mudar qualquer preço.'

function baixar(nome: string, conteudo: string, tipo: string) {
  const blob = new Blob([conteudo], { type: tipo })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  URL.revokeObjectURL(url)
}

export default function App() {
  const [ano, setAno] = useState<Ano>(2027)
  const [itens, setItens] = useState<CatalogItem[]>([])
  const [aliquotas, setAliquotas] = useState<AliquotasData>(() => aliquotasPadrao())
  const [carregado, setCarregado] = useState(false)

  useEffect(() => {
    let ativo = true
    ;(async () => {
      try {
        const [salvos, editadas] = await Promise.all([carregarItens(), carregarAliquotasEditadas()])
        if (!ativo) return
        if (salvos.length > 0) setItens(salvos)
        else setItens(parseCsvCatalogo(CSV_EXEMPLO).itens)
        if (editadas) {
          try {
            setAliquotas(validarAliquotas(editadas))
          } catch {
            // Dados editados corrompidos: volta ao padrão sem quebrar o app.
            await limparAliquotasEditadas()
          }
        }
      } catch {
        setItens(parseCsvCatalogo(CSV_EXEMPLO).itens)
      } finally {
        if (ativo) setCarregado(true)
      }
    })()
    return () => {
      ativo = false
    }
  }, [])

  useEffect(() => {
    if (!carregado) return
    void salvarItens(itens)
  }, [itens, carregado])

  const resultados = useMemo(() => {
    const rates = ratesDoAno(aliquotas, ano)
    return itens.map((it) => reprecificar(it, rates))
  }, [itens, ano, aliquotas])

  const resumo = useMemo(() => resumir(resultados), [resultados])
  const linha = linhaDoTempo().find((l) => l.ano === ano)

  const mudarAliquotas = (dados: AliquotasData) => {
    try {
      const validos = validarAliquotas(dados)
      setAliquotas(validos)
      void salvarAliquotasEditadas(validos)
    } catch {
      // Entrada inválida é ignorada na digitação; o último valor válido fica.
    }
  }

  const restaurarAliquotas = () => {
    const padrao = aliquotasPadrao()
    setAliquotas(padrao)
    void limparAliquotasEditadas()
  }

  const exportar = () => {
    baixar(`repreco-27-${ano}.csv`, exportarCsv(resultados, ano), 'text/csv;charset=utf-8')
  }

  const imprimir = () => window.print()

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-navy-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <p className="text-xs font-bold uppercase tracking-widest text-teal2">Reforma tributária · 2027–2033</p>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight md:text-4xl">repreco-27</h1>
          <p className="mt-2 max-w-2xl text-slate-300">
            Reprecifique o catálogo inteiro para o novo modelo: a CBS é calculada por fora do preço, os
            tributos antigos somem e a margem muda item a item, ano a ano. Importe o CSV, escolha o ano e
            veja o preço novo com a margem preservada — tudo offline, nada sai do navegador.
          </p>
          <p className="mt-4 inline-block rounded-lg border border-amber2/60 bg-amber2/10 px-3 py-2 text-sm font-semibold text-amber2">
            ⚠ {AVISO_CONTADOR}
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        {/* Seletor de ano */}
        <section className="no-print rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-navy-900">Ano da simulação</h2>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Ano da simulação">
            {ANOS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAno(a)}
                aria-pressed={ano === a}
                className={`rounded-lg px-4 py-2 text-sm font-bold ${
                  ano === a ? 'bg-teal2 text-navy-900' : 'border border-slate-300 text-navy-900 hover:bg-slate-50'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-slate-600">{linha?.texto}</p>
        </section>

        {/* Resumo */}
        <section className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Resumo do catálogo">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-500">Itens</p>
            <p className="mt-1 text-2xl font-extrabold text-navy-900">{resumo.totalItens}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-500">Preço atual → novo</p>
            <p className="mt-1 text-lg font-extrabold text-navy-900">
              {formatarBRL(resumo.somaPrecoAtualCents)} → {formatarBRL(resumo.somaPrecoNovoCents)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-500">Variação média de preço</p>
            <p className="mt-1 text-2xl font-extrabold text-navy-900">
              {resumo.variacaoMediaPct === null ? '—' : formatarPct(resumo.variacaoMediaPct)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-500">Impacto médio na margem</p>
            <p className={`mt-1 text-2xl font-extrabold ${(resumo.impactoMedioMargemPp ?? 0) < 0 ? 'text-red-700' : 'text-navy-900'}`}>
              {resumo.impactoMedioMargemPp === null ? '—' : formatarPp(resumo.impactoMedioMargemPp)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {resumo.itensComQuedaDeMargem} {resumo.itensComQuedaDeMargem === 1 ? 'item perde' : 'itens perdem'} margem
              se o preço for mantido.
            </p>
          </div>
        </section>

        <div className="no-print">
          <RatesPanel dados={aliquotas} onChange={mudarAliquotas} onRestaurar={restaurarAliquotas} />
        </div>

        <div className="no-print">
          <ImportPanel
            onImportar={(novos) => setItens((atuais) => [...atuais, ...novos.filter((n) => !atuais.some((a) => a.id === n.id))])}
          />
        </div>

        <ItemsTable
          resultados={resultados}
          ano={ano}
          onRemover={(id) => setItens((atuais) => atuais.filter((it) => it.id !== id))}
          onAdicionar={(item) => setItens((atuais) => [...atuais, item])}
        />

        <div className="no-print flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportar}
            disabled={resultados.length === 0}
            className="rounded-lg bg-teal2 px-5 py-2.5 text-sm font-bold text-navy-900 hover:brightness-95 disabled:opacity-40"
          >
            Exportar CSV ({ano})
          </button>
          <button
            type="button"
            onClick={imprimir}
            disabled={resultados.length === 0}
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-40"
          >
            Exportar PDF (imprimir / salvar como PDF)
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Limpar todo o catálogo?')) setItens([])
            }}
            disabled={resultados.length === 0}
            className="rounded-lg border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40"
          >
            Limpar catálogo
          </button>
        </div>

        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
          ⚠ {AVISO_CONTADOR}
        </p>

        <section className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-sm">
          <h2 className="text-base font-bold text-navy-900">Como o cálculo funciona</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>
              <strong>Base líquida:</strong> o preço atual sem os tributos antigos embutidos (PIS/Cofins/IPI e
              ICMS/ISS informados por item).
            </li>
            <li>
              <strong>Imposto novo:</strong> (CBS + IBS) com a redução do item (zero, 60% ou 30%) mais o Imposto
              Seletivo quando aplicável — calculado por fora, sobre a base.
            </li>
            <li>
              <strong>ICMS/ISS remanescente:</strong> a parcela de ICMS/ISS embutida encolhe ano a ano (100% em
              2027–2028, 90% em 2029, …, 0% em 2033).
            </li>
            <li>
              <strong>Preço novo:</strong> base líquida + imposto novo + ICMS/ISS remanescente. A margem em R$
              (base − custo) fica exatamente igual à de hoje.
            </li>
          </ol>
          <p className="mt-2">
            Simplificações da v1 (valide com o contador): o ICMS/ISS remanescente é aproximado como acréscimo
            sobre a base; o cálculo exato “por dentro” depende do regime. A alíquota plena do IBS (2029 em
            diante) é uma <strong>estimativa</strong>, não número oficial. O Imposto Seletivo depende da MP
            1.399/2026 virar lei. Detalhes e fontes em{' '}
            <code className="rounded bg-slate-100 px-1">docs/architecture.md</code> e no README.
          </p>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-5 text-sm text-slate-500">
          <p>
            <strong className="text-navy-900">repreco-27</strong> — simulador informativo, offline-first. Nada do
            seu catálogo sai do navegador. {AVISO_CONTADOR}
          </p>
          <p className="mt-1">
            Dados de alíquotas v{aliquotas.versao} ({aliquotas.atualizadoEm}) · Código aberto (MIT) · Feito por Manoel
            Victor Duarte.
          </p>
        </div>
      </footer>
    </div>
  )
}
