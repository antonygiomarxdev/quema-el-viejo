import { Wishes } from "../../design/doll.js";
import type { App, View } from "./app";

/** The wishes people left, as papers floating around the viejo. The words are not here: the server keeps them until midnight. */
export function mountWishes(app: App): View {
  const wishes = app.scene && new Wishes(app.scene);
  return {
    paint() {
      const worn = app.worn().filter(({ message }) => message !== undefined);
      wishes?.show(worn.map(({ n }) => n));
    },
  };
}
