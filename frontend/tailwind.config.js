/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        agri: {
          50: '#f2f9f1',
          100: '#e0f1dd',
          200: '#c2e3be',
          300: '#94ce8f',
          400: '#60b15b',
          500: '#3d9339',
          600: '#2d762a',
          700: '#245e23',
          800: '#204b1f',
          900: '#163517',
          950: '#0e240f',
        },
        earth: {
          50: '#faf6f0',
          100: '#f2e8d9',
          200: '#e3ceb0',
          300: '#d0ae80',
          400: '#bd8d52',
          500: '#ab7639',
          600: '#925e2c',
          700: '#764825',
          800: '#623c23',
          900: '#533320',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
