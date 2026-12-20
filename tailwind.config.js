/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'brutal-black': '#0b0c0e',
        'brutal-white': '#e7e7ec',
        'retro-orange': '#f0592a',
        'retro-orange-bright': '#ff7a4d',
        'retro-grey-dark': '#17181b',
        'retro-grey-light': '#868b95',
      },
      fontFamily: {
        mono: ['ui-monospace', 'SF Mono', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
        serif: ['Libre Baskerville', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        rncrt: {
          '0%': { filter: 'brightness(3.5) contrast(0.4)', transform: 'scaleY(0.004)', opacity: '0' },
          '22%': { transform: 'scaleY(0.02)', opacity: '1' },
          '40%': { filter: 'brightness(1.6)', transform: 'scaleY(1)' },
          '55%': { filter: 'brightness(0.7)' },
          '70%': { filter: 'brightness(1.3)' },
          '100%': { filter: 'brightness(1)' },
        },
        rncrtoff: {
          '0%': { filter: 'brightness(1)', transform: 'scaleY(1)', opacity: '1' },
          '30%': { filter: 'brightness(1.3)', transform: 'scaleY(1)' },
          '45%': { filter: 'brightness(0.7)', transform: 'scaleY(1)' },
          '60%': { filter: 'brightness(1.6)', transform: 'scaleY(1)' },
          '82%': { filter: 'brightness(3.5) contrast(0.4)', transform: 'scaleY(0.02)', opacity: '1' },
          '100%': { filter: 'brightness(3.5) contrast(0.4)', transform: 'scaleY(0.004)', opacity: '0' },
        },
        rnblink: {
          '0%, 50%': { opacity: '1' },
          '50.01%, 100%': { opacity: '0' }
        }
      },
      animation: {
        crtOn: 'rncrt 0.72s ease-out',
        crtOff: 'rncrtoff 0.62s ease-in forwards',
        blink: 'rnblink 1.05s steps(1) infinite',
      }
    },
  },
  plugins: [],
}
