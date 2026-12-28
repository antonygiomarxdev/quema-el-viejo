import { createViejo, Refused } from "./api";
import { saveKeys } from "./keys";

const form = document.querySelector<HTMLFormElement>("#new");
const status = document.querySelector<HTMLElement>("#status");

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const button = form.querySelector("button");
  if (!status || !button || button.disabled) return;
  button.disabled = true;
  status.textContent = "";
  try {
    const { id, buildUrl, ownerCode } = await createViejo(String(data.get("name")), String(data.get("phrase")));
    saveKeys(id, { build: buildUrl.split("#build=")[1], owner: ownerCode });
    location.assign(buildUrl);
  } catch (error) {
    status.textContent = error instanceof Refused ? error.message : "Algo falló. Probá otra vez.";
    button.disabled = false;
  }
});
