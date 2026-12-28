import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { beforeAll, describe, expect, it } from "vitest";
import type { Decision, MapPoint, Moderation } from "../src/contract";
import { createKey, hashKey } from "../src/server/keys";
import { useServer } from "./helpers";

const { server, send, open, db, create } = useServer();
type Built = Awaited<ReturnType<typeof create>>;

const moderator = createKey();
beforeAll(async () => {
  await (await db())
    .prepare("INSERT INTO moderators (key_hash, name) VALUES (?, 'Test phone')")
    .bind(await hashKey(moderator))
    .run();
});

const UGLY = { name: "Don Feo", phrase: "Una frase fea" };
const report = (id: string, reason: unknown = "insult", ip?: string) =>
  send("POST", `/api/viejos/${id}/reports`, { reason }, undefined, ip);
const decide = (id: string, hidden: unknown, key: string | undefined = moderator) =>
  send("PUT", `/api/moderation/${id}`, { hidden }, key);
const moderation = async () =>
  (await (await send("GET", "/api/moderation", undefined, moderator)).json()) as Moderation;
const list = async () => (await moderation()).viejos;
const entry = async ({ id }: Built) => (await list()).find((viejo) => viejo.id === id);
const add = ({ id, buildKey }: Built, contribution: object) =>
  send("POST", `/api/viejos/${id}/contributions`, { author: "Juan", ...contribution }, buildKey);
const POWDER = { part: "gunpowder", piece: "crackle" };

describe("reporting", () => {
  it("anyone with the link can, and it stores why and nothing about who", async () => {
    const viejo = await create(UGLY);
    expect((await report(viejo.id, "insult", "190.5.5.5")).status).toBe(204);
    await report(viejo.id, "insult");
    await report(viejo.id, "sexual");
    expect(await entry(viejo)).toMatchObject({ ...UGLY, reasons: { insult: 2, sexual: 1 }, hidden: false });
    const { results } = await (await db())
      .prepare("SELECT * FROM reports WHERE viejo_id = ?")
      .bind(viejo.id)
      .all<object>();
    expect(results).toHaveLength(2);
    expect(Object.keys(results[0] ?? {})).toEqual(["viejo_id", "reason", "times", "last_at"]);
    expect(JSON.stringify(results)).not.toContain("190.5");
  });

  it("never hides a viejo by itself, however many times someone insists", async () => {
    const viejo = await create();
    for (let i = 0; i < 40; i++) await report(viejo.id);
    expect((await server.fetch(`/v/${viejo.id}`)).status).toBe(200);
    expect(await entry(viejo)).toMatchObject({ reasons: { insult: 40 }, hidden: false });
  });

  it("stops whoever sends too many in a minute", async () => {
    const { id } = await create();
    const answers = await Promise.all(Array.from({ length: 60 }, () => report(id, "other", "190.6.6.6")));
    expect(answers.some(({ status }) => status === 429)).toBe(true);
  });

  it("needs a real reason and a viejo that exists", async () => {
    const { id } = await create();
    for (const reason of [undefined, "", "ugly", ["insult"]]) {
      const response = await send("POST", `/api/viejos/${id}/reports`, { reason });
      expect(response.status).toBe(400);
    }
    expect((await report(createKey())).status).toBe(404);
    expect((await report("no-existe")).status).toBe(404);
  });
});

