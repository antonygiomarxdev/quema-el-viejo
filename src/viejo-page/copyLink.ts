import { el } from "../el";

/** A button that copies a text. If the phone won't allow it, shows the text to copy by hand. */
export function copyButton(label: string, text: () => string, kind = "secondary") {
  const button = el("button", { type: "button", class: kind }, label);
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(text());
      button.textContent = "Copiado";
      setTimeout(() => {
        button.textContent = label;
      }, 2000);
    } catch {
      const field = el("input", { readonly: true, value: text(), "aria-label": label });
      button.replaceWith(field);
      field.select();
    }
  });
  return button;
}
