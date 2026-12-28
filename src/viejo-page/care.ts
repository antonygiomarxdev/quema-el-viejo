import places from "../../fixtures/map.json";
import { el } from "../el";
import { deleteViejo, getPlace, Refused, renewBuildLink, setPlace } from "./api";
import { type App, privateLink, type View, viewLink } from "./app";
import { copyButton } from "./copyLink";
import { buildKeyIn, forgetKeys, ownerCodeIn } from "./keys";

/** What only the owner can do: join the map, replace the build link and delete the viejo. */
export function mountCare(root: HTMLElement, app: App): View & { enter(text: string): void } {
  const { id } = app.viejo;
  const status = el("p", { class: "hint", role: "status" });
  const explain = (error: unknown) => {
    status.textContent = error instanceof Refused ? error.message : "Algo falló. Probá otra vez.";
  };
  /** Runs something that needs the owner code, and says so if it failed. */
  const attempt = async (action: () => Promise<string | undefined>) => {
    status.textContent = "";
    try {
      status.textContent = (await action()) ?? "";
      return true;
    } catch (error) {
      explain(error);
      return false;
    }
  };

  /** Gets in with a private link, or with a bare code. Only one that opens this viejo replaces the saved one. */
  const enter = (text: string) =>
    attempt(async () => {
      const owner = ownerCodeIn(text);
      if (!owner) return "Con eso no se puede cuidar este viejo. Fijate que esté completo.";
      await getPlace(id, owner);
      const build = app.keys.build ?? buildKeyIn(text);
      app.setKeys({ ...app.keys, ...(build && { build }), owner });
      return undefined;
    });

  /** For whoever created it on another phone, or saved a bare code when the page still showed one. */
  const wayIn = () => {
    const saved = el("input", { id: "saved", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
    const form = el(
      "form",
      {},
      el("label", { for: "saved" }, "Si guardaste algo para cuidarlo, pegalo aquí"),
      saved,
      el("button", { class: "secondary" }, "Entrar"),
    );
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      enter(saved.value);
    });
    return el(
      "details",
      {},
      el("summary", {}, "¿Lo creaste en otro teléfono?"),
      el("p", { class: "hint" }, "En ese teléfono, buscá Más opciones y tocá Abrirlo en otro teléfono."),
      form,
      status,
    );
  };

  const mapChoice = (owner: string) => {
    // Disabled until its state is known and while saving, so one tap can't overtake another
    const onMap = el("input", { type: "checkbox", id: "on-map", disabled: true });
    const place = el(
      "select",
      { "aria-label": "Tu departamento", hidden: true, disabled: true },
      el("option", { value: "" }, "Escogé tu departamento"),
      ...places.map(({ id: value, name }) => el("option", { value }, name)),
    );
    let saved: number | null = null;
    const show = (placeId: number | null) => {
      saved = placeId;
      onMap.checked = placeId !== null;
      place.hidden = placeId === null;
      place.value = String(placeId ?? "");
      onMap.disabled = place.disabled = false;
    };
    const save = async (placeId: number | null) => {
      onMap.disabled = place.disabled = true;
      const done = await attempt(async () => {
        await setPlace(id, owner, placeId);
        return placeId === null ? "No sale en el mapa." : "Listo, su pólvora ya cuenta en el mapa.";
      });
      show(done ? placeId : saved);
    };
    onMap.addEventListener("change", () => {
      if (onMap.checked) place.hidden = false;
      else save(null);
    });
    place.addEventListener("change", () => place.value && save(Number(place.value)));
    // On its own, so it can't wipe what another action is saying
    getPlace(id, owner)
      .then(({ placeId }) => show(placeId))
      .catch(explain);
    return [
      el(
        "label",
        { class: "switch", for: "on-map" },
        onMap,
        el(
          "span",
          {},
          "Que salga en el mapa de Nicaragua",
          el("small", {}, "Solo el departamento, sin nombres ni textos"),
        ),
      ),
      place,
    ];
  };

  const tools = (owner: string) => {
    const renew = el("button", { type: "button", class: "secondary" }, "Hacer un link nuevo para invitar");
    renew.addEventListener("click", () =>
      attempt(async () => {
        const { buildUrl } = await renewBuildLink(id, owner);
        const build = buildUrl.split("#build=")[1] ?? "";
        history.replaceState(null, "", `#build=${build}`);
        app.setKeys({ ...app.keys, build });
        return "Listo. El link de antes ya no sirve. Tocá Invitar a mi gente para mandar el nuevo.";
      }),
    );

    const erase = el("button", { type: "button", class: "secondary" }, "Borrar el viejo");
    let sure = false;
    erase.addEventListener("click", () => {
      if (!sure) {
        sure = true;
        erase.textContent = "Tocá otra vez para borrarlo";
        return;
      }
      attempt(async () => {
        await deleteViejo(id, owner);
        forgetKeys(id);
        location.assign("/");
        return undefined;
      });
    });

    /** Each option says what it is for before the button, so nobody has to press it to find out. */
    const option = (why: string, action: HTMLElement) =>
      el("div", { class: "option" }, el("p", { class: "hint" }, why), action);

    return [
      el("h2", {}, "Cuidar tu viejo"),
      ...mapChoice(owner),
      el(
        "details",
        {},
        el("summary", {}, "Más opciones"),
        option(
          "Para quien solo lo va a mirar, sin ponerle nada.",
          copyButton("Copiar el link para verlo", () => viewLink(app)),
        ),
        option(
          "Este link es solo para vos. No lo mandés al grupo: quien lo abra puede quitar piezas y borrar el viejo.",
          copyButton(
            "Abrirlo en otro teléfono",
            () => privateLink(app),
            "Ya está copiado. Mandátelo a vos y abrilo en el otro teléfono.",
          ),
        ),
        option("Si el link de invitar le llegó a quien no debía. El de antes deja de servir.", renew),
        option("Se borra para todos y no se puede recuperar.", erase),
      ),
      status,
    ];
  };

  let painted: string | undefined;
  return {
    /** For the code that came in the address: if it fails, the form has to be in sight to say why. */
    async enter(text) {
      if ((await enter(text)) || app.keys.owner) return;
      const way = root.querySelector("details");
      if (way) way.open = true;
    },
    paint() {
      const owner = app.keys.owner ?? "";
      if (owner === painted) return;
      painted = owner;
      root.replaceChildren(...(owner ? tools(owner) : [wayIn()]));
    },
  };
}
