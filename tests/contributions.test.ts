import { describe, expect, it } from "vitest";
import { CLOTH_COLORS, PIECES, POWDER } from "../design/doll.js";
import { type Contribution, LAST_MINUTE, LIMITS, MAX_CONTRIBUTIONS, type Viejo } from "../src/contract";
import { createKey } from "../src/server/keys";
import { useServer } from "./helpers";

const { server, send, db, create } = useServer();

type Built = Awaited<ReturnType<typeof create>>;
const add = (viejo: Built, body: unknown, key = viejo.buildKey) =>
  send("POST", `/api/viejos/${viejo.id}/contributions`, body, key);
const look = async ({ id }: Built) => (await (await server.fetch(`/api/viejos/${id}`)).json()) as Viejo;
const reason = async (response: { json(): Promise<unknown> }) => ((await response.json()) as { error: string }).error;
/** Moves the midnight of a viejo to this many milliseconds from now, like in a rehearsal. */
const burnIn = async ({ id }: Built, ms: number) =>
  (await db())
    .prepare("UPDATE viejos SET burns_at = ? WHERE id = ?")
    .bind(Date.now() + ms, id)
    .run();
const burnNow = (viejo: Built) => burnIn(viejo, -1000);

const HAT = { author: "Juan", part: "hat", piece: "strawHat", color: "bone" };
const POWDER_WITH_MESSAGE = { author: "María", part: "gunpowder", piece: "crackle", message: "Las deudas del súper" };

describe("building together", () => {
  it("adds up what each person puts, signed and in order", async () => {
    const viejo = await create();
    const sign = { author: "Pedro", part: "sign", piece: "sign", text: "Me voy debiendo" };
    for (const piece of [HAT, sign, { author: "María", part: "gunpowder", piece: "strip" }]) {
      expect((await add(viejo, piece)).status).toBe(201);
    }
    const { contributions } = await look(viejo);
    expect(contributions).toEqual([
      { n: expect.any(Number), ...HAT },
      { n: expect.any(Number), ...sign },
      { n: expect.any(Number), author: "María", part: "gunpowder", piece: "strip" },
    ]);
  });

  it("lets a single hat in when several arrive at once, and tells the rest who won", async () => {
    const viejo = await create();
    const people = ["Juan", "María", "Pedro", "Kevin", "Marcela"];
    const responses = await Promise.all(people.map((author) => add(viejo, { ...HAT, author })));
    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409, 409, 409, 409]);
    const { contributions } = await look(viejo);
    expect(contributions).toHaveLength(1);
    for (const response of responses.filter(({ status }) => status === 409)) {
      expect(await reason(response)).toBe(`${contributions[0]?.author} ya puso el sombrero.`);
    }
  });

  it("props add up without repeating, and gunpowder can repeat", async () => {
    const viejo = await create();
    const prop = { author: "Pedro", part: "props", piece: "glasses" };
    expect((await add(viejo, prop)).status).toBe(201);
    expect((await add(viejo, { ...prop, piece: "scarf" })).status).toBe(201);
    const again = await add(viejo, { ...prop, author: "Juan" });
    expect(again.status).toBe(409);
    expect(await reason(again)).toBe("Pedro ya puso ese accesorio.");
    for (let i = 0; i < 3; i++) expect((await add(viejo, POWDER_WITH_MESSAGE)).status).toBe(201);
    expect((await look(viejo)).contributions).toHaveLength(5);
  });

  it("accepts every piece and gunpowder in design/doll.js", async () => {
    for (const [part, { op }] of Object.entries(PIECES)) {
      for (const piece of Object.keys(op).filter((name) => name !== "none")) {
        const response = await add(await create(), { author: "Juan", part, piece, color: CLOTH_COLORS[0] });
        expect(response.status, `${part}: ${piece}`).toBe(201);
      }
    }
    const viejo = await create();
    for (const piece of Object.keys(POWDER)) {
      expect((await add(viejo, { author: "Juan", part: "gunpowder", piece })).status, piece).toBe(201);
    }
  });

  it.each([
    ["an unknown piece", { ...HAT, piece: "crown" }],
    ["a piece from another part", { ...HAT, piece: "beard" }],
    ["an unknown part", { ...HAT, part: "__proto__" }],
    ["the piece that means nothing", { ...HAT, piece: "none" }],
    ["an unknown color", { ...HAT, color: "url(x)" }],
    ["a missing name", { ...HAT, author: " " }],
    ["a name that is too long", { ...HAT, author: "a".repeat(LIMITS.author + 1) }],
    ["an empty sign", { author: "Juan", part: "sign", piece: "sign", text: "" }],
    ["a sign that is too long", { author: "Juan", part: "sign", piece: "sign", text: "a".repeat(LIMITS.sign + 1) }],
    ["a message that is too long", { ...POWDER_WITH_MESSAGE, message: "a".repeat(LIMITS.message + 1) }],
  ])("rejects %s", async (_, body) => {
    const viejo = await create();
    const response = await add(viejo, body);
    expect(response.status).toBe(400);
    expect(await reason(response)).toMatch(/\.$/);
    expect((await look(viejo)).contributions).toEqual([]);
  });

  it("stores only what belongs to each part", async () => {
    const viejo = await create();
    await add(viejo, { ...HAT, text: "no va", viejo_id: "otro", n: 7 });
    expect((await look(viejo)).contributions).toEqual([{ n: expect.any(Number), ...HAT }]);
  });

  it("has a cap, so nobody can take a viejo down", async () => {
    const viejo = await create();
    await (await db())
      .prepare(
        `WITH RECURSIVE i(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM i WHERE x < ?)
         INSERT INTO contributions (viejo_id, author, part, piece) SELECT ?, 'Juan', 'gunpowder', 'crackle' FROM i`,
      )
      .bind(MAX_CONTRIBUTIONS, viejo.id)
      .run();
    const response = await add(viejo, POWDER_WITH_MESSAGE);
    expect(response.status).toBe(409);
    expect(await reason(response)).toBe("A este viejo ya no le cabe nada más.");
  });

  it("renders the sign as text, never as code", async () => {
    const viejo = await create();
    await add(viejo, { author: `"><script>`, part: "sign", piece: "sign", text: `"><script>alert(1)</script>` });
    const html = await (await server.fetch(`/v/${viejo.id}`)).text();
    expect(html).toContain("Don Chepe");
    expect(html.replace(/"[^"]*"/g, '""')).not.toContain("<script>");
  });
});

