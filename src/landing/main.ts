import { explodeMap } from "../map/explodeMap";
import { startCountdown } from "./countdown";

startCountdown();

const map = document.querySelector("#map-section");
document.querySelector("#explode-map")?.addEventListener("click", () => map && explodeMap(map));

// El 3D pesa más que toda la página, así que llega después del texto y de la cuenta
const slot = document.querySelector<HTMLElement>("#hero-slot");
const loadScene = async () => {
  if (!slot) return;
  try {
    const [{ mountDoll, takePhotos }] = await Promise.all([
      import("./scene"),
      document.fonts?.load('40px "Permanent Marker"').catch(() => []),
    ]);
    mountDoll(slot);
    const photos = document.querySelector("#how-it-works");
    if (!photos) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        takePhotos().catch(console.warn);
      },
      { rootMargin: "300px" },
    );
    observer.observe(photos);
  } catch (error) {
    console.warn(error);
    const message = document.createElement("p");
    message.className = "no-webgl";
    message.textContent = "Este navegador no pudo abrir el 3D. Probá en otro.";
    slot.replaceChildren(message);
  }
};
if ("requestIdleCallback" in window) requestIdleCallback(loadScene, { timeout: 1500 });
else setTimeout(loadScene, 200);
