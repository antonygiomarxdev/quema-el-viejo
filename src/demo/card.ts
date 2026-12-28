import fixture from "../../fixtures/family-viejo.json";
import type { Contribution } from "../contract";
import { HERO_DOLL, POWDER_DOLL, SHOWCASE } from "../landing/dolls";
import { drawCard } from "../server/card";
import { BARE_DOLL, type Doll, toDoll } from "../viejo";

/* With `?cut` it makes the layers again, for `pnpm card`. Without it, it shows how they look once put together */
const page = document.querySelector<HTMLElement>("#cards");
const data = document.querySelector<HTMLElement>("#data");

if (new URLSearchParams(location.search).has("cut")) await import("./cutLayers");
else {
  const load = async (file: string) => {
    const response = await fetch(`/card/${file}.bin`);
    return response.ok ? response.arrayBuffer() : null;
  };
  const show = async (doll: Doll, alt: string) => {
    const image = new Image(1200, 630);
    image.src = URL.createObjectURL(new Blob([(await drawCard(doll, load)) as Uint8Array<ArrayBuffer>]));
    image.alt = alt;
    page?.append(image);
    return image.src;
  };
  // The picture of the landing itself: a viejo with a bit of everything
  const landing = await show({ ...POWDER_DOLL, sign: "Adiós 2026" }, "La de la portada");
  await show(HERO_DOLL, "El viejo de la portada");
  await show(toDoll(fixture.contributions as Contribution[]), fixture.name);
  for (const { name, doll } of SHOWCASE) await show(doll, name);
  await show(BARE_DOLL, "Uno recién creado");
  const png = new Uint8Array(await (await fetch(landing)).arrayBuffer());
  let text = "";
  for (const byte of png) text += String.fromCharCode(byte);
  if (data) data.textContent = JSON.stringify({ "share.png": btoa(text) });
}
