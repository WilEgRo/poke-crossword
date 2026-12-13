/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'pokeball-red': '#E30613',
        'pokemon-blue': '#2563EB',
        'legendary-amber': '#F59E0B',
        'charcoal-black': '#111827',
        'pure-white': '#FFFFFF',
        'pearl-gray': '#E5E7EB',
        'pearl-surface': '#F3F4F6',
        poke: {
          red: '#E30613',
          yellow: '#F59E0B',
          blue: '#2563EB',
          dark: '#111827',
        },
      },
      fontFamily: {
        display: ['"Outfit"', 'sans-serif'],
        body: ['"Ubuntu"', 'system-ui', 'sans-serif'],
        mono: ['"Spline Sans Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
