import "./burn.css";
import { FUSE, POWDER, playSound, programOf, SHOW, SILENCE, turnAt, WISHES } from "../../design/doll.js";
import { whenInSync } from "../clock";
import type { Contribution, Viejo } from "../contract";
import { el } from "../el";
import type { Scene } from "../landing/scene";
import { toDoll } from "../viejo";
import { drawAshes } from "./ashes";
import { keepAwake } from "./awake";
import { type Caption, captionAt, isShow, type Program, type Stage, stageAt, yearOf } from "./captions";
import { isSealed, loadViejo, openMessages } from "./messages";
import { mountSoundButton } from "./soundButton";

/** Seconds to midnight for each thing. */
const SOON = -600;
const STAY_AWAKE = -300;
const GET_READY = SHOW - 20;
/** The last look at the list happens after everyone is done, and with time to arrive before the show. */
const MARGIN = { after: 1.5, before: 5 };
/** Where the fuse waits until it is lit, and how close it gets before the show. */
const FUSE_FROM = 0.4;
const FUSE_TO = 0.985;
/** Times per second it moves. */
const FUSE_STEPS = 10;
/** The last seconds of the fuse: the lanterns of the wishes rise to write the count, and the street goes dark. */
const DUSK = 2.2;
/** Seeing it again starts this many seconds before the first gunpowder. */
const LEAD = 2;
/** How long whoever arrives late waits for the list, in milliseconds, before burning with the one there is. */
const PATIENCE = 3000;
/** After an answer that didn't come, at least this many seconds until asking again. */
const RETRY = 4;
/** Points at the bottom of the screen for what is read: the same as `--words` in burn.css. */
const WORDS = 230;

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
  /** Seconds to midnight, on the server's time. Negative before. The page, the scene and the sounds follow only this. */
  seconds: () => number;
  /** Only on the page of a viejo. Without it nothing is asked to the server, as in a rehearsal. */
  live?: {
    /** The page came from the server with the fuse already lit, so the list is the final one. */
    isComplete: boolean;
    /** Ten minutes left. */
    onSoon(): void;
    /** The fuse is lit: nothing else can be added. */
    onFuse(): void;
    /** The server has something new. The page has to call `update` with it. */
    onLoad(viejo: Viejo): void;
  };
}

