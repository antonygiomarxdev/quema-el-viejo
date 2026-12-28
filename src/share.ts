export interface ShareOptions {
  title: string;
  text: string;
  url: string;
}

export type ShareResult = "shared" | "copied" | "cancelled" | "manual";

const TOAST_ID = "qev-share-toast";
const MANUAL_ID = "qev-share-manual";

/** Detecta si el usuario cerró el menú nativo de compartir sin elegir una app. */
function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" && error !== null && "name" in error && (error as { name: unknown }).name === "AbortError"
  );
}

/** Muestra un aviso temporal centrado en la parte inferior de la pantalla. */
function showCopiedToast(message: string): void {
  if (typeof document === "undefined") return;

  document.getElementById(TOAST_ID)?.remove();

  const toast = document.createElement("div");
  toast.id = TOAST_ID;
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  toast.textContent = message;
  toast.style.cssText = [
    "position: fixed",
    "left: 50%",
    "bottom: 1.25rem",
    "transform: translateX(-50%)",
    "z-index: 9999",
    "padding: 0.6rem 1.1rem",
    "border-radius: 999px",
    "background: #1a1a1a",
    "color: #ffffff",
    "font-family: inherit",
    "font-size: 0.95rem",
    "box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25)",
  ].join(";");

  document.body.append(toast);
  window.setTimeout(() => toast.remove(), 2500);
}

/** Muestra el enlace seleccionado para copiarlo manualmente si el portapapeles falla. */
function showManualFallback(url: string): void {
  if (typeof document === "undefined") return;

  document.getElementById(MANUAL_ID)?.remove();

  const box = document.createElement("div");
  box.id = MANUAL_ID;
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Copiar link manualmente");
  box.style.cssText = [
    "position: fixed",
    "left: 50%",
    "bottom: 1.25rem",
    "transform: translateX(-50%)",
    "z-index: 9999",
    "width: min(92vw, 28rem)",
    "padding: 0.85rem",
    "border-radius: 0.75rem",
    "background: #1a1a1a",
    "color: #ffffff",
    "font-family: inherit",
    "font-size: 0.9rem",
    "box-shadow: 0 6px 24px rgba(0, 0, 0, 0.3)",
    "display: grid",
    "gap: 0.5rem",
  ].join(";");

  const header = document.createElement("div");
  header.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:0.5rem;";

  const text = document.createElement("span");
  text.textContent = "Copiá este link:";

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.textContent = "Cerrar";
  closeBtn.style.cssText = [
    "background: transparent",
    "border: 1px solid rgba(255,255,255,0.35)",
    "color: #ffffff",
    "border-radius: 0.4rem",
    "padding: 0.2rem 0.55rem",
    "cursor: pointer",
    "font: inherit",
  ].join(";");
  closeBtn.addEventListener("click", () => box.remove());

  const input = document.createElement("input");
  input.type = "text";
  input.readOnly = true;
  input.value = url;
  input.style.cssText = [
    "width: 100%",
    "box-sizing: border-box",
    "padding: 0.45rem 0.6rem",
    "border-radius: 0.4rem",
    "border: 1px solid rgba(255,255,255,0.25)",
    "background: #2b2b2b",
    "color: #ffffff",
    "font: inherit",
  ].join(";");
  input.addEventListener("focus", () => input.select());

  header.append(text, closeBtn);
  box.append(header, input);
  document.body.append(box);
  input.focus();
  input.select();
}

/**
 * Abre el menú nativo de compartir cuando existe (móviles y navegadores compatibles).
 * Si no está disponible, copia el enlace y avisa "Link copiado".
 * Si cancelar el menú dispara AbortError, termina en silencio sin mostrar error.
 * Si copiar falla, deja el enlace visible para copiarlo a mano.
 */
export async function share({ title, text, url }: ShareOptions): Promise<ShareResult> {
  const data: ShareOptions = { title, text, url };

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    (typeof navigator.canShare !== "function" || navigator.canShare(data))
  ) {
    try {
      await navigator.share(data);
      return "shared";
    } catch (error) {
      if (isAbortError(error)) {
        return "cancelled";
      }
    }
  }

  if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(url);
      showCopiedToast("Link copiado");
      return "copied";
    } catch {
      // Si falla el portapapeles, pasamos al respaldo manual.
    }
  }

  showManualFallback(url);
  return "manual";
}
