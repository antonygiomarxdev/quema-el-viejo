/**
 * The two places where the page lives. They share the code and nothing else: each one has its own Worker, address,
 * database and request counters, so whatever happens in the preview never reaches the viejos that people made.
 */
export const SITES = {
  production: {
    worker: "quema-el-viejo",
    domain: "quema-el-viejo.antonygiomarx.dev",
    // The id only names it: without the account it opens nothing. `db:local`, in package.json, carries the same one
    database: { name: "quema-el-viejo", id: "0cd6e6e0-8ae7-4765-8013-5b14ccb993cd" },
    limits: { create: "2612311", build: "2612312", report: "2612313" },
  },
  preview: {
    worker: "quema-el-viejo-preview",
    domain: "quema-el-viejo-preview.antonygiomarx.dev",
    // Without an id until the database exists. `pnpm deploy:preview` stops while it is missing.
    database: { name: "quema-el-viejo-preview", id: "67a00d8c-8cd7-4e47-a072-f224241cf054" },
    limits: { create: "2612321", build: "2612322", report: "2612323" },
  },
} as const;

export type Site = (typeof SITES)[keyof typeof SITES];

/** What `pnpm dev` and the tests use, and what `cf` says when a command builds nothing. */
const SAME_AS_PRODUCTION = [undefined, "production", "development", "test"];

/** The site that a `--mode` builds. A misspelled one stops here: it must never end up in production. */
export function siteOf(mode: string | undefined): Site {
  if (mode === "preview") return SITES.preview;
  if (SAME_AS_PRODUCTION.includes(mode)) return SITES.production;
  throw new Error(`There is no "${mode}" site. Use "preview" or "production".`);
}
