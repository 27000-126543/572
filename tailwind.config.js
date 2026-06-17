/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: {
          DEFAULT: "#1e3a5f",
          50: "#f0f5ff",
          100: "#dbe8ff",
          200: "#b9d1ff",
          300: "#8bafff",
          400: "#5985e8",
          500: "#3a64c4",
          600: "#2d4e9e",
          700: "#1e3a5f",
          800: "#182d4a",
          900: "#0f1d32",
          950: "#08111f",
        },
        accent: {
          DEFAULT: "#00d4aa",
          50: "#e6fffa",
          100: "#b8fff1",
          200: "#7afde1",
          300: "#3cf5cc",
          400: "#0de4b5",
          500: "#00d4aa",
          600: "#00a887",
          700: "#00856c",
          800: "#006955",
          900: "#005646",
          950: "#003129",
        },
      },
      fontFamily: {
        sans: ["Space Grotesk", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
      },
    },
  },
  plugins: [],
};
