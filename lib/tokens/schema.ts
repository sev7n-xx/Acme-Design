import Color from "colorjs.io";

export const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type Shade = (typeof SHADES)[number];
export type ColorScale = Record<Shade, string>;
export type RampName = "brand" | "secondary" | "accent" | "neutral";
export const RAMPS: RampName[] = ["brand", "secondary", "accent", "neutral"];
export const RAMP_LABEL: Record<RampName, string> = {
  brand: "Primary",
  secondary: "Secondary",
  accent: "Accent",
  neutral: "Neutral",
};
export type Theme = "light" | "dark" | "contrast";
export type FontId = "Roboto Flex" | "Inter" | "Playfair Display";
export type Bezier = [number, number, number, number];

export interface Ramp {
  base: string;
  hueShift: number;
  chroma: number;
  curve: Bezier;
}

export interface TypeStep {
  size: string;
  lineHeight: string;
  weight: number;
}

export interface DesignTokens {
  ramps: Record<RampName, Ramp>;
  colors: Record<RampName, ColorScale>;
  spacing: Record<string, string>;
  radii: Record<string, string>;
  shadows: Record<string, string>;
  typography: { font: FontId; scale: Record<string, TypeStep> };
  motion: { easing: Record<string, Bezier>; duration: Record<string, number> };
}

function curveAt(c: Bezier, t: number): number {
  const bx = (u: number) => 3 * (1 - u) ** 2 * u * c[0] + 3 * (1 - u) * u ** 2 * c[2] + u ** 3;
  const by = (u: number) => 3 * (1 - u) ** 2 * u * c[1] + 3 * (1 - u) * u ** 2 * c[3] + u ** 3;
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (bx(m) < t) lo = m;
    else hi = m;
  }
  return by((lo + hi) / 2);
}

/** Builds a 50–950 ramp in OKLCH from a lightness bezier, chroma multiplier and hue rotation. */
export function generateRamp(r: Ramp): ColorScale {
  const base = new Color(r.base).to("oklch");
  const hue = Number.isNaN(base.coords[2]) ? 0 : base.coords[2];
  const out = {} as ColorScale;
  SHADES.forEach((s, i) => {
    const t = i / (SHADES.length - 1);
    const L = 0.97 - Math.min(Math.max(curveAt(r.curve, t), 0), 1) * (0.97 - 0.15);
    const bell = Math.max(1 - Math.abs(t - 0.5) * 1.4, 0.25);
    const col = new Color("oklch", [
      L,
      base.coords[1] * r.chroma * bell * 1.15,
      hue + r.hueShift * (t - 0.5) * 2,
    ])
      .to("srgb")
      .toGamut();
    out[s] = col.toString({ format: "hex" });
  });
  return out;
}

const LINEAR: Bezier = [0.3, 0.3, 0.7, 0.7];
const mk = (base: string): Ramp => ({ base, hueShift: 0, chroma: 1, curve: LINEAR });

export interface Preset {
  label: string;
  blurb: string;
  bases: Record<RampName, string>;
  radii: Record<string, string>;
  shadows: Record<string, string>;
  font: FontId;
  theme: Theme;
}

