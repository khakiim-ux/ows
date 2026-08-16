/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ows: {
          ink: '#1F0A0A',
          bordeaux: '#2E0808',
          red: '#9C2B2B',
          reddeep: '#5C1010',
          paper: '#FFFFFF',
          paperdim: '#F6EAEA',
          line: '#E8D2D2',
        },
      },
    },
  },
  plugins: [],
}
