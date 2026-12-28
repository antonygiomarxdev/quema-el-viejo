// Runs after `changeset version`: moves the new version below the introduction and adds its date.
import { readFileSync, writeFileSync } from "node:fs";

const FILE = "CHANGELOG.md";
const INTRO = /\n(Lo que cambia en cada versión[^\n]*)\n/;

const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Managua" }).format();

let text = readFileSync(FILE, "utf8");
const intro = text.match(INTRO)?.[1];
if (!intro || !text.includes(`\n## ${version}\n`)) {
  console.error(`Version ${version} is not in ${FILE}. Were there any changesets?`);
  process.exit(1);
}
text = text.replace(INTRO, "\n").replace("# Cambios\n", `# Cambios\n\n${intro}\n`);
text = text.replace(`\n## ${version}\n`, `\n## [${version}] - ${today}\n`);
writeFileSync(FILE, `${text.replace(/\n{3,}/g, "\n\n").trimEnd()}\n`);
