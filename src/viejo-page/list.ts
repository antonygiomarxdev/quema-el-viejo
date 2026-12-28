import type { Contribution } from "../contract";
import { el } from "../el";
import { Refused, removePiece } from "./api";
import type { App, View } from "./app";
import { labelOf } from "./names";

/** Who added each thing, the newest first. The owner can remove them from here. */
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
        app.isFresh(n) && el("span", { class: "tag" }, "Nuevo"),
        el("small", {}, author),
        message !== undefined && el("small", {}, message ?? "Dejó un deseo para las doce"),
      ),
      app.keys.owner && button,
    );
  };

  return {
    paint() {
      const { contributions } = app.viejo;
      const sealed = contributions.filter(({ message }) => message === null).length;
      status.textContent = !contributions.length
        ? "Todavía no le han puesto nada."
        : sealed === 0
          ? ""
          : sealed === 1
            ? "Hay un deseo. Se abre a las doce."
            : `Hay ${sealed} deseos. Se abren a las doce.`;
      list.replaceChildren(...contributions.map(item).reverse());
    },
  };
}
