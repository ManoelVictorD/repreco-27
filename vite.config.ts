import { defineConfig } from 'vite'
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
        name: 'repreco-27 — Reprecificação para a reforma tributária',
        short_name: 'repreco-27',
        description:
          'Reprecifique o catálogo inteiro para 2027–2033 com margem preservada, ano a ano, offline.',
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
})
