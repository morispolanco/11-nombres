import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      colors: {
        carmesi: {
          50: '#fff1f2',
          200: '#fecdd3',
          300: '#fda4af',
          400: '#fb7185',
          500: '#e11d48',
          600: '#be123c',
          700: '#9f1239',
          800: '#881337',
          900: '#4c0519',
        },
        ambar: {
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
        studio: {
          950: '#0d0709',
          900: '#160c10',
          800: '#24141b',
          700: '#351f29',
          600: '#4a2d3a',
        },
        whatsapp: {
          400: '#4ade80',
          500: '#25D366',
          600: '#1ebe5d',
          700: '#128C7E',
        },
        marfil: '#fbf6f0',
      },
    },
  },
  plugins: [],
};

export default config;
