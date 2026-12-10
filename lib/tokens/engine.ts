import { RAMPS, SHADES, themeColors, type DesignTokens, type Theme } from "./schema";
import { brand } from "../brand.config";

const bez = (b: number[]) => `cubic-bezier(${b.join(", ")})`;

export function flattenTokens(t: DesignTokens, theme: Theme = "light"): Record<string, string> {
  const o: Record<string, string> = {};
  const colors = themeColors(t.colors, theme);
  for (const n of RAMPS) for (const s of SHADES) o[`--color-${n}-${s}`] = colors[n][s];
  o["--white"] = theme === "dark" ? t.colors.neutral[900] : "#ffffff";
  for (const [k, v] of Object.entries(t.spacing)) o[`--space-${k}`] = v;
  for (const [k, v] of Object.entries(t.radii)) o[`--radius-${k}`] = v;
  for (const [k, v] of Object.entries(t.shadows)) o[`--shadow-${k}`] = v;
  for (const [k, v] of Object.entries(t.typography.scale)) {
    o[`--text-${k}`] = v.size;
    o[`--text-${k}-lh`] = v.lineHeight;
    o[`--text-${k}-weight`] = String(v.weight);
  }
  o["--font-sans"] = `"${t.typography.font}", system-ui, sans-serif`;
  for (const [k, v] of Object.entries(t.motion.easing)) o[`--ease-${k}`] = bez(v);
  for (const [k, v] of Object.entries(t.motion.duration)) o[`--duration-${k}`] = `${v}ms`;
  return o;
}

export function applyTokens(t: DesignTokens, theme: Theme, root: HTMLElement = document.documentElement): void {
  for (const [k, v] of Object.entries(flattenTokens(t, theme))) root.style.setProperty(k, v);
  root.dataset.theme = theme;
  root.style.colorScheme = theme === "dark" ? "dark" : "light";
}

const block = (sel: string, o: Record<string, string>) =>
  `${sel} {\n${Object.entries(o)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join("\n")}\n}\n`;

export function toCss(t: DesignTokens): string {
  const colorsOnly = (th: Theme) =>
    Object.fromEntries(
      Object.entries(flattenTokens(t, th)).filter(([k]) => k.startsWith("--color-") || k === "--white")
    );
  return `/* tokens.css — generated */\n${block(":root", flattenTokens(t))}\n${block('[data-theme="dark"]', colorsOnly("dark"))}\n${block('[data-theme="contrast"]', colorsOnly("contrast"))}`;
}

type Node = Record<string, unknown>;
const tok = ($value: unknown, $type: string) => ({ $value, $type });

/** W3C Design Tokens Community Group format (Tokens Studio compatible). */
export function toW3C(t: DesignTokens): string {
  const color: Node = {};
  for (const n of RAMPS) color[n] = Object.fromEntries(SHADES.map((s) => [String(s), tok(t.colors[n][s], "color")]));
  const map = (r: Record<string, string>, type: string) =>
    Object.fromEntries(Object.entries(r).map(([k, v]) => [k, tok(v, type)]));
  return JSON.stringify(
    {
      color,
      spacing: map(t.spacing, "dimension"),
      borderRadius: map(t.radii, "dimension"),
      shadow: map(t.shadows, "shadow"),
      fontFamily: { sans: tok([t.typography.font, "sans-serif"], "fontFamily") },
      fontSize: Object.fromEntries(Object.entries(t.typography.scale).map(([k, v]) => [k, tok(v.size, "dimension")])),
      duration: Object.fromEntries(Object.entries(t.motion.duration).map(([k, v]) => [k, tok(`${v}ms`, "duration")])),
      easing: Object.fromEntries(Object.entries(t.motion.easing).map(([k, v]) => [k, tok(v, "cubicBezier")])),
    },
    null,
    2
  );
}

export function toTailwind(t: DesignTokens): string {
  const colors = Object.fromEntries(RAMPS.map((n) => [n, t.colors[n]]));
  const ext = {
    colors,
    borderRadius: t.radii,
    boxShadow: t.shadows,
    spacing: t.spacing,
    fontFamily: { sans: [t.typography.font, "sans-serif"] },
    fontSize: Object.fromEntries(
      Object.entries(t.typography.scale).map(([k, v]) => [k, [v.size, { lineHeight: v.lineHeight, fontWeight: String(v.weight) }]])
    ),
    transitionTimingFunction: Object.fromEntries(Object.entries(t.motion.easing).map(([k, v]) => [k, bez(v)])),
    transitionDuration: Object.fromEntries(Object.entries(t.motion.duration).map(([k, v]) => [k, `${v}ms`])),
  };
  return `/** @type {import('tailwindcss').Config} */\nmodule.exports = {\n  theme: {\n    extend: ${JSON.stringify(ext, null, 2).replace(/\n/g, "\n    ")},\n  },\n};\n`;
}

const rgba = (hex: string) => {
  const clean = hex.replace("#", "");
  const n = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, a: 1 };
};

/** Figma Variables REST-style payload: one collection, three modes. */
export function toFigma(t: DesignTokens): string {
  const modes = ["Light", "Dark", "High Contrast"];
  const themes: Theme[] = ["light", "dark", "contrast"];
  const variables: Node[] = [];
  for (const n of RAMPS)
    for (const s of SHADES)
      variables.push({
        name: `color/${n}/${s}`,
        resolvedType: "COLOR",
        valuesByMode: Object.fromEntries(modes.map((m, i) => [m, rgba(themeColors(t.colors, themes[i])[n][s])])),
      });
  const num = (prefix: string, r: Record<string, string>) =>
    Object.entries(r).map(([k, v]) => ({
      name: `${prefix}/${k}`,
      resolvedType: "FLOAT",
      valuesByMode: Object.fromEntries(modes.map((m) => [m, parseFloat(v) * (v.endsWith("rem") ? 16 : 1)])),
    }));
  variables.push(...num("spacing", t.spacing), ...num("radius", t.radii));
  for (const [k, v] of Object.entries(t.motion.duration))
    variables.push({
      name: `motion/duration/${k}`,
      resolvedType: "FLOAT",
      valuesByMode: Object.fromEntries(modes.map((m) => [m, v])),
    });
  return JSON.stringify({ version: "1.0", collections: [{ name: `${brand.company} Tokens`, modes, variables }] }, null, 2);
}
