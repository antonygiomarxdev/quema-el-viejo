import { playSound, SHOW } from "../../design/doll.js";
import { now } from "../clock";
import type { Contribution } from "../contract";
import { el } from "../el";
import type { App } from "./app";
import { loadLast, saveLast } from "./keys";
import { labelOf, partTitle } from "./names";
import { showPhoto } from "./photos";

/** Milliseconds each notice stays: less with more in line. The one with a button waits longer. */
const STAY = 6000;
/** Milliseconds to see him as he was before the first new thing lands. */
const BEFORE = 800;
const STAY_IN_LINE = 3000;
const STAY_TO_TAP = 15_000;
/** Up to here they land one by one. With more, all at once with a single notice, so nobody has to wait. */
const ONE_BY_ONE = 3;

const joinNames = (all: string[]) => {
  const names = [...new Set(all)];
  if (names.length < 3) return names.join(" y ");
  return `${names.slice(0, 2).join(", ")} y ${names.length - 2} más`;
};

/**
 * Brings what is new to the viejo: what this phone adds, what others do, and what came since the last visit. The
 * phone keeps only the number of the last thing it showed, and he starts without what came after.
 */
export function mountArrivals(slot: HTMLElement, app: App) {
  const { id } = app.viejo;
  const last = loadLast(id);
  const seen = new Set<number>();
  /** What others added during this visit, or since the last one. */
  const fresh = new Set<number>();
  /** What hasn't landed on him yet. */
  let waiting: Contribution[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  const region = el("div", { class: "arrival", role: "status" });
  document.querySelector(".arrival")?.remove();
  document.body.append(region);

  const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** Once the show starts nothing else lands: whatever was left, he has it on. */
  const isOver = () => now() >= app.viejo.burnsAt + SHOW * 1000;
  /** With less motion he has everything on from the start, and only the notice comes. */
  const worn = () =>
    isCalm || isOver() ? app.viejo.contributions : app.viejo.contributions.filter((one) => !waiting.includes(one));
  const save = () => saveLast(id, Math.max(last ?? 0, ...worn().map(({ n }) => n)));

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
    timer = setTimeout(() => next(), action ? STAY_TO_TAP : waiting.length ? STAY_IN_LINE : STAY);
  };

  /** The only place where something new reaches him. */
  const land = (count: number) => {
    const landed = waiting.slice(0, count);
    waiting = waiting.slice(count);
    save();
    app.paint(true);
    celebrate(landed.findLast((c) => c.part === "gunpowder") ?? (landed[0] as Contribution));
    // A soft one, and only for whoever already touched the page: nobody expects a bang from someone else's phone
    if (navigator.userActivation?.hasBeenActive) playSound("plop");
    return landed;
  };

  const summary = (all: Contribution[]) => {
    const look = el("button", { type: "button", class: "text-link" }, "Ver");
    look.addEventListener("click", () => {
      document.querySelector("#pieces")?.scrollIntoView();
      next();
    });
    card(`Le pusieron ${all.length} cosas nuevas`, joinNames(all.map((c) => c.author)), undefined, look);
  };

  function next(together = isCalm || waiting.length > ONE_BY_ONE) {
    clearTimeout(timer);
    timer = undefined;
    // Nobody is looking: it goes on when they come back
    if (document.hidden) return;
    if (waiting.length && isOver()) {
      waiting = [];
      app.paint();
    }
    if (together && waiting.length > 1) return summary(land(waiting.length));
    const [one] = waiting.length ? land(1) : [];
    if (!one) return region.replaceChildren();
    const isPowder = one.part === "gunpowder";
    card(
      `${one.author} le ${isPowder ? "metió pólvora" : `puso ${partTitle(one.part).toLowerCase()}`}`,
      `${one.part === "sign" ? one.text : labelOf(one)}${one.message === undefined ? "" : " y un deseo para las doce"}`,
      one,
    );
  }
  const tellRest = () => {
    if (waiting.length && !timer) timer = setTimeout(() => next(), BEFORE);
  };
  /** A touch brings the rest at once. */
  const skip = () => {
    if (waiting.length && timer) next(true);
  };
  slot.addEventListener("pointerdown", skip);
  document.addEventListener("click", skip);
  document.addEventListener("visibilitychange", tellRest);

  /** Marks everything as seen and leaves in line what wasn't. */
  const take = (isNew: (n: number) => boolean) => {
    const { contributions } = app.viejo;
    const news = contributions.filter(({ n }) => !seen.has(n) && isNew(n));
    for (const { n } of contributions) seen.add(n);
    for (const { n } of news) fresh.add(n);
    // The answer of the server replaces the ones in line, and a piece that was taken out never lands
    const line = new Set([...waiting, ...news].map(({ n }) => n));
    waiting = contributions.filter(({ n }) => line.has(n));
    save();
  };
  // On the first visit nothing is news: he comes as he is
  take((n) => last !== undefined && n > last);

  return {
    worn,
    isFresh: (n: number) => fresh.has(n),
    /** Looks for what is new. A page kept by the browser can be older than the last visit, so what was seen then isn't. */
    update(mine?: Contribution) {
      if (mine) seen.add(mine.n);
      take((n) => n > (last ?? 0));
    },
    /**
     * Starts bringing what is in line. What this phone just added is already on him, and its notice goes first.
     * On arrival it waits for the first answer of the server, so a page kept by the browser doesn't tell it in pieces.
     */
    tell(mine?: Contribution) {
      if (!mine) return tellRest();
      const isPowder = mine.part === "gunpowder";
      const what = labelOf(mine);
      const then = mine.message === undefined ? "" : "Tu deseo se abre a las doce.";
      if (isPowder) card(`¡Ya tiene tu ${what}!`, then || "Revienta a las doce.", mine);
      else card("¡Ya lo lleva puesto!", `${what}. ${then || "Así lo van a ver todos."}`, mine);
      slot.scrollIntoView({ block: "nearest" });
      celebrate(mine, playSound);
      if (!isPowder) playSound("plop");
    },
  };
}
