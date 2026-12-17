/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Tokens de design da Patinhas
      colors: {
        brand: {
          DEFAULT: '#1f4d3a',
          dark: '#163829',
          light: '#2f6b52',
          soft: '#e3eee8',
        },
        sand: {
          DEFAULT: '#f6f0e4', // fundo bege claro
          card: '#fffdf8',
          line: '#e6dcc6',
          dark: '#d9ccae',
        },
        ink: {
          DEFAULT: '#2b2b26',
          soft: '#5f5f55',
        },
        accent: {
          DEFAULT: '#c9783a',
          soft: '#f7e6d6',
          dark: '#8a4a17', // texto laranja com contraste suficiente (AA)
        },
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      spacing: {
        section: '5rem',
      },
      boxShadow: {
        soft: '0 8px 30px -12px rgba(31, 77, 58, 0.25)',
      },
    },
  },
  plugins: [],
}