/** Runs midnight on a page: the fuse, the show, the blast and the ashes, always at the second the clock says. */
export function mountBurn({ main, scene, viejo: first, seconds: liveSeconds, live }: BurnPage) {
  let viejo = first;
  let seconds = liveSeconds;
  let gifts: Contribution[] = [];
  let wishers: Contribution[] = [];
  let program: Program;
  let stage: Stage = "waiting";
  /** The scene is in the show, or he already burned. */
  let isLit = false;
  /** Whether the list can't grow anymore: from then on, all the phones have the same one. */
  let isComplete = !live || live.isComplete;
  let isSoon = false;
  let isClosed = false;
  let hasAsked = false;
  /** Only for a scene that doesn't follow the clock. */
  let hasBurst = false;
  let lastTurn: Program["turns"][number] | undefined;
  let waitingSince: number | null = null;
  let isHeld = false;
  let drawn = "";
  let count = "";
  let sky = "";
  let fuseStep = Number.NEGATIVE_INFINITY;
  let release: (() => void) | undefined;

  const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tick = el("p", { class: "tick", "aria-hidden": "true" });
  const caption = el("div", { class: "caption", role: "status" });
  const ashes = el("div", { class: "ashes", hidden: true });
  const box = el("section", { class: "burn", "aria-label": "La quema", hidden: true }, caption, ashes);
  const sound = mountSoundButton();
  main.append(box, tick, sound.box);

  const plan = () => {
    gifts = viejo.contributions.filter(({ part }) => part === "gunpowder");
    wishers = viejo.contributions.filter(({ message }) => message !== undefined);
    program = programOf(
      gifts.map(({ piece: type }) => ({ type })),
      POWDER,
      wishers.length,
    );
  };
  plan();

  /* ---------- The scene ---------- */
  const light = () => {
    isLit = true;
    plan();
    const doll = toDoll(viejo.contributions);
    scene?.setDoll(doll, false);
    if (scene?.followsClock)
      scene.explode(doll.gifts, {
        program,
        clock: () => seconds(),
        seed: viejo.id,
        year: yearOf(viejo),
        sound: playSound,
      });
  };
  /**
   * The night with a scene that keeps its own time: a taste of each gunpowder on its turn, and then him. Without
   * gunpowder that scene takes exactly SILENCE to swell and burst, so he bursts at midnight. tests/burn.test.ts checks it.
   */
  const burnByHand = (second: number) => {
    if (!scene || hasBurst) return;
    if (second >= SILENCE) {
      hasBurst = true;
      // What already went off isn't there anymore
      scene.setDoll({ ...toDoll(viejo.contributions), gifts: [] }, false);
      scene.explode([], { sound: playSound, dawn: paintLight });
      return paintLight();
    }
    const turn = turnAt(program.turns, second);
    if (turn === lastTurn) return;
    lastTurn = turn;
    // It can only show one at a time: the biggest
    const gift = gifts[turn?.gifts.at(-1) ?? -1];
    if (gift) scene.show(gift.piece, playSound);
  };
  /** That scene breaks the day at its own time too, and here it comes after the wishes. */
  const paintLight = () => scene?.setLight(stage === "dawn" || stage === "ashes" ? "day" : "night");
  /** Back to how he was: to see it again, or because the server says it isn't time yet. */
  const putOut = () => {
    isLit = hasBurst = false;
    lastTurn = undefined;
    plan();
    scene?.setDoll(toDoll(viejo.contributions), false);
  };
  const burnFuse = (second: number) => {
    const step = Math.floor(second * FUSE_STEPS);
    if (step === fuseStep) return;
    fuseStep = step;
    scene?.setFuse(FUSE_FROM + ((FUSE_TO - FUSE_FROM) * (second - FUSE)) / (SHOW - FUSE));
    if (second > GET_READY) scene?.ready();
  };

  /* ---------- The server ---------- */
  /**
   * What others added while the page was open. Once the fuse is lit nothing else gets in, so this look is the final one:
   * at a different moment on each phone, and again if it fails. Whoever arrives in the middle of the show asks at once.
   */
  const askForList = (atLeast = 0) => {
    const left = SHOW - seconds() - MARGIN.before;
    const wait = left > MARGIN.after ? MARGIN.after + Math.random() * (left - MARGIN.after) : 0;
    setTimeout(async () => {
      const last = await loadViejo(viejo.id);
      if (isLit) return;
      if (last) {
        isComplete = true;
        live?.onLoad(last);
      } else if (seconds() < 0) askForList(RETRY);
    }, Math.max(wait, atLeast) * 1000);
  };
  const askForMessages = (second: number) => {
    if (isComplete && !isSealed(viejo)) return;
    openMessages(
      viejo.id,
      (open) => {
        isComplete = true;
        live?.onLoad(open);
      },
      // Whoever is missing part of the list can't wait with the rest
      !isComplete || second > WISHES,
    );
  };

  /* ---------- What is read ---------- */
  const draw = ({ tick: digits = "", title, lines = [], note }: Caption) => {
    if (digits !== count) {
      count = digits;
      // A new element each time, so its entrance runs again
      tick.replaceChildren(...(digits && !scene?.countsDown ? [el("span", {}, digits)] : []));
      if (stage === "count") playSound("tick");
    }
    // This runs on every frame, in the middle of the fire: the page is only touched when something changes
    const key = JSON.stringify([title, lines, note]);
    if (key === drawn) return;
    drawn = key;
    caption.classList.toggle("many", lines.length > 1);
    caption.replaceChildren(
      ...(title ? [el("h2", {}, title)] : []),
      ...lines.map(({ text, by, isWish }) =>
        el("p", { class: isWish ? "message" : "powder" }, text, el("small", {}, by)),
      ),
      ...(note ? [el("p", { class: "hint" }, note)] : []),
    );
  };
  const drawEnd = () => ashes.replaceChildren(...drawAshes(viejo, replay));

  /** The sky of the scene goes on behind the whole page, and what is read has to stand out on it. */
  const paintSky = (color: string) => {
    if (color === sky) return;
    sky = color;
    document.body.style.backgroundColor = isShow(stage) ? color : "";
    document.documentElement.dataset.theme = isLight(color) ? "day" : "night";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
  };
  if (scene) scene.onSky = (color) => isShow(stage) && paintSky(color);

  const enter = (next: Stage) => {
    const before = stage;
    stage = next;
    const isOn = isShow(next);
    sky = "";
    if (isOn) document.body.dataset.burn = next;
    else delete document.body.dataset.burn;
    if (scene) scene.below = isOn ? WORDS / innerHeight : 0;
    // In between, a scene that follows the clock says the color. Without it nobody else does
    if (!scene?.followsClock || [before, next].includes("ashes") || !isOn)
      paintSky(next === "dawn" || next === "ashes" ? DAY : NIGHT);
    if (hasBurst) paintLight();
    box.hidden = !isOn;
    ashes.hidden = next !== "ashes";
    if (next === "ashes") drawEnd();
    // It is starting, wherever they were on the page
    if (isOn && !isShow(before)) scrollTo({ top: 0, behavior: isCalm ? "auto" : "smooth" });
  };

  const play = (from: number) => {
    const start = performance.now() - from * 1000;
    seconds = () => (performance.now() - start) / 1000;
    if (isLit) putOut();
  };
  const replay = () => {
    play(Math.max(SHOW, (program.turns[0]?.at ?? SHOW / 4) - LEAD));
    scrollTo({ top: 0 });
  };

  /* ---------- Every frame ---------- */
  const paint = () => {
    const second = seconds();
    if (live && !isSoon && second > SOON) {
      isSoon = true;
      live.onSoon();
    }
    if (live && !isClosed && second >= FUSE) {
      isClosed = true;
      live.onFuse();
      if (second < 0 && !isComplete) askForList();
    }
    if (live && !hasAsked && second >= 0) {
      hasAsked = true;
      askForMessages(second);
    }
    if (second >= SHOW && !isLit) {
      waitingSince ??= performance.now();
      if (isComplete || performance.now() - waitingSince > PATIENCE) light();
    }
    if (isLit && second < SHOW - 1) putOut();
    const next = stageAt(program, second);
    if (next !== stage) enter(next);
    if (stage === "fuse") {
      burnFuse(second);
      scene?.lift?.(Math.max(0, 1 - (SHOW - second) / DUSK));
    }
    if (isLit && !scene?.followsClock) burnByHand(second);

    if (second > STAY_AWAKE && stage !== "ashes") release ??= keepAwake();
    else {
      release?.();
      release = undefined;
    }
    sound.paint(second > SOON && stage !== "ashes");
    draw(captionAt(program, viejo, { gifts, wishers }, nameOf, second));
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
    /** New pieces before the fuse, and the wishes after midnight. What is already burning doesn't change its times. */
    update(next: Viejo) {
      viejo = next;
      if (isLit) {
        const newest = (old: Contribution) => next.contributions.find(({ n }) => n === old.n) ?? old;
        gifts = gifts.map(newest);
        wishers = wishers.map(newest);
      } else plan();
      if (stage === "ashes") drawEnd();
    },
    /** Goes to any second, for rehearsals. */
    play,
  };
}
