import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CLOTH_COLORS } from "../design/doll.js";
import { type Viejo, WEARABLE_PARTS } from "../src/contract";
import { HERO_DOLL } from "../src/landing/dolls";
import { drawCard } from "../src/server/card";
import card from "../src/server/card/card.json";
import { setSign } from "../src/server/card/sign";
import { describe as describeViejo } from "../src/server/preview";
import { BARE_DOLL } from "../src/viejo";
import { useServer } from "./helpers";

const { server, send, create } = useServer();
const add = (id: string, key: string, body: object) =>
  send("POST", `/api/viejos/${id}/contributions`, { author: "Tía Nubia", ...body }, key);
const headOf = async (path: string) => (await (await server.fetch(path)).text()).split("</head>")[0] as string;
const meta = (head: string, name: string) =>
  head.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1];
const pictureOf = async (path: string) => {
  const url = new URL(meta(await headOf(path), "og:image") ?? "");
  return { url, response: await server.fetch(url.pathname + url.search) };
};
const sizeOf = (png: ArrayBuffer) => [new DataView(png).getUint32(16), new DataView(png).getUint32(20)];

const load = async (file: string) => {
  const path = `public/card/${file}.bin`;
  return existsSync(path) ? Uint8Array.from(readFileSync(path)).buffer : null;
};

describe("the preview of a viejo", () => {
  it("shows his own picture, light enough for WhatsApp", async () => {
    const { id } = await create();
    const { url, response } = await pictureOf(`/v/${id}`);
    expect(url.pathname).toBe(`/v/${id}/card.png`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    const png = await response.arrayBuffer();
    expect(sizeOf(png)).toEqual([1200, 630]);
    expect(png.byteLength, "WhatsApp takes up to 600 KB").toBeLessThan(300_000);
  });

  it("changes with what people add, and tells how much there is", async () => {
    const { id, buildKey } = await create();
    const before = await pictureOf(`/v/${id}`);
    expect((await add(id, buildKey, { part: "hat", piece: "strawHat", color: "bone" })).status).toBe(201);
    expect((await add(id, buildKey, { part: "sign", piece: "sign", text: "Me voy debiendo" })).status).toBe(201);
    await add(id, buildKey, { part: "gunpowder", piece: "crackle", message: "Que se vayan las deudas" });
    await add(id, buildKey, { part: "gunpowder", piece: "rocket" });

    const after = await pictureOf(`/v/${id}`);
    expect(after.url.href).not.toBe(before.url.href);
    expect(new Uint8Array(await after.response.arrayBuffer())).not.toEqual(
      new Uint8Array(await before.response.arrayBuffer()),
    );
    const head = await headOf(`/v/${id}`);
    expect(meta(head, "og:description")).toBe("Ya tiene 2 pólvoras y 1 deseo que se abre a las doce del 31.");
    expect(head, "a message stays sealed").not.toContain("deudas");
    expect(head, "the key of the build link").not.toContain(buildKey);
  });

  it("says he burned once he did, and nothing about gunpowder while there is none", () => {
    const viejo: Viejo = { id: "a", name: "Don Chepe", phrase: null, burnsAt: 0, contributions: [] };
    expect(describeViejo(viejo, false)).toBe("Se arma entre todos y se quema a las doce del 31.");
    expect(describeViejo(viejo, true)).toContain("Ya se quemó");
  });

  it("tells about a wish that came with a piece, with no gunpowder yet", async () => {
    const { id, buildKey } = await create();
    await add(id, buildKey, { part: "hat", piece: "strawHat", color: "bone", message: "Salud para todos" });
    const head = await headOf(`/v/${id}`);
    expect(meta(head, "og:description")).toBe("Ya tiene 1 deseo que se abre a las doce del 31.");
    expect(head).not.toContain("Salud");
  });

  it("has no picture for a viejo that isn't there", async () => {
    expect((await server.fetch("/v/no-existe/card.png")).status).toBe(404);
  });
});

describe("drawing the picture", () => {
  it("knows every cloth color, and has the layers of the basic clothes", async () => {
    for (const { colors } of Object.values(card.cloth)) expect(Object.keys(colors)).toEqual(CLOTH_COLORS);
    for (const part of WEARABLE_PARTS) {
      if (part === "props" || part === "hair") continue;
      expect(await load(`${part}-${BARE_DOLL[part]}`), part).not.toBeNull();
    }
    for (const file of ["background", "sign", "letters"]) expect(await load(file), file).not.toBeNull();
  });

  it("shows the clothes, the gunpowder and what the sign says", async () => {
    const plain = await drawCard(HERO_DOLL, load);
    for (const change of [{ sign: "Sin rencores" }, { shirtColor: "jade" }, { hair: "mustache" }, { gifts: [] }])
      expect(await drawCard({ ...HERO_DOLL, ...change }, load), JSON.stringify(change)).not.toEqual(plain);
  });

  it("goes out without a piece that has no layer yet", async () => {
    const png = await drawCard({ ...HERO_DOLL, hat: "brandNewHat" }, load);
    expect(sizeOf(png.buffer as ArrayBuffer)).toEqual([1200, 630]);
  });

  it("writes the sign as he wears it, without what the letters can't write", () => {
    expect(setSign("Me voy debiendo").lines).toEqual(["Me voy", "debiendo"]);
    expect(setSign("¡Año nuevo! 🎉").lines).toEqual(["¡Año", "nuevo!"]);
    expect(setSign("🎉🎉").lines).toEqual([]);
    expect(setSign("a".repeat(34)).size).toBeLessThan(setSign("Hola").size);
  });
});

describe("search engines", () => {
  it.each(["/", "/new"])("may list %s, with one address and its picture", async (path) => {
    const head = await headOf(path);
    const site = "https://quema-el-viejo.antonygiomarx.dev";
    expect(head).not.toContain("noindex");
    expect(head).toMatch(new RegExp(`<link rel="canonical" href="${site}${path}/?"`));
    expect(meta(head, "description")?.length).toBeGreaterThan(40);
    expect(meta(head, "og:image")).toBe(`${site}/share.png`);
    expect(await (await server.fetch("/sitemap.xml")).text()).toContain(`<loc>${site}${path}</loc>`);
  });

  it("find the list of pages, and are never told to skip the viejos without reading why", async () => {
    const robots = await (await server.fetch("/robots.txt")).text();
    expect(robots).toContain("/sitemap.xml");
    expect(robots).not.toContain("/v/");
    expect(sizeOf(await (await server.fetch("/share.png")).arrayBuffer())).toEqual([1200, 630]);
  });

  it.each(["/demo/pieces", "/demo/card"])("don't list %s", async (path) => {
    expect(await headOf(path)).toContain('<meta name="robots" content="noindex"');
  });
});
