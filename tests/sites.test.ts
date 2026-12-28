import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { SITES, siteOf } from "../sites";
import { NICARAGUA_MIDNIGHT } from "../src/contract";
import { filesIn, useServer } from "./helpers";

// The build of production, next to a preview that must never touch it. What the preview does is in site.preview.ts
const { create, send, db } = useServer();

const everythingIn = ({ worker, domain, database, limits }: (typeof SITES)[keyof typeof SITES]) => [
  worker,
  domain,
  database.name,
  database.id,
  ...Object.values(limits),
];

it("the two sites share nothing", () => {
  const production = everythingIn(SITES.production);
  expect(new Set(production.slice(4)).size).toBe(3);
  for (const own of everythingIn(SITES.preview)) expect(production).not.toContain(own);
});

it("only `preview` builds the preview, and a misspelled mode builds nothing", () => {
  expect(siteOf("preview")).toBe(SITES.preview);
  for (const mode of ["production", "development", undefined]) expect(siteOf(mode)).toBe(SITES.production);
  for (const mode of ["prview", "Preview", "staging", ""]) expect(() => siteOf(mode)).toThrow();
});

it("nobody can move midnight in production, not even the owner of the viejo", async () => {
  const { id, ownerCode } = await create();
  for (const method of ["PUT", "POST"]) {
    expect((await send(method, `/api/viejos/${id}/rehearsal`, undefined, ownerCode)).status).toBe(404);
  }
  const burnsAt = await (await db()).prepare("SELECT burns_at FROM viejos WHERE id = ?").bind(id).first("burns_at");
  expect(burnsAt).toBe(NICARAGUA_MIDNIGHT);
});

it("production is published with nothing of the preview inside", () => {
  const files = filesIn(".cloudflare/output").filter((file) => /\.(m?js|html|json|xml|txt)$/.test(file));
  expect(files.length).toBeGreaterThan(10);
  for (const file of files) {
    const text = readFileSync(`.cloudflare/output/${file}`, "utf8");
    for (const trace of ["/rehearsal", SITES.preview.domain, SITES.preview.worker, "todo es de prueba"]) {
      expect(text.includes(trace), `${file} has ${trace}`).toBe(false);
    }
  }
});
