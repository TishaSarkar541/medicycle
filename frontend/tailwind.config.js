/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        serif: ['"Playfair Display"', '"Instrument Serif"', "Georgia", "serif"],
      },
      colors: {
        navy: {
          950: "#050F1E",
          900: "#07162B",
          800: "#0B2242",
          700: "#12315E",
        },
      },
    },
  },
  plugins: [],
};
