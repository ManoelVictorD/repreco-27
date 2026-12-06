/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Identidade "Livro-caixa / relatório fiscal" — verde do razão sobre papel quente.
        // Nunca navy / teal / âmbar: esta paleta é própria do repreco-27.
        papel: {
          DEFAULT: '#F7F5F0',
          fundo: '#F7F5F0',
          ficha: '#FFFDF8',
          linha: '#E9E4D8',
        },
        razao: {
          50: '#EDF7F0',
          100: '#D1FAE5',
          200: '#A7E8C5',
          300: '#6FCF9E',
          600: '#1B7A45',
          700: '#166534',
          800: '#14532D',
          900: '#14532D',
          950: '#0B2E1B',
        },
        tinta: {
          DEFAULT: '#1C1917',
          suave: '#57534E',
          fraca: '#78716C',
        },
        taupe: {
          DEFAULT: '#A8A29E',
          linha: '#D6D3D1',
          clara: '#E7E5E4',
        },
        tijolo: {
          50: '#FFF1F2',
          100: '#FFE4E6',
          200: '#FECDD3',
          600: '#BE123C',
          700: '#9F1239',
          800: '#881337',
          900: '#4C0519',
        },
      },
      fontFamily: {
        // Serifada nos títulos e valores em destaque (ar de relatório financeiro);
        // pilhas de sistema — o app é offline-first, sem fonte externa.
        serif: ['Georgia', '"Source Serif 4"', '"Times New Roman"', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', '"SF Mono"', 'Menlo', 'Consolas', 'monospace'],
      },
      boxShadow: {
        ficha: '0 1px 2px rgba(28, 25, 23, 0.06), 0 1px 6px rgba(28, 25, 23, 0.04)',
      },
    },
  },
  plugins: [],
}
