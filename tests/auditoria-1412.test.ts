import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { aliquotasPadrao, validarAliquotas } from '../src/lib/rates'

/**
 * Regressões da auditoria quíntupla 14/12/2026 (bloco D, A69):
 * frame-buster presente/precache e validarAliquotas do objeto inteiro.
 */

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')

describe('frame-buster (A7)', () => {
  it('existe, é referenciado no index e entra no precache', () => {
    const buster = readFileSync(join(raiz, 'public', 'frame-buster.js'), 'utf8')
    expect(buster).toContain('window.top')
    expect(buster).toContain('try')
    const index = readFileSync(join(raiz, 'index.html'), 'utf8')
    expect(index).toContain('<script src="frame-buster.js"></script>')
    // Sem frame-ancestors na meta (ignorado pelo navegador, suja o console).
    expect(index).not.toMatch(/content="[^"]*frame-ancestors/)
    const vite = readFileSync(join(raiz, 'vite.config.ts'), 'utf8')
    expect(vite).toContain("'frame-buster.js'")
  })
})

describe('validarAliquotas — objeto inteiro', () => {
  it('aceita o padrão e devolve objeto saneado sem campos extras', () => {
    const dados = { ...aliquotasPadrao(), campoExtra: 'x', __proto__: { poluido: true } }
    const validado = validarAliquotas(dados)
    expect(validado.versao).toBe(aliquotasPadrao().versao)
    expect('campoExtra' in validado).toBe(false)
    expect(({} as Record<string, unknown>).poluido).toBeUndefined()
  })

  it('rejeita avisos/fontes ausentes (derrubava o render)', () => {
    const semAvisos = aliquotasPadrao() as unknown as Record<string, unknown>
    delete semAvisos.avisos
    expect(() => validarAliquotas(semAvisos)).toThrow(/avisos/)
    const semFontes = aliquotasPadrao() as unknown as Record<string, unknown>
    delete semFontes.fontes
    expect(() => validarAliquotas(semFontes)).toThrow(/fontes/)
    const fonteHostil = aliquotasPadrao()
    fonteHostil.fontes = [42 as unknown as string]
    expect(() => validarAliquotas(fonteHostil)).toThrow(/fontes/)
  })

  it('rejeita fatorIcmsIss acima de 1 (fração, não percentual)', () => {
    const dados = aliquotasPadrao()
    dados.anos['2029'].fatorIcmsIss = 90
    expect(() => validarAliquotas(dados)).toThrow(/fator fora de 0 a 1/)
  })

  it('rejeita referências e reduções inválidas', () => {
    const ref = aliquotasPadrao()
    ref.cbsReferenciaPct = 150
    expect(() => validarAliquotas(ref)).toThrow(/cbsReferenciaPct/)
    const red = aliquotasPadrao()
    red.reducoes.reducao60.fator = 60
    expect(() => validarAliquotas(red)).toThrow(/reducoes\.reducao60\.fator/)
    const semReducao = aliquotasPadrao() as unknown as Record<string, unknown>
    semReducao.reducoes = {}
    expect(() => validarAliquotas(semReducao)).toThrow(/reducoes/)
  })
})
