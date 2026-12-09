/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{svelte,js}'],
  theme: {
    extend: {
      colors: {
        // Paleta Luigi
        'bege': '#FFE3B3',
        'lima': '#C2DD6C',
        'verde': '#79CE67',
        'verde-escuro': '#30B155',
        // Neutros de apoio
        // seguem o tema ativo (ver src/lib/temas.js)
        'ink': 'var(--ink)',
        'bg-main': 'var(--bg)',
        'surface': 'var(--surface)',
        'brand-primary': 'var(--accent)',
        'brand-primary-hover': 'var(--luigi-lima)',
        'brand-secondary': 'var(--surface2)',
        'text-main': 'var(--text)',
        'text-muted': 'var(--text3)',
        'border-soft': 'var(--border)',
        'success': 'var(--luigi-verde)',
      },
      fontFamily: {
        sans: ['Figtree', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', 'Figtree', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '3xl': '14px',
      },
      boxShadow: {
        soft: '3px 3px 0 var(--ink)',
      },
    },
  },
  plugins: [],
}
