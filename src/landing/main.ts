import { explodeMap } from "../map/explodeMap";
import { openDoll } from "../openDoll";
import { offerComeBack } from "./comeBack";
import { startCountdown } from "./countdown";
import { HERO_DOLL } from "./dolls";

startCountdown();

const start = document.querySelector<HTMLElement>(".hero-actions .primary");
if (start) offerComeBack(start);

const map = document.querySelector("#map-section");
document.querySelector("#explode-map")?.addEventListener("click", () => map && explodeMap(map));

// The 3D weighs more than the whole page, so it comes after the text and the countdown
const slot = document.querySelector<HTMLElement>("#hero-slot");
const loadScene = () => slot && openDoll(slot, HERO_DOLL);
if ("requestIdleCallback" in window) requestIdleCallback(loadScene, { timeout: 1500 });
else setTimeout(loadScene, 200);
