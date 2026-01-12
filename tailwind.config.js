/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'yc-orange': '#FF6600',
        'yc-orange-light': '#FF8533',
      }
    },
  },
  plugins: [],
}
