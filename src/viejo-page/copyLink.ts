import { el } from "../el";

const HOW_TO_PASTE = "Ya está copiado. Abrí el chat de tu gente, dejá el dedo puesto donde se escribe y tocá Pegar.";

/** A button that copies a whole link, never a bare key, and then says what to do with it. */
export function copyButton(label: string, link: () => string, next = HOW_TO_PASTE) {
  const button = el("button", { type: "button", class: "secondary" }, label);
  const status = el("p", { class: "hint", role: "status" });
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(link());
      status.textContent = next;
    } catch {
      // The phone won't allow it: leave the link in sight, to copy by hand
      const field = el("input", { readonly: true, value: link(), "aria-label": label });
      button.replaceWith(field);
      field.select();
      status.textContent = "Dejá el dedo puesto sobre el link y tocá Copiar.";
    }
  });
  return el("div", { class: "copy" }, button, status);
}
