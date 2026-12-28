/* Saves the photos of the landing and of each piece. Run it when the viejo or a piece changes how it looks:
   1. pnpm dev
   2. CHROME="/path/to/chrome" pnpm photos
   A new piece works without its photo: until someone saves it, each phone takes its own. */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { readPage } from "./read-page.mjs";

const files = await readPage(process.argv[2] ?? "http://localhost:4321/demo/photos");
rmSync("src/photos", { recursive: true, force: true });
for (const [name, data] of files) {
  const path = `src/photos/${name}.webp`;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, Buffer.from(data.split(",")[1], "base64"));
}
console.log(`${files.length} photos in src/photos`);
