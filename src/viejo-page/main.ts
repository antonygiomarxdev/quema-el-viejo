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
  const views: View[] = [];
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
      if (build.hidden) app.scene?.setDoll(toDoll(next.contributions));
      arrivals.update(mine);
      paint();
      if (!burned) arrivals.tell(mine);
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
}
