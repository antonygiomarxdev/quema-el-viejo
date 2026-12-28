import { CLOTH_COLORS, CLOTH_NAMES, DYES, PIECES, POWDER } from "../../design/doll.js";
import viejo from "../../fixtures/family-viejo.json";
import { type Contribution, WEARABLE_PARTS } from "../contract";
import { createScene, mountDoll } from "../landing/scene";
import { toDoll } from "../viejo";

const slot = document.querySelector<HTMLElement>("#doll");
const gallery = document.querySelector<HTMLElement>("#gallery");
const colors = document.querySelector<HTMLElement>("#colors");

if (slot && gallery && colors) {
  let color = "jade";
  for (const name of CLOTH_COLORS) {
    const option = document.createElement("input");
    option.type = "radio";
    option.name = "color";
    option.checked = name === color;
    option.style.background = (DYES as Record<string, string>)[name] ?? name;
    option.setAttribute("aria-label", (CLOTH_NAMES as Record<string, string>)[name] ?? name);
    option.addEventListener("change", () => {
      color = name;
    });
    colors.append(option);
  }
  const doll = toDoll(viejo.contributions as Contribution[]);
  const scene = await mountDoll(slot, doll);
  const studio = createScene(document.createElement("canvas"), { photo: 1 });

  const addGroup = (title: string, entries: { label: string; photo: string | null; onPick: () => void }[]) => {
    const heading = document.createElement("h2");
    heading.textContent = title;
    const list = document.createElement("ul");
    for (const { label, photo, onPick } of entries) {
      const button = document.createElement("button");
      button.type = "button";
      if (photo) {
        const image = new Image(160, 160);
        image.src = photo;
        image.alt = "";
        button.append(image);
      }
      button.append(label);
      button.addEventListener("click", () => {
        onPick();
        scene.setDoll(doll);
      });
      const item = document.createElement("li");
      item.append(button);
      list.append(item);
    }
    gallery.append(heading, list);
  };

  for (const part of WEARABLE_PARTS) {
    addGroup(
      PIECES[part].title,
      Object.entries(PIECES[part].op).map(([piece, [label]]) => ({
        label: String(label),
        photo: piece === "none" ? null : studio.photo(part, piece, "jade", 160),
        onPick: () => {
          if (part === "props") {
            doll.props = doll.props.includes(piece) ? doll.props.filter((p) => p !== piece) : [...doll.props, piece];
          } else {
            doll[part] = piece;
          }
          if (part === "hat" || part === "shirt" || part === "pants") doll[`${part}Color`] = color;
        },
      })),
    );
  }
  addGroup(
    "Pólvora",
    Object.entries(POWDER).map(([type, { name }]) => ({
      label: name,
      photo: studio.photo("gunpowder", type, undefined, 160),
      onPick: () => {
        doll.gifts = [...doll.gifts, { type }];
      },
    })),
  );
  studio.r.dispose();
  studio.r.forceContextLoss();
}
