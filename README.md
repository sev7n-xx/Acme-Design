# Brand Identity Workstation
Next.js 15 (App Router) · React 19 · TypeScript · Tailwind · Framer Motion · Radix UI · MDX · Sandpack · Canvas

## Run
    npm install
    npm run dev      # http://localhost:3000

## Rebrand
Edit `lib/brand.config.ts`, or load a profile from the Overview or Tokens page (Neo-Corporate Minimal, High-Tech Dark, Warm Editorial, Brutalist).

## Structure
- `lib/state/token-store.ts` – Zustand store: undo/redo (`Ctrl+Z` / `Ctrl+Shift+Z`), presets, themes, CVD simulation, persistence
- `lib/tokens/` – schema + OKLCH ramp generator, CSS-variable engine, W3C / Tailwind / CSS / Figma exporters
- `components/tokens` – curve-based ramp workshop, WCAG contrast chips, dependency explorer
- `components/contrast` – WCAG 2.2 + APCA lab, 1-click lightness fix suggestions, size matrix, draggable tester, colour-blindness simulation
- `components/typography` – variable font lab (Roboto Flex / Inter / Playfair Display), fluid `clamp()` graph, export hub
- `components/sandbox` – Sandpack dashboard with live token sync + token inspector
- `components/studio` – layered canvas editor with alignment tools, WCAG guardrails, layer locking/duplication, and PNG / WebP / SVG export
- `components/motion` – interactive cubic-bezier curve editor, easing & duration race, pointer-draggable spring physics playground
- `components/export` – Radix drawer exporting 4 token bundles

## Deploy to Netlify
Push to Git → "Import from Git". `netlify.toml` sets the build command and Next.js runtime.
