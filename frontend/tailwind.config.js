export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'printer': {
          'orange': '#ff6b35',
          'dark': '#1a1a1a',
          'gray': '#2d2d2d'
        }
      }
    },
  },
  plugins: [],
}
