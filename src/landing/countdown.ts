import { NICARAGUA_MIDNIGHT } from "../contract";

const digits = (n: number) =>
  [...String(n).padStart(2, "0")].map((digit) => {
    const box = document.createElement("i");
    box.textContent = digit;
    return box;
  });

/**
 * Pinta la cuenta regresiva en cada elemento con `data-countdown`.
 * Por ahora usa la hora del teléfono. La hora corregida con el servidor es la tarea 3 del repo.
 */
export function startCountdown(now: () => number = Date.now) {
  const update = () => {
    const seconds = Math.max(0, Math.floor((NICARAGUA_MIDNIGHT - now()) / 1000));
    const values = [
      Math.floor(seconds / 86400),
      Math.floor(seconds / 3600) % 24,
      Math.floor(seconds / 60) % 60,
      seconds % 60,
    ];
    for (const countdown of document.querySelectorAll("[data-countdown]")) {
      countdown.querySelectorAll("b").forEach((box, i) => {
        const value = values[i] ?? 0;
        if (box.dataset.value === String(value)) return;
        box.dataset.value = String(value);
        box.replaceChildren(...digits(value));
      });
    }
  };
  update();
  return setInterval(update, 500);
}
