// @vitest-environment jsdom
/**
 * Estados de UI (A95/F75, fechamento 17/12/2026): carregando (loading do
 * catálogo salvo com role=status + aria-busy), vazio (empty: catálogo sem
 * itens com próxima ação) e erro (error de carga com role=alert e
 * recuperação pelo catálogo de exemplo) — App real, IndexedDB mockado.
 */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const carregarItens = vi.fn()
const carregarAliquotasEditadas = vi.fn()
vi.mock('../src/lib/db', () => ({
  carregarItens: () => carregarItens(),
  carregarAliquotasEditadas: () => carregarAliquotasEditadas(),
  salvarItens: vi.fn(async () => undefined),
  salvarAliquotasEditadas: vi.fn(async () => undefined),
  limparAliquotasEditadas: vi.fn(async () => undefined),
}))

import App from '../src/App'

describe('estados de UI', () => {
  afterEach(() => cleanup())
  beforeEach(() => {
    carregarItens.mockReset()
    carregarAliquotasEditadas.mockReset()
    carregarAliquotasEditadas.mockResolvedValue(null)
  })

  it('carregando: anuncia loading enquanto lê o catálogo salvo', async () => {
    let liberar: (v: unknown) => void = () => undefined
    carregarItens.mockReturnValue(new Promise((resolve) => { liberar = resolve }))
    const { container } = render(<App />)
    expect(screen.getByText(/Carregando seu catálogo salvo/)).toBeTruthy()
    expect(container.querySelector('main')?.getAttribute('aria-busy')).toBe('true')
    liberar([])
    expect(await screen.findByText(/Ano da simulação/)).toBeTruthy()
  })

  it('vazio: sem itens salvos, cai no exemplo rotulado (nunca tela vazia)', async () => {
    carregarItens.mockResolvedValue([])
    render(<App />)
    expect(await screen.findByText(/Ano da simulação/)).toBeTruthy()
    expect(screen.queryByText(/Carregando seu catálogo/)).toBeNull()
  })

  it('erro: falha de carga mostra role=alert e recupera com o exemplo', async () => {
    carregarItens.mockRejectedValue(new Error('IndexedDB indisponível'))
    render(<App />)
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toContain('Erro ao carregar o catálogo salvo')
    expect(await screen.findByText(/Ano da simulação/)).toBeTruthy()
  })
})
