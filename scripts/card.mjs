/* Cuts the viejo into the layers of the picture that shows up when someone shares a link. Run it when the viejo or a
   piece changes how it looks, together with `pnpm photos`:
   1. pnpm dev
   2. CHROME="/path/to/chrome" pnpm card
   A new piece works without its layer: until someone saves it, the picture goes out without that piece. */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { readPage } from "./read-page.mjs";

const url = process.argv[2] ?? "http://localhost:4321/demo/card";
const save = (path, data) => writeFileSync(path, Buffer.from(data, "base64"));

const layers = await readPage(`${url}?cut`, 300);
mkdirSync("public/card", { recursive: true });
for (const [name, data] of layers)
  save(name === "card.json" ? "src/server/card/card.json" : `public/card/${name}`, data);
// Only what is no longer used goes away: with the folder empty for a moment, `pnpm dev` stops finding its files
const names = layers.map(([name]) => name);
for (const name of readdirSync("public/card")) if (!names.includes(name)) rmSync(`public/card/${name}`);

// And with them, the picture of the landing
const pictures = await readPage(url);
for (const [name, data] of pictures) save(`public/${name}`, data);
console.log(`${readdirSync("public/card").length} files in public/card`);
