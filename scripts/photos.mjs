/* Saves the photos of the landing and of each piece. Run it when the viejo or a piece changes how it looks:
   1. pnpm dev
   2. CHROME="/path/to/chrome" pnpm photos
   A new piece works without its photo: until someone saves it, each phone takes its own. */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const url = process.argv[2] ?? "http://localhost:4321/demo/photos";
const flags = (process.env.CHROME_FLAGS ?? "").split(" ").filter(Boolean);
const profile = mkdtempSync(join(tmpdir(), "photos-"));
const chrome = spawn(
  process.env.CHROME ?? "google-chrome",
  ["--headless", "--remote-debugging-port=0", `--user-data-dir=${profile}`, ...flags, url],
  { stdio: ["ignore", "ignore", "pipe"] },
);

/* Chrome says on which port it listens, and from there the page is read over its own protocol */
const port = await new Promise((resolve, reject) => {
  chrome.on("error", reject);
  chrome.stderr.on("data", (text) => {
    const found = String(text).match(/ws:\/\/[^:]+:(\d+)/);
    if (found) resolve(found[1]);
  });
});
const read = async () => {
  const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const page = pages.find((one) => one.type === "page");
  if (!page) return "";
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
  const answer = new Promise((resolve) => socket.addEventListener("message", resolve, { once: true }));
  const expression = 'document.querySelector("#data")?.textContent ?? ""';
  socket.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression } }));
  const { result } = JSON.parse((await answer).data);
  socket.close();
  return result.result.value;
};

try {
  let json = "";
  for (let i = 0; i < 90 && !json; i++) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    json = await read();
  }
  if (!json) throw new Error(`No photos at ${url}. Is pnpm dev running?`);
  const files = Object.entries(JSON.parse(json));
  rmSync("src/photos", { recursive: true, force: true });
  for (const [name, data] of files) {
    const path = `src/photos/${name}.webp`;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, Buffer.from(data.split(",")[1], "base64"));
  }
  console.log(`${files.length} photos in src/photos`);
} finally {
  chrome.kill();
}
