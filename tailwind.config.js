/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Manrope"', '"Noto Sans Devanagari"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        display: ['"Instrument Serif"', '"Manrope"', 'Georgia', 'serif'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: '#5B21B6',
          foreground: '#FFFFFF',
          50: '#F5F0FF',
          100: '#E9DDFB',
          600: '#5B21B6',
          700: '#25104F',
        },
        secondary: {
          DEFAULT: '#25104F',
          foreground: '#FAF6F5',
        },
        accent: {
          DEFAULT: '#5B21B6',
          foreground: '#FFFFFF',
          50: '#E9DDFB',
          600: '#5B21B6',
        },
        brand: {
          dark: '#25104F',
          ivory: '#FAF6F5',
          purple: '#5B21B6',
          lavender: '#E9DDFB',
          peach: '#FCE0D5',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        destructive: {
          DEFAULT: '#C23B3B',
          foreground: '#FFFFFF',
        },
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.375rem',
      },
      boxShadow: {
        soft: '0 1px 2px 0 rgb(0 0 0 / 0.04), 0 1px 3px 0 rgb(0 0 0 / 0.03)',
        card: '0 4px 16px -4px rgb(0 0 0 / 0.08)',
        elevated: '0 12px 32px -8px rgb(0 0 0 / 0.12)',
      },
    },
  },
  plugins: [],
};
