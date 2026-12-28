// @vitest-environment happy-dom
import { PerspectiveCamera } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Viejo } from "../src/contract";
import type { Doll } from "../src/viejo";
import { useServer } from "./helpers";

// Builds a viejo the way people do, through the screen, against the real server. Only the 3D is fake.
const scene = {
  frame: {},
  setDoll: vi.fn(),
  photo: vi.fn(() => null),
  draw: vi.fn(),
  show: vi.fn(),
  setFuse: vi.fn(),
  ready: vi.fn(),
  explode: vi.fn(),
  setLight: vi.fn(),
  greet: vi.fn(),
  // What the wishes need to fill the sky
  extras: [] as { list?: unknown[] }[],
  s: { add: vi.fn() },
  fx: { burst: vi.fn(), spark: vi.fn() },
  cam: new PerspectiveCamera(22, 0.85, 1, 60),
  r: { domElement: document.createElement("canvas") },
  setRoom: vi.fn(),
  resize: vi.fn(),
  prepare: vi.fn(),
  stir: vi.fn(),
};
scene.cam.position.set(0, 4, 14);
/** The lanterns in his sky. */
const lanterns = () => scene.extras.findLast(({ list }) => list)?.list?.length;
const openDoll = vi.fn(async (_: unknown, doll: unknown) => (doll ? scene : null));
vi.mock("../src/openDoll", () => ({ openDoll: (slot: unknown, doll: unknown) => openDoll(slot, doll) }));
/** What he had on when the page opened, before anything landed. */
const openedWith = () => openDoll.mock.lastCall?.[1] as Doll;

const { server, send, db, create } = useServer();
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
/** The notice over the viejo. */
const notice = () => document.querySelector(".arrival")?.textContent ?? "";
const lastDoll = () => scene.setDoll.mock.lastCall?.[0];
const look = async ({ id }: Built) => (await (await server.fetch(`/api/viejos/${id}`)).json()) as Viejo;

/** The body of a page without its scripts: each test runs the code in src/. */
const bodyOf = async (path: string) => {
  const html = await (await server.fetch(path)).text();
  return (html.split(/<body[^>]*>|<\/body>/)[1] ?? "").replace(/<script type="module".*?<\/script>/gs, "");
};

/** Opens the page of a viejo like a phone that follows that link. */
async function openPage({ id }: Built, hash = "", saved: object = {}, body?: string) {
  localStorage.setItem(`viejo:${id}`, JSON.stringify(saved));
  window.onhashchange = null; // the one from the page before
  history.replaceState(null, "", `/v/${id}${hash}`);
  document.body.className = "";
  document.body.innerHTML = body ?? (await bodyOf(`/v/${id}`));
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
    expect(find(".guide").textContent).toBe("Te invitaron a armar este viejo. Escogé algo y ponéselo.");
    pick("strawHat");
    pick("jade");
    expect(lastDoll()).toMatchObject({ hat: "strawHat", hatColor: "jade" });
    expect((await look(viejo)).contributions, "it is only a preview so far").toEqual([]);

    write("author", "Tía Nubia");
    submit("#panel");
    await vi.waitFor(() => expect(notice()).toBe("¡Ya lo lleva puesto!Sombrero. Así lo van a ver todos."));
    expect((await look(viejo)).contributions).toMatchObject([
      { author: "Tía Nubia", part: "hat", piece: "strawHat", color: "jade" },
    ]);
    expect(find("#pieces li").textContent).toContain("SombreroTía Nubia");
    expect(find("[aria-selected=true]").textContent, "moves on to the next missing part").toBe("Cartel");
    expect(find(".signed").textContent, "never asks for the name again").toContain("Lo pone Tía Nubia");
    button("Cambiar").click();
    write("author", "Kevin");
    write("text", "Me voy debiendo");
    submit("#panel");
    await vi.waitFor(() => expect(find("#pieces").textContent).toContain("Cartel: Me voy debiendoKevin"));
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
    await vi.waitFor(() => expect(lastDoll()).toMatchObject({ hat: "cap", hatColor: "navy" }), 3000);
    expect(notice()).toBe("Juan le puso sombreroGorra");
  });

  it("gunpowder carries a wish that is not shown again, not even on that phone", async () => {
    const viejo = await create();
    await openPage(viejo, `#build=${viejo.buildKey}`);
    button("Pólvora").click();
    pick("strip");
    expect(scene.show).toHaveBeenCalledWith("strip", expect.any(Function));
    write("message", "La clase de mate");
    write("author", "María");
    submit("#panel");
    await vi.waitFor(() => expect(notice()).toBe("¡Ya tiene tu Carga cerrada!Tu deseo se abre a las doce."));
    expect(scene.greet, "he thanks whoever added it").toHaveBeenCalled();
    expect(find("#pieces li").textContent).toContain("Dejó un deseo para las doce");
    expect(lanterns()).toBe(1);
    expect(document.documentElement.outerHTML).not.toContain("La clase de mate");
    expect((await look(viejo)).contributions).toMatchObject([{ piece: "strip", message: null }]);
  });

  it("a wish can come with any piece, is asked only once, and survives looking around", async () => {
    const viejo = await create();
    await openPage(viejo, `#build=${viejo.buildKey}`);
    write("message", "Salud para todos");
    button("Barba").click();
    expect(find<HTMLInputElement>('[name="message"]').value).toBe("Salud para todos");
    write("author", "La abuela");
    submit("#panel");
    await vi.waitFor(() => expect(notice()).toContain("Tu deseo se abre a las doce."));
    expect((await look(viejo)).contributions).toMatchObject([{ part: "hair", message: null }]);
    expect(find("#pieces [role=status]").textContent).toBe("Hay un deseo. Se abre a las doce.");
    expect(document.querySelector('[name="message"]'), "not asked again with each piece").toBeNull();
    button("Pólvora").click();
    expect(find<HTMLInputElement>('[name="message"]').value, "gunpowder always can carry one").toBe("");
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
    expect(find("footer").textContent).toContain("Para ponerle algo, pedí que te inviten.");
  });
});

