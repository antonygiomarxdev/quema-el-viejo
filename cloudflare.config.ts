import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "quema-el-viejo",
    compatibilityDate: "2026-12-01",
    // The only public address. Without these lines, publishing turns the workers.dev one back on
    domains: ["quema-el-viejo.antonygiomarx.dev"],
    workersDev: false,
    previewUrls: false,
    assets: {
      notFoundHandling: "404-page",
      // Without this, Cloudflare answers our 404 page when a browser opens an address that is not a file, and the
      // server never hears about it. Every route with `prerender = false` has to be under one of these.
      runWorkerFirst: ["/v/*", "/api/*"],
    },
    env: {
      // Our own files, for the server to read the layers of the preview picture
      ASSETS: bindings.assets(),
      // The published database. The id only names it: without the account it opens nothing, and `pnpm dev` and
      // the tests use a local copy. `db:local` in package.json carries the same id.
      DB: bindings.d1({ name: "quema-el-viejo", id: "0cd6e6e0-8ae7-4765-8013-5b14ccb993cd" }),
      // Requests per minute from one address. They are generous: a whole house, or many people on the same
      // mobile carrier, can share a single address.
      CREATE_LIMIT: bindings.rateLimit({ namespace: "2612311", simple: { limit: 30, period: 60 } }),
      BUILD_LIMIT: bindings.rateLimit({ namespace: "2612312", simple: { limit: 120, period: 60 } }),
      REPORT_LIMIT: bindings.rateLimit({ namespace: "2612313", simple: { limit: 20, period: 60 } }),
    },
  },
});
