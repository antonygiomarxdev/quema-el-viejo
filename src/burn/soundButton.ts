import { isSoundAwake, playSound, wakeSound } from "../../design/doll.js";
import { el } from "../el";

const SHOWN_FOR = 8000;

/**
 * Phones only play sound after a tap. Any tap on the page counts, and this button is for whoever hasn't given one, or
 * whose phone went silent after being locked. It answers with a bang, to find out in time that the volume is down.
 */
export function mountSoundButton() {
  const button = el("button", { type: "button", class: "secondary" }, "Ponele sonido");
  const status = el("p", { class: "hint", role: "status" });
  const box = el("div", { class: "burn-sound", hidden: true }, button, status);
  let pressed: number | null = null;
  button.addEventListener("click", () => {
    wakeSound();
    playSound("crack");
    pressed = performance.now();
    status.textContent = "Si no se oyó un trueno, subile el volumen y quitale el silencio.";
  });
  document.addEventListener("pointerup", wakeSound);
  return {
    box,
    /** `isWanted` is whether there is something to hear, or there will be soon. */
    paint(isWanted: boolean) {
      if (pressed !== null && performance.now() - pressed > SHOWN_FOR) {
        pressed = null;
        status.textContent = "";
      }
      button.hidden = isSoundAwake();
      box.hidden = !isWanted || (button.hidden && pressed === null);
    },
  };
}
