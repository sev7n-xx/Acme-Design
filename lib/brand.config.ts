// Edit these to rebrand the whole portal.
export const brand = {
  company: "Acme",
  aesthetic: "Neo-Corporate Minimal",
  primary: "#4F46E5",
  secondary: "#0EA5E9",
  neutral: "#64748B",
} as const;

export const slug = brand.company.toLowerCase().replace(/[^a-z0-9]+/g, "-");
