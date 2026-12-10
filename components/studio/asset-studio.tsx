"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  AlertTriangle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  AlignVerticalJustifyCenter,
  ArrowDown,
  ArrowUp,
  Circle,
  CopyPlus,
  Download,
  Eye,
  EyeOff,
  Lock,
  Minus,
  RotateCcw,
  ShieldCheck,
  Square,
  Trash2,
  Type,
  Unlock,
  Upload,
} from "lucide-react";
import { useTokenStore } from "@/lib/state/token-store";
import { RAMPS, SHADES, themeColors, type DesignTokens } from "@/lib/tokens/schema";
import { contrastOf } from "@/lib/color";
import { slug } from "@/lib/brand.config";

const PRESETS = [
  { id: "og", label: "OpenGraph 1200×630", w: 1200, h: 630 },
  { id: "tw", label: "Twitter/X Header 1500×500", w: 1500, h: 500 },
  { id: "ig", label: "Instagram Post 1080×1080", w: 1080, h: 1080 },
  { id: "slide", label: "Slide 16:9 1920×1080", w: 1920, h: 1080 },
] as const;

const FONT = '"Roboto Flex", system-ui, sans-serif';
const COLS = 12;
const margin = (w: number) => Math.round(w * 0.06);
const VEC: Record<number, [number, number, number, number]> = {
  90: [0, 0.5, 1, 0.5],
  135: [0, 0, 1, 1],
  180: [0.5, 0, 0.5, 1],
};

type Kind = "background" | "logo" | "text" | "rect" | "ellipse" | "line";
interface Layer {
  id: string;
  kind: Kind;
  name: string;
  visible: boolean;
  locked: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  fill2: string;
  text: string;
  size: number;
  weight: number;
  angle: number;
  stroke: number;
}
interface Logo {
  src: string;
  img: HTMLImageElement;
  nw: number;
  nh: number;
}
interface Box {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
type Resolve = (k: string) => string;

const L = (p: Partial<Layer> & Pick<Layer, "id" | "kind" | "name">): Layer => ({
  visible: true,
  locked: false,
  x: 0,
  y: 0,
  w: 0.2,
  h: 0.2,
  fill: "brand-500",
  fill2: "brand-800",
  text: "",
  size: 0.05,
  weight: 600,
  angle: 135,
  stroke: 6,
  ...p,
});

const INITIAL: Layer[] = [
  L({ id: "bg", kind: "background", name: "Background", fill: "brand-800", fill2: "brand-500", angle: 135 }),
  L({ id: "orb", kind: "ellipse", name: "Accent orb", x: 0.65, y: -0.25, w: 0.48, h: 0.95, fill: "accent-400" }),
  L({ id: "bar", kind: "rect", name: "Accent bar", x: 0.06, y: 0.24, w: 0.08, h: 0.012, fill: "accent-400" }),
  L({ id: "logo", kind: "logo", name: "Brand logo", x: 0.06, y: 0.07, w: 0.065, h: 0.11, fill: "neutral-50" }),
  L({
    id: "title",
    kind: "text",
    name: "Title",
    x: 0.06,
    y: 0.29,
    w: 0.58,
    text: "Build brand experiences that scale",
    size: 0.058,
    weight: 700,
    fill: "neutral-50",
  }),
  L({
    id: "sub",
    kind: "text",
    name: "Subtitle",
    x: 0.06,
    y: 0.72,
    w: 0.58,
    text: "Tokens, components and assets in one living system.",
    size: 0.025,
    weight: 400,
    fill: "neutral-100",
  }),
  L({ id: "vec", kind: "line", name: "Accent vector", x: 0.06, y: 0.89, w: 0.2, h: 0, fill: "accent-400", stroke: 8 }),
];

interface Spec {
  w: number;
  h: number;
  layers: Layer[];
  resolve: Resolve;
  logo: Logo | null;
  initial: string;
}
interface Wrapped {
  lines: string[];
  lh: number;
  size: number;
}

function wrap(ctx: CanvasRenderingContext2D, l: Layer, w: number): Wrapped {
  const size = l.size * w;
  ctx.font = `${l.weight} ${size}px ${FONT}`;
  const maxW = Math.max(l.w * w, size);
  const lines: string[] = [];
  let cur = "";
  for (const word of l.text.split(/\s+/)) {
    const n = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(n).width > maxW && cur) {
      lines.push(cur);
      cur = word;
    } else cur = n;
  }
  if (cur) lines.push(cur);
  return { lines, lh: size * 1.15, size };
}

