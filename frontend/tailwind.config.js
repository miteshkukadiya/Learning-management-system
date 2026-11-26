/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0B1120',
          900: '#111827',
          800: '#1B2333',
        },
        cobalt: {
          50: '#EEF0FE',
          100: '#DCE0FD',
          200: '#B4BCFA',
          300: '#8C97F6',
          400: '#5F6EF0',
          500: '#3B4FE0',
          600: '#2E3EC2',
          700: '#26339E',
          800: '#1E2A7C',
          900: '#182262',
        },
        gold: {
          50: '#FDF6E8',
          100: '#FAEAC5',
          200: '#F3D28A',
          300: '#ECB955',
          400: '#E8A33D',
          500: '#D68A22',
          600: '#B06E19',
        },
        paper: '#FAFAF9',
      },
      fontFamily: {
        display: ['"Fraunces"', 'serif'],
        sans: ['"Public Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(17,24,39,0.04), 0 8px 24px -8px rgba(17,24,39,0.12)',
        cardHover: '0 4px 8px rgba(17,24,39,0.06), 0 16px 40px -12px rgba(17,24,39,0.18)',
        glass: '0 8px 32px rgba(11,17,32,0.24)',
      },
      backgroundImage: {
        'grad-cobalt': 'linear-gradient(135deg, #3B4FE0 0%, #182262 100%)',
        'grad-gold': 'linear-gradient(135deg, #F3D28A 0%, #D68A22 100%)',
      },
    },
  },
  plugins: [],
};
