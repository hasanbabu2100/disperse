/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brits: {
          green: '#006A4E',    // Bangladesh Railway green
          red: '#F42A41',
          gold: '#F7A800',
          dark: '#1a2332',
          light: '#f0f4f8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        bangla: ['Noto Sans Bengali', 'sans-serif'],
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
};
