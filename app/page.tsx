"use client";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { brand } from "@/lib/brand.config";
import { useTokenStore } from "@/lib/state/token-store";
import { PRESETS, RAMPS } from "@/lib/tokens/schema";

const CARDS = [
  ["/tokens", "Token Workshop", "Curve-based colour ramps, brand profiles, dependency explorer, undo/redo."],
  ["/contrast", "Contrast Matrix", "WCAG 2.2 + APCA with colour-vision simulation."],
  ["/typography", "Typography Lab", "Variable font axes and fluid clamp() output."],
  ["/sandbox", "Component Sandbox", "Editable Sandpack with a token inspector."],
  ["/studio", "Asset Studio", "Layered canvas editor exporting PNG, WebP and SVG."],
  ["/motion", "Motion Tokens", "Interactive cubic-bezier editor, easing race and spring physics."],
  ["/docs", "MDX Docs", "Documentation with embedded live examples."],
];

export default function Home() {
  const { preset, applyPreset } = useTokenStore();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold tracking-tight">{brand.company} Brand Identity Portal</h1>
        <p className="mt-2 max-w-prose text-neutral-700">
          {brand.aesthetic} — a living design system where documentation runs on the same tokens as the product.
        </p>
      </div>

      {/* Live Token Preview Strip */}
      <section className="card space-y-4" aria-labelledby="live-preview-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand-600" aria-hidden />
            <h2 id="live-preview-heading" className="font-semibold">
              Live Token Preview
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick brand profile switch">
            {Object.entries(PRESETS).map(([id, p]) => (
              <button
                key={id}
                onClick={() => applyPreset(id)}
                aria-pressed={preset === id}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                  preset === id
                    ? "border-brand-600 bg-brand-50 text-brand-800"
                    : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100"
                }`}
              >
                <span className="flex h-2.5 w-2.5 overflow-hidden rounded-full">
                  {RAMPS.slice(0, 2).map((r) => (
                    <span key={r} className="flex-1" style={{ background: p.bases[r] }} />
                  ))}
                </span>
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4 md:grid-cols-3">
          {/* Interactive Controls Preview */}
          <div className="space-y-2.5">
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">Buttons &amp; Badges</p>
            <div className="flex flex-wrap gap-2">
              <Link href="/tokens" className="btn">
                Primary Action <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
              <Link href="/sandbox" className="btn-ghost">
                Secondary
              </Link>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-medium text-brand-800">
                <CheckCircle2 className="h-3 w-3" /> Token Synced
              </span>
              <span className="rounded-full bg-accent-100 px-2.5 py-0.5 text-xs font-medium text-accent-900">
                WCAG 2.2 Ready
              </span>
            </div>
          </div>

          {/* Input & Surface Preview */}
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">Form &amp; Focus Ring</p>
            <input
              type="text"
              readOnly
              value="--color-brand-600"
              aria-label="Sample token input"
              className="w-full rounded-md border border-neutral-300 bg-white px-3 py-1.5 font-mono text-xs text-neutral-800"
            />
            <p className="text-xs text-neutral-600">
              Radii, shadows, and colour ramps update live across every route.
            </p>
          </div>

          {/* Color Ramp Bar */}
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">Active Ramp Swatches</p>
            <div className="space-y-1.5">
              {(["brand", "secondary", "accent"] as const).map((ramp) => (
                <div key={ramp} className="flex h-4 overflow-hidden rounded border border-neutral-200">
                  {[100, 300, 500, 600, 700, 900].map((shade) => (
                    <div
                      key={shade}
                      className="flex-1"
                      style={{ background: `var(--color-${ramp}-${shade})` }}
                      title={`${ramp}-${shade}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map(([href, t, d]) => (
          <li key={href}>
            <Link href={href} className="card block h-full transition hover:shadow-md">
              <h2 className="font-semibold text-brand-700">{t}</h2>
              <p className="mt-1 text-sm text-neutral-700">{d}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
