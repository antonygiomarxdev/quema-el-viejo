/* Opens a page of `pnpm dev` in Chrome and returns the files it leaves, in JSON, inside #data */
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** How much is read at once, in characters. */
const PART = 500_000;

export async function readPage(url, seconds = 90) {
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
    const ask = async (expression) => {
      const answer = new Promise((resolve) => socket.addEventListener("message", resolve, { once: true }));
      socket.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression } }));
      return JSON.parse((await answer).data).result.result.value;
    };
    // In parts: a message of several megabytes never arrives
    const length = await ask('document.querySelector("#data")?.textContent.length ?? 0');
    let text = "";
    while (text.length < length)
      text += await ask(`document.querySelector("#data").textContent.slice(${text.length}, ${text.length + PART})`);
    socket.close();
    return text;
  };

  try {
    let json = "";
    for (let i = 0; i < seconds && !json; i++) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      json = await read();
    }
    if (!json) throw new Error(`Nothing at ${url}. Is pnpm dev running?`);
    return Object.entries(JSON.parse(json));
  } finally {
    chrome.kill();
  }
}
