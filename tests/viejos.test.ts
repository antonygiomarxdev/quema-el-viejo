import { describe, expect, it } from "vitest";
import { type CreatedViejo, LIMITS, NICARAGUA_MIDNIGHT, type Viejo } from "../src/contract";
import { createKey, isKey } from "../src/server/keys";
import { cleanText } from "../src/server/text";
import { useServer } from "./helpers";

const { server, send, db, create } = useServer();
const post = (body: unknown) => send("POST", "/api/viejos", body);
const SCRIPT = `"><script>alert(1)</script>`;

describe("creating a viejo", () => {
  it("returns the view link, the build link and the owner code", async () => {
    const response = await post({ name: "Don Chepe", phrase: "Que se lleve los lunes" });
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const { id, viewUrl, buildUrl, ownerCode } = (await response.json()) as CreatedViejo;
    const buildKey = buildUrl.split("#build=")[1];
    expect(new URL(viewUrl).pathname).toBe(`/v/${id}`);
    expect(buildUrl).toBe(`${viewUrl}#build=${buildKey}`);
    expect(new Set([id, buildKey, ownerCode]).size, "the three keys differ").toBe(3);
    for (const key of [id, buildKey, ownerCode]) expect(isKey(key)).toBe(true);
  });

  it("stores no key that could change it", async () => {
    const { id, buildKey, ownerCode } = await create();
    const row = JSON.stringify(await (await db()).prepare("SELECT * FROM viejos WHERE id = ?").bind(id).first());
    expect(row).toContain(id);
    expect(row).not.toContain(buildKey);
    expect(row).not.toContain(ownerCode);
  });

  it.each([
    ["without a name", {}],
    ["with an empty name", { name: " \u200B " }],
    ["with a name that is too long", { name: "a".repeat(LIMITS.name + 1) }],
    ["with a name that is not text", { name: { toString: "Don Chepe" } }],
    ["with a phrase that is too long", { name: "Don Chepe", phrase: "a".repeat(LIMITS.phrase + 1) }],
    ["with a list instead of an object", []],
    ["with truncated JSON", "{"],
  ])("%s, is not created and says why", async (_, body) => {
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: expect.stringMatching(/\.$/) });
  });

  it("rejects forms from other sites and huge bodies", async () => {
    const form = await server.fetch("/api/viejos", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: '{"name":"Don Chepe"}',
    });
    expect(form.status).toBe(415);
    expect((await post({ name: "a".repeat(5000) })).status).toBe(413);
  });
});

describe("viewing a viejo", () => {
  it("answers nothing at all when there is nothing new", async () => {
    const { id, buildKey } = await create();
    const look = (tag = "") => server.fetch(`/api/viejos/${id}`, { headers: { "If-None-Match": tag } });
    const tag = (await look()).headers.get("etag") ?? "";
    const same = await look(tag);
    expect(same.status).toBe(304);
    expect(await same.text()).toBe("");
    expect(same.headers.get("cache-control")).toBe("public, max-age=5");
    await send("POST", `/api/viejos/${id}/contributions`, { author: "Ana", part: "hair", piece: "mustache" }, buildKey);
    const changed = await look(tag);
    expect(changed.status).toBe(200);
    expect(((await changed.json()) as Viejo).contributions).toHaveLength(1);
  });

  it("shows it to anyone with the link, without any key", async () => {
    const { id } = await create({ name: "  Don\n Chepe ", phrase: "" });
    const response = await server.fetch(`/api/viejos/${id}`);
    expect((await response.json()) as Viejo).toEqual({
      id,
      name: "Don Chepe",
      phrase: null,
      burnsAt: NICARAGUA_MIDNIGHT,
      contributions: [],
    });
  });

  it("puts the name in the link preview, but not the phrase", async () => {
    const { id } = await create({ name: "Don Chepe", phrase: "Que se lleve los lunes" });
    const response = await server.fetch(`/v/${id}`);
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(html).toContain('<meta property="og:title" content="Don Chepe"');
    expect(html).toContain("<title>Don Chepe | Quemá el Viejo</title>");
    expect(html).toContain("<blockquote>Que se lleve los lunes</blockquote>");
    expect(html.split("</head>")[0]).not.toContain("lunes");
    expect(html).not.toContain("og:url");
  });

  it("renders the name and the phrase as text, never as code", async () => {
    const { id } = await create({ name: SCRIPT.slice(0, 24), phrase: `${SCRIPT}<img src=x onerror=alert(1)>` });
    const html = await (await server.fetch(`/v/${id}`)).text();
    expect(html).toContain("&lt;script&gt;alert(1)");
    // Inside quotes it is only text: drop that, and any tag left over would really run
    const outsideQuotes = html.replace(/"[^"]*"/g, '""');
    expect(outsideQuotes).not.toContain("<script>");
    expect(outsideQuotes).not.toContain("<img src=x");
  });

  it("stays out of search engines, keeps the link private and runs no foreign code", async () => {
    const { id } = await create({ name: "Don Chepe" });
    for (const path of [`/v/${id}`, `/api/viejos/${id}`]) {
      const { headers } = await server.fetch(path);
      expect(headers.get("x-robots-tag")).toContain("noindex");
      expect(headers.get("referrer-policy")).toBe("no-referrer");
      expect(headers.get("content-security-policy")).toContain("script-src 'self'");
    }
    const html = await (await server.fetch(`/v/${id}`)).text();
    expect(html).toContain('<meta name="robots" content="noindex"');
    for (const [script] of html.matchAll(/<script[^>]*>/g)) {
      expect(script, "the policy blocks inline code").toMatch(/ src="\/[^/]/);
    }
  });

  it("answers 404 to an unknown link", async () => {
    for (const id of [createKey(), "no-existe", "%27%20OR%201=1--"]) {
      const page = await server.fetch(`/v/${id}`);
      expect(page.status).toBe(404);
      expect(await page.text()).toContain("Aquí no hay ningún viejo");
      expect((await server.fetch(`/api/viejos/${id}`)).status).toBe(404);
    }
  });
});

describe("keys and texts", () => {
  it("keys never repeat and use every letter equally", () => {
    const keys = Array.from({ length: 5000 }, createKey);
    expect(new Set(keys).size).toBe(keys.length);
    const counts = new Map<string, number>();
    for (const letter of keys.join("")) counts.set(letter, (counts.get(letter) ?? 0) + 1);
    expect(counts.size).toBe(58);
    const average = (keys.length * 22) / 58;
    for (const count of counts.values()) expect(Math.abs(count / average - 1)).toBeLessThan(0.15);
  });

  it("keeps text on one line without invisible tricks, and preserves accents and emoji", () => {
    expect(cleanText("  Tía\t\nLucía ", 20)).toBe("Tía Lucía");
    expect(cleanText("abc\u202Edef", 20)).toBe("abcdef");
    expect(cleanText("Los primos 👨‍👩‍👧", 24)).toBe("Los primos 👨‍👩‍👧");
    expect(cleanText("\u200D\u0301", 20)).toBe("");
    expect(cleanText("a".repeat(21), 20)).toBeNull();
    expect(cleanText(["a"], 20)).toBeNull();
  });
});
