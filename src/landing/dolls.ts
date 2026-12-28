import type { Doll } from "../viejo";

/** Los viejos de ejemplo de la portada. Los nombres de las piezas son los de design/doll/pieces.js. */
const BASE: Doll = {
  face: "calm",
  hair: "beard",
  hat: "cap",
  hatColor: "indigo",
  shirt: "jacket",
  shirtColor: "brick",
  pants: "solid",
  pantsColor: "navy",
  shoes: "sneakers",
  props: ["glasses", "pocketRockets"],
  sign: "Me voy debiendo",
  gifts: [{ type: "rocket" }, { type: "strip" }, { type: "fountain" }, { type: "triangle" }],
};

export const HERO_DOLL: Doll = BASE;

export const SHOWCASE: { name: string; doll: Doll }[] = [
  { name: "Don Chepe", doll: { ...BASE, gifts: [] } },
  {
    name: "El Compadre",
    doll: {
      ...BASE,
      hair: "mustache",
      hat: "strawHat",
      hatColor: "bone",
      shirtColor: "jade",
      props: ["firecrackers"],
      sign: "No fui yo",
      gifts: [],
    },
  },
  {
    name: "Papá Beto",
    doll: {
      ...BASE,
      hair: "longMustache",
      hat: "none",
      shirtColor: "indigo",
      props: ["glasses", "scarf"],
      sign: "Sin rencores",
      gifts: [],
    },
  },
  {
    name: "El Fiestero",
    doll: {
      ...BASE,
      face: "asleep",
      hat: "partyHat",
      hatColor: "rose",
      shirtColor: "ochre",
      pantsColor: "brick",
      props: [],
      sign: "Adiós 2026",
      gifts: [],
    },
  },
];

export const POWDER_DOLL: Doll = {
  ...BASE,
  gifts: [
    { type: "rocket" },
    { type: "bigBang" },
    { type: "fountain" },
    { type: "romanCandle" },
    { type: "crackle" },
    { type: "triangle" },
    { type: "zigzag" },
    { type: "strip" },
  ],
};