describe("around midnight", () => {
  const powder = { author: "Kevin", part: "gunpowder", piece: "rocket", message: "La clase de mate" };
  const burnIn = async ({ id }: Built, ms: number) =>
    (await db())
      .prepare("UPDATE viejos SET burns_at = ? WHERE id = ?")
      .bind(Date.now() + ms, id)
      .run();
  const stage = () => document.body.dataset.burn;
  beforeEach(() => {
    delete document.body.dataset.burn;
    scene.explode.mockClear();
  });

  it("closes the build screen two minutes before", async () => {
    const viejo = await create();
    await burnIn(viejo, 110_000);
    await openPage(viejo, `#build=${viejo.buildKey}`);
    await vi.waitFor(() => expect(find(".viejo footer .hint").textContent).toContain("Ya se encendió la mecha"));
    expect(find("#build").hidden).toBe(true);
    expect(stage()).toBeUndefined();
  });

  it("whoever arrives in the last minute lands in the middle of the show", async () => {
    const viejo = await create();
    await burnIn(viejo, 40_000);
    await openPage(viejo);
    await vi.waitFor(() => expect(stage()).toBe("show"));
    expect(find(".tick").textContent).toMatch(/^(3\d|40)$/);
    expect(scene.explode, "he still has a while to go").not.toHaveBeenCalled();
  });

  it("whoever arrives the day after finds the ashes, with the messages open", async () => {
    const viejo = await create();
    await send("POST", `/api/viejos/${viejo.id}/contributions`, powder, viejo.buildKey);
    await burnIn(viejo, -86_400_000);
    await openPage(viejo, `#build=${viejo.buildKey}`);
    await vi.waitFor(() => expect(stage()).toBe("ashes"));
    expect(find(".messages").textContent).toBe("La clase de mateKevin");
    expect(scene.explode).toHaveBeenCalledOnce();
    button("Verla otra vez").click();
    await vi.waitFor(() => expect(stage()).toBe("show"));
  });
});

