import fixture from "../../fixtures/family-viejo.json";
import type { Contribution } from "../contract";
import { HERO_DOLL, POWDER_DOLL, SHOWCASE } from "../landing/dolls";
import { drawCard } from "../server/card";
import { SKIES } from "../server/card/layers";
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
  };
  // The picture of the landing itself: a viejo with a bit of everything, and two more at his sides, because there is one
  // for each family. A JPEG, the format that every chat takes
  const landing = document.createElement("canvas");
  landing.width = 1200;
  landing.height = 630;
  landing.setAttribute("role", "img");
  landing.setAttribute("aria-label", "La de la portada");
  const pen = landing.getContext("2d");
  const put = async (doll: Doll, place?: number) => {
    // The ones at his sides come with no sky, to stand under his
    const own = place === undefined ? load : async (file: string) => (file.startsWith("sky") ? null : load(file));
    const picture = await createImageBitmap(new Blob([(await drawCard(doll, own)) as Uint8Array<ArrayBuffer>]));
    if (place === undefined) return pen?.drawImage(picture, 0, 0);
    // Only him, without the logo and the words, and without what is the plain color of the page
    const alone = document.createElement("canvas");
    alone.width = 440;
    alone.height = 448;
    const cut = alone.getContext("2d");
    if (!cut) return;
    cut.drawImage(picture, -380, -135);
    const image = cut.getImageData(0, 0, 440, 448);
    const { data: pixels } = image;
    const [r, g, b] = pixels;
    for (let i = 0; i < pixels.length; i += 4)
      if (pixels[i] === r && pixels[i + 1] === g && pixels[i + 2] === b) pixels[i + 3] = 0;
    cut.putImageData(image, 0, 0);
    pen?.drawImage(alone, place, 248, 312, 318);
  };
  await put({ ...POWDER_DOLL, sign: "Adiós 2026", wishes: 60 });
  const [, compadre, , fiestero] = SHOWCASE;
  if (compadre && fiestero) {
    await put(compadre.doll, -12);
    await put({ ...fiestero.doll, sign: "Sin rencores" }, 900);
  }
  page?.append(landing);
  await show(HERO_DOLL, "El viejo de la portada");
  await show(toDoll(fixture.contributions as Contribution[]), fixture.name);
  for (const { name, doll } of SHOWCASE) await show(doll, name);
  await show(BARE_DOLL, "Uno recién creado");
  for (const wishes of SKIES) await show({ ...HERO_DOLL, wishes }, `Con ${wishes} deseos`);
  if (data) data.textContent = JSON.stringify({ "share.jpg": landing.toDataURL("image/jpeg", 0.88).split(",")[1] });
}
