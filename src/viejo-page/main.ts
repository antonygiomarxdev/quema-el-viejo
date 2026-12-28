import type { Contribution } from "../contract";
import { startCountdown } from "../landing/countdown";
import { openDoll } from "../openDoll";
import { toDoll } from "../viejo";

startCountdown();

const slot = document.querySelector<HTMLElement>("#doll");
if (slot) openDoll(slot, toDoll(JSON.parse(slot.dataset.contributions ?? "[]") as Contribution[]));
