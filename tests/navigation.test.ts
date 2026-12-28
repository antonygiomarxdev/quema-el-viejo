import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import config from "../cloudflare.config.ts?raw";
import { useServer } from "./helpers";

// Every page, opened the way a browser opens it: from a link, or by typing the address
const { create, open } = useServer();

it("a viejo opens from its two links", async () => {
  const { id, viewUrl, buildUrl } = await create({ name: "Don Chepe" });
  for (const link of [viewUrl, buildUrl ?? ""]) {
    const response = await open(new URL(link).pathname);
    expect(response.status, link).toBe(200);
    const html = await response.text();
    expect(html).toContain("Don Chepe");
    expect(html).toContain(id);
    expect(response.headers.get("X-Robots-Tag")).toContain("noindex");
  }
});

it.each(["/", "/new", "/moderate", "/demo/pieces", "/demo/burn", "/demo/map"])("%s opens", async (path) => {
  const response = await open(path);
  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toContain("text/html");
});

it.each(["/api/health", "/api/time", "/api/map"])("%s answers when opened in a browser", async (path) => {
  const response = await open(path);
  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toContain("json");
});

it.each(["/v/doesNotExist", "/v/", "/nothing-here"])("%s shows our 404 page", async (path) => {
  const response = await open(path);
  expect(response.status).toBe(404);
  expect(await response.text()).toContain("Quemá el Viejo");
});

it("every route that needs the server is listed in `runWorkerFirst`", () => {
  const listed = config.match(/runWorkerFirst: \[([^\]]*)\]/)?.[1] ?? "";
  const prefixes = [...listed.matchAll(/"(\/[^"*]*)\*"/g)].map(([, prefix]) => prefix as string);
  const routes = readdirSync("src/pages", { recursive: true, encoding: "utf8" })
    .filter((file) => /\.(astro|ts)$/.test(file))
    .filter((file) => readFileSync(`src/pages/${file}`, "utf8").includes("prerender = false"))
    .map((file) => `/${file.replaceAll("\\", "/")}`);
  expect(routes.length).toBeGreaterThan(0);
  expect(routes.filter((route) => !prefixes.some((prefix) => route.startsWith(prefix)))).toEqual([]);
});

/** Every page saved as a file, by its address. */
const saved = readdirSync("src/pages", { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".astro") && !file.startsWith("404"))
  .filter((file) => !readFileSync(`src/pages/${file}`, "utf8").includes("prerender = false"))
  .map((file) => `/${file.replaceAll("\\", "/").replace(/(index)?\.astro$/, "")}`);

it.each(saved)("%s runs only our own code, and no other site can put it inside", async (path) => {
  const response = await open(path);
  const policy = response.headers.get("content-security-policy") ?? "";
  expect(policy).toContain("script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'");
  expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  const html = await response.text();
  for (const [script] of html.matchAll(/<script[^>]*>/g)) {
    // Data doesn't run, so the policy leaves it alone
    expect(script).toMatch(/ src="\/[^/]| type="application\/ld\+json"/);
  }
  expect(html.replace(/"[^"]*"/g, '""'), "the policy blocks code in attributes").not.toMatch(/<[^>]+ on\w+=/);
});

it("the page of the moderators opens inside no other page and stays out of search engines", async () => {
  const { headers } = await open("/moderate");
  expect(headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
  expect(headers.get("x-robots-tag")).toContain("noindex");
  expect(headers.get("referrer-policy")).toBe("no-referrer");
  for (const path of ["/", "/new"]) expect((await open(path)).headers.get("x-robots-tag"), path).toBeNull();
});
