import type { Decision, Moderation, ReportedViejo, ReportReason } from "../contract";
import { el } from "../el";
import { REASONS } from "../reasons";
import { createKey, hashKey } from "../server/keys";
import { call, Refused } from "../viejo-page/api";
import { copyButton } from "../viejo-page/copyLink";

/** The key of this phone. It is made here, it is never shown, and the server only knows its SHA-256. */
function phoneKey(): string {
  let key = localStorage.getItem("moderator");
  if (!key) {
    key = createKey();
    localStorage.setItem("moderator", key);
  }
  return key;
}

const root = document.querySelector<HTMLElement>("#moderation");
if (root) {
  try {
    await mountModeration(root, phoneKey());
  } catch {
    root.replaceChildren(
      el("p", {}, "Este navegador no deja guardar el permiso. Abrí esta página fuera del modo privado."),
    );
  }
}

async function mountModeration(root: HTMLElement, key: string) {
  const code = await hashKey(key);
  const status = el("p", { class: "hint", role: "status" });
  const explain = (error: unknown) => {
    status.textContent = error instanceof Refused ? error.message : "Algo falló. Probá otra vez.";
  };

  /** Runs what a button does, and keeps it from being pressed twice. */
  const press = (button: HTMLButtonElement, action: () => Promise<void>) =>
    button.addEventListener("click", async () => {
      button.disabled = true;
      status.textContent = "";
      await action().catch(explain);
      button.disabled = false;
    });

  let isAsking = false;
  /** The code is not a secret: it only says which phone to trust, and opens nothing without the key kept in it. */
  const askForPermission = () => {
    const copy = copyButton(
      "Copiar el código de este teléfono",
      () => code,
      "Ya está copiado. Mandáselo a quien publica la página. No es una clave: solo sirve junto con este teléfono.",
    );
    copy.firstElementChild?.setAttribute("class", "primary");
    const retry = el("button", { type: "button", class: "secondary" }, "Ya me dieron permiso");
    press(retry, async () => {
      await load();
      // Still here, so there was no permission
      if (retry.isConnected) status.textContent = "Todavía no. Fijate que ya hayan anotado el código.";
    });
    root.replaceChildren(
      el("p", {}, "Aquí se ocultan los viejos que alguien reportó. Este teléfono todavía no tiene permiso."),
      copy,
      retry,
      status,
    );
  };

  /** Who hid or kept each one, so with several moderators nothing happens in secret. */
  const log = el("ul", { class: "why log" });
  const logTitle = el("h2", {}, "Quién decidió");
  const when = new Intl.DateTimeFormat("es-NI", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Managua",
  });
  const logged = ({ viejo, hidden, moderator, at }: Decision) =>
    el("li", {}, el("b", {}, viejo), ` ${hidden ? "Oculto" : "A la vista"} por ${moderator}, ${when.format(at)}`);

  const card = (viejo: ReportedViejo) => {
    const item = el("li", {});
    const decide = async (hidden: boolean) => {
      log.prepend(logged(await call<Decision>("PUT", `/moderation/${viejo.id}`, key, { hidden })));
      logTitle.hidden = false;
      viejo.hidden = hidden;
      if (!hidden) viejo.reasons = {};
      paint();
      item.querySelector("button")?.focus();
    };
    const choice = (label: string, hidden: boolean, look = "secondary") => {
      const button = el("button", { type: "button", class: look }, label);
      press(button, () => decide(hidden));
      return button;
    };
    const paint = () => {
      const reasons = Object.entries(viejo.reasons) as [ReportReason, number][];
      const wrote: [string, string | null][] = [
        ["Frase", viejo.phrase],
        ["Cartel", viejo.sign],
        ["Lo armaron", viejo.authors.join(", ")],
        ["Deseos", viejo.wishes.join(" · ")],
      ];
      const state = viejo.hidden ? "Oculto: nadie lo ve." : reasons.length ? "" : "Se queda a la vista.";
      item.replaceChildren(
        el("h3", {}, viejo.name),
        el(
          "ul",
          { class: "why" },
          ...reasons.map(([reason, times]) =>
            el("li", {}, `${REASONS[reason]}${times > 1 ? ` (${times} veces)` : ""}`),
          ),
        ),
        el("dl", {}, ...wrote.flatMap(([label, text]) => (text ? [el("dt", {}, label), el("dd", {}, text)] : []))),
        el("p", { class: "hint", role: "status" }, state),
        el(
          "div",
          { class: "choices" },
          viejo.hidden ? choice("Volver a mostrarlo", false) : choice("Ocultar", true, "primary"),
          !viejo.hidden && reasons.length > 0 && choice("Está bien", false),
          !viejo.hidden && el("a", { class: "text-link", href: `/v/${viejo.id}` }, "Ver el viejo"),
        ),
      );
    };
    paint();
    return item;
  };

  const group = (title: string, viejos: ReportedViejo[]) =>
    viejos.length ? [el("h2", {}, title), el("ul", { class: "reported" }, ...viejos.map(card))] : [];

  async function load() {
    try {
      const { viejos, decisions } = await call<Moderation>("GET", "/moderation", key);
      log.replaceChildren(...decisions.map(logged));
      logTitle.hidden = !decisions.length;
      const again = el("button", { type: "button", class: "secondary" }, "Buscar reportes nuevos");
      press(again, load);
      status.textContent = "";
      isAsking = false;
      const pending = viejos.filter(({ hidden }) => !hidden);
      root.replaceChildren(
        ...(pending.length ? group("Por revisar", pending) : [el("p", {}, "No hay reportes por revisar.")]),
        again,
        status,
        ...group(
          "Ocultos",
          viejos.filter(({ hidden }) => hidden),
        ),
        logTitle,
        log,
      );
    } catch (error) {
      if (!(error instanceof Refused && error.status === 403)) throw error;
      status.textContent = "";
      if (!isAsking) askForPermission();
      isAsking = true;
    }
  }

  root.replaceChildren(status);
  status.textContent = "Buscando los reportes…";
  await load().catch((error) => {
    const again = el("button", { type: "button", class: "secondary" }, "Probar otra vez");
    press(again, load);
    root.append(again);
    explain(error);
  });
}