describe("wishes", () => {
  it("nobody can read them before midnight, not even the owner", async () => {
    const viejo = await create();
    const added = await add(viejo, POWDER_WITH_MESSAGE);
    const answers = [
      await added.text(),
      await (await server.fetch(`/v/${viejo.id}`)).text(),
      ...(await Promise.all(
        [undefined, viejo.buildKey, viejo.ownerCode].map(async (key) =>
          (await send("GET", `/api/viejos/${viejo.id}`, undefined, key)).text(),
        ),
      )),
    ];
    for (const answer of answers) expect(answer).not.toContain("deudas");
    expect((await look(viejo)).contributions[0], "says that one is sealed").toMatchObject({ message: null });
  });

  it("one can come with any part, and stays sealed too", async () => {
    const viejo = await create();
    await add(viejo, { ...HAT, message: "Salud para todos" });
    expect((await look(viejo)).contributions).toEqual([{ n: expect.any(Number), ...HAT, message: null }]);
    await burnNow(viejo);
    expect((await look(viejo)).contributions).toMatchObject([{ message: "Salud para todos" }]);
  });

  it("after midnight the link reads them, and nothing else can be added", async () => {
    const viejo = await create();
    await add(viejo, POWDER_WITH_MESSAGE);
    await add(viejo, { author: "Juan", part: "gunpowder", piece: "strip" });
    await burnNow(viejo);
    const { contributions } = await look(viejo);
    expect(contributions.map(({ message }: Contribution) => message)).toEqual(["Las deudas del súper", undefined]);
    const late = await add(viejo, HAT);
    expect(late.status).toBe(409);
    expect(await reason(late)).toBe("Este viejo ya se quemó.");
  });

  it("in the last minute the fuse is burning: nothing else gets in, and the messages stay sealed", async () => {
    const viejo = await create();
    await add(viejo, POWDER_WITH_MESSAGE);
    await burnIn(viejo, LAST_MINUTE + 30_000);
    expect((await add(viejo, HAT)).status).toBe(201);
    await burnIn(viejo, LAST_MINUTE - 5000);
    const late = await add(viejo, { author: "Juan", part: "gunpowder", piece: "strip" });
    expect(late.status).toBe(409);
    expect(await reason(late)).toBe("Ya se encendió la mecha. Nadie le puede poner nada más.");
    const { contributions } = await look(viejo);
    expect(contributions.map(({ message }) => message)).toEqual([null, undefined]);
  });
});

