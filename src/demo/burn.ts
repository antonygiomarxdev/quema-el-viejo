import { Wishes } from "../../design/doll.js";
import { mountBurn } from "../burn/director";
import { type Contribution, NICARAGUA_MIDNIGHT, type Viejo } from "../contract";
import { el } from "../el";
import { openDoll } from "../openDoll";
import { toDoll } from "../viejo";
import { optionsOf } from "../viejo-page/names";

/** Seconds to midnight where a rehearsal starts: a moment before the show. */
const START = -62;

const powders = optionsOf("gunpowder").map(({ piece }) => piece);
const PEOPLE = ["Tía Nubia", "Kevin", "La abuela", "Marcela", "Don Beto", "María", "Juan", "Tía Lucía"];
const MESSAGES = [
  "Las deudas del súper",
  "La clase de mate",
  "El dolor de rodilla",
  "Los lunes",
  "",
  "Que el otro año estemos todos en la misma mesa, como antes",
  "El recibo de la luz",
];

const CLOTHES = [
  { part: "face", piece: "calm" },
  { part: "hair", piece: "beard" },
  { part: "hat", piece: "strawHat", color: "bone" },
  { part: "shirt", piece: "jacket", color: "brick" },
  { part: "pants", piece: "solid", color: "navy" },
  { part: "shoes", piece: "sneakers" },
  { part: "props", piece: "glasses" },
  { part: "sign", piece: "sign", text: "Me voy debiendo" },
] as const;

/** A dressed viejo with this gunpowder, signed by everyone in turns. */
function sample(gunpowder: string[]): Viejo {
  const contributions: Contribution[] = CLOTHES.map((piece, i) => ({
    n: i + 1,
    author: PEOPLE[i % 3] ?? "",
    ...piece,
  }));
  gunpowder.forEach((piece, i) => {
    const message = MESSAGES[i % MESSAGES.length];
    contributions.push({
      n: contributions.length + 1,
      author: PEOPLE[i % PEOPLE.length] ?? "",
      part: "gunpowder",
      piece,
      ...(message && { message }),
    });
  });
  const phrase = "Que se lleve las deudas y los lunes";
  return { id: "rehearsal", name: "Don Chepe", phrase, burnsAt: NICARAGUA_MIDNIGHT, contributions };
}

const many = (n: number) => Array.from({ length: n }, (_, i) => powders[(i * 7) % powders.length] ?? "crackle");
const SAMPLES: [string, Viejo][] = [
  ["Con de todo", sample(powders)],
  ["Con poquita", sample(["crackle", "butterfly"])],
  ["Con muchísima", sample(many(120))],
  ["Sin pólvora", sample([])],
];

const main = document.querySelector<HTMLElement>(".viejo");
const slot = document.querySelector<HTMLElement>("#doll");
const samples = document.querySelector<HTMLElement>("#samples");
const seek = document.querySelector<HTMLInputElement>("#seek");
const second = document.querySelector<HTMLOutputElement>("#second");

if (main && slot && samples && seek && second) {
  const [[, first] = ["", sample([])]] = SAMPLES;
  const scene = await openDoll(slot, toDoll(first.contributions));
  // Until something is picked the clock stands still, far from midnight
  const burn = mountBurn({ main, scene, viejo: first, seconds: () => Number.NEGATIVE_INFINITY });
  const wishes = scene && new Wishes(scene);
  const letters = ({ contributions }: Viejo) =>
    wishes?.show(contributions.filter(({ message }) => message !== undefined).map(({ n }) => n));
  letters(first);
  const show = (from: number) => {
    burn.play(from);
    seek.value = String(from);
    second.textContent = String(from);
  };
  samples.append(
    ...SAMPLES.map(([label, viejo], i) => {
      const button = el("button", { type: "button", class: i ? "secondary" : "primary" }, label);
      button.addEventListener("click", () => {
        burn.update(viejo);
        scene?.setDoll(toDoll(viejo.contributions), false);
        letters(viejo);
        show(START);
      });
      return button;
    }),
  );
  seek.addEventListener("input", () => {
    second.textContent = seek.value;
  });
  seek.addEventListener("change", () => show(seek.valueAsNumber));
}
