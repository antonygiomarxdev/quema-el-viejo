import type { Doll } from "./viejo";

/** Loads the 3D and mounts the viejo. If the browser can't, says so in the same spot and returns null. */
export async function openDoll(slot: HTMLElement, doll: Doll) {
  try {
    const [{ mountDoll }] = await Promise.all([
      import("./landing/scene"),
      document.fonts?.load('40px "Permanent Marker"').catch(() => []),
    ]);
    return await mountDoll(slot, doll);
  } catch (error) {
    console.warn(error);
    const message = document.createElement("p");
    message.className = "no-webgl";
    message.textContent = "Este navegador no pudo abrir el 3D. Probá en otro.";
    slot.replaceChildren(message);
    return null;
  }
}
