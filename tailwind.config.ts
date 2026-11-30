import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "PingFang HK",
          "Noto Sans HK",
          "Microsoft JhengHei",
          "WenQuanYi Zen Hei",
          "sans-serif",
        ],
      },
      colors: {
        brand: {
          50: "#ecfdf7",
          100: "#d1faec",
          200: "#a7f3da",
          300: "#6ee7c2",
          400: "#34d3a6",
          500: "#10b98b",
          600: "#059673",
          700: "#04785e",
          800: "#065f4c",
          900: "#064e3f",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 42, 34, 0.04), 0 12px 32px -12px rgba(15, 42, 34, 0.16)",
        lift: "0 2px 4px rgba(15, 42, 34, 0.05), 0 18px 40px -14px rgba(15, 42, 34, 0.22)",
      },
      keyframes: {
        pulseSoft: {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.55", transform: "scale(1.35)" },
        },
        riseIn: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        pulseSoft: "pulseSoft 2.4s ease-in-out infinite",
        riseIn: "riseIn 0.35s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
