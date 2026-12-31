import { keepInSync, now, phase } from "../clock";
import { NICARAGUA_MIDNIGHT } from "../contract";

const AFTER_MIDNIGHT = { burning: "¡Ya son las doce!", ashes: "Ya es 2027 en Nicaragua" };

const digits = (value: string) =>
  [...value.padStart(2, "0")].map((digit) => {
    const box = document.createElement("i");
    box.textContent = digit;
    return box;
  });

/** Days, hours, minutes and seconds left. Reaches zero right at `burnsAt`, not one second early. */
export function timeLeft(burnsAt: number, time: number) {
  const seconds = Math.max(0, Math.ceil((burnsAt - time) / 1000));
  return [
    Math.floor(seconds / 86400),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ] as const;
}

/** Paints the countdown, on the server's time, in every element with `data-countdown`. */
export function startCountdown() {
  const countdowns = [...document.querySelectorAll("[data-countdown]")].map((element) => ({
    element,
    units: [...element.children],
    boxes: element.querySelectorAll("b"),
  }));
  /** The page of a viejo says when he burns, which in a rehearsal is not the 31st. */
  const burnsAt = Number(countdowns[0]?.element.getAttribute("data-countdown")) || NICARAGUA_MIDNIGHT;
  let settled = false;
  keepInSync().then(() => {
    settled = true;
  });

  let painted = "";
  const paint = () => {
    requestAnimationFrame(paint);
    const time = now();
    const current = phase(burnsAt, time);
    // A phone running fast thinks midnight has passed. Only say so after asking the server
    if (current !== "waiting" && !settled) return;

    const values = timeLeft(burnsAt, time);
    const next = current === "waiting" ? values.join(":") : current;
    if (next === painted) return;
    painted = next;

    for (const { element, units, boxes } of countdowns) {
      if (current !== "waiting") {
        const text = document.createElement("b");
        text.textContent = AFTER_MIDNIGHT[current];
        element.replaceChildren(text);
        continue;
      }
      // If the time was corrected backwards, bring the digits back
      if (!units[0]?.isConnected) element.replaceChildren(...units);
      boxes.forEach((box, i) => {
        const value = String(values[i]);
        if (box.dataset.value === value) return;
        box.dataset.value = value;
        box.replaceChildren(...digits(value));
      });
    }
  };
  paint();
}
