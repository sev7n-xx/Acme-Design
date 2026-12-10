"use client";
import { useMemo, useState } from "react";
import { SandpackProvider, SandpackPreview, SandpackCodeEditor, useActiveCode } from "@codesandbox/sandpack-react";
import { useTokenStore } from "@/lib/state/token-store";
import { flattenTokens, toCss } from "@/lib/tokens/engine";
import { brand } from "@/lib/brand.config";

const makeApp = (company: string) => `import "./tokens.css";
import { useState } from "react";

const v = (n) => \`var(--\${n})\`;
const S = {
  page: { fontFamily: v("font-sans"), background: v("color-neutral-50"), color: v("color-neutral-900"), minHeight: "100vh" },
  card: { background: v("white"), border: "1px solid " + v("color-neutral-200"), borderRadius: v("radius-lg"), boxShadow: v("shadow-md"), padding: v("space-6") },
  btn: (bg, fg) => ({ background: bg, color: fg, border: 0, borderRadius: v("radius-md"), padding: v("space-2") + " " + v("space-4"), cursor: "pointer", transition: "transform " + v("duration-fast") + " " + v("ease-brand-snappy") }),
};

function Nav({ tab, setTab }) {
  return (
    <nav style={{ display: "flex", gap: v("space-2"), padding: v("space-3") + " " + v("space-6"), background: v("color-brand-700"), color: "#fff" }}>
      <strong style={{ marginRight: "auto" }}>${company}</strong>
      {["Overview", "Reports", "Team"].map((t) => (
        <button key={t} onClick={() => setTab(t)} style={{ ...S.btn(tab === t ? v("color-brand-500") : "transparent", "#fff") }}>{t}</button>
      ))}
    </nav>
  );
}
const Badge = ({ children, tone = "brand" }) => (
  <span style={{ background: v("color-" + tone + "-100"), color: v("color-" + tone + "-800"), borderRadius: v("radius-xl"), padding: "2px 10px", fontSize: 12 }}>{children}</span>
);
const Alert = ({ children }) => (
  <div role="alert" style={{ background: v("color-accent-100"), color: v("color-accent-900"), borderLeft: "4px solid " + v("color-accent-500"), borderRadius: v("radius-md"), padding: v("space-3") }}>{children}</div>
);
function Chart({ data }) {
  const max = Math.max(...data);
  return (
    <svg viewBox="0 0 200 80" style={{ width: "100%" }} role="img" aria-label="Weekly revenue">
      {data.map((d, i) => <rect key={i} x={i * 28 + 6} y={80 - (d / max) * 70} width={20} height={(d / max) * 70} rx="3" fill={i % 2 ? v("color-secondary-500") : v("color-brand-500")} />)}
    </svg>
  );
}

export default function App() {
  const [tab, setTab] = useState("Overview");
  const [n, setN] = useState(0);
  return (
    <div style={S.page}>
      <Nav tab={tab} setTab={setTab} />
      <main style={{ padding: v("space-6"), display: "grid", gap: v("space-4"), gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        <Alert>Heads up: {tab} is using live brand tokens.</Alert>
        <section style={S.card}>
          <h3 style={{ margin: 0 }}>Weekly revenue <Badge tone="secondary">+12%</Badge></h3>
          <Chart data={[30, 52, 41, 66, 58, 80, 72]} />
        </section>
        <section style={S.card}>
          <h3 style={{ marginTop: 0 }}>Buttons</h3>
          <div style={{ display: "flex", gap: v("space-2"), flexWrap: "wrap" }}>
            <button style={S.btn(v("color-brand-600"), "#fff")} onClick={() => setN(n + 1)}>Primary ({n})</button>
            <button style={S.btn(v("color-secondary-600"), "#fff")}>Secondary</button>
            <button style={S.btn(v("color-neutral-200"), v("color-neutral-900"))}>Neutral</button>
          </div>
        </section>
        <section style={S.card}>
          <h3 style={{ marginTop: 0 }}>Input</h3>
          <input placeholder="Email address" style={{ width: "100%", boxSizing: "border-box", padding: v("space-2"), border: "1px solid " + v("color-neutral-300"), borderRadius: v("radius-md"), background: v("white"), color: v("color-neutral-900") }} />
          <p style={{ color: v("color-neutral-600") }}><Badge>New</Badge> <Badge tone="accent">Beta</Badge></p>
        </section>
      </main>
    </div>
  );
}
`;

