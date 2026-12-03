/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Mac system blue — matches the Word-for-Mac ribbon this toolbar
        // is styled after, replacing the earlier "Wayfinder" amber accent.
        accent: {
          DEFAULT: "#0A84FF",
          hover: "#0768D1",
        },
        compass: {
          DEFAULT: "#3A7D79",
          hover: "#2E6460",
        },
        surface: {
          light: "#FCFBF8",
          dark: "#141A22",
        },
        panel: {
          light: "#F0EEE7",
          dark: "#1B222B",
        },
      },
      fontFamily: {
        sans: ["Figtree", "-apple-system", "Segoe UI", "Roboto", "Helvetica", "Arial", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      borderRadius: {
        lg: "10px",
      },
      keyframes: {
        "paste-flash": {
          "0%, 40%": { backgroundColor: "rgba(10, 132, 255, 0.35)" },
          "100%": { backgroundColor: "rgba(10, 132, 255, 0)" },
        },
      },
      animation: {
        "paste-flash": "paste-flash 2s ease-out",
      },
    },
  },
  plugins: [],
};
