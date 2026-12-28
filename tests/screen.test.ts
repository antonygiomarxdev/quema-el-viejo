// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Viejo } from "../src/contract";
import { useServer } from "./helpers";

// Builds a viejo the way people do, through the screen, against the real server. Only the 3D is fake.
const scene = {
  frame: {},
  setDoll: vi.fn(),
  photo: vi.fn(() => null),
  draw: vi.fn(),
  show: vi.fn(),
};
vi.mock("../src/openDoll", () => ({ openDoll: async () => scene }));

const { server, send, create } = useServer();
type Built = Awaited<ReturnType<typeof create>>;

const find = <Found extends HTMLElement>(selector: string) => {
  const found = document.querySelector<Found>(selector);
  if (!found) throw new Error(`${selector} is not on the page`);
  return found;
};
const button = (text: string) => {
  const found = [...document.querySelectorAll("button")].find((item) => item.textContent?.trim().startsWith(text));
  if (!found) throw new Error(`There is no button that says "${text}"`);
  return found;
};
const write = (name: string, value: string) => {
  const input = find<HTMLInputElement>(`[name="${name}"]`);
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
};
const pick = (value: string) => find<HTMLInputElement>(`input[type="radio"][value="${value}"]`).click();
const submit = (form: string) => find<HTMLFormElement>(form).requestSubmit();
const status = () => find("#build > [role=status]").textContent;
const lastDoll = () => scene.setDoll.mock.lastCall?.[0];
const look = async ({ id }: Built) => (await (await server.fetch(`/api/viejos/${id}`)).json()) as Viejo;

/** The body of a page without its scripts: each test runs the code in src/. */
const bodyOf = async (path: string) => {
  const html = await (await server.fetch(path)).text();
  return (html.split(/<body[^>]*>|<\/body>/)[1] ?? "").replace(/<script type="module".*?<\/script>/gs, "");
};

/** Opens the page of a viejo like a phone that follows that link. */
async function openPage({ id }: Built, hash = "", saved: object = {}) {
  localStorage.setItem(`viejo:${id}`, JSON.stringify(saved));
  location.hash = hash;
  document.body.className = "";
  document.body.innerHTML = await bodyOf(`/v/${id}`);
  vi.resetModules();
  await import("../src/viejo-page/main");
  await vi.waitFor(() => expect(find("#pieces h2").textContent).toBe("Quién puso qué"));
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", (path: string, init?: RequestInit) => server.fetch(path, init as never));
});

