import type { Contribution } from "../contract";
import { startCountdown } from "../landing/countdown";
import { openDoll } from "../openDoll";
import { toDoll } from "../viejo";
import { watchViejo } from "./watch";

startCountdown();

const slot = document.querySelector<HTMLElement>("#doll");
if (slot) {
  const { viejo = "", contributions = "[]" } = slot.dataset;
  const scene = await openDoll(slot, toDoll(JSON.parse(contributions) as Contribution[]));
  if (scene) watchViejo(viejo, (now) => scene.setDoll(toDoll(now.contributions)));
}
