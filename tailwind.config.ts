import type { Config } from "tailwindcss";
const shades = [50,100,200,300,400,500,600,700,800,900,950];
const scale = (g: string) => Object.fromEntries(shades.map((s) => [s, `var(--color-${g}-${s})`]));
const config: Config = {
  content: ["./app/**/*.{ts,tsx,mdx}", "./components/**/*.{ts,tsx}", "./mdx-components.tsx"],
  theme: { extend: {
    colors: { brand: scale("brand"), secondary: scale("secondary"), accent: scale("accent"), neutral: scale("neutral"), white: "var(--white)" },
    borderRadius: { sm: "var(--radius-sm)", md: "var(--radius-md)", lg: "var(--radius-lg)", xl: "var(--radius-xl)" },
    boxShadow: { sm: "var(--shadow-sm)", md: "var(--shadow-md)", lg: "var(--shadow-lg)" },
    fontFamily: { sans: ["var(--font-sans)"] },
  } },
  plugins: [],
};
export default config;
