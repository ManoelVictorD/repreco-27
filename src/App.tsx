import { useEffect, useMemo, useState } from 'react'
import { MAX_ITENS_CATALOGO, mesclarItens, reprecificar, resumir, type CatalogItem } from './lib/calc'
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

/** Delta com seta + número + palavra — nunca só por cor. */
function Delta({ valor, unidade }: { valor: number | null; unidade: 'pct' | 'pp' }) {
  if (valor === null) return <span className="delta-neutro">—</span>
  const texto = unidade === 'pct' ? formatarPct(valor) : formatarPp(valor)
  if (valor > 0)
    return (
      <span className="delta-tijolo">
        ▲ {texto} <span className="text-xs font-normal">· aumento</span>
      </span>
    )
  if (valor < 0)
    return (
      <span className="delta-razao">
        ▼ {texto} <span className="text-xs font-normal">· redução</span>
      </span>
    )
  return <span className="delta-neutro">— sem variação</span>
}

export default function App() {
  const [ano, setAno] = useState<Ano>(2027)
  const [itens, setItens] = useState<CatalogItem[]>([])
  const [aliquotas, setAliquotas] = useState<AliquotasData>(() => aliquotasPadrao())
  const [carregado, setCarregado] = useState(false)
  const [erroCarga, setErroCarga] = useState('')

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
        setErroCarga('Erro ao carregar o catálogo salvo neste navegador. Mostrando o catálogo de exemplo — importe seu CSV para continuar.')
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
    <div className="min-h-screen bg-papel-fundo font-sans text-tinta">
      <header className="bg-razao-950 text-papel-fundo">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-razao-200">
            Livro-caixa · Reforma tributária · 2027–2033
          </p>
          <h1 className="filete-duplo mt-2 pb-3 font-serif text-4xl font-bold leading-tight md:text-5xl">
            repreco-27
          </h1>
          <p className="mt-4 max-w-2xl text-papel-linha">
            Reprecifique o catálogo inteiro para o novo modelo: a CBS é calculada por fora do preço, os
            tributos antigos somem e a margem muda item a item, ano a ano. Importe o CSV, escolha o ano e
            veja o preço novo com a margem preservada — tudo offline, nada sai do navegador.
          </p>
          <p className="mt-4 inline-block rounded-lg border border-tijolo-200/60 bg-tijolo-900/50 px-3 py-2 text-sm font-semibold text-tijolo-100">
            ⚠ {AVISO_CONTADOR}
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6" aria-busy={!carregado}>
        {!carregado && (
          <p className="ficha p-4 font-semibold" role="status" aria-live="polite">Carregando seu catálogo salvo neste navegador…</p>
        )}
        {erroCarga && (
          <p className="nota-erro p-4" role="alert">{erroCarga}</p>
        )}
        {carregado && itens.length === 0 && (
          <p className="ficha p-4" role="status">Nenhum item no catálogo ainda. Importe o CSV ou restaure o exemplo para reprecificar.</p>
        )}
        {/* Seletor de ano */}
        <section className="ficha no-print p-5">
          <p className="ficha-rotulo">Ficha 01 — Exercício</p>
          <h2 className="ficha-titulo mt-1">Ano da simulação</h2>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Ano da simulação">
            {ANOS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAno(a)}
                aria-pressed={ano === a}
                className={`rounded-lg px-4 py-2 font-mono text-sm font-bold tabular-nums ${
                  ano === a
                    ? 'bg-razao-900 text-white shadow-ficha'
                    : 'border border-taupe-linha bg-papel-ficha text-tinta hover:bg-papel-fundo'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-tinta-suave">{linha?.texto}</p>
        </section>

        {/* Resumo */}
        <section className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Resumo do catálogo">
          <div className="ficha p-4">
            <p className="ficha-rotulo">Itens</p>
            <p className="mt-1 font-serif text-3xl font-bold tabular-nums text-razao-900">{resumo.totalItens}</p>
          </div>
          <div className="ficha p-4">
            <p className="ficha-rotulo">Preço atual → novo</p>
            <p className="mt-1 font-serif text-lg font-bold tabular-nums text-razao-900">
              {formatarBRL(resumo.somaPrecoAtualCents)} → {formatarBRL(resumo.somaPrecoNovoCents)}
            </p>
          </div>
          <div className="ficha p-4">
            <p className="ficha-rotulo">Variação média de preço</p>
            <p className="mt-1 font-serif text-2xl font-bold tabular-nums">
              <Delta valor={resumo.variacaoMediaPct} unidade="pct" />
            </p>
          </div>
          <div className="ficha p-4">
            <p className="ficha-rotulo">Impacto médio na margem</p>
            <p className="mt-1 font-serif text-2xl font-bold tabular-nums">
              {resumo.impactoMedioMargemPp === null ? (
                <span className="delta-neutro">—</span>
              ) : resumo.impactoMedioMargemPp < 0 ? (
                <span className="delta-tijolo">
                  ▼ {formatarPp(resumo.impactoMedioMargemPp)}{' '}
                  <span className="text-xs font-normal">· queda</span>
                </span>
              ) : resumo.impactoMedioMargemPp > 0 ? (
                <span className="delta-razao">
                  ▲ {formatarPp(resumo.impactoMedioMargemPp)}{' '}
                  <span className="text-xs font-normal">· ganho</span>
                </span>
              ) : (
                <span className="delta-neutro">— sem variação</span>
              )}
            </p>
            <p className="mt-1 text-xs text-tinta-fraca">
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
            onImportar={(novos) => {
              const mescla = mesclarItens(itens, novos)
              setItens(mescla.itens)
              return mescla
            }}
          />
        </div>

        <ItemsTable
          resultados={resultados}
          ano={ano}
          onRemover={(id) => setItens((atuais) => atuais.filter((it) => it.id !== id))}
          onAdicionar={(item) => setItens((atuais) => (atuais.length >= MAX_ITENS_CATALOGO ? atuais : [...atuais, item]))}
        />

        <div className="no-print flex flex-wrap gap-2">
          <button type="button" onClick={exportar} disabled={resultados.length === 0} className="btn-razao px-5 py-2.5">
            Exportar CSV ({ano})
          </button>
          <button type="button" onClick={imprimir} disabled={resultados.length === 0} className="btn-contorno px-5 py-2.5">
            Exportar PDF (imprimir / salvar como PDF)
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Limpar todo o catálogo?')) setItens([])
            }}
            disabled={resultados.length === 0}
            className="btn-perigo-contorno px-5 py-2.5"
          >
            Limpar catálogo
          </button>
        </div>

        <p className="nota-aviso">⚠ {AVISO_CONTADOR}</p>

        <section className="ficha p-5 text-sm text-tinta-suave">
          <p className="ficha-rotulo">Método de cálculo</p>
          <h2 className="ficha-titulo mt-1">Como o cálculo funciona</h2>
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
            <code className="rounded bg-papel-fundo px-1 font-mono">docs/architecture.md</code> e no README.
          </p>
        </section>
      </main>

      <footer className="border-t border-taupe-linha bg-papel-ficha">
        <div className="mx-auto max-w-6xl px-4 py-5 text-sm text-tinta-fraca">
          <p>
            <strong className="font-serif text-razao-900">repreco-27</strong> — simulador informativo, offline-first.
            Nada do seu catálogo sai do navegador. {AVISO_CONTADOR}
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
