import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "quema-el-viejo",
    compatibilityDate: "2026-12-01",
    assets: { notFoundHandling: "404-page" },
    env: {
      // De mentira: alcanza para correr en tu computadora. La base real se pone al salir al público
      DB: bindings.d1({ name: "quema-el-viejo", id: "00000000-0000-4000-8000-000000000000" }),
      // Requests per minute from one address. They are generous: a whole house, or many people on the same
      // mobile carrier, can share a single address.
      CREATE_LIMIT: bindings.rateLimit({ namespace: "2612311", simple: { limit: 30, period: 60 } }),
      BUILD_LIMIT: bindings.rateLimit({ namespace: "2612312", simple: { limit: 120, period: 60 } }),
    },
  },
});
