import { bindings, defineConfig } from "cf/config";
import { siteOf } from "./sites.ts";

export default defineConfig(({ mode, isPreview }) => {
  // Cloudflare can also make previews inside a Worker, and those of production would open the real database
  if (isPreview) throw new Error("The preview is a site of its own: use pnpm deploy:preview.");
  const { worker, domain, database, limits } = siteOf(mode);
  return {
    worker: {
      name: worker,
      compatibilityDate: "2026-12-01",
      // The only public address of each site. Without these lines, publishing turns the workers.dev one back on
      domains: [domain],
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
        // `pnpm dev` and the tests use a local copy
        DB: bindings.d1(database),
        // Requests per minute from one address. They are generous: a whole house, or many people on the same
        // mobile carrier, can share a single address.
        CREATE_LIMIT: bindings.rateLimit({ namespace: limits.create, simple: { limit: 30, period: 60 } }),
        BUILD_LIMIT: bindings.rateLimit({ namespace: limits.build, simple: { limit: 120, period: 60 } }),
        REPORT_LIMIT: bindings.rateLimit({ namespace: limits.report, simple: { limit: 20, period: 60 } }),
      },
    },
  };
});
