/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: '#f97316',
          dark: '#fb923c',
        },
      },
      fontFamily: {
        sans: ['"Inter"', '"PingFang TC"', '"Noto Sans TC"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
