import { playSound } from "../../design/doll.js";
import type { Contribution } from "../contract";
import { el } from "../el";
import type { App } from "./app";
import { loadLast, saveLast } from "./keys";
import { labelOf, partTitle } from "./names";
import { showPhoto } from "./photos";

/** Milliseconds each notice stays. The one with a button waits longer, and all of it is also on the list. */
const STAY = 6000;
const STAY_TO_TAP = 15_000;
/** Up to here they come one by one. With more, a single notice sums them up. */
const ONE_BY_ONE = 2;

const joinNames = (all: string[]) => {
  const names = [...new Set(all)];
  if (names.length < 3) return names.join(" y ");
  return `${names.slice(0, 2).join(", ")} y ${names.length - 2} más`;
};

/** Tells what is new on the viejo: when this phone adds something, when others do, and what came since the last visit. */
export function mountArrivals(slot: HTMLElement, app: App) {
  const { id } = app.viejo;
  const last = loadLast(id);
  const seen = new Set<number>();
  /** What others added during this visit, or since the last one. */
  const fresh = new Set<number>();
  let waiting: Contribution[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  const region = el("div", { class: "arrival", role: "status" });
  document.querySelector(".arrival")?.remove();
  document.body.append(region);

  /** He reacts, and gunpowder gives a taste of what it does. */
  const celebrate = ({ part, piece }: Contribution, sound?: typeof playSound) => {
    app.scene?.greet();
    if (part === "gunpowder") app.scene?.show(piece, sound);
  };

  const card = (title: string, text: string, picture?: Contribution, action?: HTMLElement) => {
    const photo = picture && picture.part !== "sign" && el("img", { alt: "" });
    if (photo) showPhoto(photo, picture.part, picture.piece, app.scene);
    region.replaceChildren(el("div", { class: "card" }, photo, el("p", {}, el("b", {}, title), text), action));
    clearTimeout(timer);
    timer = setTimeout(next, action ? STAY_TO_TAP : STAY);
  };

  const summary = (all: Contribution[]) => {
    const look = el("button", { type: "button", class: "text-link" }, "Ver");
    look.addEventListener("click", () => {
      document.querySelector("#pieces")?.scrollIntoView();
      next();
    });
    card(`Le pusieron ${all.length} cosas nuevas`, joinNames(all.map((c) => c.author)), undefined, look);
    celebrate([...all].reverse().find((c) => c.part === "gunpowder") ?? (all[0] as Contribution));
  };

  function next() {
    clearTimeout(timer);
    timer = undefined;
    const all = waiting;
    if (all.length > ONE_BY_ONE) {
      waiting = [];
      return summary(all);
    }
    const one = waiting.shift();
    if (!one) return region.replaceChildren();
    const isPowder = one.part === "gunpowder";
    card(
      `${one.author} le ${isPowder ? "metió pólvora" : `puso ${partTitle(one.part).toLowerCase()}`}`,
      `${one.part === "sign" ? one.text : labelOf(one)}${one.message === undefined ? "" : " y un deseo para las doce"}`,
      one,
    );
    celebrate(one);
    // A soft one, and only for whoever already touched the page: nobody expects a bang from someone else's phone
    if (navigator.userActivation?.hasBeenActive) playSound("plop");
  }

  /** Marks everything as seen and leaves in line what wasn't. */
  const take = (isNew: (n: number) => boolean) => {
    const { contributions } = app.viejo;
    const news = contributions.filter(({ n }) => !seen.has(n) && isNew(n));
    for (const { n } of contributions) seen.add(n);
    for (const { n } of news) fresh.add(n);
    waiting.push(...news);
    saveLast(id, Math.max(last ?? 0, ...seen));
  };
  // On the first visit nothing is news: he comes as he is
  take((n) => last !== undefined && n > last);

  return {
    isFresh: (n: number) => fresh.has(n),
    /** Looks for what is new. A page kept by the browser can be older than the last visit, so what was seen then isn't. */
    update(mine?: Contribution) {
      if (mine) seen.add(mine.n);
      take((n) => n > (last ?? 0));
    },
    /**
     * Shows it, once he is wearing it. What this phone just added goes ahead of anything else.
     * On arrival it waits for the first answer of the server, so a page kept by the browser doesn't tell it in pieces.
     */
    tell(mine?: Contribution) {
      if (!mine) {
        if (waiting.length && !timer) next();
        return;
      }
      const isPowder = mine.part === "gunpowder";
      const what = labelOf(mine);
      const then = mine.message === undefined ? "" : "Tu deseo se abre a las doce.";
      if (isPowder) card(`¡Ya tiene tu ${what}!`, then || "Revienta a las doce.", mine);
      else card("¡Ya lo lleva puesto!", `${what}. ${then || "Ya lo ven todos."}`, mine);
      slot.scrollIntoView({ block: "nearest" });
      celebrate(mine, playSound);
      if (!isPowder) playSound("plop");
    },
  };
}
