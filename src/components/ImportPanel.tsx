import { useRef, useState } from 'react'
import { CSV_EXEMPLO, parseCsvCatalogo, type LinhaErro } from '../lib/csv'
import type { CatalogItem } from '../lib/calc'

interface Props {
  onImportar: (itens: CatalogItem[]) => void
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
    setErros(r.erros)
    setImportados(r.itens.length)
    if (r.itens.length > 0) onImportar(r.itens)
  }

  const lerArquivo = (arquivo: File) => {
    const leitor = new FileReader()
    leitor.onload = () => processar(String(leitor.result ?? ''))
    leitor.onerror = () => setErros([{ linha: 0, motivo: 'Não foi possível ler o arquivo.' }])
    leitor.readAsText(arquivo, 'utf-8')
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold text-navy-900">Importar catálogo (CSV)</h2>
      <p className="mt-1 text-sm text-slate-600">
        Colunas: <code className="rounded bg-slate-100 px-1">produto; preco; custo; ncm_nbs; cclasstrib; reducao; is; federais_antigos; icms_iss</code>.
        A redução aceita <strong>zero</strong>, <strong>60</strong>, <strong>30</strong> ou vazio (sem redução).
        O arquivo nunca sai do navegador.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
        >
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
        <button
          type="button"
          onClick={() => baixar('exemplo-catalogo.csv', CSV_EXEMPLO, 'text/csv;charset=utf-8')}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50"
        >
          Baixar CSV de exemplo
        </button>
        <button
          type="button"
          onClick={() => processar(CSV_EXEMPLO)}
          className="rounded-lg border border-teal-600 px-4 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50"
        >
          Carregar exemplo (5 itens)
        </button>
      </div>

      <label className="mt-4 block text-sm font-semibold text-slate-700" htmlFor="colar-csv">
        Ou cole o CSV aqui
      </label>
      <textarea
        id="colar-csv"
        rows={4}
        value={textoColado}
        onChange={(e) => setTextoColado(e.target.value)}
        placeholder={'produto;preco;custo\nArroz branco 5kg;24,90;14,00'}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
      />
      <button
        type="button"
        disabled={textoColado.trim() === ''}
        onClick={() => processar(textoColado)}
        className="mt-2 rounded-lg bg-teal2 px-4 py-2 text-sm font-bold text-navy-900 hover:brightness-95 disabled:opacity-40"
      >
        Importar texto colado
      </button>

      {importados > 0 && (
        <p className="mt-3 rounded-lg bg-teal-50 border border-teal-200 px-3 py-2 text-sm text-teal-900" role="status">
          {importados} {importados === 1 ? 'item importado' : 'itens importados'}.
        </p>
      )}
      {erros.length > 0 && (
        <div className="mt-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-900" role="alert">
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