describe("deciding", () => {
  it("only a phone with permission sees the reports or hides anything", async () => {
    const viejo = await create();
    await report(viejo.id);
    const strangers = [undefined, "x", createKey(), viejo.ownerCode, viejo.buildKey, await hashKey(moderator)];
    for (const key of strangers) {
      expect((await send("GET", "/api/moderation", undefined, key)).status).toBe(403);
      const response = await send("PUT", `/api/moderation/${viejo.id}`, { hidden: true }, key);
      expect(response.status).toBe(403);
    }
    expect((await server.fetch(`/v/${viejo.id}`)).status).toBe(200);
  });

  it("no other route, method or field hides anything", async () => {
    const viejo = await create({ name: "Don Chepe", hidden: true, hidden_at: 1 });
    const trick = { hidden: true, hidden_at: 1, hiddenAt: 1, placeId: null, reason: "insult" };
    const paths = ["", "/reports", "/contributions", "/build-key", "/place"].map(
      (end) => `/api/viejos/${viejo.id}${end}`,
    );
    for (const path of [...paths, `/api/moderation/${viejo.id}`, "/api/moderation", `/v/${viejo.id}`]) {
      for (const method of ["POST", "PUT", "PATCH"]) {
        for (const key of [undefined, viejo.ownerCode, viejo.buildKey]) await send(method, path, trick, key);
      }
    }
    expect((await server.fetch(`/v/${viejo.id}`)).status).toBe(200);
    const row = await (await db()).prepare("SELECT hidden_at FROM viejos WHERE id = ?").bind(viejo.id).first();
    expect(row).toEqual({ hidden_at: null });
    expect((await moderation()).decisions).toEqual([]);
  });

  it("a phone that kept him gets nothing of him once he is hidden", async () => {
    const viejo = await create(UGLY);
    await add(viejo, { part: "sign", piece: "sign", text: "Un cartel feo" });
    const look = (tag: string) => server.fetch(`/api/viejos/${viejo.id}`, { headers: { "If-None-Match": tag } });
    const before = await look("");
    const tag = before.headers.get("etag") ?? "";
    expect(before.headers.get("cache-control"), "no browser shows its copy without asking").toBe("no-cache");
    expect((await look(tag)).status).toBe(304);
    await decide(viejo.id, true);
    for (const kept of [tag, "*", ""]) {
      const after = await look(kept);
      expect(after.status).toBe(410);
      expect(after.headers.get("cache-control")).toBe("no-store");
      expect(after.headers.get("etag")).toBeNull();
      expect(await after.text()).not.toMatch(/fe[oa]/i);
    }
  });

  it("nothing in the code gives permission, and only one file hides", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((file) =>
      /\.(ts|astro)$/.test(file),
    );
    const having = (words: RegExp) => files.filter((file) => words.test(readFileSync(`src/${file}`, "utf8")));
    expect(having(/(INTO|UPDATE|FROM)\s+moderators/i)).toEqual(["server/moderation.ts"]);
    expect(having(/(INTO|UPDATE)\s+moderators/i)).toEqual([]);
    expect(having(/SET[^"`]*hidden_at/i)).toEqual(["server/moderation.ts"]);
  });

  it("a phone that loses its permission can't do anything from then on", async () => {
    const [viejo, lost] = [await create(), createKey()];
    const hash = await hashKey(lost);
    await (await db()).prepare("INSERT INTO moderators VALUES (?, 'Lost phone')").bind(hash).run();
    expect((await decide(viejo.id, true, lost)).status).toBe(200);
    await decide(viejo.id, false);
    await (await db()).prepare("DELETE FROM moderators WHERE name = 'Lost phone'").run();
    expect((await decide(viejo.id, true, lost)).status).toBe(403);
    expect((await send("GET", "/api/moderation", undefined, lost)).status).toBe(403);
    expect((await server.fetch(`/v/${viejo.id}`)).status).toBe(200);
  });

  it("writes down who did what and when, the latest first", async () => {
    const [viejo, other] = [await create({ name: "Don Bitácora" }), createKey()];
    await (await db())
      .prepare("INSERT INTO moderators VALUES (?, 'Other phone')")
      .bind(await hashKey(other))
      .run();
    const start = Date.now();
    const made = (await (await decide(viejo.id, true, other)).json()) as Decision;
    expect(made).toEqual({ viejo: "Don Bitácora", hidden: true, moderator: "Other phone", at: expect.any(Number) });
    expect(made.at).toBeGreaterThanOrEqual(start);
    await decide(viejo.id, false);
    const mine = (await moderation()).decisions.filter((decision) => decision.viejo === "Don Bitácora");
    expect(mine.map(({ hidden, moderator: name }) => [hidden, name])).toEqual([
      [false, "Test phone"],
      [true, "Other phone"],
    ]);
  });

  it("the owner of a hidden viejo can only delete him", async () => {
    const viejo = await create();
    await add(viejo, POWDER);
    await decide(viejo.id, true);
    const own = `/api/viejos/${viejo.id}`;
    const { ownerCode } = viejo;
    expect((await send("DELETE", `${own}/contributions/1`, undefined, ownerCode)).status).toBe(410);
    expect((await send("POST", `${own}/build-key`, {}, ownerCode)).status).toBe(410);
    expect((await send("GET", `${own}/place`, undefined, ownerCode)).status).toBe(410);
    expect((await send("PUT", `${own}/place`, { placeId: 1 }, ownerCode)).status).toBe(410);
    expect((await send("DELETE", own, undefined, viejo.buildKey)).status).toBe(403);
    expect((await send("DELETE", own, undefined, ownerCode)).status).toBe(204);
    expect((await server.fetch(own)).status).toBe(404);
  });

  it("nobody keeps a copy of the list", async () => {
    const response = await send("GET", "/api/moderation", undefined, moderator);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
  });

  it("shows everything people wrote, but no wish before midnight", async () => {
    const viejo = await create(UGLY);
    await add(viejo, { part: "sign", piece: "sign", text: "Un cartel feo", message: "Un deseo feo" });
    await add(viejo, { ...POWDER, author: "Feo" });
    await add(viejo, { ...POWDER, author: "Feo" });
    await report(viejo.id);
    const waiting = await entry(viejo);
    expect(waiting).toMatchObject({ sign: "Un cartel feo", wishes: [] });
    expect([...(waiting?.authors ?? [])].sort()).toEqual(["Feo", "Juan"]);
    expect(JSON.stringify(waiting)).not.toContain("deseo feo");
    await (await db()).prepare("UPDATE viejos SET burns_at = 1 WHERE id = ?").bind(viejo.id).run();
    expect((await entry(viejo))?.wishes).toEqual(["Un deseo feo"]);
  });

  it("a hidden viejo is nowhere, and comes back whole", async () => {
    const viejo = await create(UGLY);
    await add(viejo, { part: "sign", piece: "sign", text: "Un cartel feo" });
    const before = await (await server.fetch(`/api/viejos/${viejo.id}`)).json();
    await report(viejo.id);
    expect((await decide(viejo.id, true)).status).toBe(200);

    for (const path of [`/v/${viejo.id}`, `/api/viejos/${viejo.id}`, `/v/${viejo.id}/card.png`]) {
      const response = await open(path);
      expect([404, 410], path).toContain(response.status);
      const text = await response.text();
      for (const words of ["Don Feo", "frase fea", "cartel feo", "og:image", "og:title"]) {
        expect(text, path).not.toContain(words);
      }
    }
    const page = await open(`/v/${viejo.id}`);
    expect(page.headers.get("cache-control")).toBe("no-store");
    expect(await page.text()).toContain("Este viejo no está a la vista");
    expect((await server.fetch(`/api/viejos/${viejo.id}`)).status).toBe(410);
    expect((await add(viejo, POWDER)).status).toBe(410);
    expect((await report(viejo.id)).status).toBe(410);
    expect((await entry(viejo))?.hidden).toBe(true);

    expect((await decide(viejo.id, false)).status).toBe(200);
    expect(await (await server.fetch(`/api/viejos/${viejo.id}`)).json()).toEqual(before);
    expect((await open(`/v/${viejo.id}`)).status).toBe(200);
    expect(await entry(viejo), "nothing left to decide").toBeUndefined();
  });

  it("one that is fine leaves the list and stays in sight", async () => {
    const viejo = await create();
    await report(viejo.id);
    await decide(viejo.id, false);
    expect(await entry(viejo)).toBeUndefined();
    expect((await server.fetch(`/v/${viejo.id}`)).status).toBe(200);
  });

  it("what is left to decide comes first, and the latest report on top", async () => {
    const [first, second, hidden] = [await create(), await create(), await create()];
    await report(first.id);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await report(second.id);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await report(hidden.id);
    await decide(hidden.id, true);
    const ids = (await list()).map(({ id }) => id);
    expect(ids.indexOf(second.id)).toBeLessThan(ids.indexOf(first.id));
    expect(ids.indexOf(first.id)).toBeLessThan(ids.indexOf(hidden.id));
  });

  it("refuses nonsense and viejos that are gone", async () => {
    const { id, ownerCode } = await create();
    expect((await decide(id, "yes")).status).toBe(400);
    await report(id);
    await send("DELETE", `/api/viejos/${id}`, undefined, ownerCode);
    expect((await decide(id, true)).status).toBe(404);
    expect((await list()).some((viejo) => viejo.id === id)).toBe(false);
  });
});

describe("the map", () => {
  const gunpowderIn = async (place: number) =>
    ((await (await server.fetch("/api/map")).json()) as MapPoint[]).find(({ id }) => id === place)?.gunpowder;

  it("stops counting a hidden viejo, and counts him again when he is back", async () => {
    const viejo = await create();
    await add(viejo, POWDER);
    await add(viejo, POWDER);
    await send("PUT", `/api/viejos/${viejo.id}/place`, { placeId: 8 }, viejo.ownerCode);
    expect(await gunpowderIn(8)).toBe(2);
    await decide(viejo.id, true);
    await decide(viejo.id, true);
    expect(await gunpowderIn(8)).toBe(0);
    await decide(viejo.id, false);
    await decide(viejo.id, false);
    expect(await gunpowderIn(8)).toBe(2);
    await add(viejo, POWDER);
    expect(await gunpowderIn(8)).toBe(3);
  });

  it("never goes below zero when a hidden one is deleted", async () => {
    const viejo = await create();
    await add(viejo, POWDER);
    await send("PUT", `/api/viejos/${viejo.id}/place`, { placeId: 9 }, viejo.ownerCode);
    await decide(viejo.id, true);
    await send("DELETE", `/api/viejos/${viejo.id}`, undefined, viejo.ownerCode);
    expect(await gunpowderIn(9)).toBe(0);
  });
});

it("the migration keeps the viejos that were already there, in sight and on the map", () => {
  const files = readdirSync("migrations").sort();
  const at = files.indexOf("0005_reports.sql");
  const base = new DatabaseSync(":memory:");
  const run = (names: string[]) => {
    for (const name of names) base.exec(readFileSync(`migrations/${name}`, "utf8"));
  };
  run(files.slice(0, at));
  base.exec(`
    INSERT INTO viejos VALUES ('a', 'Don Chepe', NULL, 1, 'x', 'y', 10);
    INSERT INTO contributions (viejo_id, author, part, piece) VALUES ('a', 'Juan', 'gunpowder', 'crackle');
  `);
  run(files.slice(at));
  const gunpowder = () => base.prepare("SELECT gunpowder FROM places WHERE id = 10").get()?.gunpowder;
  expect(base.prepare("SELECT name, hidden_at FROM viejos").get()).toEqual({ name: "Don Chepe", hidden_at: null });
  expect(gunpowder()).toBe(1);
  base.exec("UPDATE viejos SET hidden_at = 5");
  expect(gunpowder()).toBe(0);
  base.exec("UPDATE viejos SET hidden_at = NULL");
  base.exec("DELETE FROM contributions");
  expect(gunpowder()).toBe(0);
});
