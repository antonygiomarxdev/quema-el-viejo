import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CLOTH_COLORS } from "../design/doll.js";
import { type Viejo, WEARABLE_PARTS } from "../src/contract";
import { HERO_DOLL } from "../src/landing/dolls";
import { drawCard } from "../src/server/card";
import card from "../src/server/card/card.json";
import { SKIES } from "../src/server/card/layers";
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

  it("keeps the logo and the words where a chat that cuts it to a square still shows them", () => {
    const head = new Uint16Array(Uint8Array.from(readFileSync("public/card/background.bin")).buffer, 0, 13);
    expect(head[0]).toBe(3);
    for (const layer of [0, 1, 2]) {
      const [x, , width] = head.subarray(1 + layer * 4) as unknown as [number, number, number];
      expect(x, `${layer}`).toBeGreaterThanOrEqual((1200 - 630) / 2);
      expect(x + width, `${layer}`).toBeLessThanOrEqual((1200 + 630) / 2);
    }
  });

  it("lights up a lantern for each of the first wishes, and more as they arrive", async () => {
    const withWishes = (wishes: number) => drawCard({ ...HERO_DOLL, wishes }, load);
    const all = new Set<string>();
    for (const count of SKIES) {
      expect(await load(`sky-${count}`), `${count}`).not.toBeNull();
      all.add(Buffer.from(await withWishes(count)).toString("base64"));
    }
    expect(all.size).toBe(SKIES.length);
    expect(SKIES.slice(0, 7)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(await withWishes(500)).toEqual(await withWishes(SKIES.at(-1) as number));
  });

  it("weighs little enough for a chat, however many wishes there are", async () => {
    for (const wishes of SKIES) expect((await drawCard({ ...HERO_DOLL, wishes }, load)).length).toBeLessThan(300_000);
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

describe("the picture of the landing", () => {
  it("is a JPEG that every chat takes, with its real size and type", async () => {
    const response = await server.fetch("/share.jpg");
    expect(response.headers.get("content-type")).toBe("image/jpeg");
    const jpeg = new DataView(await response.arrayBuffer());
    expect(jpeg.byteLength).toBeLessThan(250_000);
    // Each part says how long it is, and the one that starts the picture says its size
    let at = 2;
    while ((jpeg.getUint8(at + 1) & 0xfc) !== 0xc0) at += 2 + jpeg.getUint16(at + 2);
    expect([jpeg.getUint16(at + 7), jpeg.getUint16(at + 5)]).toEqual([1200, 630]);
    for (const path of ["/", "/new/"]) {
      const head = await headOf(path);
      expect(meta(head, "og:image:type")).toBe("image/jpeg");
      // Without this one, WhatsApp may show no picture
      expect(meta(head, "og:url")).toBe(`https://quema-el-viejo.antonygiomarx.dev${path}`);
    }
  });

  it("still answers where links shared before look for it", async () => {
    const response = await server.fetch("/share.png", { redirect: "manual" });
    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toContain("/share.jpg");
  });

  it("is what the links inside the page lead to, with no detour on the way", async () => {
    const body = await (await server.fetch("/")).text();
    expect(body).toContain('href="/new/"');
    expect((await server.fetch("/new/", { redirect: "manual" })).status).toBe(200);
  });
});

describe("search engines", () => {
  it.each(["/", "/new/"])("may list %s, with one address and its picture", async (path) => {
    const head = await headOf(path);
    const site = "https://quema-el-viejo.antonygiomarx.dev";
    expect(head).not.toContain("noindex");
    expect(head).toMatch(new RegExp(`<link rel="canonical" href="${site}${path}"`));
    expect(meta(head, "description")?.length).toBeGreaterThan(40);
    expect(meta(head, "og:image")).toBe(`${site}/share.jpg?v=${card.version}`);
    expect(await (await server.fetch("/sitemap.xml")).text()).toContain(`<loc>${site}${path}</loc>`);
  });

  it("find the list of pages, and are never told to skip the viejos without reading why", async () => {
    const robots = await (await server.fetch("/robots.txt")).text();
    expect(robots).toContain("/sitemap.xml");
    expect(robots).not.toContain("/v/");
  });

  it.each(["/demo/pieces", "/demo/card"])("don't list %s", async (path) => {
    expect(await headOf(path)).toContain('<meta name="robots" content="noindex"');
  });
});