describe("with the build link", () => {
  it("previews a piece before adding it, and then everyone sees it", async () => {
    const viejo = await create();
    await openPage(viejo, `#build=${viejo.buildKey}`);
    expect(find("#build").hidden).toBe(false);
    pick("strawHat");
    pick("jade");
    expect(lastDoll()).toMatchObject({ hat: "strawHat", hatColor: "jade" });
    expect((await look(viejo)).contributions, "it is only a preview so far").toEqual([]);

    write("author", "Tía Nubia");
    submit("#panel");
    await vi.waitFor(() => expect(status()).toBe("Listo: Sombrero."));
    expect((await look(viejo)).contributions).toMatchObject([
      { author: "Tía Nubia", part: "hat", piece: "strawHat", color: "jade" },
    ]);
    expect(find("#pieces li").textContent).toContain("SombreroTía Nubia");
    expect(find("[aria-selected=true]").textContent, "moves on to the next missing part").toBe("Cartel");
    expect(find<HTMLInputElement>("[name=author]").value, "keeps the name").toBe("Tía Nubia");
  });

  it("builds a whole viejo in a few taps", async () => {
    const viejo = await create();
    await openPage(viejo, `#build=${viejo.buildKey}`);
    for (const [i, text] of ["", "Me voy debiendo", "", "", "", "", ""].entries()) {
      if (text) write("text", text);
      if (!i) write("author", "Juan");
      submit("#panel");
      await vi.waitFor(() => expect(document.querySelectorAll("#pieces li")).toHaveLength(i + 1));
    }
    expect((await look(viejo)).contributions.map(({ part }) => part)).toEqual([
      "hat",
      "sign",
      "hair",
      "shirt",
      "pants",
      "shoes",
      "face",
    ]);
    expect(find("[aria-selected=true]").textContent).toBe("Pólvora");
  });

  it("names whoever took the hat while someone was still picking", async () => {
    const viejo = await create();
    await openPage(viejo, `#build=${viejo.buildKey}`);
    write("author", "María");
    const cap = { author: "Juan", part: "hat", piece: "cap", color: "navy" };
    await send("POST", `/api/viejos/${viejo.id}/contributions`, cap, viejo.buildKey);
    submit("#panel");
    await vi.waitFor(() => expect(find("#panel").textContent).toBe("Juan ya se encargó: Gorra."));
    expect(lastDoll()).toMatchObject({ hat: "cap", hatColor: "navy" });
  });

  it("gunpowder carries a message that is not shown again, not even on that phone", async () => {
    const viejo = await create();
    await openPage(viejo, `#build=${viejo.buildKey}`);
    button("Pólvora").click();
    pick("strip");
    expect(scene.show).toHaveBeenCalledWith("strip", expect.any(Function));
    write("message", "La clase de mate");
    write("author", "María");
    submit("#panel");
    await vi.waitFor(() => expect(status()).toBe("Listo. Tu mensaje se lee a las doce."));
    expect(find("#pieces li").textContent).toContain("Trae un mensaje para las doce");
    expect(document.documentElement.outerHTML).not.toContain("La clase de mate");
    expect((await look(viejo)).contributions).toMatchObject([{ piece: "strip", message: null }]);
  });

  it("renders what people write as text, never as code", async () => {
    const viejo = await create();
    const evil = { author: "<img src=x>", part: "sign", piece: "sign", text: "<script>alert(1)</script>" };
    await send("POST", `/api/viejos/${viejo.id}/contributions`, evil, viejo.buildKey);
    await openPage(viejo, `#build=${viejo.buildKey}`);
    expect(document.querySelectorAll("#pieces :is(img, script)")).toHaveLength(0);
    expect(find("#pieces li").textContent).toContain("<script>alert(1)</script><img src=x>");
  });

  it("sends nothing without a name, and explains when the link no longer works", async () => {
    const viejo = await create();
    await openPage(viejo, `#build=${viejo.buildKey}`);
    submit("#panel");
    expect(status()).toBe("Poné tu nombre, para que sepan quién fue.");
    await send("POST", `/api/viejos/${viejo.id}/build-key`, undefined, viejo.ownerCode);
    write("author", "Juan");
    submit("#panel");
    await vi.waitFor(() => expect(status()).toBe("Este link ya no sirve para armar. Pedí que te manden el nuevo."));
    expect((await look(viejo)).contributions).toEqual([]);
  });
});

describe("with the view link", () => {
  it("shows who added what, with nothing to build or remove", async () => {
    const viejo = await create();
    const cap = { author: "Juan", part: "hat", piece: "cap", color: "navy" };
    await send("POST", `/api/viejos/${viejo.id}/contributions`, cap, viejo.buildKey);
    await openPage(viejo);
    expect(find("#build").hidden).toBe(true);
    expect(find("#pieces li").textContent).toBe("GorraJuan");
    expect(find("#care").textContent).not.toContain("Borrar");
  });
});

