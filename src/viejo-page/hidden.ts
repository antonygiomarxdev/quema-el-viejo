import { el } from "../el";
import { Refused } from "./api";
import { eraseButton } from "./eraseButton";
import { ownerKey } from "./keys";

// A hidden viejo is closed to everyone. Its owner can still do one thing with it: delete it
const root = document.querySelector<HTMLElement>("#erase");
const id = root?.dataset.id ?? "";
const owner = ownerKey(id);
if (root && owner) {
  const status = el("p", { class: "hint", role: "status" });
  const explain = (error: unknown) => {
    status.textContent = error instanceof Refused ? error.message : "Algo falló. Probá otra vez.";
  };
  root.replaceChildren(
    el("p", { class: "hint" }, "Lo creaste desde este teléfono. Si querés, borralo: no se puede recuperar."),
    eraseButton(id, owner, explain),
    status,
  );
}
