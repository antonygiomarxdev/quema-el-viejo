import { Wishes } from "../../design/doll.js";
import type { App, View } from "./app";

/** The wishes people left, as papers floating around the viejo. The words are not here: the server keeps them until midnight. */
export function mountWishes(app: App): View {
  const wishes = app.scene && new Wishes(app.scene);
  let started = false;
  return {
    paint() {
      const left = app.viejo.contributions.filter(({ message }) => message !== undefined).map(({ n }) => n);
      // The ones that came since the last visit fall now, so whoever left before sees them arrive too
      if (!started) wishes?.show(left.filter((n) => !app.isFresh(n)));
      started = true;
      wishes?.show(left);
    },
  };
}
