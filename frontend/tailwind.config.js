/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        wings: {
          dark: '#0f0f0f',
          orange: '#ff4d00',
          gray: '#1a1a1a'
        }
      }
    },
  },
  plugins: [],
}
