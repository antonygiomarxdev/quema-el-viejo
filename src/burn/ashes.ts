import type { Viejo } from "../contract";
import { el } from "../el";
import { ashesOf, yearOf } from "./captions";

/** Joins names the way they are said: "Juan, María y Pedro". */
const together = new Intl.ListFormat("es", { type: "conjunction" });

/** What stays after the burn: the wishes, who built him, and the way to see it again. */
export function drawAshes(viejo: Viejo, again: () => void): HTMLElement[] {
  const { messages, isSealed, authors } = ashesOf(viejo.contributions);
  const replay = el("button", { type: "button", class: "primary" }, "Verla otra vez");
  replay.addEventListener("click", again);
  const parts: (HTMLElement | false)[] = [
    el("h2", {}, `Feliz ${yearOf(viejo)}`),
    el(
      "p",
      {},
      `${viejo.name} se quemó a las 12:00${messages.length ? ". Estos son los deseos que dejó su gente:" : "."}`,
    ),
    messages.length > 0 &&
      el(
        "ul",
        { class: "messages" },
        ...messages.map(({ message, author }) => el("li", {}, message, el("small", {}, author))),
      ),
    isSealed && el("p", { class: "hint" }, "Los deseos se abren apenas haya señal."),
    authors.length > 0 && el("p", { class: "hint" }, `Lo armaron ${together.format(authors)}.`),
    replay,
    el("a", { class: "text-link", href: "/#map-section" }, "Ver el mapa"),
  ];
  return parts.filter((part) => part !== false);
}
