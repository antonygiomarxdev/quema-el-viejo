import { keepInSync, now } from "../clock";
import type { Viejo } from "../contract";
import { el } from "../el";
import { startCountdown } from "../landing/countdown";
import { openDoll } from "../openDoll";
import { toDoll } from "../viejo";
import type { App, View } from "./app";
import { loadKeys, loadLast, saveKeys, takeOwnerCode } from "./keys";
import { watchViejo } from "./watch";

startCountdown();

/** Without the build link there is nothing to press, so it says how to get it. */
const explainViewLink = () => {
  document
    .querySelector(".viejo footer")
    ?.append(el("p", { class: "hint" }, "Aquí solo se mira. Para ponerle algo, pedí que te inviten."));
};

const slot = document.querySelector<HTMLElement>("#doll");
const build = document.querySelector<HTMLElement>("#build");
const list = document.querySelector<HTMLElement>("#pieces");
const care = document.querySelector<HTMLElement>("#care");

if (slot && build && list && care) {
  const viejo = JSON.parse(slot.dataset.viejo ?? "") as Viejo;
  const burned = slot.dataset.burned === "true";
  let views: View[] = [];
  let builder: View | undefined;
  /** Once the fuse is lit, nothing else can be added. */
  let isClosed = slot.dataset.closed === "true";
  let burn: ReturnType<typeof import("../burn/director").mountBurn> | undefined;
  // He opens as this phone last saw him, and what is new lands on him once the page is ready
  const last = burned || matchMedia("(prefers-reduced-motion: reduce)").matches ? undefined : loadLast(viejo.id);
  const known = viejo.contributions.filter(({ n }) => last === undefined || n <= last);
  let ownerCode = takeOwnerCode(viejo.id);
  const app: App = {
    viejo,
    keys: loadKeys(viejo.id),
    scene: await openDoll(slot, toDoll(known)),
    update(next, mine) {
      app.viejo = next;
      burn?.update(next);
      arrivals.update(mine);
      app.paint();
      if (!burned) arrivals.tell(mine);
    },
    worn: () => arrivals.worn(),
    paint(landed = false) {
      if (build.hidden && !burn?.isLit) app.scene?.setDoll(toDoll(app.worn()), landed);
      for (const view of views) view.paint(landed);
    },
    isFresh: (n) => arrivals.isFresh(n),
    refresh: () => watch.refresh(),
    setKeys(keys) {
      app.keys = { ...keys, name: viejo.name, seen: Date.now() };
      saveKeys(viejo.id, app.keys);
      openBuilder();
      app.paint();
    },
  };

  const wholeFrame = app.scene?.frame;

  // Piece names come with the 3D, so all of this loads after the text and the countdown
  const [{ mountArrivals }, { mountBuilder }, { mountList }, { mountCare }, { mountWishes }, { mountBurn }] =
    await Promise.all([
      import("./arrivals"),
      import("./builder"),
      import("./list"),
      import("./care"),
      import("./wishes"),
      import("../burn/director"),
    ]);
  const openBuilder = () => {
    if (!app.keys.build || isClosed || !build.hidden) return;
    build.hidden = false;
    document.body.classList.add("building");
    builder = mountBuilder(build, app);
    views.push(builder);
  };
  const closeBuilder = () => {
    isClosed = true;
    build.hidden = true;
    document.body.classList.remove("building");
    views = views.filter((view) => view !== builder);
    if (!app.scene) return;
    // Without what was picked and never added
    app.scene.setDoll(toDoll(app.worn()), false);
    if (wholeFrame) app.scene.frame = wholeFrame;
  };
  const arrivals = mountArrivals(slot, app);
  const owner = mountCare(care, app);
  views.push(mountList(list, app), owner, mountWishes(app));
  // Written out here, and not in a constant, so the build of production drops the whole file
  if (import.meta.env.MODE === "preview") {
    const { mountRehearsal } = await import("../preview/rehearsalButton");
    views.push(mountRehearsal(care, app));
  }
  openBuilder();
  app.paint();
  if (app.keys.build || app.keys.owner) saveKeys(viejo.id, { ...app.keys, name: viejo.name, seen: Date.now() });
  else if (!isClosed) explainViewLink();
  if (ownerCode) owner.enter(ownerCode);
  // Opening another link of this viejo in the same tab doesn't load the page again
  window.onhashchange = () => {
    ownerCode = takeOwnerCode(viejo.id);
    app.setKeys(loadKeys(viejo.id));
    if (ownerCode) owner.enter(ownerCode);
  };
  const watch = watchViejo(viejo.id, (next) => app.update(next));
  // Without an answer, at least what came with the page
  watch.opened.then(() => {
    if (!burned) arrivals.tell();
  });

  /** Under the countdown. */
  const say = (text: string) => {
    const hint = document.querySelector(".viejo footer .hint");
    if (hint) hint.textContent = text;
  };
  // A phone running fast would burn him early: first the server says what time it is
  keepInSync().then(() => {
    burn = mountBurn({
      main: document.querySelector<HTMLElement>(".viejo") ?? document.body,
      scene: app.scene,
      viejo: app.viejo,
      seconds: () => (now() - viejo.burnsAt) / 1000,
      live: {
        isComplete: isClosed,
        onSoon() {
          say("Dejá esta página abierta: a las doce revienta solo.");
          const lastCall = "Dos minutos antes de las doce se enciende la mecha. Ponele ya lo que falte.";
          build.prepend(el("p", { class: "guide", role: "status" }, lastCall));
        },
        onFuse() {
          watch.stop();
          closeBuilder();
          document.querySelector(".viejo footer .hint + .hint")?.remove();
          say("Ya se encendió la mecha. Nadie le puede poner nada más.");
        },
        onLoad: (next) => app.update(next),
      },
    });
  });
}
