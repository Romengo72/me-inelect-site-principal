// tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          red: '#e11d48',    // Le rouge du logo
          yellow: '#fbbf24', // Le jaune des prospectus
          dark: '#0f172a',   // Le noir profond
          light: '#f8fafc',  // Blanc cassé
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        'glow-red': '0 0 20px rgba(225, 29, 72, 0.5)',
        'glow-yellow': '0 0 20px rgba(251, 191, 36, 0.5)',
      }
    },
  },
  plugins: [],
}