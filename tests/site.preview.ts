import { expect, it } from "vitest";
import { SITES } from "../sites";
import type { Viejo } from "../src/contract";
import { useServer } from "./helpers";

// What makes the preview different. It runs on its own build: pnpm test:preview
const { server, send, open, create } = useServer();

const look = async (id: string) => (await (await server.fetch(`/api/viejos/${id}`)).json()) as Viejo;

it.each(["/", "/new/", "/moderate/", "/demo/burn/"])("%s says it is the preview, and is not listed", async (path) => {
  const html = await (await open(path)).text();
  expect(html).toContain("Preview: todo es de prueba");
  expect(html).toMatch(/<title>Preview: /);
  expect(html).toContain('<meta name="robots" content="noindex"');
  expect(html).not.toContain('rel="canonical"');
  expect(html).not.toContain(SITES.production.domain);
});

it("lists no page", async () => {
  expect(await (await server.fetch("/sitemap.xml")).text()).not.toContain("<loc>");
});

it("its links and their pictures lead to itself", async () => {
  expect(await (await open("/")).text()).toContain(`content="https://${SITES.preview.domain}/share.jpg`);
  const response = await send("POST", "/api/viejos", { name: "Don Chepe" });
  const { id, viewUrl } = (await response.json()) as { id: string; viewUrl: string };
  const { origin } = new URL(viewUrl);
  const html = await (await open(`/v/${id}`)).text();
  expect(html).toContain(`<meta property="og:image" content="${origin}/v/${id}/card.png`);
  expect(html).toContain('<meta property="og:title" content="Preview: Don Chepe"');
});

it("whoever created a viejo can burn him in three minutes, as many times as they want", async () => {
  const { id, ownerCode, buildKey } = await create();
  const powder = { author: "María", part: "gunpowder", piece: "crackle", message: "Salud" };
  expect((await send("POST", `/api/viejos/${id}/contributions`, powder, buildKey)).status).toBe(201);

  for (let times = 0; times < 2; times++) {
    const before = Date.now();
    const response = await send("PUT", `/api/viejos/${id}/rehearsal`, undefined, ownerCode);
    expect(response.status).toBe(200);
    const { burnsAt } = (await response.json()) as { burnsAt: number };
    expect(burnsAt - before).toBeGreaterThan(170_000);
    expect(burnsAt - before).toBeLessThan(190_000);

    const viejo = await look(id);
    expect(viejo.burnsAt).toBe(burnsAt);
    expect(viejo.contributions[0]?.message, "the wishes wait for that midnight too").toBeNull();
    // Both countdowns of his page go to that same second
    expect((await (await open(`/v/${id}`)).text()).split(`data-countdown="${burnsAt}"`)).toHaveLength(3);
  }
});

it("nobody else can move his midnight", async () => {
  const { id, buildKey } = await create();
  const { burnsAt } = await look(id);
  for (const key of [undefined, buildKey]) {
    expect((await send("PUT", `/api/viejos/${id}/rehearsal`, undefined, key)).status).toBe(403);
  }
  expect((await look(id)).burnsAt).toBe(burnsAt);
});
