import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fdf2f4',
          100: '#fce7eb',
          200: '#f9d2d9',
          300: '#f4adb9',
          400: '#eb7b91',
          500: '#df4d6e',
          600: '#ca3155',
          700: '#aa2444',
          800: '#8e213b',
          900: '#772036',
          950: '#430c1a',
        },
      },
    },
  },
  plugins: [],
};
export default config;
