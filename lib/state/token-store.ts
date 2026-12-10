"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  defaultTokens,
  generateRamp,
  PRESETS,
  tokensFromPreset,
  type Bezier,
  type DesignTokens,
  type FontId,
  type Ramp,
  type RampName,
  type Shade,
  type Theme,
} from "../tokens/schema";

export type CvdMode = "none" | "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";
type Section = "spacing" | "radii" | "shadows";

interface Snapshot {
  tokens: DesignTokens;
  theme: Theme;
  preset: string;
}

interface State extends Snapshot {
  past: Snapshot[];
  future: Snapshot[];
  cvd: CvdMode;
  lastKey: string;
  lastAt: number;
  commit: (patch: Partial<Snapshot>, key?: string) => void;
  setRamp: (n: RampName, p: Partial<Ramp>) => void;
  setColor: (n: RampName, s: Shade, hex: string) => void;
  setValue: (sec: Section, k: string, v: string) => void;
  setDuration: (k: string, ms: number) => void;
  setEasing: (k: string, b: Bezier) => void;
  setFont: (f: FontId) => void;
  setTheme: (t: Theme) => void;
  applyPreset: (id: string) => void;
  setCvd: (m: CvdMode) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
}

const HISTORY = 60;
const snap = (s: Snapshot): Snapshot => ({ tokens: s.tokens, theme: s.theme, preset: s.preset });

export const useTokenStore = create<State>()(
  persist(
    (set, get) => ({
      tokens: defaultTokens,
      theme: "light",
      preset: "neo",
      past: [],
      future: [],
      cvd: "none",
      lastKey: "",
      lastAt: 0,
      // Rapid edits with the same key (slider drags) coalesce into one undo step.
      commit: (patch, key = "") =>
        set((s) => {
          const now = Date.now();
          const merge = key !== "" && key === s.lastKey && now - s.lastAt < 700;
          return {
            ...patch,
            past: merge ? s.past : [...s.past, snap(s)].slice(-HISTORY),
            future: [],
            lastKey: key,
            lastAt: now,
          };
        }),
      setRamp: (n, p) => {
        const t = get().tokens;
        const ramp = { ...t.ramps[n], ...p };
        get().commit(
          {
            tokens: {
              ...t,
              ramps: { ...t.ramps, [n]: ramp },
              colors: { ...t.colors, [n]: generateRamp(ramp) },
            },
            preset: get().preset,
          },
          `ramp-${n}`
        );
      },
      setColor: (n, s, hex) => {
        const t = get().tokens;
        get().commit(
          {
            tokens: {
              ...t,
              colors: { ...t.colors, [n]: { ...t.colors[n], [s]: hex } },
            },
          },
          `color-${n}-${s}`
        );
      },
      setValue: (sec, k, v) => {
        const t = get().tokens;
        get().commit(
          {
            tokens: { ...t, [sec]: { ...t[sec], [k]: v } },
          },
          `${sec}-${k}`
        );
      },
      setDuration: (k, ms) => {
        const t = get().tokens;
        get().commit(
          {
            tokens: {
              ...t,
              motion: { ...t.motion, duration: { ...t.motion.duration, [k]: ms } },
            },
          },
          `dur-${k}`
        );
      },
      setEasing: (k, b) => {
        const t = get().tokens;
        get().commit(
          {
            tokens: {
              ...t,
              motion: { ...t.motion, easing: { ...t.motion.easing, [k]: b } },
            },
          },
          `ease-${k}`
        );
      },
      setFont: (f) => {
        const t = get().tokens;
        get().commit(
          {
            tokens: { ...t, typography: { ...t.typography, font: f } },
          },
          "font"
        );
      },
      setTheme: (theme) => get().commit({ theme }),
      applyPreset: (id) => {
        const p = PRESETS[id];
        if (!p) return;
        const root = document.documentElement;
        root.classList.add("theme-anim");
        window.setTimeout(() => root.classList.remove("theme-anim"), 800);
        get().commit({ tokens: tokensFromPreset(p), theme: p.theme, preset: id });
      },
      setCvd: (cvd) => set({ cvd }),
      undo: () =>
        set((s) => {
          const prev = s.past[s.past.length - 1];
          return prev
            ? { ...prev, past: s.past.slice(0, -1), future: [snap(s), ...s.future], lastKey: "" }
            : s;
        }),
      redo: () =>
        set((s) => {
          const next = s.future[0];
          return next
            ? { ...next, past: [...s.past, snap(s)], future: s.future.slice(1), lastKey: "" }
            : s;
        }),
      reset: () => get().commit({ tokens: defaultTokens, theme: "light", preset: "neo" }),
    }),
    {
      name: "brand-workstation-v2",
      skipHydration: true,
      partialize: (s) => ({ tokens: s.tokens, theme: s.theme, preset: s.preset }),
    }
  )
);
