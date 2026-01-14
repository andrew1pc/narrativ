/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Custom colors for sentiment
        'sentiment-strong-sell': '#ef4444',
        'sentiment-sell': '#f97316',
        'sentiment-hold': '#eab308',
        'sentiment-buy': '#84cc16',
        'sentiment-strong-buy': '#22c55e',
        // Thesis status colors
        'thesis-intact': '#22c55e',
        'thesis-weakening': '#eab308',
        'thesis-invalidated': '#ef4444',
      }
    },
  },
  plugins: [],
}
