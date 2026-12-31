import { parseArgs } from "node:util";
import cloudflare from "@astrojs/cloudflare";
import type { AstroIntegration } from "astro";
import { defineConfig } from "astro/config";
import { CLOTH_COLORS, PIECES, POWDER } from "./design/doll.js";
import { siteOf } from "./sites.ts";

// Astro doesn't tell its config which `--mode` it runs in, and the address depends on it
const { mode } = parseArgs({ options: { mode: { type: "string" } }, strict: false }).values;

/** Midnight without waiting for the 31st. Production is built without this route, so there it doesn't exist. */
const rehearsal: AstroIntegration = {
  name: "rehearsal",
  hooks: {
    "astro:config:setup": ({ injectRoute }) =>
      injectRoute({
        pattern: "/api/viejos/[id]/rehearsal",
        entrypoint: new URL("./src/preview/rehearsal.ts", import.meta.url),
        prerender: false,
      }),
  },
};

// Piece names, so the server can validate them without loading three.js.
// New pieces get in on their own; if `pnpm dev` was already running, restart it.
const catalog = {
  pieces: {
    ...Object.fromEntries(Object.entries(PIECES).map(([part, { op }]) => [part, Object.keys(op)])),
    sign: ["sign"],
    gunpowder: Object.keys(POWDER),
  },
  colors: CLOTH_COLORS,
};

// Pages are generated at build time and served as static files.
// A route that needs the server opts in with `export const prerender = false`.
export default defineConfig({
  // The public address, for search engines and for the preview of the landing. It lives in sites.ts
  site: `https://${siteOf(mode as string | undefined).domain}`,
  integrations: mode === "preview" ? [rehearsal] : [],
  adapter: cloudflare({ imageService: "passthrough" }),
  // There are no accounts, so no sessions and none of the KV storage they would need
  session: false,
  vite: { define: { __CATALOG__: JSON.stringify(catalog) } },
  devToolbar: { enabled: false },
});
