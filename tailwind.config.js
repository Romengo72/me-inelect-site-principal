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
          dark: '#0f172a', // slate-900
          light: '#f8fafc', // slate-50
          primary: '#2563eb', // blue-600
          accent: '#f59e0b', // amber-500
        }
      }
    },
  },
  plugins: [],
}