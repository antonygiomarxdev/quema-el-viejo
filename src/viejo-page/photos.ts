import type { Part } from "../contract";
import type { Scene } from "../landing/scene";

/** Saved by `pnpm photos`: taking them on the phone froze it every time someone opened a tab. */
const saved = import.meta.glob<string>("../photos/pieces/*.webp", { eager: true, query: "?url", import: "default" });
const taken = new Map<string, string>();

const whenIdle = (run: () => void) =>
  "requestIdleCallback" in window ? requestIdleCallback(run, { timeout: 1000 }) : setTimeout(run, 50);
let queue = Promise.resolve();

/** Puts the photo of a piece in `image`. A new piece has none saved yet, so its photo is taken here, one at a time. */
export function showPhoto(image: HTMLImageElement, part: Part, piece: string, scene?: Scene | null) {
  const name = `${part}-${piece}`;
  const ready = saved[`../photos/pieces/${name}.webp`] ?? taken.get(name);
  if (ready) {
    image.src = ready;
    return;
  }
  queue = queue.then(
    () =>
      new Promise((resolve) =>
        whenIdle(() => {
          const url =
            image.isConnected && (taken.get(name) ?? scene?.photo(part, piece, part === "hat" ? "bone" : "brick"));
          if (url) {
            taken.set(name, url);
            image.src = url;
            scene?.draw(); // the photo shares the canvas of the viejo
          }
          resolve();
        }),
      ),
  );
}
