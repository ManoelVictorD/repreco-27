import { useRef, useState } from 'react'
import { CSV_EXEMPLO, MAX_TEXTO_CSV, parseCsvCatalogo, type LinhaErro } from '../lib/csv'
import { MAX_ITENS_CATALOGO } from '../lib/calc'
import type { CatalogItem } from '../lib/calc'

interface Props {
  onImportar: (itens: CatalogItem[]) => { aceitos: number; recusadosPorTeto: number }
}

function baixar(nome: string, conteudo: string, tipo: string) {
  const blob = new Blob([conteudo], { type: tipo })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  URL.revokeObjectURL(url)
}

export default function ImportPanel({ onImportar }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [erros, setErros] = useState<LinhaErro[]>([])
  const [importados, setImportados] = useState(0)
  const [textoColado, setTextoColado] = useState('')

  const processar = (texto: string) => {
    const r = parseCsvCatalogo(texto)
    const erros = [...r.erros]
    let aceitos = 0
    if (r.itens.length > 0) {
      const mescla = onImportar(r.itens)
      aceitos = mescla.aceitos
      if (mescla.recusadosPorTeto > 0) {
        erros.push({
          linha: 0,
          motivo: `Catálogo no teto de ${MAX_ITENS_CATALOGO} itens: ${mescla.recusadosPorTeto} ${mescla.recusadosPorTeto === 1 ? 'item ficou' : 'itens ficaram'} de fora. Limpe o catálogo ou remova itens para importar mais.`,
        })
      }
    }
    setErros(erros)
    setImportados(aceitos)
  }

  const lerArquivo = (arquivo: File) => {
    if (arquivo.size > 2 * 1024 * 1024) {
      setErros([{ linha: 0, motivo: 'Arquivo muito grande (limite de 2 MB).' }])
      setImportados(0)
      return
    }
    const leitor = new FileReader()
    leitor.onload = () => processar(String(leitor.result ?? ''))
    leitor.onerror = () => setErros([{ linha: 0, motivo: 'Não foi possível ler o arquivo.' }])
    leitor.readAsText(arquivo, 'utf-8')
  }

  return (
    <section className="ficha p-5">
      <p className="ficha-rotulo">Ficha 03 — Entrada de dados</p>
      <h2 className="ficha-titulo mt-1">Importar catálogo (CSV)</h2>
      <p className="mt-1 text-sm text-tinta-suave">
        Colunas:{' '}
        <code className="rounded bg-papel-fundo px-1 font-mono">
          produto; preco; custo; ncm_nbs; cclasstrib; reducao; is; federais_antigos; icms_iss
        </code>
        . A redução aceita <strong>zero</strong>, <strong>60</strong>, <strong>30</strong> ou vazio (sem redução).
        O arquivo nunca sai do navegador.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => inputRef.current?.click()} className="btn-razao">
          Escolher arquivo CSV
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) lerArquivo(f)
            e.target.value = ''
          }}
        />
        <button type="button" onClick={() => baixar('exemplo-catalogo.csv', CSV_EXEMPLO, 'text/csv;charset=utf-8')} className="btn-contorno">
          Baixar CSV de exemplo
        </button>
        <button
          type="button"
          onClick={() => processar(CSV_EXEMPLO)}
          className="rounded-lg border border-razao-700 px-4 py-2 text-sm font-semibold text-razao-700 hover:bg-razao-50"
        >
          Carregar exemplo (5 itens)
        </button>
      </div>

      <label className="mt-4 block text-sm font-semibold text-tinta-suave" htmlFor="colar-csv">
        Ou cole o CSV aqui
      </label>
      <textarea
        id="colar-csv"
        rows={4}
        maxLength={MAX_TEXTO_CSV}
        value={textoColado}
        onChange={(e) => setTextoColado(e.target.value)}
        placeholder={'produto;preco;custo\nArroz branco 5kg;24,90;14,00'}
        className="campo mt-1 font-mono"
      />
      <button type="button" disabled={textoColado.trim() === ''} onClick={() => processar(textoColado)} className="btn-razao mt-2">
        Importar texto colado
      </button>

      {importados > 0 && (
        <p className="nota-positiva mt-3" role="status">
          ✓ {importados} {importados === 1 ? 'item importado' : 'itens importados'}.
        </p>
      )}
      {erros.length > 0 && (
        <div className="nota-erro mt-3" role="alert">
          <p className="font-semibold">Algumas linhas não puderam ser importadas:</p>
          <ul className="mt-1 list-disc pl-5">
            {erros.map((e, i) => (
              <li key={i}>
                Linha {e.linha}: {e.motivo}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
