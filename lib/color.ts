import Color from "colorjs.io";

export type Grade = "AAA" | "AA" | "AA Large" | "Fail";
export type CvdSimulation = "none" | "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";

export interface Contrast {
  ratio: number;
  grade: Grade;
  apca: number;
}

const CVD_MATRICES: Record<Exclude<CvdSimulation, "none">, number[]> = {
  protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758],
  deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
  tritanopia: [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525],
  achromatopsia: [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114],
};

/** Simulates how a color appears under a specific color-vision deficiency in sRGB space. */
export function simulateCvd(hex: string, mode: CvdSimulation): string {
  if (mode === "none") return hex;
  try {
    const srgb = new Color(hex).to("srgb");
    const [r, g, b] = srgb.coords;
    const m = CVD_MATRICES[mode];
    const nr = Math.min(1, Math.max(0, r * m[0] + g * m[1] + b * m[2]));
    const ng = Math.min(1, Math.max(0, r * m[3] + g * m[4] + b * m[5]));
    const nb = Math.min(1, Math.max(0, r * m[6] + g * m[7] + b * m[8]));
    return new Color("srgb", [nr, ng, nb]).toString({ format: "hex" });
  } catch {
    return hex;
  }
}

export function contrastOf(bg: string, fg: string, cvd: CvdSimulation = "none"): Contrast {
  const b = new Color(simulateCvd(bg, cvd));
  const f = new Color(simulateCvd(fg, cvd));
  const ratio = Color.contrast(b, f, "WCAG21");
  const apca = Math.abs(Color.contrast(b, f, "APCA"));
  const grade: Grade = ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA Large" : "Fail";
  return { ratio, grade, apca };
}

export const apcaLevel = (lc: number) =>
  lc >= 75 ? "Body text" : lc >= 60 ? "Content text" : lc >= 45 ? "Large text" : lc >= 30 ? "Min / spot" : "Fail";

/** Simplified APCA minimum Lc by font size (px) at regular weight. */
export const APCA_MIN: Record<number, number> = { 12: 90, 14: 75, 16: 75, 24: 60, 32: 45 };

export interface Fix {
  delta: number;
  hex: string;
}

/** Nudges foreground OKLCH lightness (1% steps) until the target WCAG ratio is met. */
export function suggestFix(bg: string, fg: string, target: number): Fix | null {
  try {
    const f = new Color(fg).to("oklch");
    const dir = new Color(bg).to("oklch").coords[0] > 0.62 ? -1 : 1;
    const hue = Number.isNaN(f.coords[2]) ? 0 : f.coords[2];
    for (let i = 1; i <= 100; i++) {
      const L = f.coords[0] + (dir * i) / 100;
      if (L < 0 || L > 1) return null;
      const hex = new Color("oklch", [L, f.coords[1], hue]).to("srgb").toGamut().toString({ format: "hex" });
      if (contrastOf(bg, hex).ratio >= target) return { delta: dir * i, hex };
    }
    return null;
  } catch {
    return null;
  }
}

export const fixText = (fx: Fix | null, label: string) =>
  fx
    ? `${fx.delta > 0 ? "Increase" : "Decrease"} lightness by ${fx.delta > 0 ? "+" : ""}${fx.delta}% to pass ${label}`
    : `No lightness change reaches ${label}; change hue or background.`;
