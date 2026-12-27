import { LAYERS, type Part } from "../contract";
import { catalog, drawViejo } from "../viejo";

const gallery = document.querySelector("#gallery");

for (const { part, piece } of catalog) {
  const frame = document.createElement("div");
  frame.className = "viejo";
  const body = LAYERS.filter((layer) => layer !== "accessory" && layer !== part).map((layer) => ({
    part: layer,
    piece: "placeholder",
  }));
  drawViejo(frame, [...body, { part: part as Part, piece }]);

  const item = document.createElement("li");
  item.append(frame, `${part}/${piece}.svg`);
  gallery?.append(item);
}
