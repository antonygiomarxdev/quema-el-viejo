import type { Doll } from "../viejo";

/** Los viejos de ejemplo de la portada. Los nombres de las piezas son los de design/doll.js. */
const BASE: Doll = {
  face: "happy",
  hair: "mustache",
  hat: "strawHat",
  hatColor: "powder",
  shirt: "plaid",
  shirtColor: "teal",
  pants: "solid",
  pantsColor: "indigo",
  shoes: "flipFlops",
  props: ["firecrackerNecklace", "nacatamal", "radio"],
  sign: "",
  gifts: [{ type: "rocket" }, { type: "crackle" }, { type: "romanCandle" }],
};

export const HERO_DOLL: Doll = BASE;

export const SHOWCASE: { name: string; doll: Doll }[] = [
  { name: "Don Chepe", doll: BASE },
  {
    name: "La Vieja Chayo",
    doll: {
      ...BASE,
      face: "flirty",
      hair: "braids",
      hat: "headscarf",
      hatColor: "mango",
      shirt: "floral",
      shirtColor: "pink",
      pants: "pajama",
      pantsColor: "teal",
      shoes: "sneakers",
      props: ["glasses"],
    },
  },
  {
    name: "El Compadre",
    doll: {
      ...BASE,
      face: "grumpy",
      hair: "beard",
      hat: "cap",
      hatColor: "indigo",
      shirt: "stripes",
      shirtColor: "powder",
      pants: "plaid",
      pantsColor: "leaf",
      shoes: "rubberBoots",
      props: ["broom"],
      sign: "Me voy debiendo",
    },
  },
  {
    name: "Papá Beto",
    doll: {
      ...BASE,
      face: "asleep",
      hair: "bun",
      hat: "none",
      shirt: "suit",
      shirtColor: "ink",
      pantsColor: "ink",
      shoes: "dressShoes",
      props: ["radio"],
    },
  },
  {
    name: "El Fiestero",
    doll: {
      ...BASE,
      face: "wink",
      hair: "none",
      hat: "partyHat",
      hatColor: "pink",
      shirt: "cotona",
      shirtColor: "white",
      pantsColor: "powder",
    },
  },
];

export const POWDER_DOLL: Doll = {
  ...BASE,
  props: ["firecrackerNecklace"],
  gifts: [...BASE.gifts, { type: "bigBang" }, { type: "fountain" }, { type: "rocket" }, { type: "romanCandle" }],
};