describe("the owner", () => {
  const mapOf = async (place: number) => {
    const points = (await (await server.fetch("/api/map")).json()) as { id: number; gunpowder: number }[];
    return points.find(({ id }) => id === place)?.gunpowder;
  };

  it("gets in with the code from another phone, and not with a made-up one", async () => {
    const viejo = await create();
    await openPage(viejo);
    const enter = (code: string) => {
      find<HTMLInputElement>("#code").value = code;
      submit("#care form");
    };
    enter(viejo.buildKey);
    await vi.waitFor(() => expect(find("#care").textContent).toContain("Ese no es el código privado de este viejo."));
    enter(viejo.ownerCode);
    await vi.waitFor(() => expect(find("#care h2").textContent).toBe("Cuidar tu viejo"));
  });

  it("removes a piece and frees its spot", async () => {
    const viejo = await create();
    const cap = { author: "Juan", part: "hat", piece: "cap", color: "navy" };
    await send("POST", `/api/viejos/${viejo.id}/contributions`, cap, viejo.buildKey);
    await openPage(viejo, "", { build: viejo.buildKey, owner: viejo.ownerCode });
    button("Sombrero").click();
    expect(find("#panel").textContent).toBe("Juan ya se encargó: Gorra.");
    button("Quitar").click();
    await vi.waitFor(() => expect(document.querySelectorAll("#pieces li")).toHaveLength(0));
    expect(document.querySelectorAll("#panel input[name=piece]").length).toBeGreaterThan(0);
    expect((await look(viejo)).contributions).toEqual([]);
  });

  it("the map is off by default, counts its gunpowder when on, and stops when off", async () => {
    const viejo = await create();
    const powder = { author: "Juan", part: "gunpowder", piece: "crackle" };
    const add = () => send("POST", `/api/viejos/${viejo.id}/contributions`, powder, viejo.buildKey);
    await add();
    await openPage(viejo, "", { owner: viejo.ownerCode });
    const onMap = find<HTMLInputElement>("#on-map");
    const ready = () => vi.waitFor(() => expect(onMap.disabled).toBe(false));
    await ready();
    expect(onMap.checked).toBe(false);
    expect(await mapOf(8)).toBe(0);

    onMap.click();
    const place = find<HTMLElement & { value: string }>("#care select");
    expect(place.value, "nothing is published until a place is picked").toBe("");
    place.value = "8";
    place.dispatchEvent(new Event("change"));
    expect(onMap.disabled, "locked while saving").toBe(true);
    await ready();
    expect(await mapOf(8)).toBe(1);
    await add();
    expect(await mapOf(8)).toBe(2);

    onMap.click();
    await ready();
    expect(await mapOf(8)).toBe(0);
  });

  it("deleting asks to confirm, and takes its gunpowder off the map", async () => {
    const viejo = await create();
    const powder = { author: "Juan", part: "gunpowder", piece: "crackle" };
    await send("PUT", `/api/viejos/${viejo.id}/place`, { placeId: 3 }, viejo.ownerCode);
    await send("POST", `/api/viejos/${viejo.id}/contributions`, powder, viejo.buildKey);
    expect(await mapOf(3)).toBe(1);
    await openPage(viejo, "", { owner: viejo.ownerCode });
    button("Borrar el viejo").click();
    expect((await server.fetch(`/v/${viejo.id}`)).status).toBe(200);
    button("Tocá otra vez").click();
    await vi.waitFor(async () => expect((await server.fetch(`/v/${viejo.id}`)).status).toBe(404));
    expect(await mapOf(3)).toBe(0);
  });

  it("only the owner code changes the place, and the place has to exist", async () => {
    const viejo = await create();
    const move = (placeId: unknown, key?: string) => send("PUT", `/api/viejos/${viejo.id}/place`, { placeId }, key);
    expect((await move(8, viejo.buildKey)).status).toBe(403);
    expect((await send("GET", `/api/viejos/${viejo.id}/place`, undefined, viejo.buildKey)).status).toBe(403);
    for (const place of [99, "8", 1.5, undefined]) expect((await move(place, viejo.ownerCode)).status).toBe(400);
    expect(await look(viejo)).not.toHaveProperty("placeId");
  });
});

it("creating one saves the keys on the phone and opens the build screen", async () => {
  const go = vi.spyOn(location, "assign").mockImplementation(() => {});
  document.body.innerHTML = await bodyOf("/new/");
  await import("../src/viejo-page/new");
  write("name", "Don Chepe");
  write("phrase", "Que se lleve los lunes");
  submit("#new");
  await vi.waitFor(() => expect(go).toHaveBeenCalled());
  const url = new URL(String(go.mock.lastCall?.[0]));
  const id = url.pathname.split("/")[2] ?? "";
  const keys = JSON.parse(localStorage.getItem(`viejo:${id}`) ?? "{}");
  expect(url.hash).toBe(`#build=${keys.build}`);
  expect((await send("GET", `/api/viejos/${id}/place`, undefined, keys.owner)).status).toBe(200);
});
