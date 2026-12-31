// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createKey, hashKey, isKey } from "../src/server/keys";
import { useServer } from "./helpers";

// Reports and hides a viejo the way people do, through the screen, against the real server
const { server, send, db, create } = useServer();

const button = (text: string) => {
  const found = [...document.querySelectorAll("button")].find((item) => item.textContent?.trim().startsWith(text));
  if (!found) throw new Error(`There is no button that says "${text}"`);
  return found;
};
const text = (selector: string) => document.querySelector(selector)?.textContent ?? "";
const reportsOf = async (id: string) =>
  (await (await db()).prepare("SELECT reason, times FROM reports WHERE viejo_id = ?").bind(id).all()).results;

const show = async (path: string, script: () => Promise<unknown>) => {
  const html = await (await server.fetch(path)).text();
  document.body.innerHTML = (html.split(/<body[^>]*>|<\/body>/)[1] ?? "").replace(/<script.*?<\/script>/gs, "");
  vi.resetModules();
  await script();
};
const openViejo = (id: string) => show(`/v/${id}`, () => import("../src/viejo-page/report"));
const openModeration = () => show("/moderate", () => import("../src/moderation/main"));
const giveMePermission = async () => {
  const key = createKey();
  localStorage.setItem("moderator", key);
  const hash = await hashKey(key);
  await (await db()).prepare("INSERT INTO moderators VALUES (?, 'Test phone')").bind(hash).run();
};

beforeEach(async () => {
  localStorage.clear();
  vi.stubGlobal("fetch", (path: string, init?: RequestInit) => server.fetch(path, init as never));
  await (await db()).exec("DELETE FROM viejos");
  await (await db()).exec("DELETE FROM moderators");
});

describe("reporting from the page of a viejo", () => {
  it("takes two taps, and the phone remembers it", async () => {
    const { id } = await create();
    await openViejo(id);
    expect(text("#report summary")).toBe("Reportar este viejo");
    button("Insulta").click();
    button("Insulta").click();
    await vi.waitFor(() => expect(text("#report")).toBe("Gracias por avisar. Lo va a revisar una persona."));
    expect(await reportsOf(id)).toEqual([{ reason: "insult", times: 1 }]);
    await openViejo(id);
    expect(text("#report")).toBe("Gracias por avisar. Lo va a revisar una persona.");
  });

  it("without signal it says so, and can be tried again", async () => {
    const { id } = await create();
    await openViejo(id);
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
    button("Otra cosa").click();
    await vi.waitFor(() => expect(text("#report [role=status]")).toBe("No hay señal. Probá otra vez."));
    expect(button("Otra cosa").disabled).toBe(false);
  });

  it("is not offered to its owner", async () => {
    const { id, ownerCode } = await create();
    localStorage.setItem(`viejo:${id}`, JSON.stringify({ owner: ownerCode }));
    await openViejo(id);
    expect(text("#report")).toBe("");
  });
});

describe("the page of a hidden viejo", () => {
  const openHidden = (id: string) => show(`/v/${id}`, () => import("../src/viejo-page/hidden"));
  const hide = async (id: string) =>
    (await db()).prepare("UPDATE viejos SET hidden_at = 1 WHERE id = ?").bind(id).run();

  it("lets its owner delete it, in two taps", async () => {
    const { id, ownerCode } = await create();
    localStorage.setItem(`viejo:${id}`, JSON.stringify({ owner: ownerCode }));
    await hide(id);
    await openHidden(id);
    button("Borrar el viejo").click();
    expect((await server.fetch(`/v/${id}`)).status).toBe(410);
    button("Tocá otra vez").click();
    await vi.waitFor(async () => expect((await server.fetch(`/v/${id}`)).status).toBe(404));
  });

  it("offers nothing to anyone else", async () => {
    const { id } = await create();
    await hide(id);
    await openHidden(id);
    expect(document.querySelector("button")).toBeNull();
  });
});

describe("the page of a moderator", () => {
  it("on a new phone only gives its code, which is not the key", async () => {
    const { id } = await create({ name: "Don Feo" });
    await send("POST", `/api/viejos/${id}/reports`, { reason: "insult" });
    const copied = vi.fn(async (_: string) => {});
    vi.stubGlobal("navigator", { clipboard: { writeText: copied } });
    await openModeration();
    await vi.waitFor(() => button("Copiar el código").click());
    const key = localStorage.getItem("moderator") ?? "";
    expect(isKey(key)).toBe(true);
    expect(copied).toHaveBeenCalledWith(await hashKey(key));
    expect(document.body.innerHTML).not.toContain(key);
    expect(document.body.textContent).not.toContain("Don Feo");

    expect(text("#moderation > [role=status]"), "nothing has been tried yet").toBe("");
    button("Ya me dieron permiso").click();
    await vi.waitFor(() => expect(text("#moderation > [role=status]")).toContain("Todavía no."));
    const code = copied.mock.lastCall?.[0];
    await (await db()).prepare("INSERT INTO moderators VALUES (?, 'Test phone')").bind(code).run();
    button("Ya me dieron permiso").click();
    await vi.waitFor(() => expect(text("h3")).toBe("Don Feo"));
  });

  it("hides one in a tap, and brings it back in another", async () => {
    await giveMePermission();
    const { id } = await create({ name: "Don Feo", phrase: "Una frase fea" });
    await send("POST", `/api/viejos/${id}/reports`, { reason: "insult" });
    await send("POST", `/api/viejos/${id}/reports`, { reason: "insult" });
    await openModeration();
    expect(text("#moderation h2")).toBe("Por revisar");
    expect(text("#moderation > [role=status]"), "it is no longer loading").toBe("");
    expect(text(".reported li")).toContain("Insulta o amenaza (2 veces)");
    expect(text(".reported dl")).toBe("FraseUna frase fea");

    button("Ocultar").click();
    await vi.waitFor(() => expect(text(".reported")).toContain("Oculto: nadie lo ve."));
    expect((await server.fetch(`/v/${id}`)).status).toBe(410);
    expect(text(".log li")).toMatch(/^Don Feo Oculto por Test phone, \d{1,2} .*202\d/);
    button("Volver a mostrarlo").click();
    await vi.waitFor(() => expect(text(".reported")).toContain("Se queda a la vista."));
    expect((await server.fetch(`/v/${id}`)).status).toBe(200);

    button("Buscar reportes nuevos").click();
    await vi.waitFor(() => expect(text("#moderation")).toContain("No hay reportes por revisar."));
    expect([...document.querySelectorAll(".log li")].map((item) => item.textContent?.split(",")[0])).toEqual([
      "Don Feo A la vista por Test phone",
      "Don Feo Oculto por Test phone",
    ]);
  });

  it("renders what people write as text, never as code", async () => {
    await giveMePermission();
    const { id } = await create({ name: "<img src=x>", phrase: "<script>alert(1)</script>" });
    await send("POST", `/api/viejos/${id}/reports`, { reason: "other" });
    await openModeration();
    expect(text("h3")).toBe("<img src=x>");
    expect(document.querySelector("#moderation :is(img, script)")).toBeNull();
  });
});
