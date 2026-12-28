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

// Las páginas se generan al construir y salen como archivos estáticos.
// Una ruta que necesita el servidor lo pide con `export const prerender = false`.
export default defineConfig({
  adapter: cloudflare({ imageService: "passthrough" }),
  // No hay cuentas, así que tampoco sesiones ni la base KV que traerían
  session: false,
  vite: { define: { __CATALOG__: JSON.stringify(catalog) } },
  devToolbar: { enabled: false },
});
