import { CLOTH_COLORS, DYES, PIECES, ThumbStudio } from "../../design/doll.js";
import viejo from "../../fixtures/family-viejo.json";
import { type Contribution, WEARABLE_PARTS } from "../contract";
import { mountDoll } from "../landing/scene";
import { toDoll } from "../viejo";

const slot = document.querySelector<HTMLElement>("#doll");
const gallery = document.querySelector<HTMLElement>("#gallery");
const colors = document.querySelector<HTMLElement>("#colors");

if (slot && gallery && colors) {
  let color = "teal";
  for (const name of CLOTH_COLORS) {
    const option = document.createElement("input");
    option.type = "radio";
    option.name = "color";
    option.checked = name === color;
    option.style.background = (DYES as Record<string, string>)[name] ?? name;
    option.setAttribute("aria-label", name);
    option.addEventListener("change", () => {
      color = name;
    });
    colors.append(option);
  }
  const doll = toDoll(viejo.contributions as Contribution[]);
  const scene = mountDoll(slot, doll);
  const studio = new ThumbStudio(160);

  for (const part of WEARABLE_PARTS) {
    const heading = document.createElement("h2");
    heading.textContent = PIECES[part].title;
    const list = document.createElement("ul");
    for (const [piece, [label]] of Object.entries(PIECES[part].op)) {
      const button = document.createElement("button");
      button.type = "button";
      if (piece !== "none") {
        const photo = new Image(160, 160);
        photo.src = studio.piece(part, piece, "teal");
        photo.alt = "";
        button.append(photo);
      }
      button.append(String(label));
      button.addEventListener("click", () => {
        if (part === "props") {
          doll.props = doll.props.includes(piece) ? doll.props.filter((p) => p !== piece) : [...doll.props, piece];
        } else {
          doll[part] = piece;
        }
        if (part === "hat" || part === "shirt" || part === "pants") doll[`${part}Color`] = color;
        scene.setDoll(doll);
      });
      const item = document.createElement("li");
      item.append(button);
      list.append(item);
    }
    gallery.append(heading, list);
  }
  studio.end();
}
