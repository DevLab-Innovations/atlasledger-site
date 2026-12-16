import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#4F6BED",
          50: "#EEF1FD",
          100: "#D5DBFA",
          200: "#AAB6F5",
          300: "#8093F0",
          400: "#5570EB",
          500: "#4F6BED",
          600: "#2B4DD9",
          700: "#1F39B0",
          800: "#152886",
          900: "#0B175D",
        },
        accent: "#F5A623",
      },
    },
  },
  plugins: [],
};

export default config;
