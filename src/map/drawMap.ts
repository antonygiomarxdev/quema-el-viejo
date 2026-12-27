import type { MapPoint } from "../contract";

/** De relleno: una lista, de más a menos pólvora. El dibujo de Nicaragua es la tarea 5 del repo. */
export function drawMap(container: HTMLElement, points: MapPoint[]) {
  const list = document.createElement("ol");
  for (const { name, gunpowder } of [...points].sort((a, b) => b.gunpowder - a.gunpowder)) {
    const item = document.createElement("li");
    item.textContent = `${name}: ${gunpowder}`;
    list.append(item);
  }
  container.replaceChildren(list);
}
