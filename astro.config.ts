import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";
import { CLOTH_COLORS, PIECES, POWDER } from "./design/doll.js";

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
  // The public address, for search engines and for the preview of the landing. When it changes, change it here and in
  // `domains`, in cloudflare.config.ts.
  site: "https://quema-el-viejo.antonygiomarx.dev",
  adapter: cloudflare({ imageService: "passthrough" }),
  // There are no accounts, so no sessions and none of the KV storage they would need
  session: false,
  vite: { define: { __CATALOG__: JSON.stringify(catalog) } },
  devToolbar: { enabled: false },
});