describe("each key opens only its own door", () => {
  it("adds nothing without the build key", async () => {
    const viejo = await create();
    const other = await create();
    for (const key of ["", viejo.id, viejo.ownerCode, other.buildKey, createKey(), "x' OR '1'='1"]) {
      expect((await add(viejo, HAT, key)).status).toBe(403);
    }
    expect((await look(viejo)).contributions).toEqual([]);
  });

  it("only the owner code removes pieces, replaces the build link and deletes the viejo", async () => {
    const viejo = await create();
    const other = await create();
    await add(viejo, HAT);
    const n = (await look(viejo)).contributions[0]?.n;
    const path = `/api/viejos/${viejo.id}`;
    for (const key of [undefined, viejo.id, viejo.buildKey, other.ownerCode, createKey()]) {
      expect((await send("DELETE", `${path}/contributions/${n}`, undefined, key)).status).toBe(403);
      expect((await send("POST", `${path}/build-key`, undefined, key)).status).toBe(403);
      expect((await send("DELETE", path, undefined, key)).status).toBe(403);
    }
    expect((await look(viejo)).contributions).toHaveLength(1);
  });

  it("removing a piece frees its spot and leaves other viejos alone", async () => {
    const viejo = await create();
    const other = await create();
    await add(viejo, HAT);
    await add(other, HAT);
    const n = (await look(viejo)).contributions[0]?.n;
    const remove = (from: Built) =>
      send("DELETE", `/api/viejos/${from.id}/contributions/${n}`, undefined, from.ownerCode);
    expect((await remove(other)).status).toBe(404);
    expect((await look(viejo)).contributions).toHaveLength(1);
    expect((await remove(viejo)).status).toBe(204);
    expect((await remove(viejo)).status).toBe(404);
    expect((await add(viejo, { ...HAT, author: "María" })).status).toBe(201);
    expect((await look(viejo)).contributions[0]?.n, "the number is never reused").not.toBe(n);
  });

  it("replacing the build link turns off the previous one", async () => {
    const viejo = await create();
    const response = await send("POST", `/api/viejos/${viejo.id}/build-key`, undefined, viejo.ownerCode);
    expect(response.status).toBe(201);
    const { buildUrl } = (await response.json()) as { buildUrl: string };
    expect(buildUrl.startsWith(`${viejo.viewUrl}#build=`)).toBe(true);
    expect((await add(viejo, HAT)).status).toBe(403);
    expect((await add(viejo, HAT, buildUrl.split("#build=")[1])).status).toBe(201);
  });

  it("deleting the viejo takes all its contributions", async () => {
    const viejo = await create();
    await add(viejo, POWDER_WITH_MESSAGE);
    expect((await send("DELETE", `/api/viejos/${viejo.id}`, undefined, viejo.ownerCode)).status).toBe(204);
    expect((await server.fetch(`/v/${viejo.id}`)).status).toBe(404);
    expect((await add(viejo, HAT)).status).toBe(404);
    const left = (await db()).prepare("SELECT count(*) AS n FROM contributions WHERE viejo_id = ?").bind(viejo.id);
    expect(await left.first("n")).toBe(0);
  });
});
