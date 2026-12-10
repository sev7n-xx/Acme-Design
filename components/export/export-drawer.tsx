"use client";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, Copy, Download, Package, X } from "lucide-react";
import { useTokenStore } from "@/lib/state/token-store";
import { toCss, toFigma, toTailwind, toW3C } from "@/lib/tokens/engine";
import { slug } from "@/lib/brand.config";

const FORMATS = [
  { id: "w3c", label: "W3C / Tokens Studio", file: "tokens.json", mime: "application/json", fn: toW3C },
  { id: "tw", label: "Tailwind", file: "tailwind.tokens.config.js", mime: "text/javascript", fn: toTailwind },
  { id: "css", label: "CSS variables", file: "tokens.css", mime: "text/css", fn: toCss },
  { id: "figma", label: "Figma Variables", file: "figma-variables.json", mime: "application/json", fn: toFigma },
] as const;

function save(name: string, text: string, mime: string) {
  const u = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  URL.revokeObjectURL(u);
}

export function ExportDrawer() {
  const tokens = useTokenStore((s) => s.tokens);
  const [id, setId] = useState<(typeof FORMATS)[number]["id"]>("w3c");
  const [copied, setCopied] = useState(false);
  const f = FORMATS.find((x) => x.id === id) ?? FORMATS[0];
  const out = f.fn(tokens);

  return (
    <Dialog.Root>
      <Dialog.Trigger className="btn">
        <Package className="h-4 w-4" aria-hidden />
        Export
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content className="fixed right-0 top-0 z-50 flex h-full w-full max-w-xl flex-col gap-3 bg-white p-4 shadow-lg">
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-lg font-semibold">Export &amp; sync</Dialog.Title>
            <Dialog.Close className="btn-ghost !px-2" aria-label="Close">
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="text-sm text-neutral-700">
            Bundles regenerate live from the current tokens.
          </Dialog.Description>
          <div role="tablist" className="flex flex-wrap gap-2">
            {FORMATS.map((x) => (
              <button
                key={x.id}
                role="tab"
                aria-selected={id === x.id}
                className={id === x.id ? "btn" : "btn-ghost"}
                onClick={() => setId(x.id)}
              >
                {x.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn-ghost"
              onClick={async () => {
                await navigator.clipboard.writeText(out);
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              }}
            >
              {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button className="btn-ghost" onClick={() => save(`${slug}-${f.file}`, out, f.mime)}>
              <Download className="h-4 w-4" aria-hidden />
              {slug}-{f.file}
            </button>
            <button
              className="btn"
              onClick={() =>
                FORMATS.forEach((x, i) => setTimeout(() => save(`${slug}-${x.file}`, x.fn(tokens), x.mime), i * 250))
              }
            >
              <Download className="h-4 w-4" aria-hidden />
              All 4
            </button>
          </div>
          <pre tabIndex={0} className="min-h-0 flex-1 overflow-auto rounded-md bg-neutral-900 p-3 text-xs text-neutral-50">
            {out}
          </pre>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
