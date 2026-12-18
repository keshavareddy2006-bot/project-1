/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#071124",
          900: "#0B1933",
          800: "#12264D",
          700: "#1B3B73",
        },
      },
    },
  },
  plugins: [],
};
