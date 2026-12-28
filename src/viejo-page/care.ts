import places from "../../fixtures/map.json";
import { el } from "../el";
import { deleteViejo, getPlace, Refused, renewBuildLink, setPlace } from "./api";
import type { App, View } from "./app";
import { copyButton } from "./copyLink";

/** What only the owner can do: join the map, replace the build link and delete the viejo. */
export function mountCare(root: HTMLElement, app: App): View {
  const { id } = app.viejo;
  const status = el("p", { class: "hint", role: "status" });
  /** Runs something that needs the owner code, and says so if it failed. */
  const attempt = async (action: () => Promise<string | undefined>) => {
    status.textContent = "";
    try {
      status.textContent = (await action()) ?? "";
      return true;
    } catch (error) {
      status.textContent = error instanceof Refused ? error.message : "Algo falló. Probá otra vez.";
      return false;
    }
  };

  const askCode = () => {
    const code = el("input", { id: "code", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
    const form = el(
      "form",
      {},
      el("label", { for: "code" }, "Tu código privado"),
      code,
      el("button", { class: "secondary" }, "Entrar"),
    );
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      attempt(async () => {
        const owner = code.value.trim();
        await getPlace(id, owner);
        app.setKeys({ ...app.keys, owner });
        return undefined;
      });
    });
    return el("details", {}, el("summary", {}, "¿Lo creaste vos?"), form, status);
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
    attempt(async () => {
      show((await getPlace(id, owner)).placeId);
      return undefined;
    });
    return [
      el(
        "label",
        { class: "switch", for: "on-map" },
        onMap,
        el("span", {}, "Que salga en el mapa", el("small", {}, "Solo el departamento, sin nombres ni textos")),
      ),
      place,
    ];
  };

  const tools = (owner: string) => {
    const renew = el("button", { type: "button", class: "secondary" }, "Cambiar el link de armar");
    renew.addEventListener("click", () =>
      attempt(async () => {
        const { buildUrl } = await renewBuildLink(id, owner);
        const build = buildUrl.split("#build=")[1] ?? "";
        history.replaceState(null, "", `#build=${build}`);
        app.setKeys({ ...app.keys, build });
        return "Listo. El link anterior ya no sirve: pasá el nuevo a quien vos querás.";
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
        location.assign("/");
        return undefined;
      });
    });

    return [
      el("h2", {}, "Cuidar tu viejo"),
      el("p", { class: "hint" }, "Guardá este código. Con él lo cuidás desde otro teléfono, y nadie más debe tenerlo."),
      el("code", {}, owner),
      copyButton("Copiar el código", () => owner),
      ...mapChoice(owner),
      renew,
      erase,
      status,
    ];
  };

  let painted: string | undefined;
  return {
    paint() {
      const owner = app.keys.owner ?? "";
      if (owner === painted) return;
      painted = owner;
      root.replaceChildren(...(owner ? tools(owner) : [askCode()]));
    },
  };
}
