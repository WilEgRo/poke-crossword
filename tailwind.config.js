/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        poke: {
          red: '#e3350d',
          yellow: '#ffcb05',
          blue: '#2a75bb',
          dark: '#1f2937',
        },
      },
    },
  },
  plugins: [],
}
