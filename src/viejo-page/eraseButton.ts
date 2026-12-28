import { el } from "../el";
import { deleteViejo } from "./api";
import { forgetKeys } from "./keys";

/** Deletes a viejo for everyone. It asks for a second tap, because there is no way back. */
export function eraseButton(id: string, owner: string, onError: (error: unknown) => void) {
  const button = el("button", { type: "button", class: "secondary" }, "Borrar el viejo");
  let sure = false;
  button.addEventListener("click", async () => {
    if (!sure) {
      sure = true;
      button.textContent = "Tocá otra vez para borrarlo";
      return;
    }
    try {
      await deleteViejo(id, owner);
      forgetKeys(id);
      location.assign("/");
    } catch (error) {
      onError(error);
    }
  });
  return button;
}
