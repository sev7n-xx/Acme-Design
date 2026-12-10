"use client";
import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useTokenStore } from "@/lib/state/token-store";
import type { FontId } from "@/lib/tokens/schema";

const FONTS: Record<
  FontId,
  { wght: [number, number]; wdth: boolean; slnt: boolean; opsz: [number, number] | null; url: string; ff: string }
> = {
  "Roboto Flex": {
    wght: [100, 900],
    wdth: true,
    slnt: true,
    opsz: [8, 72],
    url: "Roboto+Flex:opsz,slnt,wdth,wght@8..144,-10..0,25..151,100..1000",
    ff: '"Roboto Flex", sans-serif',
  },
  Inter: {
    wght: [100, 900],
    wdth: false,
    slnt: false,
    opsz: [14, 32],
    url: "Inter:opsz,wght@14..32,100..900",
    ff: '"Inter", sans-serif',
  },
  "Playfair Display": {
    wght: [400, 900],
    wdth: false,
    slnt: false,
    opsz: null,
    url: "Playfair+Display:wght@400..900",
    ff: '"Playfair Display", serif',
  },
};

function Slider({
  label,
  min,
  max,
  step,
  value,
  unit,
  disabled,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit: string;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <label className={`block text-sm ${disabled ? "opacity-40" : ""}`}>
      <span className="flex justify-between">
        <span>
          {label}
          {disabled && " (n/a)"}
        </span>
        <span className="font-mono">
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        disabled={disabled}
        className="w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={`${value}${unit}`}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function TypographyLab() {
  const font = useTokenStore((s) => s.tokens.typography.font);
  const setFont = useTokenStore((s) => s.setFont);
  const spec = FONTS[font];

  const [ax, setAx] = useState({ wght: 400, wdth: 100, slnt: 0, opsz: 14, track: 0, lh: 1.4 });
  const [f, setF] = useState({ min: 16, max: 24, minVw: 320, maxVw: 1280, ratioMin: 1.2, ratioMax: 1.333, vw: 768 });
  const [copied, setCopied] = useState("");
  const [texts, setTexts] = useState({
    h: "Design systems, in motion",
    s: "One source of truth for every surface",
    b: "Body copy stays legible across devices because every size is derived from a fluid scale.",
    c: "Caption · updated today",
    code: "const token = var(--color-brand-600);",
  });

  const seta = (k: keyof typeof ax) => (v: number) => setAx((a) => ({ ...a, [k]: v }));
  const setf = (k: keyof typeof f) => (v: number) => setF((a) => ({ ...a, [k]: v }));

  const wght = Math.min(Math.max(ax.wght, spec.wght[0]), spec.wght[1]);
  const variation = [
    `"wght" ${wght}`,
    spec.wdth && `"wdth" ${ax.wdth}`,
    spec.slnt && `"slnt" ${ax.slnt}`,
    spec.opsz && `"opsz" ${Math.min(Math.max(ax.opsz, spec.opsz[0]), spec.opsz[1])}`,
  ]
    .filter(Boolean)
    .join(", ");

  const base = `font-family: ${spec.ff};
font-variation-settings: ${variation};
letter-spacing: ${ax.track}em;
line-height: ${ax.lh};`;
  const tw = `// tailwind.config.js → theme.extend
fontFamily: { brand: [${JSON.stringify(font)}, "sans-serif"] },
// utility: font-[family-name:var(--font-sans)] tracking-[${ax.track}em] leading-[${ax.lh}]
// style: { fontVariationSettings: '${variation}' }`;
  const ff = `@import url("https://fonts.googleapis.com/css2?family=${spec.url}&display=swap");

@font-face {
  font-family: "${font}";
  font-weight: ${spec.wght[0]} ${spec.wght[1]};
  font-style: normal;
  font-display: swap;
  src: local("${font}"); /* self-host: replace with url(/fonts/...woff2) */
}`;

  const copy = async (k: string, v: string) => {
    await navigator.clipboard.writeText(v);
    setCopied(k);
    setTimeout(() => setCopied(""), 1200);
  };

  const clampFor = (min: number, max: number) => {
    const span = Math.max(f.maxVw - f.minVw, 1);
    const slope = (max - min) / span;
    const inter = min - slope * f.minVw;
    return {
      css: `clamp(${(min / 16).toFixed(3)}rem, ${(inter / 16).toFixed(3)}rem + ${(slope * 100).toFixed(3)}vw, ${(max / 16).toFixed(3)}rem)`,
      at: (vw: number) => Math.min(Math.max(inter + slope * vw, min), max),
    };
  };

  const steps = useMemo(
    () => [-2, -1, 0, 1, 2, 3, 4].map((n) => ({ n, min: f.min * f.ratioMin ** n, max: f.max * f.ratioMax ** n })),
    [f.min, f.max, f.ratioMin, f.ratioMax]
  );
  const cur = clampFor(f.min, f.max);

  // Graph geometry
  const G = { w: 560, h: 220, p: 36 };
  const x0 = f.minVw - 160;
  const x1 = f.maxVw + 240;
  const maxY = Math.max(...steps.map((s) => s.max)) * 1.05;
  const gx = (vw: number) => G.p + ((vw - x0) / (x1 - x0)) * (G.w - G.p * 2);
  const gy = (px: number) => G.h - G.p - (px / maxY) * (G.h - G.p * 2);
  const path = (min: number, max: number) => {
    const c = clampFor(min, max);
    return Array.from({ length: 41 }, (_, i) => {
      const vw = x0 + ((x1 - x0) * i) / 40;
      return `${i ? "L" : "M"}${gx(vw).toFixed(1)} ${gy(c.at(vw)).toFixed(1)}`;
    }).join(" ");
  };

  const style = { fontVariationSettings: variation, letterSpacing: `${ax.track}em`, lineHeight: ax.lh, fontFamily: spec.ff };
  const Edit = ({ k, className, style: st }: { k: keyof typeof texts; className?: string; style?: React.CSSProperties }) => (
    <div
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      role="textbox"
      aria-label={`Editable ${k} specimen`}
      className={`rounded outline-offset-2 hover:bg-neutral-100 ${className ?? ""}`}
      style={{ ...style, ...st }}
      onBlur={(e) => setTexts((t) => ({ ...t, [k]: e.currentTarget.textContent ?? "" }))}
    >
      {texts[k]}
    </div>
  );

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Typography Lab</h1>
      <section className="card" aria-labelledby="vf">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 id="vf" className="font-semibold">
            Variable specimen
          </h2>
          <label className="text-sm">
            Font{" "}
            <select
              className="ml-1 rounded border border-neutral-300 bg-white px-2 py-1"
              value={font}
              onChange={(e) => setFont(e.target.value as FontId)}
            >
              {(Object.keys(FONTS) as FontId[]).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Slider label="Weight" min={100} max={900} step={1} value={wght} unit="" onChange={seta("wght")} />
          <Slider label="Width" min={75} max={125} step={1} value={ax.wdth} unit="%" disabled={!spec.wdth} onChange={seta("wdth")} />
          <Slider label="Slant" min={-10} max={0} step={1} value={ax.slnt} unit="°" disabled={!spec.slnt} onChange={seta("slnt")} />
          <Slider label="Optical size" min={8} max={72} step={1} value={ax.opsz} unit="pt" disabled={!spec.opsz} onChange={seta("opsz")} />
          <Slider label="Tracking" min={-0.05} max={0.2} step={0.005} value={ax.track} unit="em" onChange={seta("track")} />
          <Slider label="Line-height" min={1} max={2} step={0.05} value={ax.lh} unit="" onChange={seta("lh")} />
        </div>
        <div className="mt-6 space-y-3">
          <Edit k="h" className="break-words text-4xl font-bold" style={{ fontWeight: wght }} />
          <Edit k="s" className="text-xl" style={{ fontWeight: Math.max(wght - 100, spec.wght[0]) }} />
          <Edit k="b" className="max-w-prose text-base" style={{ fontWeight: wght }} />
          <Edit k="c" className="text-xs text-neutral-600" style={{ fontWeight: wght }} />
          <div
            contentEditable
            suppressContentEditableWarning
            spellCheck={false}
            role="textbox"
            aria-label="Editable code specimen"
            className="rounded bg-neutral-900 p-2 font-mono text-sm text-neutral-50"
            onBlur={(e) => setTexts((t) => ({ ...t, code: e.currentTarget.textContent ?? "" }))}
          >
            {texts.code}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => copy("css", base)}>
            {copied === "css" ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied === "css" ? "Copied" : "Copy CSS"}
          </button>
          <button className="btn-ghost" onClick={() => copy("tw", tw)}>
            {copied === "tw" ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied === "tw" ? "Copied" : "Copy Tailwind"}
          </button>
          <button className="btn-ghost" onClick={() => copy("ff", ff)}>
            {copied === "ff" ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied === "ff" ? "Copied" : "Export @font-face"}
          </button>
        </div>
        <pre className="mt-3 overflow-auto rounded-md bg-neutral-900 p-3 text-xs text-neutral-50">{base}</pre>
      </section>
      <section className="card" aria-labelledby="fl">
        <h2 id="fl" className="mb-3 font-semibold">
          Fluid scale
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Slider label="Min size" min={12} max={24} step={1} value={f.min} unit="px" onChange={setf("min")} />
          <Slider label="Max size" min={16} max={36} step={1} value={f.max} unit="px" onChange={setf("max")} />
          <Slider label="Min viewport" min={320} max={640} step={10} value={f.minVw} unit="px" onChange={setf("minVw")} />
          <Slider label="Max viewport" min={768} max={1920} step={10} value={f.maxVw} unit="px" onChange={setf("maxVw")} />
          <Slider label="Min ratio" min={1.1} max={1.5} step={0.01} value={f.ratioMin} unit="" onChange={setf("ratioMin")} />
          <Slider label="Max ratio" min={1.1} max={1.7} step={0.01} value={f.ratioMax} unit="" onChange={setf("ratioMax")} />
        </div>
        <div className="mt-4">
          <Slider
            label="Simulated viewport"
            min={x0}
            max={x1}
            step={10}
            value={Math.min(Math.max(f.vw, x0), x1)}
            unit="px"
            onChange={setf("vw")}
          />
        </div>
        <div className="mt-3 overflow-x-auto">
          <svg viewBox={`0 0 ${G.w} ${G.h}`} className="w-full min-w-[420px]" role="img" aria-label="Fluid type curves: font size versus viewport width">
            <line x1={G.p} y1={G.h - G.p} x2={G.w - G.p} y2={G.h - G.p} className="stroke-neutral-400" />
            <line x1={G.p} y1={G.p} x2={G.p} y2={G.h - G.p} className="stroke-neutral-400" />
            {[f.minVw, f.maxVw].map((v) => (
              <g key={v}>
                <line x1={gx(v)} y1={G.p} x2={gx(v)} y2={G.h - G.p} className="stroke-neutral-300" strokeDasharray="4 4" />
                <text x={gx(v)} y={G.h - 14} fontSize={10} textAnchor="middle" className="fill-neutral-600">
                  {v}px
                </text>
              </g>
            ))}
            {steps.map(({ n, min, max }) => (
              <path key={n} d={path(min, max)} fill="none" className={n === 0 ? "stroke-brand-600" : "stroke-neutral-400"} strokeWidth={n === 0 ? 3 : 1.25} />
            ))}
            <line x1={gx(f.vw)} y1={G.p} x2={gx(f.vw)} y2={G.h - G.p} className="stroke-accent-500" strokeWidth={2} />
            <circle cx={gx(f.vw)} cy={gy(cur.at(f.vw))} r={5} className="fill-accent-500" />
            <text x={gx(f.vw) + 6} y={G.p + 10} fontSize={10} className="fill-neutral-700">
              {f.vw}px → {cur.at(f.vw).toFixed(1)}px
            </text>
            <text x={G.p + 4} y={G.p - 6} fontSize={10} className="fill-neutral-600">
              font-size (px)
            </text>
          </svg>
        </div>
        {[...steps].reverse().map(({ n, min, max }) => {
          const c = clampFor(min, max);
          return (
            <div key={n} className="flex items-baseline gap-3 border-b border-neutral-200 py-2">
              <span className="w-8 shrink-0 font-mono text-xs text-neutral-500">{n}</span>
              <span className="min-w-0 flex-1 truncate" style={{ ...style, fontSize: `${c.at(f.vw)}px` }}>
                {texts.h}
              </span>
              <button
                className="btn-ghost shrink-0 !px-2 !py-1 font-mono !text-[11px]"
                onClick={() => copy(`s${n}`, `font-size: ${c.css};`)}
                aria-label={`Copy clamp for step ${n}`}
              >
                {copied === `s${n}` ? "Copied" : c.css}
              </button>
            </div>
          );
        })}
      </section>
    </div>
  );
}
