import type { Contribution, Viejo } from "../contract";
import { startCountdown } from "../landing/countdown";
import { openDoll } from "../openDoll";
import { toDoll } from "../viejo";
import type { App, View } from "./app";
import { loadKeys, saveKeys } from "./keys";
import { watchViejo } from "./watch";

startCountdown();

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
  const app: App = {
    viejo,
    keys: loadKeys(viejo.id),
    scene: await openDoll(slot, toDoll(viejo.contributions as Contribution[])),
    update(next) {
      app.viejo = next;
      if (build.hidden) app.scene?.setDoll(toDoll(next.contributions));
      paint();
    },
    refresh: () => watch.refresh(),
    setKeys(keys) {
      app.keys = keys;
      saveKeys(viejo.id, keys);
      openBuilder();
      paint();
    },
  };

  // Piece names come with the 3D, so all of this loads after the text and the countdown
  const [{ mountBuilder }, { mountList }, { mountCare }] = await Promise.all([
    import("./builder"),
    import("./list"),
    import("./care"),
  ]);
  const openBuilder = () => {
    if (!app.keys.build || burned || !build.hidden) return;
    build.hidden = false;
    document.body.classList.add("building");
    views.push(mountBuilder(build, app));
  };
  views.push(mountList(list, app), mountCare(care, app));
  openBuilder();
  paint();
  const watch = watchViejo(viejo.id, (next) => app.update(next));
}
