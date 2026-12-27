import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

// Las páginas se generan al construir y salen como archivos estáticos.
// Una ruta que necesita el servidor lo pide con `export const prerender = false`.
export default defineConfig({
  adapter: cloudflare({ imageService: "passthrough" }),
  // No hay cuentas, así que tampoco sesiones ni la base KV que traerían
  session: false,
  devToolbar: { enabled: false },
});