function Inspector() {
  const { code } = useActiveCode();
  const { tokens, theme } = useTokenStore();
  const flat = flattenTokens(tokens, theme);
  const rows = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of code.matchAll(/var\((--[\w-]+)\)/g)) counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
    for (const m of code.matchAll(/v\("([\w-]+)"\)/g)) counts.set(`--${m[1]}`, (counts.get(`--${m[1]}`) ?? 0) + 1);
    const groups: Record<string, [string, number][]> = {};
    for (const e of counts) {
      const g = e[0].replace(/^--/, "").split("-")[0];
      (groups[g] ??= []).push(e);
    }
    return groups;
  }, [code]);
  return (
    <div className="max-h-[420px] overflow-auto p-3 text-sm">
      <p className="mb-2 text-xs text-neutral-600">
        Live dependency tree for the active file. Dynamic names such as <code>&quot;color-&quot; + tone</code> are resolved at runtime.
      </p>
      {Object.keys(rows).length === 0 && <p className="text-neutral-500">No tokens referenced in this file.</p>}
      {Object.entries(rows).map(([g, list]) => (
        <details key={g} open className="mb-2">
          <summary className="cursor-pointer font-semibold capitalize">
            {g} <span className="font-normal text-neutral-500">({list.length})</span>
          </summary>
          <ul className="ml-4 divide-y divide-neutral-200">
            {list.map(([name, n]) => (
              <li key={name} className="flex items-center gap-2 py-1">
                <span
                  className="h-4 w-4 rounded border border-neutral-300"
                  style={{ background: flat[name]?.startsWith("#") ? flat[name] : "transparent" }}
                  aria-hidden
                />
                <code>{name}</code>
                <span className="ml-auto font-mono text-xs text-neutral-600">
                  {flat[name] ?? "—"} · ×{n}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}

export function SandboxStudio() {
  const { tokens, theme } = useTokenStore();
  const [tab, setTab] = useState<"preview" | "code" | "inspector">("preview");
  const appCode = useMemo(() => makeApp(brand.company), []);
  const files = useMemo(
    () => ({
      "/App.js": { code: appCode, active: true },
      "/tokens.css": {
        code:
          toCss(tokens) +
          `
:root { color-scheme: ${theme === "dark" ? "dark" : "light"}; }
${
            theme === "light"
              ? ""
              : `:root { ${Object.entries(flattenTokens(tokens, theme))
                  .filter(([k]) => k.startsWith("--color-") || k === "--white")
                  .map(([k, v]) => `${k}:${v}`)
                  .join(";")} }`
          }
body{margin:0}`,
        hidden: true,
      },
    }),
    [tokens, theme, appCode]
  );
  const tabs = [
    ["preview", "Interactive Preview"],
    ["code", "Code Editor"],
    ["inspector", "Token Inspector"],
  ] as const;
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Component Sandbox</h1>
      <p className="text-sm text-neutral-700">
        A dashboard with nav, buttons, cards, badges, alerts, inputs and a chart. Tweak any token or theme and it updates here instantly.
      </p>
      <div className="card !p-0 overflow-hidden">
        <SandpackProvider
          template="react"
          files={files}
          theme={theme === "dark" ? "dark" : "light"}
          options={{ autorun: true, recompileMode: "immediate", recompileDelay: 150 }}
        >
          <div role="tablist" className="flex flex-wrap gap-1 border-b border-neutral-200 bg-neutral-50 p-2">
            {tabs.map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={tab === k ? "btn" : "btn-ghost"}>
                {l}
              </button>
            ))}
          </div>
          <div hidden={tab !== "preview"}>
            <SandpackPreview showOpenInCodeSandbox={false} style={{ height: 520 }} />
          </div>
          <div hidden={tab !== "code"}>
            <SandpackCodeEditor showTabs showLineNumbers showInlineErrors style={{ height: 520 }} />
          </div>
          <div hidden={tab !== "inspector"}>
            <Inspector />
          </div>
        </SandpackProvider>
      </div>
    </div>
  );
}
