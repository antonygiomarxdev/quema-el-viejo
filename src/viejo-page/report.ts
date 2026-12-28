import { REPORT_REASONS } from "../contract";
import { el } from "../el";
import { REASONS } from "../reasons";
import { Refused, reportViejo } from "./api";
import { ownerKey, saveReported, wasReported } from "./keys";

const root = document.querySelector<HTMLElement>("#report");
const id = root?.dataset.id ?? "";
// Whoever is in charge of it doesn't report it: they can take out the piece, or delete him
if (root && !ownerKey(id)) mountReport(root);

/** Two taps: open it, and say why. It loads on its own, so it works even when the 3D doesn't. */
function mountReport(root: HTMLElement) {
  const status = el("p", { class: "hint", role: "status" });
  const thank = () => {
    root.replaceChildren(status);
    status.textContent = "Gracias por avisar. Lo va a revisar una persona.";
  };
  if (wasReported(id)) return thank();

  const buttons = REPORT_REASONS.map((reason) => {
    const button = el("button", { type: "button", class: "secondary" }, REASONS[reason]);
    button.addEventListener("click", async () => {
      for (const other of buttons) other.disabled = true;
      status.textContent = "";
      try {
        await reportViejo(id, reason);
        saveReported(id);
        thank();
      } catch (error) {
        status.textContent = error instanceof Refused ? error.message : "Algo falló. Probá otra vez.";
        for (const other of buttons) other.disabled = false;
      }
    });
    return button;
  });
  root.replaceChildren(
    el(
      "details",
      {},
      el("summary", {}, "Reportar este viejo"),
      el("p", { class: "hint" }, "¿Qué tiene de malo? No se guarda quién avisó."),
      el("div", { class: "reasons" }, ...buttons),
    ),
    status,
  );
}
