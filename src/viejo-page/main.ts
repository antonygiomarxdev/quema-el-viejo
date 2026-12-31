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
  const views: View[] = [];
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
      arrivals.update(mine);
      app.paint();
      if (!burned) arrivals.tell(mine);
    },
    worn: () => arrivals.worn(),
    paint(landed = false) {
      if (build.hidden) app.scene?.setDoll(toDoll(app.worn()), landed);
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

  // Piece names come with the 3D, so all of this loads after the text and the countdown
  const [{ mountArrivals }, { mountBuilder }, { mountList }, { mountCare }, { mountWishes }] = await Promise.all([
    import("./arrivals"),
    import("./builder"),
    import("./list"),
    import("./care"),
    import("./wishes"),
  ]);
  const openBuilder = () => {
    if (!app.keys.build || burned || !build.hidden) return;
    build.hidden = false;
    document.body.classList.add("building");
    views.push(mountBuilder(build, app));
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
  else if (!burned) explainViewLink();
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
}
