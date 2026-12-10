"use client";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { motion } from "framer-motion";
import { ArrowLeftRight, Sparkles } from "lucide-react";
import { useTokenStore, type CvdMode } from "@/lib/state/token-store";
import { RAMPS, SHADES, themeColors, type RampName, type Shade } from "@/lib/tokens/schema";
import { APCA_MIN, apcaLevel, contrastOf, fixText, suggestFix, type Grade } from "@/lib/color";
import { CVD_LABEL } from "@/components/shell";

const KEY_BG = ["neutral-50", "neutral-100", "neutral-900", "neutral-950", "brand-50", "brand-600", "brand-900", "white"];
const KEY_FG = ["neutral-50", "neutral-500", "neutral-700", "neutral-900", "brand-500", "brand-700", "accent-600", "white", "black"];
const SIZES = [12, 14, 16, 24, 32];
const GS: Record<Grade, string> = {
  AAA: "bg-green-100 text-green-900",
  AA: "bg-emerald-100 text-emerald-900",
  "AA Large": "bg-amber-100 text-amber-900",
  Fail: "bg-red-100 text-red-900",
};

const Pass = ({ ok }: { ok: boolean }) => (
  <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>
    {ok ? "Pass" : "Fail"}
  </span>
);

function parseTokenName(token: string): { ramp: RampName; shade: Shade } | null {
  const [r, s] = token.split("-");
  const shadeNum = Number(s) as Shade;
  if (RAMPS.includes(r as RampName) && SHADES.includes(shadeNum)) {
    return { ramp: r as RampName, shade: shadeNum };
  }
  return null;
}

