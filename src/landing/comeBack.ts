import { el } from "../el";
import { savedViejos } from "../viejo-page/keys";

/** If this phone already has a viejo, going back to it is the main thing to do here. */
export function offerComeBack(start: HTMLElement) {
  const saved = savedViejos().slice(0, 3);
  if (!saved.length) return;
  start.before(
    ...saved.map(({ id, name }, i) =>
      el("a", { class: i ? "text-link" : "primary", href: `/v/${id}` }, `Volver a ${name}`),
    ),
  );
  start.className = "secondary";
  start.textContent = "Armar otro";
}
