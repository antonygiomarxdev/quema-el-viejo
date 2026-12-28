import { keepInSync, now } from "../clock";
import type { Contribution, Viejo } from "../contract";
import { el } from "../el";
import { startCountdown } from "../landing/countdown";
import { openDoll } from "../openDoll";
import { toDoll } from "../viejo";
import type { App, View } from "./app";
import { loadKeys, saveKeys, takeOwnerCode } from "./keys";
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
  let isClosed = burned;
  let burn: ReturnType<typeof import("../burn/director").mountBurn> | undefined;
  const paint = () => {
    for (const view of views) view.paint();
  };
  let ownerCode = takeOwnerCode(viejo.id);
  const app: App = {
    viejo,
    keys: loadKeys(viejo.id),
    scene: await openDoll(slot, toDoll(viejo.contributions as Contribution[])),
    update(next, mine) {
      app.viejo = next;
      if (build.hidden && !burn?.isLit) app.scene?.setDoll(toDoll(next.contributions));
      burn?.update(next);
      arrivals.update(mine);
      paint();
      if (!isClosed) arrivals.tell(mine);
    },
    isFresh: (n) => arrivals.isFresh(n),
    refresh: () => watch.refresh(),
    setKeys(keys) {
      app.keys = { ...keys, name: viejo.name, seen: Date.now() };
      saveKeys(viejo.id, app.keys);
      openBuilder();
      paint();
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
    app.scene.setDoll(toDoll(app.viejo.contributions), false);
    if (wholeFrame) app.scene.frame = wholeFrame;
  };
  const arrivals = mountArrivals(slot, app);
  const owner = mountCare(care, app);
  views.push(mountList(list, app), owner, mountWishes(app));
  openBuilder();
  paint();
  if (app.keys.build || app.keys.owner) saveKeys(viejo.id, { ...app.keys, name: viejo.name, seen: Date.now() });
  else if (!burned) explainViewLink();
  if (ownerCode) owner.enter(ownerCode);
  // Opening another link of this viejo in the same tab doesn't load the page again
  window.onhashchange = () => {
    ownerCode = takeOwnerCode(viejo.id);
    app.setKeys(loadKeys(viejo.id));
    if (ownerCode) owner.enter(ownerCode);
  };
  const watch = watchViejo(viejo.id, (next) => app.update(next));

  /** Under the countdown. */
  const say = (text: string) => {
    const hint = document.querySelector(".viejo footer .hint");
    if (hint) hint.textContent = text;
  };
  // A phone running fast would burn him early: first the server says what time it is
  await keepInSync();
  burn = mountBurn({
    main: document.querySelector<HTMLElement>(".viejo") ?? document.body,
    scene: app.scene,
    viejo: app.viejo,
    seconds: () => (now() - viejo.burnsAt) / 1000,
    live: {
      isComplete: slot.dataset.closed === "true",
      onSoon() {
        say("Dejá esta página abierta: a las doce revienta solo.");
        const lastCall = "Dos minutos antes de las doce se enciende la mecha. Ponele ya lo que falte.";
        build.prepend(el("p", { class: "guide", role: "status" }, lastCall));
      },
      onFuse() {
        watch.stop();
        closeBuilder();
        say("Ya se encendió la mecha. Nadie le puede poner nada más.");
      },
      onLoad: (next) => app.update(next),
    },
  });
}
