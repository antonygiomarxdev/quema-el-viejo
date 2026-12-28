import type { Contribution } from "../contract";
import { el } from "../el";
import { Refused, removePiece } from "./api";
import type { App, View } from "./app";
import { labelOf } from "./names";

/** Who added each thing. The owner can remove them from here. */
export function mountList(root: HTMLElement, app: App): View {
  const list = el("ul", { class: "pieces" });
  const status = el("p", { class: "hint", role: "status" });
  root.replaceChildren(el("h2", {}, "Quién puso qué"), status, list);

  const remove = async (n: number, button: HTMLButtonElement) => {
    button.disabled = true;
    try {
      await removePiece(app.viejo.id, app.keys.owner ?? "", n);
      app.update({ ...app.viejo, contributions: app.viejo.contributions.filter((c) => c.n !== n) });
      app.refresh();
    } catch (error) {
      button.disabled = false;
      status.textContent = error instanceof Refused ? error.message : "Algo falló. Probá otra vez.";
    }
  };

  const item = (contribution: Contribution) => {
    const { n, author, message } = contribution;
    const label = labelOf(contribution);
    const button = el("button", { type: "button", class: "text-link", "aria-label": `Quitar ${label}` }, "Quitar");
    button.addEventListener("click", () => remove(n, button));
    return el(
      "li",
      {},
      el(
        "span",
        {},
        label,
        el("small", {}, author),
        message !== undefined && el("small", {}, message ?? "Trae un mensaje para las doce"),
      ),
      app.keys.owner && button,
    );
  };

  return {
    paint() {
      const { contributions } = app.viejo;
      status.textContent = contributions.length ? "" : "Todavía nadie le ha puesto nada.";
      list.replaceChildren(...contributions.map(item));
    },
  };
}