function Analysis({
  bg,
  fg,
  fgToken,
  cvd,
  onApplyFix,
}: {
  bg: string;
  fg: string;
  fgToken: string;
  cvd: CvdMode;
  onApplyFix?: (hex: string) => void;
}) {
  const r = contrastOf(bg, fg, cvd);
  const baseR = cvd !== "none" ? contrastOf(bg, fg, "none") : r;
  const aa = suggestFix(bg, fg, 4.5);
  const aaa = suggestFix(bg, fg, 7);
  const canPatchFg = Boolean(onApplyFix && parseTokenName(fgToken));

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-neutral-200 p-4" style={{ background: bg, color: fg }}>
        <p className="text-2xl font-bold">Large sample</p>
        <p>Body text sample for this pairing.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <strong>{r.ratio.toFixed(2)}:1</strong>
        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${GS[r.grade]}`}>{r.grade}</span>
        <span>
          APCA Lc {r.apca.toFixed(1)} · {apcaLevel(r.apca)}
        </span>
        {cvd !== "none" && (
          <span className="rounded bg-amber-50 px-2 py-0.5 text-xs text-amber-900">
            Simulated ({CVD_LABEL[cvd]}) · Normal vision: {baseR.ratio.toFixed(2)}:1 ({baseR.grade})
          </span>
        )}
      </div>
      <ul className="space-y-1.5 text-sm">
        {baseR.ratio < 4.5 && (
          <li className="flex flex-wrap items-center gap-2">
            <span>💡 {fixText(aa, "WCAG AA")}</span>
            {aa && (
              <>
                <span className="inline-block h-3.5 w-3.5 rounded border border-neutral-300 align-middle" style={{ background: aa.hex }} />
                <code>{aa.hex}</code>
                {canPatchFg && (
                  <button
                    type="button"
                    onClick={() => onApplyFix?.(aa.hex)}
                    className="btn-ghost !px-2 !py-0.5 !text-xs"
                  >
                    <Sparkles className="h-3 w-3" aria-hidden /> Apply to {fgToken}
                  </button>
                )}
              </>
            )}
          </li>
        )}
        {baseR.ratio < 7 && (
          <li className="flex flex-wrap items-center gap-2">
            <span>💡 {fixText(aaa, "WCAG AAA")}</span>
            {aaa && (
              <>
                <span className="inline-block h-3.5 w-3.5 rounded border border-neutral-300 align-middle" style={{ background: aaa.hex }} />
                <code>{aaa.hex}</code>
                {canPatchFg && (
                  <button
                    type="button"
                    onClick={() => onApplyFix?.(aaa.hex)}
                    className="btn-ghost !px-2 !py-0.5 !text-xs"
                  >
                    <Sparkles className="h-3 w-3" aria-hidden /> Apply to {fgToken}
                  </button>
                )}
              </>
            )}
          </li>
        )}
        {baseR.ratio >= 7 && <li>✅ Meets AAA for all text sizes.</li>}
      </ul>
      <table className="w-full max-w-xl text-sm">
        <caption className="mb-1 text-left font-semibold">Size matrix</caption>
        <thead>
          <tr className="text-left text-xs text-neutral-600">
            <th>Size</th>
            <th>Sample</th>
            <th>WCAG</th>
            <th>APCA (min Lc)</th>
          </tr>
        </thead>
        <tbody>
          {SIZES.map((s) => (
            <tr key={s} className="border-t border-neutral-200">
              <td className="py-1 font-mono">{s}px</td>
              <td>
                <span className="rounded px-2" style={{ background: bg, color: fg, fontSize: s }}>
                  Aa Brand
                </span>
              </td>
              <td>
                <Pass ok={r.ratio >= (s >= 24 ? 3 : 4.5)} />
              </td>
              <td>
                <Pass ok={r.apca >= APCA_MIN[s]} /> <span className="text-xs text-neutral-500">{APCA_MIN[s]}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-neutral-500">WCAG: 3:1 from 24px, otherwise 4.5:1. APCA thresholds are a simplified size lookup.</p>
    </div>
  );
}

function Tester({ cvd, onClose }: { cvd: CvdMode; onClose: () => void }) {
  const [bg, setBg] = useState("#ffffff");
  const [fg, setFg] = useState("#4f46e5");
  const r = contrastOf(bg, fg, cvd);
  return (
    <motion.div
      drag
      dragMomentum={false}
      className="fixed bottom-4 right-4 z-30 w-72 cursor-grab rounded-lg border border-neutral-300 bg-white p-3 shadow-lg active:cursor-grabbing"
      role="dialog"
      aria-label="Draggable contrast tester"
    >
      <div className="mb-2 flex items-center justify-between text-sm font-semibold">
        <span>Contrast tester</span>
        <div className="flex items-center gap-2" onPointerDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => {
              setBg(fg);
              setFg(bg);
            }}
            className="inline-flex items-center gap-1 rounded border border-neutral-200 px-1.5 py-0.5 text-xs font-normal hover:bg-neutral-100"
            title="Swap foreground and background"
          >
            <ArrowLeftRight className="h-3 w-3" /> Swap
          </button>
          <button className="text-xs underline" onClick={onClose}>
            close
          </button>
        </div>
      </div>
      <div className="mb-2 rounded border border-neutral-200 p-3 text-center text-lg font-bold" style={{ background: bg, color: fg }}>
        Aa Sample
      </div>
      <div className="flex items-center gap-3 text-xs" onPointerDown={(e) => e.stopPropagation()}>
        <label className="space-y-0.5">
          <span>Text</span>
          <input type="color" className="block h-7 w-10 cursor-pointer" value={fg} onChange={(e) => setFg(e.target.value)} />
        </label>
        <label className="space-y-0.5">
          <span>Background</span>
          <input type="color" className="block h-7 w-10 cursor-pointer" value={bg} onChange={(e) => setBg(e.target.value)} />
        </label>
        <div className="ml-auto text-right">
          <div className="text-base font-bold">{r.ratio.toFixed(2)}:1</div>
          <div className={`rounded px-1 font-semibold ${GS[r.grade]}`}>{r.grade}</div>
          <div className="mt-0.5 text-neutral-600">Lc {r.apca.toFixed(0)}</div>
        </div>
      </div>
    </motion.div>
  );
}

export function ContrastEngine() {
  const { tokens, theme, cvd, setCvd, setColor } = useTokenStore();
  const [all, setAll] = useState(false);
  const [tester, setTester] = useState(true);
  const [pos, setPos] = useState({ r: 0, c: 0 });
  const [sel, setSel] = useState<{ bg: string; fg: string }>({ bg: "neutral-50", fg: "neutral-500" });
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const lookup = useMemo(() => {
    const activeColors = themeColors(tokens.colors, theme);
    const m: Record<string, string> = {
      white: theme === "dark" ? tokens.colors.neutral[900] : "#ffffff",
      black: "#000000",
    };
    for (const n of RAMPS) for (const s of SHADES) m[`${n}-${s}`] = activeColors[n][s];
    return m;
  }, [tokens.colors, theme]);

  const every = Object.keys(lookup);
  const rows = all ? every : KEY_BG;
  const cols = all ? every : KEY_FG;

  const onKey = (e: KeyboardEvent, r: number, c: number) => {
    const d: Record<string, [number, number]> = {
      ArrowRight: [0, 1],
      ArrowLeft: [0, -1],
      ArrowDown: [1, 0],
      ArrowUp: [-1, 0],
    };
    const mv = d[e.key];
    if (!mv) return;
    e.preventDefault();
    const nr = Math.min(Math.max(r + mv[0], 0), rows.length - 1);
    const nc = Math.min(Math.max(c + mv[1], 0), cols.length - 1);
    setPos({ r: nr, c: nc });
    refs.current[`${nr}-${nc}`]?.focus();
  };

  const applySuggestedFix = (hex: string) => {
    const parsed = parseTokenName(sel.fg);
    if (!parsed) return;
    setColor(parsed.ramp, parsed.shade, hex);
  };

  return (
    <section aria-labelledby="ce-h" className="space-y-4">
      <h1 id="ce-h" className="text-2xl font-bold">
        Contrast &amp; Accessibility Lab
      </h1>
      <p className="text-sm text-neutral-700">
        Rows are backgrounds, columns are text (reflecting the active <strong>{theme}</strong> theme). Arrow keys move; Enter inspects.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />
          All {every.length} tokens
        </label>
        <label className="flex items-center gap-2 text-sm">
          Vision
          <select
            className="rounded-md border border-neutral-300 bg-white px-2 py-1"
            value={cvd}
            onChange={(e) => setCvd(e.target.value as CvdMode)}
          >
            {(Object.keys(CVD_LABEL) as CvdMode[]).map((m) => (
              <option key={m} value={m}>
                {CVD_LABEL[m]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={tester} onChange={(e) => setTester(e.target.checked)} />
          Floating tester
        </label>
      </div>
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table role="grid" aria-label="Contrast matrix" className="border-collapse text-xs">
          <thead>
            <tr>
              <th scope="col" className="p-2 text-left">
                bg \ text
              </th>
              {cols.map((c) => (
                <th key={c} scope="col" className="p-2 font-medium">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((bg, r) => (
              <tr key={bg}>
                <th scope="row" className="whitespace-nowrap p-2 text-left font-medium">
                  {bg}
                </th>
                {cols.map((fg, c) => {
                  const res = contrastOf(lookup[bg], lookup[fg], cvd);
                  return (
                    <td key={fg} role="gridcell" className="p-0.5">
                      <button
                        ref={(el) => {
                          refs.current[`${r}-${c}`] = el;
                        }}
                        tabIndex={pos.r === r && pos.c === c ? 0 : -1}
                        onKeyDown={(e) => onKey(e, r, c)}
                        onFocus={() => setPos({ r, c })}
                        onClick={() => setSel({ bg, fg })}
                        aria-label={`${fg} on ${bg}: ${res.ratio.toFixed(2)}, ${res.grade}, APCA ${res.apca.toFixed(0)}`}
                        className={`flex h-14 w-20 flex-col items-center justify-center rounded border ${
                          sel.bg === bg && sel.fg === fg ? "border-brand-600 ring-2 ring-brand-400" : "border-neutral-200"
                        }`}
                        style={{ background: lookup[bg], color: lookup[fg] }}
                      >
                        <span className="text-base font-semibold leading-none">Aa</span>
                        <span className="mt-1 text-[10px]">
                          {res.ratio.toFixed(1)} · Lc{res.apca.toFixed(0)}
                        </span>
                        {res.grade === "Fail" && <span className="text-[9px] font-bold">FAIL</span>}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card">
        <h2 className="mb-2 font-semibold">
          {sel.fg} on {sel.bg}
        </h2>
        <Analysis
          bg={lookup[sel.bg]}
          fg={lookup[sel.fg]}
          fgToken={sel.fg}
          cvd={cvd}
          onApplyFix={theme === "light" ? applySuggestedFix : undefined}
        />
      </div>
      {tester && <Tester cvd={cvd} onClose={() => setTester(false)} />}
    </section>
  );
}
