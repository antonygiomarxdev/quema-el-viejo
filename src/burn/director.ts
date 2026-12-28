import "./burn.css";
import { FUSE, OPENING, POWDER, playSound, programOf } from "../../design/doll.js";
import { whenInSync } from "../clock";
import type { Contribution, Viejo } from "../contract";
import { el } from "../el";
import type { Scene } from "../landing/scene";
import { toDoll } from "../viejo";
import { drawAshes } from "./ashes";
import { keepAwake } from "./awake";
import { type Caption, captionAt, type Program, type Stage, stageAt } from "./captions";
import { isSealed, loadViejo, openMessages } from "./messages";
import { mountSoundButton } from "./soundButton";

/** Seconds before midnight for each thing. */
const SOON = 600;
const STAY_AWAKE = 300;
const GET_READY = 20;
/** The last look at the list happens after everyone is done, and with time to arrive before midnight. */
const MARGIN = { after: 1.5, before: 5 };
/** Where the fuse waits until the last minute, and how close it gets before the first bang. */
const FUSE_FROM = 0.4;
const FUSE_TO = 0.985;
/** Seeing it again starts with a short count. */
const REPLAY_FROM = -5;
/** How long whoever arrives late waits for the list, in milliseconds, before burning with the one there is. */
const PATIENCE = 3000;
/** Points at the bottom of the screen for what is read: the same as `--words` in burn.css. */
const WORDS = 230;
/** Times per second the scene hears about the fuse. */
const FUSE_STEPS = 10;

const NIGHT = "#0f2d35";
const DAY = "#ebe5d8";
/** Whether dark letters read better on this color. */
const isLight = (color: string) => {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16));
  return red * 0.3 + green * 0.59 + blue * 0.11 > 128;
};

const powders = POWDER as Record<string, { name: string }>;
const nameOf = ({ piece }: Contribution) => powders[piece]?.name ?? "Pólvora";

export interface BurnPage {
  /** The first screen of the page, with the viejo and the countdown. */
  main: HTMLElement;
  /** Null when the browser can't do 3D: everything is read at the same time all the same. */
  scene: Scene | null;
  viejo: Viejo;
  /** Seconds since midnight, on the server's time. Negative before. */
  seconds: () => number;
  /** Only on the page of a viejo. Without it nothing is asked to the server, as in a rehearsal. */
  live?: {
    /** The page came from the server after midnight, with everything in it. */
    isComplete: boolean;
    /** Ten minutes left. */
    onSoon(): void;
    /** The last minute: nothing else can be added. */
    onFuse(): void;
    /** The server has something new. The page has to call `update` with it. */
    onLoad(viejo: Viejo): void;
  };
}

