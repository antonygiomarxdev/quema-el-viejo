// Publishes one of the two sites: pnpm deploy:preview, or pnpm deploy:production.
// Everything here takes the name of the site from one place, so its database, its build and its Worker always match.
import { execSync } from "node:child_process";
import { SITES } from "../sites.ts";

const mode = process.argv[2];
const site = Object.hasOwn(SITES, mode ?? "") && SITES[mode];

const stop = (why) => {
  console.error(why);
  process.exit(1);
};
const read = (command) => execSync(command, { encoding: "utf8" }).trim();
const run = (command) => {
  console.log(`> ${command}`);
  execSync(command, { stdio: "inherit" });
};

if (!site) stop("Say which site: preview or production.");
if (!site.database.id) stop(`Create the database "${site.database.name}" first, and put its id in sites.ts.`);
if (read("git status --porcelain")) stop("There are changes without a commit. What goes out has to be in Git.");
if (mode === "production") {
  run("git fetch origin main");
  if (read("git rev-parse HEAD") !== read("git rev-parse FETCH_HEAD"))
    stop("Production only goes out from main. Make a release first, then: git checkout main && git pull");
}

run(`pnpm exec cf d1 migrations apply ${site.database.id}`);
run(`pnpm exec astro build --mode ${mode}`);
// If the build were of the other site, `cf` stops here because the modes don't match
run(`pnpm exec cf deploy --prebuilt --mode ${mode}`);
console.log(`Published at https://${site.domain}`);
