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
        teal: {
          50: '#f0f8ff',
          100: '#dcf1fe',
          200: '#bee4fe',
          300: '#90d2fd',
          400: '#62bafb',
          500: '#38aafb', // Astanix primary
          600: '#1e8df0',
          700: '#1472dc',
          800: '#165cb2',
          900: '#184e8d',
          950: '#0f2d52',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        manrope: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
}