export const PRESETS: Record<string, Preset> = {
  neo: {
    label: "Neo-Corporate Minimal",
    blurb: "Calm indigo, soft corners.",
    bases: { brand: "#4F46E5", secondary: "#0EA5E9", accent: "#F59E0B", neutral: "#64748B" },
    radii: { sm: "0.25rem", md: "0.5rem", lg: "0.75rem", xl: "1.25rem" },
    shadows: {
      sm: "0 1px 2px rgb(0 0 0 / 0.08)",
      md: "0 4px 12px rgb(0 0 0 / 0.10)",
      lg: "0 12px 32px rgb(0 0 0 / 0.16)",
    },
    font: "Roboto Flex",
    theme: "light",
  },
  tech: {
    label: "High-Tech Dark",
    blurb: "Cyan and violet on near-black.",
    bases: { brand: "#22D3EE", secondary: "#8B5CF6", accent: "#F43F5E", neutral: "#475569" },
    radii: { sm: "0.375rem", md: "0.625rem", lg: "1rem", xl: "1.5rem" },
    shadows: {
      sm: "0 0 0 1px rgb(34 211 238 / 0.25)",
      md: "0 0 16px rgb(34 211 238 / 0.25)",
      lg: "0 0 40px rgb(139 92 246 / 0.35)",
    },
    font: "Inter",
    theme: "dark",
  },
  editorial: {
    label: "Warm Editorial",
    blurb: "Amber, olive and serif voice.",
    bases: { brand: "#B45309", secondary: "#4D7C0F", accent: "#BE123C", neutral: "#78716C" },
    radii: { sm: "0.125rem", md: "0.25rem", lg: "0.375rem", xl: "0.5rem" },
    shadows: {
      sm: "0 1px 0 rgb(120 53 15 / 0.15)",
      md: "0 2px 8px rgb(120 53 15 / 0.12)",
      lg: "0 10px 24px rgb(120 53 15 / 0.18)",
    },
    font: "Playfair Display",
    theme: "light",
  },
  brutalist: {
    label: "Brutalist",
    blurb: "Hard edges, offset shadows.",
    bases: { brand: "#FFD500", secondary: "#2323FF", accent: "#FF3B00", neutral: "#737373" },
    radii: { sm: "0rem", md: "0rem", lg: "0rem", xl: "0rem" },
    shadows: { sm: "2px 2px 0 #000", md: "4px 4px 0 #000", lg: "8px 8px 0 #000" },
    font: "Inter",
    theme: "light",
  },
};

export function tokensFromPreset(p: Preset, prev?: DesignTokens): DesignTokens {
  const ramps = Object.fromEntries(
    RAMPS.map((n) => [n, { ...(prev?.ramps[n] ?? mk(p.bases[n])), base: p.bases[n] }])
  ) as Record<RampName, Ramp>;
  const colors = Object.fromEntries(RAMPS.map((n) => [n, generateRamp(ramps[n])])) as Record<RampName, ColorScale>;
  return {
    ramps,
    colors,
    radii: p.radii,
    shadows: p.shadows,
    spacing: {
      "1": "4px",
      "2": "8px",
      "3": "12px",
      "4": "16px",
      "6": "24px",
      "8": "32px",
      "12": "48px",
      "16": "64px",
      "24": "96px",
    },
    typography: {
      font: p.font,
      scale: prev?.typography.scale ?? {
        sm: { size: "0.875rem", lineHeight: "1.25rem", weight: 400 },
        base: { size: "1rem", lineHeight: "1.5rem", weight: 400 },
        lg: { size: "1.25rem", lineHeight: "1.75rem", weight: 500 },
        xl: { size: "1.875rem", lineHeight: "2.25rem", weight: 600 },
        "2xl": { size: "3rem", lineHeight: "1.1", weight: 700 },
      },
    },
    motion: prev?.motion ?? {
      easing: {
        spring: [0.34, 1.3, 0.64, 1],
        "ease-in-out": [0.65, 0, 0.35, 1],
        bounce: [0.34, 1.56, 0.64, 1],
        "brand-snappy": [0.2, 0, 0, 1],
      },
      duration: { fast: 100, base: 250, slow: 450 },
    },
  };
}

export const defaultTokens = tokensFromPreset(PRESETS.neo);

/** Theme-adjusted colour scales (dark inverts neutrals; contrast deepens every ramp). */
export function themeColors(c: DesignTokens["colors"], theme: Theme): DesignTokens["colors"] {
  if (theme === "light") return c;
  const rev = (s: ColorScale): ColorScale =>
    Object.fromEntries(SHADES.map((k, i) => [k, s[SHADES[SHADES.length - 1 - i]]])) as ColorScale;
  const out = { ...c };
  if (theme === "dark") {
    out.neutral = rev(c.neutral);
    return out;
  }
  const hcNeutral: ColorScale = {
    ...c.neutral,
    50: "#ffffff",
    100: "#f5f5f5",
    200: "#d4d4d4",
    300: "#a3a3a3",
    400: "#737373",
    500: "#404040",
    600: "#1a1a1a",
    700: "#0d0d0d",
    800: "#000000",
    900: "#000000",
    950: "#000000",
  };
  out.neutral = hcNeutral;
  for (const n of ["brand", "secondary", "accent"] as const) {
    const s = c[n];
    out[n] = { ...s, 400: s[600], 500: s[700], 600: s[800], 700: s[900], 800: s[950] };
  }
  return out;
}
