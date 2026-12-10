import type { MDXComponents } from "mdx/types";
export function useMDXComponents(c: MDXComponents): MDXComponents {
  return {
    h1: (p) => <h1 className="mb-4 text-3xl font-bold tracking-tight" {...p} />,
    h2: (p) => <h2 className="mb-3 mt-8 text-xl font-semibold" {...p} />,
    p: (p) => <p className="mb-4 max-w-prose leading-relaxed text-neutral-700" {...p} />,
    code: (p) => <code className="rounded bg-neutral-100 px-1 py-0.5 text-sm" {...p} />,
    ...c,
  };
}