const geom = (l: Layer, s: Spec) => ({ x: l.x * s.w, y: l.y * s.h, w: l.w * s.w, h: l.h * s.h });

function draw(ctx: CanvasRenderingContext2D, s: Spec, overlay: boolean, selected?: string): Box[] {
  const boxes: Box[] = [];
  for (const l of s.layers) {
    if (!l.visible) continue;
    const g = geom(l, s);
    ctx.save();
    if (l.kind === "background") {
      const v = VEC[l.angle] ?? VEC[135];
      const gr = ctx.createLinearGradient(v[0] * s.w, v[1] * s.h, v[2] * s.w, v[3] * s.h);
      gr.addColorStop(0, s.resolve(l.fill));
      gr.addColorStop(1, s.resolve(l.fill2));
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, s.w, s.h);
      ctx.restore();
      continue;
    }
    ctx.beginPath();
    ctx.rect(0, 0, s.w, s.h);
    ctx.clip();
    ctx.fillStyle = s.resolve(l.fill);
    ctx.strokeStyle = s.resolve(l.fill);
    let box: Box = { id: l.id, ...g };
    if (l.kind === "rect") ctx.fillRect(g.x, g.y, g.w, g.h);
    else if (l.kind === "ellipse") {
      ctx.beginPath();
      ctx.ellipse(g.x + g.w / 2, g.y + g.h / 2, Math.abs(g.w / 2), Math.abs(g.h / 2), 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (l.kind === "line") {
      ctx.lineWidth = l.stroke * (s.w / 1200);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(g.x + g.w, g.y + g.h);
      ctx.stroke();
      box = { id: l.id, x: g.x, y: g.y - 12, w: g.w, h: g.h + 24 };
    } else if (l.kind === "logo") {
      const hh = s.logo ? (g.w * s.logo.nh) / s.logo.nw : g.w;
      box = { id: l.id, ...g, h: hh };
      if (s.logo) ctx.drawImage(s.logo.img, g.x, g.y, g.w, hh);
      else {
        ctx.beginPath();
        ctx.ellipse(g.x + g.w / 2, g.y + hh / 2, g.w / 2, hh / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = s.resolve("brand-900");
        ctx.font = `700 ${g.w * 0.55}px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(s.initial, g.x + g.w / 2, g.y + hh / 2);
      }
    } else if (l.kind === "text") {
      const t = wrap(ctx, l, s.w);
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      ctx.font = `${l.weight} ${t.size}px ${FONT}`;
      t.lines.forEach((ln, i) => ctx.fillText(ln, g.x, g.y + i * t.lh));
      box = { id: l.id, x: g.x, y: g.y, w: g.w, h: t.lines.length * t.lh };
    }
    ctx.restore();
    boxes.push(box);
  }
  const sb = boxes.find((b) => b.id === selected);
  if (overlay) {
    const m = margin(s.w);
    ctx.save();
    ctx.lineWidth = Math.max(1, s.w / 800);
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = "rgba(255,0,128,.9)";
    ctx.strokeRect(m, m, s.w - 2 * m, s.h - 2 * m);
    ctx.strokeStyle = "rgba(0,200,255,.5)";
    for (let i = 1; i < COLS; i++) {
      const x = m + (i * (s.w - 2 * m)) / COLS;
      ctx.beginPath();
      ctx.moveTo(x, m);
      ctx.lineTo(x, s.h - m);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (sb) {
    const hs = s.w / 70;
    ctx.save();
    ctx.strokeStyle = "#0ea5e9";
    ctx.lineWidth = Math.max(2, s.w / 600);
    ctx.strokeRect(sb.x, sb.y, sb.w, sb.h);
    ctx.fillStyle = "#fff";
    ctx.fillRect(sb.x + sb.w - hs / 2, sb.y + sb.h - hs / 2, hs, hs);
    ctx.strokeRect(sb.x + sb.w - hs / 2, sb.y + sb.h - hs / 2, hs, hs);
    ctx.restore();
  }
  return boxes;
}

const esc = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function toSvg(s: Spec, ctx: CanvasRenderingContext2D): string {
  let defs = "",
    body = "";
  for (const l of s.layers) {
    if (!l.visible) continue;
    const g = geom(l, s);
    const c = s.resolve(l.fill);
    if (l.kind === "background") {
      const v = VEC[l.angle] ?? VEC[135];
      defs += `<linearGradient id="bg" gradientUnits="userSpaceOnUse" x1="${v[0] * s.w}" y1="${v[1] * s.h}" x2="${v[2] * s.w}" y2="${v[3] * s.h}"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${s.resolve(l.fill2)}"/></linearGradient>`;
      body += `<rect width="${s.w}" height="${s.h}" fill="url(#bg)"/>`;
    } else if (l.kind === "rect") body += `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="${c}"/>`;
    else if (l.kind === "ellipse")
      body += `<ellipse cx="${g.x + g.w / 2}" cy="${g.y + g.h / 2}" rx="${Math.abs(g.w / 2)}" ry="${Math.abs(g.h / 2)}" fill="${c}"/>`;
    else if (l.kind === "line")
      body += `<line x1="${g.x}" y1="${g.y}" x2="${g.x + g.w}" y2="${g.y + g.h}" stroke="${c}" stroke-width="${l.stroke * (s.w / 1200)}" stroke-linecap="round"/>`;
    else if (l.kind === "logo") {
      const hh = s.logo ? (g.w * s.logo.nh) / s.logo.nw : g.w;
      body += s.logo
        ? `<image href="${s.logo.src}" x="${g.x}" y="${g.y}" width="${g.w}" height="${hh}"/>`
        : `<ellipse cx="${g.x + g.w / 2}" cy="${g.y + hh / 2}" rx="${g.w / 2}" ry="${hh / 2}" fill="${c}"/><text x="${g.x + g.w / 2}" y="${g.y + hh / 2}" font-family='${esc(FONT)}' font-weight="700" font-size="${g.w * 0.55}" text-anchor="middle" dominant-baseline="central" fill="${s.resolve("brand-900")}">${esc(s.initial)}</text>`;
    } else {
      const t = wrap(ctx, l, s.w);
      body += `<text font-family='${esc(FONT)}' font-size="${t.size}" font-weight="${l.weight}" fill="${c}" dominant-baseline="hanging">${t.lines
        .map((ln, i) => `<tspan x="${g.x}" y="${g.y + i * t.lh}">${esc(ln)}</tspan>`)
        .join("")}</text>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s.w}" height="${s.h}" viewBox="0 0 ${s.w} ${s.h}"><defs>${defs}</defs>${body}</svg>`;
}

const stamp = () => new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
const dl = (href: string, name: string) => {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
};
const tokenKeys = ["white", "black", ...RAMPS.flatMap((n) => SHADES.map((s) => `${n}-${s}`))];
const resolverFor =
  (c: DesignTokens["colors"], whiteHex: string): Resolve =>
  (k) => {
    if (k.startsWith("#")) return k;
    if (k === "white") return whiteHex;
    if (k === "black") return "#000000";
    const [n, s] = k.split("-");
    return (c as Record<string, Record<string, string>>)[n]?.[s] ?? "#888888";
  };

export function AssetStudio() {
  const { tokens, theme } = useTokenStore();
  const [pi, setPi] = useState(0);
  const [layers, setLayers] = useState<Layer[]>(INITIAL);
  const [selId, setSelId] = useState("title");
  const [overlay, setOverlay] = useState(true);
  const [logo, setLogo] = useState<Logo | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const boxes = useRef<Box[]>([]);
  const drag = useRef<{ id: string; mode: "move" | "resize"; dx: number; dy: number } | null>(null);
  const preset = PRESETS[pi];

  const resolve = useMemo(() => {
    const themed = themeColors(tokens.colors, theme);
    const whiteHex = theme === "dark" ? tokens.colors.neutral[900] : "#ffffff";
    return resolverFor(themed, whiteHex);
  }, [tokens.colors, theme]);

  const spec: Spec = useMemo(
    () => ({ w: preset.w, h: preset.h, layers, resolve, logo, initial: slug.charAt(0).toUpperCase() }),
    [preset, layers, resolve, logo]
  );
  const sel = layers.find((l) => l.id === selId);
  const bgLayer = layers.find((l) => l.kind === "background");
  const patch = (id: string, p: Partial<Layer>) =>
    setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, ...p } : l)));

  const contrastRatio = useMemo(() => {
    if (!sel || !bgLayer || sel.kind === "background") return null;
    try {
      const c1 = contrastOf(resolve(bgLayer.fill), resolve(sel.fill)).ratio;
      const c2 = contrastOf(resolve(bgLayer.fill2), resolve(sel.fill)).ratio;
      return Math.min(c1, c2);
    } catch {
      return null;
    }
  }, [sel, bgLayer, resolve]);

  const render = useCallback(() => {
    const c = canvas.current,
      ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = spec.w * dpr;
    c.height = spec.h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    boxes.current = draw(ctx, spec, overlay, selId);
  }, [spec, overlay, selId]);

  useEffect(() => {
    render();
  }, [render]);
  useEffect(() => {
    void document.fonts?.ready.then(render);
  }, [render]);

  const pt = (e: PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * spec.w,
      y: ((e.clientY - r.top) / r.height) * spec.h,
      k: spec.w / r.width,
    };
  };
  const gridX = (x: number) => {
    const m = margin(spec.w);
    return (
      Array.from({ length: COLS + 1 }, (_, i) => m + (i * (spec.w - 2 * m)) / COLS)
        .concat(spec.w / 2)
        .reduce<number | null>(
          (best, gx) => (Math.abs(gx - x) < (best === null ? Infinity : Math.abs(best - x)) ? gx : best),
          null
        ) ?? x
    );
  };
  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const p = pt(e);
    const sb = boxes.current.find((b) => b.id === selId);
    const hs = 14 * p.k;
    if (
      sb &&
      sel &&
      !sel.locked &&
      sel.kind !== "background" &&
      Math.abs(p.x - (sb.x + sb.w)) < hs &&
      Math.abs(p.y - (sb.y + sb.h)) < hs
    ) {
      drag.current = { id: selId, mode: "resize", dx: 0, dy: 0 };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    const hit = [...boxes.current]
      .reverse()
      .find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (!hit) return;
    setSelId(hit.id);
    const targetLayer = layers.find((x) => x.id === hit.id);
    if (targetLayer?.locked) return;
    drag.current = { id: hit.id, mode: "move", dx: p.x - hit.x, dy: p.y - hit.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const p = pt(e);
    const box = boxes.current.find((b) => b.id === d.id);
    const l = layers.find((x) => x.id === d.id);
    if (!box || !l || l.locked) return;
    const thr = 9 * p.k;
    if (d.mode === "move") {
      let x = p.x - d.dx,
        y = p.y - d.dy;
      for (const off of [0, box.w / 2, box.w]) {
        const gx = gridX(x + off);
        if (Math.abs(gx - (x + off)) < thr) {
          x = gx - off;
          break;
        }
      }
      const m = margin(spec.w);
      for (const gy of [m, spec.h / 2 - box.h / 2, spec.h - m - box.h]) if (Math.abs(gy - y) < thr) y = gy;
      patch(d.id, { x: x / spec.w, y: (l.kind === "line" ? y + 12 : y) / spec.h });
    } else {
      let nw = Math.max(p.x - box.x, 20);
      const gx = gridX(box.x + nw);
      if (Math.abs(gx - (box.x + nw)) < thr) nw = gx - box.x;
      if (l.kind === "text") {
        patch(d.id, { w: nw / spec.w });
      } else if (l.kind === "logo") {
        const hh = logo ? (nw * logo.nh) / logo.nw : nw;
        patch(d.id, { w: nw / spec.w, h: hh / spec.h });
      } else if (l.kind === "line") {
        patch(d.id, { w: nw / spec.w, h: (p.y - box.y - 12) / spec.h });
      } else {
        patch(d.id, { w: nw / spec.w, h: Math.max(p.y - box.y, 8) / spec.h });
      }
    }
  };
  const onKey = (e: KeyboardEvent) => {
    if (!sel || sel.kind === "background" || sel.locked) return;
    if (e.key === "Delete") {
      setLayers((ls) => ls.filter((l) => l.id !== selId));
      setSelId("bg");
      return;
    }
    const step = (spec.w - 2 * margin(spec.w)) / COLS / 4;
    const mv: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const d = mv[e.key];
    if (!d) return;
    e.preventDefault();
    patch(selId, { x: sel.x + d[0] / spec.w, y: sel.y + d[1] / spec.h });
  };
  const add = (kind: "rect" | "ellipse" | "line" | "text") => {
    const id = `${kind}-${Date.now()}`;
    const base = {
      rect: { w: 0.2, h: 0.2 },
      ellipse: { w: 0.2, h: 0.2 * (spec.w / spec.h) },
      line: { w: 0.2, h: 0 },
      text: { w: 0.5, h: 0.1 },
    }[kind];
    setLayers((ls) => [
      ...ls,
      L({
        id,
        kind,
        name:
          kind === "line"
            ? "Accent vector"
            : kind === "text"
              ? "Text"
              : kind === "rect"
                ? "Shape · rectangle"
                : "Shape · ellipse",
        x: 0.3,
        y: 0.4,
        ...base,
        text: "New text",
        size: 0.04,
        fill: "secondary-400",
      }),
    ]);
    setSelId(id);
  };
  const duplicateSelected = () => {
    if (!sel || sel.kind === "background") return;
    const id = `${sel.kind}-${Date.now()}`;
    setLayers((ls) => [
      ...ls,
      { ...sel, id, name: `${sel.name} copy`, x: Math.min(0.85, sel.x + 0.03), y: Math.min(0.85, sel.y + 0.03), locked: false },
    ]);
    setSelId(id);
  };
  const move = (id: string, dir: -1 | 1) =>
    setLayers((ls) => {
      const i = ls.findIndex((l) => l.id === id),
        j = i + dir;
      if (j < 1 || j >= ls.length || i < 1) return ls;
      const n = [...ls];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  const onLogo = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const src = String(r.result),
        img = new Image();
      img.onload = () => {
        setLogo({ src, img, nw: img.naturalWidth || 1, nh: img.naturalHeight || 1 });
        patch("logo", { w: 0.14 });
      };
      img.src = src;
    };
    r.readAsDataURL(f);
  };

  const raster = (type: "image/png" | "image/webp") => {
    const dpr = window.devicePixelRatio || 1;
    const c = document.createElement("canvas");
    c.width = Math.round(spec.w * dpr);
    c.height = Math.round(spec.h * dpr);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    draw(ctx, spec, false);
    c.toBlob(
      (b) => {
        if (!b) return;
        const u = URL.createObjectURL(b);
        dl(u, `${slug}-brand-asset-${spec.w}x${spec.h}-${stamp()}.${type === "image/png" ? "png" : "webp"}`);
        URL.revokeObjectURL(u);
      },
      type,
      0.95
    );
  };
  const exportSvg = () => {
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return;
    const u = URL.createObjectURL(new Blob([toSvg(spec, ctx)], { type: "image/svg+xml" }));
    dl(u, `${slug}-brand-asset-${spec.w}x${spec.h}-${stamp()}.svg`);
    URL.revokeObjectURL(u);
  };

  const tokenSelect = (label: string, v: string, on: (k: string) => void) => (
    <label className="block">
      {label}
      <select className="mt-1 w-full rounded border border-neutral-300 bg-white p-1" value={v} onChange={(e) => on(e.target.value)}>
        {tokenKeys.map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
    </label>
  );

  const selectedBox = boxes.current.find((b) => b.id === selId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Brand Asset Studio</h1>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setLayers(INITIAL);
            setLogo(null);
            setSelId("title");
          }}
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          Reset Canvas
        </button>
      </div>
      <div className="grid gap-4 lg:grid-cols-[200px_1fr_260px]">
        <aside className="card order-2 text-sm lg:order-1" aria-label="Layers">
          <h2 className="mb-2 font-semibold">Layers</h2>
          <ul className="space-y-1">
            {[...layers].reverse().map((l) => (
              <li
                key={l.id}
                className={`flex items-center gap-1 rounded border px-1 py-1 ${
                  l.id === selId ? "border-brand-600 bg-brand-50" : "border-neutral-200"
                }`}
              >
                <button className="min-w-0 flex-1 truncate text-left" onClick={() => setSelId(l.id)} aria-pressed={l.id === selId}>
                  {l.name}
                </button>
                {l.kind !== "background" && (
                  <button
                    aria-label={l.locked ? "Unlock layer" : "Lock layer"}
                    onClick={() => patch(l.id, { locked: !l.locked })}
                    className={l.locked ? "text-amber-600" : "text-neutral-500"}
                  >
                    {l.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                  </button>
                )}
                <button aria-label={l.visible ? "Hide layer" : "Show layer"} onClick={() => patch(l.id, { visible: !l.visible })}>
                  {l.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
                {l.kind !== "background" && (
                  <>
                    <button aria-label="Move up" onClick={() => move(l.id, 1)}>
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button aria-label="Move down" onClick={() => move(l.id, -1)}>
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-1">
            <button className="btn-ghost !px-2 !py-1" onClick={() => add("rect")} aria-label="Add rectangle" title="Add rectangle">
              <Square className="h-4 w-4" />
            </button>
            <button className="btn-ghost !px-2 !py-1" onClick={() => add("ellipse")} aria-label="Add ellipse" title="Add ellipse">
              <Circle className="h-4 w-4" />
            </button>
            <button className="btn-ghost !px-2 !py-1" onClick={() => add("line")} aria-label="Add accent vector" title="Add line">
              <Minus className="h-4 w-4" />
            </button>
            <button className="btn-ghost !px-2 !py-1" onClick={() => add("text")} aria-label="Add text" title="Add text">
              <Type className="h-4 w-4" />
            </button>
            {sel && sel.kind !== "background" && (
              <>
                <button className="btn-ghost !px-2 !py-1" onClick={duplicateSelected} aria-label="Duplicate layer" title="Duplicate layer">
                  <CopyPlus className="h-4 w-4" />
                </button>
                <button
                  className="btn-ghost !px-2 !py-1"
                  aria-label="Delete layer"
                  title="Delete layer"
                  onClick={() => {
                    setLayers((ls) => ls.filter((l) => l.id !== selId));
                    setSelId("bg");
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </aside>

        <div className="card order-1 lg:order-2">
          {/* Alignment & Live WCAG Guardrail Bar */}
          {sel && sel.kind !== "background" && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Snap Left (Safe Margin)"
                  disabled={sel.locked}
                  onClick={() => patch(sel.id, { x: 0.06 })}
                  className="rounded p-1 hover:bg-neutral-200 disabled:opacity-40"
                >
                  <AlignLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Center Horizontally"
                  disabled={sel.locked}
                  onClick={() =>
                    patch(sel.id, { x: Math.max(0, (spec.w - (selectedBox?.w ?? sel.w * spec.w)) / 2 / spec.w) })
                  }
                  className="rounded p-1 hover:bg-neutral-200 disabled:opacity-40"
                >
                  <AlignCenter className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Snap Right (Safe Margin)"
                  disabled={sel.locked}
                  onClick={() =>
                    patch(sel.id, {
                      x: Math.max(0, (spec.w - margin(spec.w) - (selectedBox?.w ?? sel.w * spec.w)) / spec.w),
                    })
                  }
                  className="rounded p-1 hover:bg-neutral-200 disabled:opacity-40"
                >
                  <AlignRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Center Vertically"
                  disabled={sel.locked}
                  onClick={() =>
                    patch(sel.id, { y: Math.max(0, (spec.h - (selectedBox?.h ?? sel.h * spec.h)) / 2 / spec.h) })
                  }
                  className="rounded p-1 hover:bg-neutral-200 disabled:opacity-40"
                >
                  <AlignVerticalJustifyCenter className="h-4 w-4" />
                </button>
              </div>

              {contrastRatio !== null && sel.kind === "text" && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
                    contrastRatio >= 4.5 ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {contrastRatio >= 4.5 ? <ShieldCheck className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                  Contrast {contrastRatio.toFixed(1)}:1 ({contrastRatio >= 4.5 ? "AA Pass" : "Low Contrast"})
                </span>
              )}
            </div>
          )}

          <canvas
            ref={canvas}
            tabIndex={0}
            role="img"
            aria-label={`${preset.label} canvas. Drag layers, drag the corner handle to resize, arrow keys nudge, Delete removes.`}
            className="w-full touch-none rounded border border-neutral-200"
            style={{ aspectRatio: `${preset.w}/${preset.h}` }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={() => {
              drag.current = null;
            }}
            onKeyDown={onKey}
          />
          <p className="mt-2 text-xs text-neutral-500">
            Layers snap to the 12-column grid and margins. Overlay and selection handles are never exported.
          </p>
        </div>

        <aside className="card order-3 space-y-3 text-sm" aria-label="Properties">
          <label className="block">
            Format
            <select
              className="mt-1 w-full rounded border border-neutral-300 bg-white p-1"
              value={pi}
              onChange={(e) => setPi(Number(e.target.value))}
            >
              {PRESETS.map((p, i) => (
                <option key={p.id} value={i}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={overlay} onChange={(e) => setOverlay(e.target.checked)} />
            Grid &amp; safe zone
          </label>
          {sel && (
            <div className="space-y-2 border-t border-neutral-200 pt-3">
              <p className="font-semibold">{sel.name}</p>
              {sel.kind === "text" && (
                <>
                  <label className="block">
                    Text
                    <input
                      className="mt-1 w-full rounded border border-neutral-300 bg-white p-1"
                      value={sel.text}
                      onChange={(e) => patch(selId, { text: e.target.value })}
                    />
                  </label>
                  <label className="block">
                    Size
                    <input
                      type="range"
                      className="w-full"
                      min={0.015}
                      max={0.12}
                      step={0.001}
                      value={sel.size}
                      onChange={(e) => patch(selId, { size: Number(e.target.value) })}
                    />
                  </label>
                  <label className="block">
                    Weight
                    <input
                      type="range"
                      className="w-full"
                      min={300}
                      max={900}
                      step={100}
                      value={sel.weight}
                      onChange={(e) => patch(selId, { weight: Number(e.target.value) })}
                    />
                  </label>
                </>
              )}
              {tokenSelect(
                sel.kind === "background" ? "Gradient from (token)" : "Colour token",
                sel.fill,
                (k) => patch(selId, { fill: k })
              )}
              {sel.kind === "background" && (
                <>
                  {tokenSelect("Gradient to (token)", sel.fill2, (k) => patch(selId, { fill2: k }))}
                  <label className="block">
                    Angle
                    <select
                      className="mt-1 w-full rounded border border-neutral-300 bg-white p-1"
                      value={sel.angle}
                      onChange={(e) => patch(selId, { angle: Number(e.target.value) })}
                    >
                      <option value={90}>Horizontal</option>
                      <option value={135}>Diagonal</option>
                      <option value={180}>Vertical</option>
                    </select>
                  </label>
                </>
              )}
              {sel.kind === "line" && (
                <label className="block">
                  Stroke
                  <input
                    type="range"
                    className="w-full"
                    min={1}
                    max={30}
                    value={sel.stroke}
                    onChange={(e) => patch(selId, { stroke: Number(e.target.value) })}
                  />
                </label>
              )}
              {sel.kind === "logo" && (
                <label className="btn-ghost cursor-pointer">
                  <Upload className="h-4 w-4" aria-hidden />
                  Upload SVG/PNG logo
                  <input
                    type="file"
                    accept="image/svg+xml,image/png"
                    className="sr-only"
                    onChange={(e) => onLogo(e.target.files?.[0])}
                  />
                </label>
              )}
            </div>
          )}
          <div className="flex flex-wrap gap-2 border-t border-neutral-200 pt-3">
            <button className="btn" onClick={() => raster("image/png")}>
              <Download className="h-4 w-4" aria-hidden />
              PNG
            </button>
            <button className="btn" onClick={() => raster("image/webp")}>
              <Download className="h-4 w-4" aria-hidden />
              WebP
            </button>
            <button className="btn" onClick={exportSvg}>
              <Download className="h-4 w-4" aria-hidden />
              SVG
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