describe("what others add", () => {
  const add = ({ id, buildKey }: Built, author: string, part: string, piece: string, more: object = {}) =>
    send("POST", `/api/viejos/${id}/contributions`, { author, part, piece, ...more }, buildKey);
  /** Comes back to the page a minute later. */
  const comeBack = () => {
    const now = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now + 60_000);
    document.dispatchEvent(new Event("visibilitychange"));
    clock.mockRestore();
  };
  /** The first answer of the server has already been read. */
  const settled = () => new Promise((done) => setTimeout(done, 100));
  const told = (check: () => void) => vi.waitFor(check, 3000);
  const tagged = () =>
    [...document.querySelectorAll("#pieces li:has(.tag)")].map((item) => item.querySelector("small")?.textContent);

  it("shows up on an open page with who sent it, and he reacts", async () => {
    const viejo = await create();
    await openPage(viejo);
    scene.greet.mockClear();
    scene.show.mockClear();
    await add(viejo, "Kevin", "gunpowder", "fountain", { message: "Adiós, tesis" });
    comeBack();
    await told(() => expect(notice()).toBe("Kevin le metió pólvoraVolcán y un deseo para las doce"));
    expect(scene.greet).toHaveBeenCalledTimes(1);
    expect(scene.show.mock.lastCall?.[0]).toBe("fountain");
    expect(tagged()).toEqual(["Kevin"]);
  });

  it("leaves alone what someone is writing", async () => {
    const viejo = await create();
    await openPage(viejo, `#build=${viejo.buildKey}`);
    button("Pólvora").click();
    pick("rocket");
    write("message", "Las deudas");
    await add(viejo, "Kevin", "hat", "cap", { color: "navy" });
    comeBack();
    await told(() => expect(notice()).toBe("Kevin le puso sombreroGorra"));
    expect(find<HTMLInputElement>('[name="message"]').value).toBe("Las deudas");
    expect(find<HTMLInputElement>('[value="rocket"]').checked).toBe(true);
  });

  it("the first visit has no news, and the next one tells only what came in between", async () => {
    const viejo = await create();
    await add(viejo, "Juan", "hat", "cap", { color: "navy" });
    await openPage(viejo);
    await settled();
    expect(notice()).toBe("");
    expect(tagged()).toEqual([]);
    await openPage(viejo);
    await new Promise((done) => setTimeout(done, 1000));
    expect(notice(), "nothing came").toBe("");
    await add(viejo, "Tía Nubia", "sign", "sign", { text: "Me voy <b>debiendo</b>" });
    await openPage(viejo);
    await told(() => expect(notice()).toBe("Tía Nubia le puso cartelMe voy <b>debiendo</b>"));
    expect(tagged()).toEqual(["Tía Nubia"]);
    expect(find("#pieces li").textContent, "the newest goes first").toContain("Tía Nubia");
  });

  it("he opens as this phone last saw him, and the new things land one by one", async () => {
    const viejo = await create();
    await add(viejo, "Juan", "hat", "cap", { color: "navy" });
    await openPage(viejo);
    await settled();
    await add(viejo, "Kevin", "face", "asleep");
    await add(viejo, "Tía Nubia", "sign", "sign", { text: "Me voy debiendo", message: "Salud para todos" });
    await add(viejo, "Ana", "gunpowder", "fountain");
    let answer = () => {};
    const held = new Promise<void>((resolve) => {
      answer = resolve;
    });
    const page = await bodyOf(`/v/${viejo.id}`);
    const body = JSON.stringify(await look(viejo));
    vi.stubGlobal("fetch", () => held.then(() => new Response(body)));
    await openPage(viejo, "", {}, page);
    await settled();
    expect(notice(), "it waits for the server").toBe("");
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      answer();
      await vi.advanceTimersByTimeAsync(0);
      expect(notice(), "first he is seen as he was").toBe("");
      vi.advanceTimersByTime(800);
      expect(notice()).toContain("Kevin le puso cara");
      expect(openedWith()).toMatchObject({ hat: "cap", face: "calm", sign: "", gifts: [] });
      expect(lastDoll()).toMatchObject({ hat: "cap", face: "asleep", sign: "", gifts: [] });
      expect(lanterns()).toBe(0);
      expect(tagged(), "the list is never behind").toEqual(["Ana", "Tía Nubia", "Kevin"]);
      vi.advanceTimersByTime(3000);
      expect(notice()).toContain("Tía Nubia le puso cartel");
      expect(lastDoll()).toMatchObject({ sign: "Me voy debiendo", gifts: [] });
      expect(lanterns(), "her wish falls with it").toBe(1);
      vi.advanceTimersByTime(3000);
      expect(notice()).toContain("Ana le metió pólvora");
      expect(lastDoll()).toMatchObject({ gifts: [{ type: "fountain" }] });
      vi.advanceTimersByTime(6000);
      expect(notice()).toBe("");
    } finally {
      vi.useRealTimers();
    }
  });

  it("a touch brings the rest at once", async () => {
    const viejo = await create();
    await openPage(viejo);
    for (const author of ["Kevin", "Tía Nubia", "Juan"]) await add(viejo, author, "gunpowder", "crackle");
    await openPage(viejo);
    await told(() => expect(notice()).toContain("Kevin le metió pólvora"));
    find("#pieces h2").click();
    expect(notice()).toBe("Le pusieron 2 cosas nuevasTía Nubia y JuanVer");
    expect(lastDoll().gifts).toHaveLength(3);
  });

  it("whoever leaves halfway sees the rest the next time", async () => {
    const viejo = await create();
    await openPage(viejo);
    for (const author of ["Kevin", "Juan"]) await add(viejo, author, "gunpowder", "crackle");
    await openPage(viejo);
    await told(() => expect(notice()).toContain("Kevin"));
    await openPage(viejo);
    await told(() => expect(notice()).toContain("Juan"));
    expect(openedWith().gifts).toHaveLength(1);
  });

  it("without an answer of the server, what came with the page still lands", async () => {
    const viejo = await create();
    await openPage(viejo);
    await add(viejo, "Kevin", "hat", "strawHat", { color: "jade" });
    vi.stubGlobal("fetch", async () => new Response("error code: 1027", { status: 429 }));
    await openPage(viejo);
    await told(() => expect(notice()).toContain("Kevin le puso sombrero"));
    expect(lastDoll()).toMatchObject({ hat: "strawHat" });
  });

  it("with less motion he has everything on from the start, with a single notice", async () => {
    const viejo = await create();
    await openPage(viejo);
    await add(viejo, "Kevin", "hat", "strawHat", { color: "jade" });
    await add(viejo, "Juan", "gunpowder", "crackle");
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {} }));
    await openPage(viejo);
    expect(openedWith()).toMatchObject({ hat: "strawHat", gifts: [{ type: "crackle" }] });
    await told(() => expect(notice()).toBe("Le pusieron 2 cosas nuevasKevin y JuanVer"));
    vi.unstubAllGlobals();
  });

  it("comes complete when the phone keeps nothing", async () => {
    const viejo = await create();
    await add(viejo, "Kevin", "hat", "strawHat", { color: "jade" });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    await openPage(viejo);
    await settled();
    expect(openedWith()).toMatchObject({ hat: "strawHat" });
    expect(notice()).toBe("");
    vi.restoreAllMocks();
  });

  it("sums up when a lot came, and leads to the list", async () => {
    const viejo = await create();
    await openPage(viejo);
    for (const author of ["Kevin", "Tía Nubia", "Kevin", "Juan"]) await add(viejo, author, "gunpowder", "crackle");
    await openPage(viejo);
    await told(() => expect(notice()).toBe("Le pusieron 4 cosas nuevasKevin, Tía Nubia y 1 másVer"));
    button("Ver").click();
    expect(notice()).toBe("");
    expect(tagged()).toHaveLength(4);
  });

  it("what this phone adds is never news to it", async () => {
    const viejo = await create();
    await openPage(viejo, `#build=${viejo.buildKey}`);
    write("author", "María");
    submit("#panel");
    await told(() => expect(notice()).toContain("¡Ya lo lleva puesto!"));
    expect(tagged()).toEqual([]);
    await openPage(viejo, `#build=${viejo.buildKey}`);
    await settled();
    expect(notice()).toBe("");
  });
});

