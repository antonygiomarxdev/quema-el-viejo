import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  plugins: mode === "test" ? [] : [cloudflare()],
  environments: {
    client: {
      build: {
        rollupOptions: {
          input: ["index.html", "demo/piezas.html", "demo/quema.html", "demo/mapa.html"],
        },
      },
    },
  },
}));
