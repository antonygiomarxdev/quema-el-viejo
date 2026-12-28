import { explodeMap } from "../map/explodeMap";
import { openDoll } from "../openDoll";
import { startCountdown } from "./countdown";
import { HERO_DOLL } from "./dolls";

startCountdown();

const map = document.querySelector("#map-section");
document.querySelector("#explode-map")?.addEventListener("click", () => map && explodeMap(map));

// The 3D weighs more than the whole page, so it comes after the text and the countdown
const slot = document.querySelector<HTMLElement>("#hero-slot");
const loadScene = async () => {
  if (!slot || !(await openDoll(slot, HERO_DOLL))) return;
  const photos = document.querySelector("#how-it-works");
  if (!photos) return;
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      import("./scene").then(({ takePhotos }) => takePhotos()).catch(console.warn);
    },
    { rootMargin: "300px" },
  );
  observer.observe(photos);
};
if ("requestIdleCallback" in window) requestIdleCallback(loadScene, { timeout: 1500 });
else setTimeout(loadScene, 200);