describe("the owner", () => {
  const mapOf = async (place: number) => {
    const points = (await (await server.fetch("/api/map")).json()) as { id: number; gunpowder: number }[];
    return points.find(({ id }) => id === place)?.gunpowder;
  };

  const enter = (text: string) => {
    find<HTMLInputElement>("#saved").value = text;
    submit("#care form");
  };
  const isOwner = () => vi.waitFor(() => expect(find("#care h2").textContent).toBe("Cuidar tu viejo"));

  it("never sees a key on the screen", async () => {
    const viejo = await create();
    await openPage(viejo, "", { build: viejo.buildKey, owner: viejo.ownerCode });
    await isOwner();
    for (const key of [viejo.ownerCode, viejo.buildKey]) expect(document.body.innerHTML).not.toContain(key);
    expect(document.body.textContent).not.toMatch(/código|llave/i);
  });

  it("copies whole links, and says what to do with them", async () => {
    const viejo = await create();
    const copy = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    await openPage(viejo, "", { build: viejo.buildKey, owner: viejo.ownerCode });
    const page = `${location.origin}/v/${viejo.id}`;
    for (const [label, link] of [
      ["Invitar a mi gente", `${page}#build=${viejo.buildKey}`],
      ["Copiar el link para verlo", page],
      ["Abrirlo en otro teléfono", `${page}#owner=${viejo.ownerCode}&build=${viejo.buildKey}`],
    ] as const) {
      button(label).click();
      expect(copy).toHaveBeenLastCalledWith(link);
      await vi.waitFor(() => expect(button(label).nextElementSibling?.textContent).toContain("Ya está copiado."));
    }
  });

  it("moves to another phone with the private link, which leaves the address right away", async () => {
    const viejo = await create();
    await openPage(viejo, `#owner=${viejo.ownerCode}&build=${viejo.buildKey}`);
    expect(location.href).not.toContain(viejo.ownerCode);
    expect(location.hash, "sharing the page from the browser invites people").toBe(`#build=${viejo.buildKey}`);
    await isOwner();
    expect(find("#build").hidden, "goes on building too").toBe(false);
    expect(JSON.parse(localStorage.getItem(`viejo:${viejo.id}`) ?? "")).toMatchObject({
      build: viejo.buildKey,
      owner: viejo.ownerCode,
    });
  });

  it("an old private link keeps the newer build link that was saved", async () => {
    const viejo = await create();
    await openPage(viejo, `#owner=${viejo.ownerCode}&build=old`, { build: viejo.buildKey });
    expect(location.hash).toBe(`#build=${viejo.buildKey}`);
    await isOwner();
  });

  it("a private link opened over the page works, and leaves the address too", async () => {
    const viejo = await create();
    await openPage(viejo);
    history.replaceState(null, "", `#owner=${viejo.ownerCode}`);
    window.onhashchange?.(new Event("hashchange") as HashChangeEvent);
    expect(location.hash).toBe("");
    await isOwner();
  });

  it("a wrong private link doesn't replace the saved key", async () => {
    const [viejo, other] = [await create(), await create()];
    await openPage(viejo, `#owner=${other.ownerCode}`, { owner: viejo.ownerCode });
    await vi.waitFor(() => expect(find("#care").textContent).toContain("Con eso no se puede cuidar este viejo."));
    expect(JSON.parse(localStorage.getItem(`viejo:${viejo.id}`) ?? "").owner).toBe(viejo.ownerCode);
  });

  it("gets in with a code saved before, or with the whole link, and not with something else", async () => {
    const viejo = await create();
    const page = `${location.origin}/v/${viejo.id}`;
    for (const text of [` ${viejo.ownerCode} `, `Mi viejo: ${page}#owner=${viejo.ownerCode}`]) {
      await openPage(viejo);
      for (const wrong of [viejo.buildKey, page, `${page}#build=${viejo.buildKey}`]) {
        find("#care [role=status]").textContent = "";
        enter(wrong);
        await vi.waitFor(() => expect(find("#care").textContent).toContain("Con eso no se puede cuidar este viejo."));
      }
      enter(text);
      await isOwner();
    }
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

describe("coming back", () => {
  const openLanding = async () => {
    document.body.innerHTML = await bodyOf("/");
    const { offerComeBack } = await import("../src/landing/comeBack");
    offerComeBack(find(".hero-actions .primary"));
    return [...document.querySelectorAll<HTMLAnchorElement>(".hero-actions a")].map(
      (link) => `${link.textContent?.trim()} ${link.getAttribute("href")}`,
    );
  };

  it("the landing leads back to the viejos of this phone, the last one first", async () => {
    expect((await openLanding())[0], "with none saved nothing changes").toBe("Armar mi viejo /new/");
    const [first, last] = [await create({ name: "Don Chepe" }), await create({ name: "<b>Doña Paz</b>" })];
    await openPage(first, `#build=${first.buildKey}`);
    await new Promise((done) => setTimeout(done, 5));
    await openPage(last, "", { build: last.buildKey, owner: last.ownerCode });
    expect((await openLanding()).slice(0, 3)).toEqual([
      `Volver a <b>Doña Paz</b> /v/${last.id}`,
      `Volver a Don Chepe /v/${first.id}`,
      "Armar otro /new/",
    ]);
  });

  it("only looking at one saves nothing", async () => {
    await openPage(await create());
    expect((await openLanding())[0]).toBe("Armar mi viejo /new/");
  });
});
