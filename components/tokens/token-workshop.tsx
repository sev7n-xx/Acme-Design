"use client";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Check, Copy, RotateCcw } from "lucide-react";
import { useTokenStore } from "@/lib/state/token-store";
import { PRESETS, RAMPS, RAMP_LABEL, SHADES, type Bezier, type RampName } from "@/lib/tokens/schema";
import { flattenTokens } from "@/lib/tokens/engine";
import { contrastOf } from "@/lib/color";

const RULES: { re: RegExp; uses: string[] }[] = [
  { re: /^--color-brand-(500|600|700)$/, uses: ["Button · primary background", "Links & focus ring", "Chart series 1", "Studio · brand gradient"] },
  { re: /^--color-brand-(50|100|200)$/, uses: ["Badge · tint surface", "Alert · info surface", "Soft gradient"] },
  { re: /^--color-brand-/, uses: ["Gradient stops", "Active nav indicator", "Dark-theme accents"] },
  { re: /^--color-secondary-/, uses: ["Secondary button", "Chart series 2", "Info badge"] },
  { re: /^--color-accent-/, uses: ["Highlights & promos", "Alert · warning", "Chart series 3", "Studio accent shapes"] },
  { re: /^--color-neutral-(50|100|200)$/, uses: ["Page background", "Card borders", "Input borders", "Table stripes"] },
  { re: /^--color-neutral-(300|400|500)$/, uses: ["Muted text", "Dividers", "Disabled states", "Placeholders"] },
  { re: /^--color-neutral-/, uses: ["Body text", "Headings", "Dark surfaces", "Code blocks"] },
  { re: /^--radius-/, uses: ["Button", "Card", "Input", "Badge", "Export drawer"] },
  { re: /^--shadow-/, uses: ["Card elevation", "Popovers", "Sandbox dashboard"] },
  { re: /^--space-/, uses: ["Layout gaps", "Component padding", "Grid gutters"] },
];
const consumers = (v: string) => RULES.filter((r) => r.re.test(v)).flatMap((r) => r.uses);

function Chip({ hex }: { hex: string }) {
  const w = contrastOf("#ffffff", hex).ratio;
  const k = contrastOf("#000000", hex).ratio;
  const c = (r: number) =>
    r >= 7
      ? "bg-green-100 text-green-900"
      : r >= 4.5
        ? "bg-emerald-100 text-emerald-900"
        : r >= 3
          ? "bg-amber-100 text-amber-900"
          : "bg-red-100 text-red-900";
  return (
    <span
      className="mt-1 flex justify-center gap-0.5 text-[9px] font-semibold"
      title="Contrast of this colour as text on white (W) and on black (K)"
    >
      <span className={`rounded px-1 ${c(w)}`}>W{w.toFixed(1)}</span>
      <span className={`rounded px-1 ${c(k)}`}>K{k.toFixed(1)}</span>
    </span>
  );
}

