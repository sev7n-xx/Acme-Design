"use client";
import { useRef, useState, type PointerEvent } from "react";
import { motion, useAnimationControls } from "framer-motion";
import { Check, Copy, GripHorizontal, Play, RotateCcw } from "lucide-react";
import { useTokenStore } from "@/lib/state/token-store";
import { defaultTokens, type Bezier } from "@/lib/tokens/schema";

export function MotionTokens() {
  const m = useTokenStore((s) => s.tokens.motion);
  const setDuration = useTokenStore((s) => s.setDuration);
  const setEasing = useTokenStore((s) => s.setEasing);

  const easingKeys = Object.keys(m.easing);
  const [selectedKey, setSelectedKey] = useState<string>(easingKeys[0] ?? "spring");
  const [dur, setDur] = useState("base");
  const [raceTick, setRaceTick] = useState(0);
  const [sp, setSp] = useState({ stiffness: 260, damping: 18, mass: 1 });
  const [copied, setCopied] = useState("");

  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragHandle, setDragHandle] = useState<0 | 1 | null>(null);
  const cardControls = useAnimationControls();

  const activeKey = m.easing[selectedKey] ? selectedKey : easingKeys[0] ?? "spring";
  const activeCurve: Bezier = m.easing[activeKey] ?? [0.34, 1.3, 0.64, 1];

  const triggerRace = () => setRaceTick((t) => t + 1);

  const triggerImpulse = async () => {
    await cardControls.start({
      y: -36,
      scale: 1.04,
      rotate: -3,
      transition: { duration: 0.12, ease: "easeOut" },
    });
    cardControls.start({
      y: 0,
      scale: 1,
      rotate: 0,
      transition: { type: "spring", stiffness: sp.stiffness, damping: sp.damping, mass: sp.mass },
    });
  };

  const updateHandle = (idx: 0 | 1, clientX: number, clientY: number) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const pad = 24;
    const w = rect.width - pad * 2;
    const h = rect.height - pad * 2;
    const nx = Math.max(0, Math.min(1, (clientX - rect.left - pad) / w));
    const ny = Math.max(-0.6, Math.min(1.6, 1 - (clientY - rect.top - pad) / h));
    const next: Bezier = [...activeCurve];
    next[idx * 2] = Number(nx.toFixed(2));
    next[idx * 2 + 1] = Number(ny.toFixed(2));
    setEasing(activeKey, next);
  };

  const onSvgMove = (e: PointerEvent<SVGSVGElement>) => {
    if (dragHandle === null) return;
    updateHandle(dragHandle, e.clientX, e.clientY);
  };

  const fm = `export const motionTokens = {
  duration: ${JSON.stringify(
    Object.fromEntries(Object.entries(m.duration).map(([k, v]) => [k, v / 1000]))
  )},
  ease: ${JSON.stringify(m.easing)},
  spring: { type: "spring", stiffness: ${sp.stiffness}, damping: ${sp.damping}, mass: ${sp.mass} },
} as const;
// <motion.div transition={{ duration: motionTokens.duration.base, ease: motionTokens.ease["brand-snappy"] }} />`;

  const tw = `// tailwind.config.js → theme.extend
transitionDuration: ${JSON.stringify(
    Object.fromEntries(Object.entries(m.duration).map(([k, v]) => [k, `${v}ms`])),
    null,
    2
  )},
transitionTimingFunction: ${JSON.stringify(
    Object.fromEntries(Object.entries(m.easing).map(([k, v]) => [k, `cubic-bezier(${v.join(", ")})`])),
    null,
    2
  )},`;

  const copy = async (k: string, v: string) => {
    await navigator.clipboard.writeText(v);
    setCopied(k);
    setTimeout(() => setCopied(""), 1200);
  };

  const sl = (label: string, k: keyof typeof sp, min: number, max: number, step: number) => (
    <label className="block text-sm">
      <span className="flex justify-between">
        <span>{label}</span>
        <span className="font-mono">{sp[k]}</span>
      </span>
      <input
        type="range"
        className="w-full"
        min={min}
        max={max}
        step={step}
        value={sp[k]}
        onChange={(e) => setSp({ ...sp, [k]: Number(e.target.value) })}
      />
    </label>
  );

  // SVG coordinates (200x200 box with 24px padding -> 152px inner square)
  const p1 = { x: 24 + activeCurve[0] * 152, y: 176 - activeCurve[1] * 152 };
  const p2 = { x: 24 + activeCurve[2] * 152, y: 176 - activeCurve[3] * 152 };
  const defaultCurveForActive: Bezier = defaultTokens.motion.easing[activeKey] ?? [0.34, 1.3, 0.64, 1];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Motion Tokens</h1>

      {/* Easing Race + Interactive Cubic-Bezier Graph */}
      <section className="card" aria-labelledby="ea">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="ea" className="font-semibold">
              Easing &amp; duration race
            </h2>
            <p className="text-xs text-neutral-600">
              Select any easing token to sculpt its cubic-bezier curve, or race all tracks side-by-side.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div role="radiogroup" aria-label="Duration" className="flex gap-1">
              {Object.entries(m.duration).map(([k, v]) => (
                <button
                  key={k}
                  role="radio"
                  aria-checked={dur === k}
                  onClick={() => setDur(k)}
                  className={dur === k ? "btn" : "btn-ghost"}
                >
                  {k} · {v}ms
                </button>
              ))}
            </div>
            <button className="btn" onClick={triggerRace}>
              <Play className="h-4 w-4" aria-hidden />
              Race All
            </button>
          </div>
        </div>

        <label className="mb-4 block max-w-xs text-sm">
          <span className="flex justify-between">
            <span>Edit {dur} duration</span>
            <span className="font-mono">{m.duration[dur]}ms</span>
          </span>
          <input
            type="range"
            className="w-full"
            min={50}
            max={1200}
            step={10}
            value={m.duration[dur]}
            onChange={(e) => setDuration(dur, Number(e.target.value))}
          />
        </label>

        <div className="grid gap-6 lg:grid-cols-[1fr_240px]">
          <div className="space-y-2.5">
            {Object.entries(m.easing).map(([k, b]) => {
              const selected = k === activeKey;
              return (
                <div
                  key={k}
                  onClick={() => setSelectedKey(k)}
                  className={`cursor-pointer rounded-lg border p-2.5 transition ${
                    selected ? "border-brand-600 bg-brand-50/40" : "border-neutral-200 hover:border-neutral-300"
                  }`}
                >
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{k}</span>
                    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                      {b.map((v, i) => (
                        <input
                          key={i}
                          type="number"
                          step={0.01}
                          min={i % 2 === 0 ? 0 : -1}
                          max={i % 2 === 0 ? 1 : 2}
                          aria-label={`${k} bezier ${i + 1}`}
                          className="w-14 rounded border border-neutral-300 bg-white px-1 py-0.5 font-mono text-xs"
                          value={v}
                          onChange={(e) => {
                            const raw = Number(e.target.value);
                            if (Number.isNaN(raw)) return;
                            const clamped = i % 2 === 0 ? Math.max(0, Math.min(1, raw)) : Math.max(-1, Math.min(2, raw));
                            const n = [...b] as typeof b;
                            n[i] = clamped;
                            setEasing(k, n);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="relative h-8 overflow-hidden rounded-full border border-neutral-200 bg-neutral-100 px-1">
                    <motion.div
                      key={`${k}-${raceTick}-${dur}-${m.duration[dur]}`}
                      className="absolute left-1 top-1 h-6 w-6 rounded-full bg-brand-600 shadow-sm"
                      initial={{ left: "4px" }}
                      animate={{ left: raceTick > 0 ? "calc(100% - 1.75rem)" : "4px" }}
                      transition={{ duration: m.duration[dur] / 1000, ease: b }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Visual Cubic-Bezier Editor */}
          <div className="flex flex-col items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50 p-3">
            <div className="flex w-full items-center justify-between text-xs">
              <span className="font-semibold">{activeKey}</span>
              <button
                type="button"
                onClick={() => setEasing(activeKey, defaultCurveForActive)}
                className="inline-flex items-center gap-1 text-neutral-600 hover:text-neutral-900"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>
            <svg
              ref={svgRef}
              viewBox="0 0 200 200"
              onPointerMove={onSvgMove}
              onPointerUp={() => setDragHandle(null)}
              onPointerLeave={() => setDragHandle(null)}
              className="my-2 h-44 w-44 touch-none select-none"
              role="group"
              aria-label={`${activeKey} cubic-bezier curve editor`}
            >
              <rect x="24" y="24" width="152" height="152" fill="none" className="stroke-neutral-300" strokeWidth="1" />
              <line x1="24" y1="176" x2="176" y2="24" className="stroke-neutral-300" strokeDasharray="3 3" />
              <line x1="24" y1="176" x2={p1.x} y2={p1.y} className="stroke-brand-500" strokeWidth="1.5" />
              <line x1="176" y1="24" x2={p2.x} y2={p2.y} className="stroke-accent-500" strokeWidth="1.5" />
              <path
                d={`M 24 176 C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, 176 24`}
                fill="none"
                className="stroke-neutral-900"
                strokeWidth="2.5"
              />
              <circle
                cx={p1.x}
                cy={p1.y}
                r="7"
                className="cursor-grab fill-brand-600 stroke-white active:cursor-grabbing"
                strokeWidth="2"
                onPointerDown={(e) => {
                  setDragHandle(0);
                  (e.target as Element).setPointerCapture(e.pointerId);
                }}
              />
              <circle
                cx={p2.x}
                cy={p2.y}
                r="7"
                className="cursor-grab fill-accent-500 stroke-white active:cursor-grabbing"
                strokeWidth="2"
                onPointerDown={(e) => {
                  setDragHandle(1);
                  (e.target as Element).setPointerCapture(e.pointerId);
                }}
              />
            </svg>
            <p className="text-center text-[11px] text-neutral-600">Drag handles to adjust curve overshoot.</p>
          </div>
        </div>
      </section>

      {/* Interactive Pointer-Draggable Spring Physics Playground */}
      <section className="card" aria-labelledby="ph">
        <h2 id="ph" className="mb-3 font-semibold">
          Spring physics playground
        </h2>
        <div className="grid gap-4 md:grid-cols-[1fr_260px]">
          <div className="relative flex h-72 items-center justify-center overflow-hidden rounded-lg border border-dashed border-neutral-300 bg-neutral-100">
            <span className="absolute left-3 top-3 font-mono text-[11px] text-neutral-500">
              DRAG &amp; THROW CARD OR TEST IMPULSE
            </span>
            <motion.div
              drag
              dragSnapToOrigin
              dragElastic={0.35}
              animate={cardControls}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: sp.stiffness, damping: sp.damping, mass: sp.mass }}
              className="cursor-grab select-none rounded-lg bg-brand-700 px-6 py-4 text-center text-neutral-50 shadow-lg active:cursor-grabbing"
            >
              <div className="flex items-center justify-center gap-1.5 text-lg font-bold">
                <GripHorizontal className="h-4 w-4 opacity-75" aria-hidden />
                <span>Acme</span>
              </div>
              <div className="text-xs opacity-90">Drag &amp; release me</div>
            </motion.div>
            <div className="absolute inset-x-0 bottom-0 h-2 bg-neutral-300" />
          </div>
          <div className="space-y-3">
            {sl("Stiffness", "stiffness", 20, 600, 10)}
            {sl("Damping", "damping", 1, 60, 1)}
            {sl("Mass", "mass", 0.2, 5, 0.1)}
            <button className="btn w-full justify-center" onClick={triggerImpulse}>
              Test Impulse Bounce
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {(
          [
            ["fm", "Framer Motion config", fm],
            ["tw", "Tailwind extension", tw],
          ] as const
        ).map(([k, l, code]) => (
          <div key={k} className="card">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold">{l}</h2>
              <button className="btn-ghost" onClick={() => copy(k, code)}>
                {copied === k ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                {copied === k ? "Copied" : "Copy"}
              </button>
            </div>
            <pre tabIndex={0} className="max-h-64 overflow-auto rounded-md bg-neutral-900 p-3 text-xs text-neutral-50">
              {code}
            </pre>
          </div>
        ))}
      </section>
    </div>
  );
}
