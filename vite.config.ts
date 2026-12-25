import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages: o site vive em https://manoelvictord.github.io/repreco-27/
export default defineConfig({
  base: '/repreco-27/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'frame-buster.js'],
      manifest: {
        name: 'repreco-27: Reprecificação para a reforma tributária',
        short_name: 'repreco-27',
        description:
          'Reprecifique o catálogo inteiro para 2027 a 2033 com margem preservada, ano a ano, offline.',
        lang: 'pt-BR',
        theme_color: '#14532d',
        background_color: '#f7f5f0',
        display: 'standalone',
        start_url: '/repreco-27/',
        scope: '/repreco-27/',
        icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
        navigateFallback: '/repreco-27/index.html',
      },
    }),
  ],
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text-summary'],
      // Elevação onda 2 (16/12/2026): medido 95,9/93,7/98,1/96,9 —
      // threshold bloqueante logo abaixo (ratchet).
      // Fechamento 17/12/2026: escopo explícito no núcleo de cálculo
      // (src/lib), como nos irmãos; a UI é coberta pelo gate visual +
      // teste de estados, não pela cobertura de linha do núcleo.
      include: ['src/lib/**'],
      thresholds: { statements: 93, branches: 90, functions: 95, lines: 94 },
    },
  },
})