function CurveEditor({ name }: { name: RampName }) {
  const ramp = useTokenStore((s) => s.tokens.ramps[name]);
  const setRamp = useTokenStore((s) => s.setRamp);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<0 | 1 | null>(null);
  const S = 200,
    c = ramp.curve;
  const move = (i: 0 | 1, x: number, y: number) => {
    const n: Bezier = [...c];
    n[i * 2] = Math.min(Math.max(x, 0), 1);
    n[i * 2 + 1] = Math.min(Math.max(y, 0), 1);
    setRamp(name, { curve: n });
  };
  const onMove = (e: PointerEvent) => {
    if (drag.current === null || !svg.current) return;
    const r = svg.current.getBoundingClientRect();
    move(drag.current, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  const onKey = (i: 0 | 1) => (e: KeyboardEvent) => {
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-0.02, 0],
      ArrowRight: [0.02, 0],
      ArrowUp: [0, -0.02],
      ArrowDown: [0, 0.02],
    };
    const m = d[e.key];
    if (!m) return;
    e.preventDefault();
    move(i, c[i * 2] + m[0], c[i * 2 + 1] + m[1]);
  };
  const h = (i: 0 | 1) => (
    <circle
      key={i}
      cx={c[i * 2] * S}
      cy={c[i * 2 + 1] * S}
      r={8}
      tabIndex={0}
      role="slider"
      aria-label={`Lightness curve handle ${i + 1}`}
      aria-valuetext={`x ${c[i * 2].toFixed(2)}, y ${c[i * 2 + 1].toFixed(2)}`}
      className="cursor-grab fill-brand-600 stroke-white"
      strokeWidth={2}
      onKeyDown={onKey(i)}
      onPointerDown={(e) => {
        drag.current = i;
        (e.target as Element).setPointerCapture(e.pointerId);
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
    />
  );
  return (
    <svg
      ref={svg}
      viewBox={`-10 -10 ${S + 20} ${S + 20}`}
      className="w-full max-w-[220px] touch-none rounded border border-neutral-200 bg-neutral-50"
      onPointerMove={onMove}
      role="group"
      aria-label={`${RAMP_LABEL[name]} lightness curve`}
    >
      <line x1={0} y1={0} x2={c[0] * S} y2={c[1] * S} className="stroke-neutral-400" strokeDasharray="3 3" />
      <line x1={S} y1={S} x2={c[2] * S} y2={c[3] * S} className="stroke-neutral-400" strokeDasharray="3 3" />
      <path d={`M0 0 C${c[0] * S} ${c[1] * S} ${c[2] * S} ${c[3] * S} ${S} ${S}`} fill="none" className="stroke-brand-700" strokeWidth={3} />
      {h(0)}
      {h(1)}
      <text x={2} y={-1} fontSize={8} className="fill-neutral-500">
        light
      </text>
      <text x={S - 18} y={S + 8} fontSize={8} className="fill-neutral-500">
        dark
      </text>
    </svg>
  );
}

export function TokenWorkshop() {
  const { tokens, preset, applyPreset, setRamp, setColor, setValue, reset, theme } = useTokenStore();
  const [sel, setSel] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const flat = flattenTokens(tokens, theme);
  const slider = (label: string, v: number, min: number, max: number, step: number, on: (n: number) => void) => (
    <label className="block text-xs">
      <span className="flex justify-between">
        <span>{label}</span>
        <span className="font-mono">{v}</span>
      </span>
      <input type="range" className="w-full" min={min} max={max} step={step} value={v} onChange={(e) => on(Number(e.target.value))} />
    </label>
  );
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Token Workshop</h1>
        <button className="btn-ghost" onClick={reset}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          Reset
        </button>
      </div>
      <section aria-labelledby="pre">
        <h2 id="pre" className="mb-2 font-semibold">
          Brand profiles
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(PRESETS).map(([id, p]) => (
            <button
              key={id}
              onClick={() => applyPreset(id)}
              aria-pressed={preset === id}
              className={`card text-left transition hover:shadow-md ${preset === id ? "!border-brand-600 ring-2 ring-brand-300" : ""}`}
            >
              <span className="mb-2 flex h-6 overflow-hidden rounded">
                {RAMPS.map((n) => (
                  <span key={n} className="flex-1" style={{ background: p.bases[n] }} />
                ))}
              </span>
              <span className="block text-sm font-semibold">{p.label}</span>
              <span className="text-xs text-neutral-600">{p.blurb}</span>
            </button>
          ))}
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6">
          {RAMPS.map((n) => {
            const r = tokens.ramps[n];
            return (
              <section key={n} className="card" aria-labelledby={`r-${n}`}>
                <h2 id={`r-${n}`} className="mb-3 font-semibold">
                  {RAMP_LABEL[n]} ramp
                </h2>
                <div className="grid gap-4 sm:grid-cols-[220px_1fr]">
                  <CurveEditor name={n} />
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-xs">
                      Base hue
                      <input type="color" value={r.base} onChange={(e) => setRamp(n, { base: e.target.value })} aria-label={`${n} base colour`} />
                      <span className="font-mono text-neutral-600">{r.base}</span>
                    </label>
                    {slider("Hue rotation (°)", r.hueShift, -60, 60, 1, (v) => setRamp(n, { hueShift: v }))}
                    {slider("Chroma", r.chroma, 0.1, 1.8, 0.05, (v) => setRamp(n, { chroma: v }))}
                    <p className="text-xs text-neutral-500">Drag the curve handles to shape lightness from shade 50 to 950.</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-11">
                  {SHADES.map((s) => {
                    const v = `--color-${n}-${s}`;
                    return (
                      <div key={s} className="text-center text-xs">
                        <button
                          onClick={() => setSel(v)}
                          aria-label={`Inspect ${n} ${s}`}
                          aria-pressed={sel === v}
                          className={`h-12 w-full rounded border ${
                            sel === v ? "border-brand-600 ring-2 ring-brand-400" : "border-neutral-300"
                          }`}
                          style={{ background: tokens.colors[n][s] }}
                        />
                        <input
                          type="color"
                          aria-label={`Edit ${n} ${s}`}
                          className="mt-1 h-5 w-full cursor-pointer"
                          value={tokens.colors[n][s]}
                          onChange={(e) => setColor(n, s, e.target.value)}
                        />
                        {s}
                        <Chip hex={tokens.colors[n][s]} />
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
          <section className="grid gap-4 md:grid-cols-3">
            {(["radii", "spacing", "shadows"] as const).map((sec) => (
              <div key={sec} className="card">
                <h2 className="mb-2 font-semibold capitalize">{sec}</h2>
                {Object.entries(tokens[sec]).map(([k, v]) => {
                  const name = `--${sec === "radii" ? "radius" : sec === "spacing" ? "space" : "shadow"}-${k}`;
                  return (
                    <div key={k} className="mb-1 flex items-center gap-2 text-sm">
                      <button className="w-10 text-left font-mono underline decoration-dotted" onClick={() => setSel(name)}>
                        {k}
                      </button>
                      <input
                        aria-label={`${sec} ${k}`}
                        className="min-w-0 flex-1 rounded border border-neutral-300 bg-white px-2 py-1 font-mono text-xs"
                        value={v}
                        onChange={(e) => setValue(sec, k, e.target.value)}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </section>
        </div>
        <aside className="card h-fit lg:sticky lg:top-24" aria-live="polite" aria-labelledby="dep">
          <h2 id="dep" className="font-semibold">
            Dependency explorer
          </h2>
          {!sel ? (
            <p className="mt-2 text-sm text-neutral-600">Select any swatch or token name to see what consumes it.</p>
          ) : (
            <div className="mt-2 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-1 rounded bg-neutral-100 px-2 py-1">
                <code className="break-all text-xs">{sel}</code>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(`var(${sel})`);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1200);
                  }}
                  className="shrink-0 rounded p-1 text-neutral-600 hover:bg-neutral-200"
                  title="Copy CSS var()"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
              <div className="flex items-center gap-2 font-mono text-xs text-neutral-600">
                {flat[sel]?.startsWith("#") && (
                  <span className="h-3.5 w-3.5 rounded border border-neutral-300" style={{ background: flat[sel] }} />
                )}
                <span>{flat[sel] ?? "—"}</span>
              </div>
              <p className="font-medium">Consumed by</p>
              <ul className="list-disc pl-5 text-neutral-700">
                {consumers(sel).map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
              <p className="text-xs text-neutral-500">
                Also exported as <code>{sel.replace(/^--/, "").replace(/-/g, ".")}</code> in W3C tokens.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
