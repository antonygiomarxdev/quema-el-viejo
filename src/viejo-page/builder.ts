import { CLOTH_COLORS, CLOTH_NAMES, DYES, playSound, wakeSound } from "../../design/doll.js";
import { COLORED_PARTS, type Contribution, LIMITS, type Part, REPEATABLE_PARTS } from "../contract";
import { el } from "../el";
import { BARE_DOLL, toDoll } from "../viejo";
import { addPiece, type Draft, Refused } from "./api";
import { type App, buildLink, type View } from "./app";
import { copyButton } from "./copyLink";
import { loadAuthor, saveAuthor } from "./keys";
import { labelOf, optionsOf, partTitle } from "./names";
import { showPhoto } from "./photos";

const TABS: Part[] = ["hat", "gunpowder", "sign", "hair", "shirt", "pants", "shoes", "face", "props"];

/** Shorter names, so every part fits on the screen without sliding. */
const tabTitle = (part: Part) => (part === "hair" ? "Barba" : partTitle(part));

/** How close the camera gets while picking each part. */
const HEAD = { tall: 3.4, wide: 3.1, y: 2.3 };
const BODY = { tall: 4.9, wide: 4.6, y: 1.5 };
const FRAMES: Partial<Record<Part, typeof HEAD>> = {
  hat: HEAD,
  hair: HEAD,
  face: HEAD,
  sign: { tall: 4.1, wide: 3.7, y: 1.75 },
};

