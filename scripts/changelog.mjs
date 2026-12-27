// Corre después de `changeset version`: pone la versión nueva debajo de la introducción, con fecha y en español.
import { readFileSync, writeFileSync } from "node:fs";

const FILE = "CHANGELOG.md";
const INTRO = /\n(Lo que cambia en cada versión[^\n]*)\n/;
const HEADINGS = { "Major Changes": "Cambios grandes", "Minor Changes": "Novedades", "Patch Changes": "Arreglos" };

const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Managua" }).format();

let text = readFileSync(FILE, "utf8");
const intro = text.match(INTRO)?.[1];
if (!intro || !text.includes(`\n## ${version}\n`)) {
  console.error(`No encontré la versión ${version} en ${FILE}. ¿Había notas de cambio?`);
  process.exit(1);
}
text = text.replace(INTRO, "\n").replace("# Cambios\n", `# Cambios\n\n${intro}\n`);
text = text.replace(`\n## ${version}\n`, `\n## [${version}] - ${today}\n`);
for (const [english, spanish] of Object.entries(HEADINGS)) text = text.replace(`### ${english}`, `### ${spanish}`);
writeFileSync(FILE, `${text.replace(/\n{3,}/g, "\n\n").trimEnd()}\n`);
