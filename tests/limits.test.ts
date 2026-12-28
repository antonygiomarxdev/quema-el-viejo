import { beforeAll, expect, it } from "vitest";
import { useServer } from "./helpers";

const { send, create } = useServer();
const LIMITS = { create: 30, build: 120 };

// The count restarts with every clock minute, so make sure no test gets split in two
beforeAll(async () => {
  const left = 60_000 - (Date.now() % 60_000);
  if (left < 5000) await new Promise((resolve) => setTimeout(resolve, left));
});

const statuses = async (times: number, ask: () => Promise<{ status: number }>) => {
  const count: Record<number, number> = {};
  for (const { status } of await Promise.all(Array.from({ length: times }, ask))) {
    count[status] = (count[status] ?? 0) + 1;
  }
  return count;
};
const createFrom = (ip: string) => send("POST", "/api/viejos", { name: "Don Chepe" }, undefined, ip);

it("stops mass creation from one address without affecting the rest", async () => {
  const count = await statuses(LIMITS.create + 20, () => createFrom("190.1.1.1"));
  expect(count).toEqual({ 201: LIMITS.create, 429: 20 });
  const stopped = await createFrom("190.1.1.1");
  expect(stopped.headers.get("retry-after")).toBe("60");
  expect(await stopped.json()).toEqual({ error: "Hay mucha gente a la vez. Probá otra vez en un minuto." });
  expect((await createFrom("190.1.1.2")).status).toBe(201);
});

it("counts the whole network in IPv6, not each address", async () => {
  let device = 0;
  const count = await statuses(LIMITS.create + 5, () => createFrom(`2800:a0:1:2:3:4:5:${++device}`));
  expect(count).toEqual({ 201: LIMITS.create, 429: 5 });
  expect((await createFrom("2800:a0:1:3::1")).status).toBe(201);
});

it("lets a full house build at once, but not a bot", async () => {
  const { id, buildKey } = await create();
  const add = () =>
    send(
      "POST",
      `/api/viejos/${id}/contributions`,
      { author: "Juan", part: "gunpowder", piece: "crackle" },
      buildKey,
      "190.2.2.2",
    );
  expect(await statuses(LIMITS.build + 10, add)).toEqual({ 201: LIMITS.build, 429: 10 });
});
