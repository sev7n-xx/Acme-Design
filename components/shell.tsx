"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Eye, Palette, Redo2, Undo2 } from "lucide-react";
import { brand } from "@/lib/brand.config";
import { applyTokens } from "@/lib/tokens/engine";
import { useTokenStore, type CvdMode } from "@/lib/state/token-store";
import type { Theme } from "@/lib/tokens/schema";
import { ExportDrawer } from "@/components/export/export-drawer";

const NAV = [
  ["/", "Overview"],
  ["/tokens", "Tokens"],
  ["/contrast", "Contrast"],
  ["/typography", "Typography"],
  ["/sandbox", "Sandbox"],
  ["/studio", "Studio"],
  ["/motion", "Motion"],
  ["/docs", "Docs"],
] as const;

const MATRICES: Record<Exclude<CvdMode, "none">, string> = {
  protanopia: "0.567 0.433 0 0 0 0.558 0.442 0 0 0 0 0.242 0.758 0 0 0 0 0 1 0",
  deuteranopia: "0.625 0.375 0 0 0 0.7 0.3 0 0 0 0 0.3 0.7 0 0 0 0 0 1 0",
  tritanopia: "0.95 0.05 0 0 0 0 0.433 0.567 0 0 0 0.475 0.525 0 0 0 0 0 1 0",
  achromatopsia: "0.299 0.587 0.114 0 0 0.299 0.587 0.114 0 0 0.299 0.587 0.114 0 0 0 0 0 1 0",
};

export const CVD_LABEL: Record<CvdMode, string> = {
  none: "Normal vision",
  protanopia: "Protanopia",
  deuteranopia: "Deuteranopia",
  tritanopia: "Tritanopia",
  achromatopsia: "Monochromacy",
};

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { tokens, theme, cvd, setTheme, setCvd, undo, redo, past, future } = useTokenStore();

  useEffect(() => {
    void useTokenStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    applyTokens(tokens, theme);
  }, [tokens, theme]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, [contenteditable=true], .cm-editor")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [undo, redo]);

  return (
    <>
      <svg width="0" height="0" className="pointer-events-none fixed" aria-hidden="true" focusable="false">
        {(Object.keys(MATRICES) as (keyof typeof MATRICES)[]).map((k) => (
          <filter key={k} id={`cvd-${k}`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values={MATRICES[k]} />
          </filter>
        ))}
      </svg>

      {/* Apply CVD filter on the portal container rather than <html> so position:fixed overlays (modals/drawers) are never trapped */}
      <div
        className="min-h-screen bg-neutral-50 text-neutral-900"
        style={{ filter: cvd === "none" ? undefined : `url(#cvd-${cvd})` }}
      >
        <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <Palette className="h-5 w-5 text-brand-600" aria-hidden />
              {brand.company}
            </Link>
            <nav aria-label="Primary" className="flex flex-wrap gap-1 text-sm">
              {NAV.map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={path === href ? "page" : undefined}
                  className="relative rounded-md px-2 py-1 text-neutral-700 hover:bg-neutral-100"
                >
                  {label}
                  {path === href && (
                    <motion.span layoutId="nav-underline" className="absolute inset-x-2 -bottom-0.5 h-0.5 bg-brand-600" />
                  )}
                </Link>
              ))}
            </nav>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <button
                className="btn-ghost !px-2 disabled:opacity-40"
                onClick={undo}
                disabled={!past.length}
                aria-label="Undo (Ctrl+Z)"
                title="Undo (Ctrl+Z)"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                className="btn-ghost !px-2 disabled:opacity-40"
                onClick={redo}
                disabled={!future.length}
                aria-label="Redo (Ctrl+Shift+Z)"
                title="Redo (Ctrl+Shift+Z)"
              >
                <Redo2 className="h-4 w-4" />
              </button>

              <label className="sr-only" htmlFor="cvd-sel">
                Vision simulation
              </label>
              <div className="relative hidden items-center sm:flex">
                <Eye className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-neutral-500" aria-hidden />
                <select
                  id="cvd-sel"
                  aria-label="Vision simulation"
                  className={`rounded-md border py-2 pl-7 pr-2 text-xs font-medium ${
                    cvd !== "none"
                      ? "border-amber-500 bg-amber-50 text-amber-950"
                      : "border-neutral-300 bg-white text-neutral-800"
                  }`}
                  value={cvd}
                  onChange={(e) => setCvd(e.target.value as CvdMode)}
                >
                  {(Object.keys(CVD_LABEL) as CvdMode[]).map((m) => (
                    <option key={m} value={m}>
                      {CVD_LABEL[m]}
                    </option>
                  ))}
                </select>
              </div>

              <label className="sr-only" htmlFor="theme-sel">
                Theme
              </label>
              <select
                id="theme-sel"
                className="rounded-md border border-neutral-300 bg-white px-2 py-2 text-sm"
                value={theme}
                onChange={(e) => setTheme(e.target.value as Theme)}
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="contrast">High contrast</option>
              </select>
              <ExportDrawer />
            </div>
          </div>
        </header>
        <motion.main
          key={path}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mx-auto max-w-6xl px-4 py-8"
        >
          {children}
        </motion.main>
      </div>
    </>
  );
}