/** The build screen: pick a piece, see it on, and once added everyone gets it. */
export function mountBuilder(root: HTMLElement, app: App): View {
  let author = loadAuthor();
  let tab: Part = TABS[0] as Part;
  /** What is being tried on. Nobody else sees it until it is added. */
  let draft: Omit<Draft, "author"> | null = null;
  let sending = false;
  let added = 0;
  /** Whether this phone already left a wish in this visit. */
  let wished = false;
  let wish = "";
  /** Says that it isn't on him yet, next to the button that puts it on. */
  const trying = el("p", { class: "hint", role: "status" });
  const action = el("button", { class: "primary" });

  const placed = (part: Part, piece?: string) =>
    app.viejo.contributions.find((c) => c.part === part && (piece === undefined || c.piece === piece));
  const isTaken = (part: Part) => !REPEATABLE_PARTS.includes(part) && placed(part) !== undefined;
  /** Gunpowder is not worn, so it never looks as if it were already on. */
  const isTrying = () => Boolean(draft && draft.part !== "gunpowder" && (draft.part !== "sign" || draft.text?.trim()));

  const dress = (bounce = true) => {
    const preview = draft && draft.part !== "gunpowder" ? [draft] : [];
    app.scene?.setDoll(toDoll([...app.worn(), ...preview]), bounce);
  };

  /* ---------- What stays in place ---------- */
  const tabs = el("div", { class: "tabs", role: "tablist", "aria-label": "Partes del viejo" });
  const panel = el("form", { class: "panel", role: "tabpanel", id: "panel", novalidate: true });
  const status = el("p", { class: "hint", role: "status" });
  const guide = el("p", { class: "guide" });
  const paintGuide = () => {
    const isOwner = Boolean(app.keys.owner);
    // Gunpowder has its own hint, and with both the button would leave the screen
    guide.hidden = added > 0 || tab === "gunpowder" || (isOwner && app.viejo.contributions.length > 0);
    guide.textContent = isOwner
      ? "Este es tu viejo. Ponele algo y después invitá a tu gente."
      : "Te invitaron a armar este viejo. Escogé algo y ponéselo.";
  };
  root.replaceChildren(
    guide,
    tabs,
    panel,
    status,
    copyButton("Invitar a mi gente", () => buildLink(app)),
  );

  /* ---------- Form fields ---------- */
  const field = (label: string, name: string, max: number, value: string, placeholder: string) => {
    const input = el("input", { name, maxlength: max, value, placeholder, autocomplete: "off" });
    return { label: el("label", {}, label, input), input };
  };

  /** Asked once. After that it only says who is signing, in case the phone changes hands. */
  const nameField = () => {
    const ask = () => field("Tu nombre", "author", LIMITS.author, author, "Tía Nubia");
    if (!author) return ask().label;
    const change = el("button", { type: "button", class: "text-link" }, "Cambiar");
    const signed = el("p", { class: "signed" }, el("span", {}, "Lo pone ", el("b", {}, author)), change);
    change.addEventListener("click", () => {
      const { label, input } = ask();
      signed.replaceWith(label);
      input.select();
    });
    return signed;
  };

  const wishField = () => {
    const ask = "Tu deseo para el año nuevo, si querés";
    const { label, input } = field(ask, "message", LIMITS.message, wish, "Salud y trabajo para todos");
    // Kept while they look at other parts, or if someone else takes the one they were picking
    input.addEventListener("input", () => {
      wish = input.value;
    });
    label.append(el("small", {}, "Se vuelve un farolito y se abre a las doce."));
    return label;
  };

  const optionList = () => {
    const group = el("div", { class: "options", role: "radiogroup", "aria-label": partTitle(tab) });
    for (const { piece, label } of optionsOf(tab)) {
      const owner = tab === "props" ? placed("props", piece) : undefined;
      const input = el("input", {
        type: "radio",
        name: "piece",
        value: piece,
        checked: draft?.piece === piece,
        disabled: Boolean(owner),
      });
      // A tap on the one already picked shows it again
      input.addEventListener("click", () => choose(piece));
      const photo = el("img", { alt: "" });
      showPhoto(photo, tab, piece, app.scene);
      group.append(el("label", {}, input, photo, el("span", {}, label, owner && el("small", {}, owner.author))));
    }
    return group;
  };

  const colorList = (selected: string) => {
    const group = el("div", { class: "dots", role: "radiogroup", "aria-label": "Color" });
    for (const color of CLOTH_COLORS as (keyof typeof DYES)[]) {
      const input = el("input", {
        type: "radio",
        name: "color",
        value: color,
        checked: color === selected,
        "aria-label": CLOTH_NAMES[color],
      });
      input.style.setProperty("--dye", DYES[color]);
      input.addEventListener("change", () => {
        if (!draft) return;
        draft = { ...draft, color };
        dress(false);
      });
      group.append(input);
    }
    return group;
  };

  const firstColor = () => (tab === "hat" || tab === "shirt" || tab === "pants" ? BARE_DOLL[`${tab}Color`] : undefined);

  const choose = (piece: string) => {
    const color = draft?.color ?? firstColor();
    draft = { part: tab, piece, ...(color && { color }) };
    if (tab === "gunpowder") app.scene?.show(piece, playSound);
    else {
      playSound("plop");
      dress();
    }
    paintAction();
  };

  /** He opens with only what he really has on: a sample would look as if someone had already put it on him. */
  const startDraft = () => {
    draft = null;
    if (tab === "sign" && !isTaken(tab)) draft = { part: "sign", piece: "sign", text: "" };
    if (tab === "gunpowder") draft = { part: tab, piece: optionsOf(tab)[0]?.piece ?? "" };
  };

  /* ---------- Painting ---------- */
  const paintTabs = () => {
    tabs.replaceChildren(
      ...TABS.map((part) => {
        const button = el(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": String(part === tab),
            "aria-controls": "panel",
            tabindex: part === tab ? 0 : -1,
          },
          tabTitle(part),
          isTaken(part) && el("span", { class: "done", role: "img", "aria-label": "ya está puesto" }, "✓"),
        );
        button.addEventListener("click", () => {
          const left = isTrying() && part !== tab;
          open(part, true);
          if (left) status.textContent = "Lo que le probaste no quedó puesto.";
          // The first one goes off by itself, so it is clear that there is something to see
          if (draft && part === "gunpowder") app.scene?.show(draft.piece, playSound);
        });
        return button;
      }),
    );
  };

  const paintAction = () => {
    const name = { gunpowder: "Meterle pólvora", sign: "Colgárselo" }[tab as string] ?? "Ponérselo";
    action.textContent = name;
    action.disabled = tab !== "gunpowder" && !isTrying();
    panel.classList.toggle("trying", isTrying());
    trying.hidden = tab === "gunpowder";
    trying.textContent = isTrying()
      ? `Así le queda. Tocá ${name} para dejárselo.`
      : tab === "sign"
        ? "Escribí algo para ver cómo le queda."
        : "Tocá algo para ver cómo le queda.";
  };

  /** Nothing else fits on this part. */
  const isFull = () =>
    isTaken(tab) || (tab === "props" && optionsOf("props").every(({ piece }) => placed("props", piece)));
  let wasFull = false;

  const paintPanel = () => {
    panel.setAttribute("aria-label", partTitle(tab));
    const first = placed(tab);
    wasFull = isFull();
    if (wasFull) {
      panel.classList.remove("trying");
      const text =
        isTaken(tab) && first ? `${first.author} ya se encargó: ${labelOf(first)}.` : "Ya lleva todos los que hay.";
      panel.replaceChildren(el("p", { class: "taken" }, text));
      return;
    }
    const parts: HTMLElement[] = [];
    if (tab === "sign") {
      const { label, input } = field("¿Qué dice el cartel?", "text", LIMITS.sign, "", "Me voy debiendo");
      let wait: ReturnType<typeof setTimeout>;
      input.addEventListener("input", () => {
        if (draft) draft = { ...draft, text: input.value };
        paintAction();
        clearTimeout(wait);
        wait = setTimeout(() => dress(false), 250);
      });
      parts.push(label);
    } else {
      parts.push(optionList());
      if (COLORED_PARTS.includes(tab)) parts.push(colorList(firstColor() ?? ""));
    }
    if (tab === "gunpowder") parts.unshift(el("p", { class: "hint" }, "Tocá una para ver cómo revienta."));
    // One wish per person is what matters: after leaving it, only gunpowder goes on asking
    if (!wished || tab === "gunpowder") parts.push(wishField());
    parts.push(nameField(), el("div", { class: "action" }, trying, action));
    paintAction();
    panel.replaceChildren(...parts);
  };

  const open = (part: Part, focus = false) => {
    tab = part;
    status.textContent = "";
    startDraft();
    if (app.scene) app.scene.frame = FRAMES[tab] ?? BODY;
    dress(false);
    paintGuide();
    paintTabs();
    paintPanel();
    if (focus) tabs.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  };

  // Arrow keys move between parts, as in any tab list
  tabs.addEventListener("keydown", ({ key }) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[key];
    if (step) open(TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length] as Part, true);
  });

  /* ---------- Adding the piece ---------- */
  /** Next to the button that was just touched: what goes below it can be out of sight. */
  const complain = (text: string) => {
    (trying.hidden ? status : trying).textContent = text;
  };
  const put = async () => {
    if (!draft || sending || action.disabled) return;
    const data = new FormData(panel);
    if (data.has("author")) author = String(data.get("author")).trim();
    if (!author) {
      complain("Poné tu nombre, para que sepan quién fue.");
      panel.querySelector<HTMLInputElement>("[name=author]")?.focus();
      return;
    }
    saveAuthor(author);
    const sent: Draft = { ...draft, author };
    const message = String(data.get("message") ?? "").trim();
    if (message) sent.message = message;

    sending = true;
    action.disabled = true;
    try {
      const field = panel.querySelector<HTMLElement>("[name=message]")?.getBoundingClientRect();
      const { n } = await addPiece(app.viejo.id, app.keys.build ?? "", sent);
      if (message && field) app.write?.(message, author, field);
      // The message stays sealed on this phone too
      const mine: Contribution = { ...sent, n, ...(message && { message: null }) };
      wished ||= Boolean(message);
      wish = "";
      const next = TABS.find((part) => part !== mine.part && !REPEATABLE_PARTS.includes(part) && !isTaken(part));
      draft = null;
      added++;
      app.update({ ...app.viejo, contributions: [...app.viejo.contributions, mine] }, mine);
      open(REPEATABLE_PARTS.includes(mine.part) ? mine.part : (next ?? "gunpowder"));
      if (added === 1)
        status.textContent = app.keys.owner ? "Ahora invitá a tu gente, aquí abajo." : "Podés ponerle más, si querés.";
    } catch (error) {
      action.disabled = false;
      complain(error instanceof Refused ? error.message : "Algo falló. Probá otra vez.");
    } finally {
      sending = false;
      app.refresh();
    }
  };
  panel.addEventListener("submit", (event) => {
    event.preventDefault();
    put();
  });
  root.addEventListener("pointerdown", wakeSound, { once: true });

  let started = false;
  return {
    paint(landed = false) {
      if (!started) {
        started = true;
        open(TABS.find((part) => !isTaken(part)) ?? "gunpowder");
        return;
      }
      // If someone else got there first, say so. Otherwise leave alone whatever the person is typing
      const lost = isTrying() && (isTaken(tab) || (tab === "props" && placed("props", draft?.piece)));
      if (lost || wasFull !== isFull()) {
        open(tab);
        if (lost) status.textContent = "Alguien se te adelantó, así que lo tuyo no quedó puesto.";
      } else {
        dress(landed);
        paintGuide();
        paintTabs();
      }
    },
  };
}
