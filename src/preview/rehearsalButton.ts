import { el } from "../el";
import { call, Refused } from "../viejo-page/api";
import type { App, View } from "../viejo-page/app";

/** The button of whoever created the viejo to see midnight now. It works again after he burned. */
export function mountRehearsal(care: HTMLElement, app: App): View {
  const status = el("p", { class: "hint", role: "status" });
  const start = el("button", { type: "button", class: "secondary" }, "Que reviente en 3 minutos");
  start.addEventListener("click", async () => {
    start.disabled = true;
    try {
      await call("PUT", `/viejos/${app.viejo.id}/rehearsal`, app.keys.owner);
      location.reload();
    } catch (error) {
      status.textContent = error instanceof Refused ? error.message : "Algo falló. Probá otra vez.";
      start.disabled = false;
    }
  });
  const box = el(
    "section",
    { class: "care", hidden: true },
    el("h2", {}, "Ensayar la medianoche"),
    el("p", { class: "hint" }, "Para verlo en varios teléfonos a la vez, abrí su link en los otros después de tocar."),
    start,
    status,
  );
  care.before(box);
  return {
    paint() {
      box.hidden = !app.keys.owner;
    },
  };
}