/** Runs midnight on a page: the last minute, the burn and the ashes, always at the second the clock says. */
export function mountBurn({ main, scene, viejo: first, seconds: liveSeconds, live }: BurnPage) {
  let viejo = first;
  let seconds = liveSeconds;
  let gifts: Contribution[] = [];
  let program: Program;
  let stage: Stage = "waiting";
  /** The scene is burning, or already burned. */
  let isLit = false;
  /** Whether the list can't grow anymore: from then on, all the phones have the same one. */
  let isComplete = !live || live.isComplete;
  let isSoon = false;
  let isClosed = false;
  let askedAt: number | null = null;
  let isHeld = false;
  let drawn = "";
  let sky = "";
  let fuseStep = Number.NEGATIVE_INFINITY;
  let release: (() => void) | undefined;

  const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tick = el("p", { class: "tick", "aria-hidden": "true" });
  const caption = el("div", { class: "caption", role: "status" });
  const ashes = el("div", { class: "ashes", hidden: true });
  const box = el("section", { class: "burn", "aria-label": "La quema", hidden: true }, tick, caption, ashes);
  const sound = mountSoundButton();
  main.append(box, sound.box);

  const plan = () => {
    gifts = viejo.contributions.filter(({ part }) => part === "gunpowder");
    program = programOf(
      gifts.map(({ piece: type, message }) => ({ type, message })),
      POWDER,
    );
  };
  plan();

  /* ---------- The scene ---------- */
  const light = () => {
    isLit = true;
    plan();
    const doll = toDoll(viejo.contributions);
    scene?.setDoll(doll, false);
    scene?.explode(doll.gifts, { program, clock: () => seconds(), seed: viejo.id, sound: playSound });
  };
  /** Back to how he was: to see it again, or because the server says it isn't midnight yet. */
  const putOut = () => {
    isLit = false;
    plan();
    scene?.setDoll(toDoll(viejo.contributions), false);
  };
  const burnFuse = (second: number) => {
    const step = Math.floor(second * FUSE_STEPS);
    if (step === fuseStep) return;
    fuseStep = step;
    const nerves = Math.min(1, Math.max(0, 1 + second / FUSE));
    scene?.setFuse(FUSE_FROM + (FUSE_TO - FUSE_FROM) * nerves);
    scene?.anticipate?.(nerves);
    if (second > -GET_READY) scene?.ready();
  };

  /* ---------- The server ---------- */
  /** The last look at the list, at a different moment on each phone and before midnight. */
  const askForList = (left: number) => {
    const wait = MARGIN.after + Math.random() * Math.max(0, left - MARGIN.after - MARGIN.before);
    setTimeout(async () => {
      const last = await loadViejo(viejo.id);
      if (!last || isLit) return;
      isComplete = true;
      live?.onLoad(last);
    }, wait * 1000);
  };
  const askForMessages = (second: number) => {
    askedAt = performance.now();
    if (isComplete && !isSealed(viejo)) return;
    // Whoever is missing part of the list can't wait with the rest
    openMessages(
      viejo.id,
      (open) => {
        isComplete = true;
        live?.onLoad(open);
      },
      !isComplete || second > OPENING,
    );
  };

  /* ---------- What is read ---------- */
  const draw = ({ tick: digits = "", title, lines = [], note }: Caption) => {
    if (tick.textContent !== digits) {
      tick.textContent = digits;
      if (stage === "count") playSound("tick");
    }
    // This runs on every frame, in the middle of the fire: the page is only touched when something changes
    const key = JSON.stringify([title, lines, note]);
    if (key === drawn) return;
    drawn = key;
    caption.classList.toggle("many", lines.length > 1);
    caption.replaceChildren(
      ...(title ? [el("h2", {}, title)] : []),
      ...lines.map(({ text, by, isMessage }) =>
        el("p", { class: isMessage ? "message" : "powder" }, text, el("small", {}, by)),
      ),
      ...(note ? [el("p", { class: "hint" }, note)] : []),
    );
  };
  const drawEnd = () => ashes.replaceChildren(...drawAshes(viejo, replay));

  /** The sky of the scene goes on behind the whole page, and what is read has to stand out on it. */
  const paintSky = (color: string) => {
    if (color === sky) return;
    sky = color;
    const isWaiting = stage === "waiting";
    document.body.style.backgroundColor = isWaiting ? "" : color;
    document.documentElement.dataset.theme = isLight(color) ? "day" : "night";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
  };
  if (scene) scene.onSky = (color) => stage !== "waiting" && paintSky(color);

  const enter = (next: Stage) => {
    const before = stage;
    stage = next;
    if (next === "waiting") delete document.body.dataset.burn;
    else document.body.dataset.burn = next;
    if (scene) scene.below = next === "waiting" ? 0 : WORDS / innerHeight;
    // In between, the scene says the color. Without 3D nobody else does
    if (!scene || [before, next].includes("ashes") || next === "waiting")
      paintSky(next === "dawn" || next === "ashes" ? DAY : NIGHT);
    box.hidden = next === "waiting";
    ashes.hidden = next !== "ashes";
    if (next === "ashes") drawEnd();
    // It is about to start, wherever they were on the page
    if (before === "waiting" || next === "count") scrollTo({ top: 0, behavior: isCalm ? "auto" : "smooth" });
  };

  const replay = () => {
    const from = performance.now() - REPLAY_FROM * 1000;
    seconds = () => (performance.now() - from) / 1000;
    putOut();
  };

  /* ---------- Every frame ---------- */
  const paint = () => {
    const second = seconds();
    if (live && !isSoon && second > -SOON) {
      isSoon = true;
      live.onSoon();
    }
    if (live && !isClosed && second >= -FUSE) {
      isClosed = true;
      live.onFuse();
      if (second < 0) askForList(-second);
    }
    if (second >= 0 && !isLit) {
      if (live && askedAt === null) askForMessages(second);
      if (isComplete || performance.now() - (askedAt ?? 0) > PATIENCE) light();
    }
    if (isLit && second < -1) putOut();
    const next = stageAt(program, second);
    if (next !== stage) enter(next);
    if (stage === "fuse" || stage === "count") burnFuse(second);

    const isOn = second > -STAY_AWAKE && stage !== "ashes";
    if (isOn) release ??= keepAwake();
    else {
      release?.();
      release = undefined;
    }
    sound.paint(second > -SOON && stage !== "ashes");
    draw(captionAt(program, viejo, gifts, nameOf, second));
  };
  const loop = () => {
    requestAnimationFrame(loop);
    if (!isHeld) paint();
  };
  // A phone that was asleep doesn't know what time it is until it asks
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden) return;
    isHeld = true;
    await Promise.race([whenInSync(), new Promise((done) => setTimeout(done, 1500))]);
    isHeld = false;
  });
  loop();

  return {
    get isLit() {
      return isLit;
    },
    /** New pieces before midnight, and the messages after. What is already burning doesn't change its times. */
    update(next: Viejo) {
      viejo = next;
      if (isLit) gifts = gifts.map((gift) => next.contributions.find(({ n }) => n === gift.n) ?? gift);
      else plan();
      if (stage === "ashes") drawEnd();
    },
    /** Goes to any second, for rehearsals. */
    play(from: number) {
      const start = performance.now() - from * 1000;
      seconds = () => (performance.now() - start) / 1000;
      if (isLit) putOut();
    },
  };
}
