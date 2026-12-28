/* El prototipo: seis pantallas para probar cómo se siente la web. No guarda ni manda nada */
import {
  CLOTH_COLORS,
  CLOTH_NAMES,
  DollScene,
  DYES,
  FULL,
  isSoundOn,
  PIECES,
  POWDER,
  playSound,
  setSound,
  wakeSound,
} from "./doll.js";
import { LOGO } from "./logo.js";
import { MAP_DATA } from "./map-data.js";

const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)];
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const MIDNIGHT = Date.UTC(2027, 0, 1, 6); // medianoche en Nicaragua
const doll = {
  name: "Don Chepe",
  map: false,
  place: "Managua",
  face: "calm",
  hair: "beard",
  hat: "cap",
  hatColor: "indigo",
  shirt: "jacket",
  shirtColor: "brick",
  pants: "solid",
  pantsColor: "navy",
  shoes: "sneakers",
  props: ["glasses", "pocketRockets"],
  sign: "Me voy debiendo",
  gifts: [
    { type: "rocket", who: "Tía Nubia", what: "Las deudas del súper" },
    { type: "strip", who: "Kevin, el primo", what: "La clase de mate" },
    { type: "fountain", who: "La abuela", what: "El dolor de rodilla" },
    { type: "triangle", who: "Marcela", what: "Los lunes" },
  ],
};
const SIGNS = ["Me voy debiendo", "Adiós 2026", "No fui yo", "Sin rencores"];
/* Las pestañas de Armar: qué parte escoge cada una y qué tan cerca se ve */
const TABS = {
  hat: ["Cabeza", { tall: 3.5, wide: 3.2, y: 2.35 }],
  hair: ["Barba", { tall: 3.3, wide: 3.1, y: 2.3 }],
  shirt: ["Saco", { tall: 4.9, wide: 4.6, y: 1.6 }],
  props: ["Detalles", { tall: 4.2, wide: 3.9, y: 1.95 }],
  sign: ["Cartel", { tall: 4.1, wide: 3.7, y: 1.75 }],
};
const FRAMES = {
  home: { tall: 5.0, wide: 4.75, y: 1.5 },
  powder: { tall: 4.9, wide: 4.75, y: 1.45 },
  share: { tall: 5.1, wide: 4.75, y: 1.5 },
  midnight: { tall: 5.2, wide: 4.75, y: 1.6 },
};
const SCREENS = { home: "Portada", build: "Armar", powder: "Pólvora", map: "Mapa", midnight: "Las doce" };
const PLACES = {
  Managua: 412,
  León: 138,
  Chinandega: 97,
  Masaya: 154,
  Granada: 96,
  Carazo: 83,
  Rivas: 61,
  Estelí: 89,
  Madriz: 28,
  "Nueva Segovia": 47,
  Jinotega: 52,
  Matagalpa: 104,
  Boaco: 31,
  Chontales: 44,
  "Río San Juan": 19,
  "Caribe Norte": 38,
  "Caribe Sur": 66,
};
// viejos de ejemplo para el mapa: solo la figura, nunca un nombre, un cartel ni un mensaje
const OTHERS = [
  { hat: "strawHat", hatColor: "bone", hair: "mustache", shirtColor: "jade", props: ["firecrackers"] },
  { hat: "none", hair: "longMustache", shirtColor: "indigo", props: ["glasses", "scarf"] },
  { hat: "partyHat", hatColor: "rose", face: "asleep", shirtColor: "ochre", pantsColor: "brick", props: [] },
];
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS = {
  none: icon('<circle cx="12" cy="12" r="9"/><path d="M5.8 18.2 18.2 5.8"/>'),
  night: icon('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"/>'),
  day: icon(
    '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
  ),
  on: icon('<path d="M4 10v4h3l5 4V6l-5 4ZM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>'),
  off: icon('<path d="M4 10v4h3l5 4V6l-5 4ZM16 10l5 5M21 10l-5 5"/>'),
};

const scene = new DollScene($("#doll"));
let screen = "home",
  tab = "hat",
  powder = "rocket",
  draft = { what: "", who: "" },
  place = "Managua",
  burned = "",
  own = null,
  theme = "night";
const pictures = {};
$("#logo").innerHTML = LOGO.horizontal("currentColor", "#e0953f");

/* ---------- Fotos: salen todas del mismo 3D ---------- */
const picture = (part, piece) =>
  (pictures[part + piece] ||= scene.photo(part, piece, part === "hat" ? "bone" : "brick"));
const tile = (k, name, src, on, many) =>
  `<button type="button" data-option="${k}" ${many ? `aria-pressed="${on}"` : `role="radio" aria-checked="${on}"`}>${src ? `<img src="${src}" alt="">` : ICONS.none}<span>${name}</span></button>`;

/* ---------- Pantallas ---------- */
const VIEWS = {
  home: () =>
    `<p id="when"></p><a class="main" href="#build">Armar mi viejo</a><a class="quiet" href="#powder">Me pasaron un link</a>`,
  build: () => {
    const many = tab === "props",
      dyed = tab === "hat" || tab === "shirt",
      list = tab === "sign" ? null : Object.entries(PIECES[tab].op);
    const options = !list
      ? SIGNS.map(
          (t) =>
            `<button type="button" data-option="${t}" role="radio" aria-checked="${doll.sign === t}"><q>${t}</q></button>`,
        ).join("")
      : list.length < 2
        ? "" // con una sola pieza no hay nada que escoger
        : list
            .map(([k, [n]]) =>
              tile(k, n, k !== "none" && picture(tab, k), many ? doll.props.includes(k) : doll[tab] === k, many),
            )
            .join("");
    return `<div class="tabs" role="tablist" aria-label="Piezas">${Object.entries(TABS)
      .map(([k, [n]]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`)
      .join("")}</div>
      ${options ? `<div class="options">${options}</div>` : ""}
      ${tab === "sign" ? `<label>Escribí el tuyo<input id="sign" maxlength="34" value="${esc(doll.sign)}"></label>` : ""}
      ${dyed ? `<div class="dots" role="radiogroup" aria-label="Color">${CLOTH_COLORS.map((k) => `<button type="button" role="radio" data-color="${k}" aria-checked="${doll[`${tab}Color`] === k}" aria-label="${CLOTH_NAMES[k]}"><i style="--c:${DYES[k]}"></i></button>`).join("")}</div>` : ""}
      <a class="main" href="#powder">Meterle pólvora</a>`;
  },
  powder: () => {
    const full = doll.gifts.length >= FULL;
    return `${
      full
        ? "<p>Ya no le cabe más pólvora.</p>"
        : `<div class="options">${Object.entries(POWDER)
            .map(([k, { name: n }]) => tile(k, n, picture("gunpowder", k), powder === k))
            .join("")}</div>
      <div class="pair"><label>¿Qué se va con él?<input id="what" maxlength="60" value="${esc(draft.what)}" placeholder="Las deudas del súper"></label>
      <label>Tu nombre<input id="who" maxlength="20" value="${esc(draft.who)}" placeholder="Tía Nubia"></label></div>
      <button type="button" class="main" data-do="add">Meter ${POWDER[powder].name.toLowerCase()}</button>`
    }
      <p class="note" id="inside">${doll.gifts.length} adentro. Lo que escriben se lee a las doce.</p>
      <a class="quiet" href="#share">Llamar a los demás</a>`;
  },
  share:
    () => `<div class="card"><img src="${portrait()}" alt="Tu viejo"><div><b>${esc(doll.name || "El viejo")}</b><span>Metele tu pólvora antes de las doce del 31.</span></div></div>
      <label>¿Cómo se llama?<input id="name" maxlength="24" value="${esc(doll.name)}"></label>
      <label class="switch"><input type="checkbox" id="onmap" ${doll.map ? "checked" : ""}><span>Ponerlo en el mapa<small>Solo se ve la figura, sin nombre ni mensajes</small></span></label>
      ${
        doll.map
          ? `<label>Tu departamento<select id="place">${Object.keys(PLACES)
              .map((p) => `<option ${p === doll.place ? "selected" : ""}>${p}</option>`)
              .join("")}</select></label>`
          : ""
      }
      <button type="button" class="main" data-do="copy">Copiar el link</button><a class="quiet" href="#map">Ver el mapa</a>`,
  map: () => {
    const mine = doll.map && doll.place === place,
      n = PLACES[place] + (mine ? 1 : 0);
    return `<h2>${n} viejos en ${place.startsWith("Caribe") ? "el " : ""}${place}</h2>
      <div class="figures">${mine ? `<figure><img src="${portrait()}" alt=""><figcaption>El tuyo</figcaption></figure>` : ""}${OTHERS.slice(
        0,
        mine ? 2 : 3,
      )
        .map((_, i) =>
          burned && !pictures["other" + i]
            ? ""
            : `<figure data-other="${i}">${pictures["other" + i] ? `<img src="${pictures["other" + i]}" alt="">` : ""}</figure>`,
        )
        .join("")}</div>
      <p class="note">Solo salen los de quien quiso. Estos son de ejemplo.</p>
      ${burned ? '<button type="button" class="main" data-do="burnMap">Ver reventar el mapa</button>' : '<a class="main" href="#midnight">Esperar las doce</a>'}`;
  },
  midnight: () =>
    burned === "end"
      ? `<h2>Se fue con ${esc(doll.name || "el viejo")}</h2><ul>${doll.gifts.map((g) => `<li>${esc(g.what)}<small>${esc(g.who)}</small></li>`).join("")}</ul><button type="button" class="main" data-do="burnMap">Ver reventar el mapa</button><button type="button" class="quiet" data-do="again">Armarlo otra vez</button>`
      : burned
        ? ""
        : `<p id="when"></p><button type="button" class="main" data-do="midnight">Adelantar las doce</button><p class="note">El 31 revienta solo, a la misma hora para todos.</p>`,
};
function render() {
  const p = $("#panel"),
    y = p.scrollTop;
  p.className = screen;
  p.innerHTML = VIEWS[screen]();
  p.scrollTop = y;
  count();
  if (screen !== "map") scene.draw(); // las fotos usan el mismo canvas
}
function route() {
  const h = location.hash.slice(1);
  screen = h in VIEWS ? h : "home";
  timers.forEach(clearTimeout);
  timers = [];
  $("#say").innerHTML = "";
  $("nav").innerHTML = Object.entries(SCREENS)
    .map(
      ([k, n]) =>
        `<a href="#${k}" ${k === screen || (k === "powder" && screen === "share") ? 'aria-current="page"' : ""}>${n}</a>`,
    )
    .join("");
  $("#logo").hidden = screen !== "home";
  if ((burned || scene.loose) && screen !== "midnight" && screen !== "map") {
    burned = "";
    scene.loose = false;
    scene.setDoll(doll);
  }
  if (burned === "end" && screen === "midnight") $("#say").innerHTML = "<h2>Feliz 2027</h2>";
  setTheme(burned === "end" ? "day" : theme);
  const map = screen === "map";
  $("#map").hidden = !map;
  $("#doll").style.visibility = map ? "hidden" : "";
  if (map) drawMap();
  else if (!burned) {
    scene.frame = screen === "build" ? TABS[tab][1] : FRAMES[screen];
    scene.spinTarget = -0.38;
  }
  $("#panel").scrollTop = 0;
  render();
  map || document.hidden ? scene.stop() : scene.start();
  if (map) others();
  else if (screen === "midnight") setTimeout(others, 900); // listas antes de la medianoche, para el mapa que sigue
}
function setTheme(n) {
  document.documentElement.dataset.theme = n;
  scene.setLight(n);
  $("#theme").innerHTML = ICONS[n === "night" ? "day" : "night"];
}
const dress = () => {
  own = null;
  scene.setDoll(doll);
  render();
};

/* ---------- Retratos ---------- */
function portrait() {
  own ||= scene.portrait({ ...doll, sign: "", gifts: [] }, doll);
  return own;
}
function others() {
  // uno a la vez, para no trabar la pantalla
  const i = OTHERS.findIndex((_, k) => !pictures["other" + k]);
  if (i < 0 || !["map", "midnight"].includes(screen) || burned || timers.length) return;
  pictures["other" + i] = scene.portrait(
    { ...doll, face: "calm", hat: "none", ...OTHERS[i], sign: "", gifts: [] },
    doll,
  );
  if (screen === "midnight") scene.draw();
  const f = $(`[data-other="${i}"]`);
  if (f) f.innerHTML = `<img src="${pictures["other" + i]}" alt="">`;
  setTimeout(others, screen === "midnight" ? 500 : 60);
}

/* ---------- Mapa ---------- */
function drawMap() {
  const side = {
    Managua: [-22, -18, "end"],
    León: [-18, 10, "end"],
    Chinandega: [-24, -20, "start"],
    Masaya: [14, -10, "start"],
    Granada: [16, 14, "start"],
    Carazo: [-14, 20, "end"],
    Rivas: [16, 20, "start"],
    Madriz: [-14, 4, "end"],
    Jinotega: [16, 20, "start"],
    "Nueva Segovia": [-6, -20, "middle"],
    "Caribe Norte": [0, 40, "middle"],
    "Caribe Sur": [0, -26, "middle"],
  };
  $("#map").innerHTML =
    `<svg viewBox="30 30 880 800" role="group" aria-label="Mapa de Nicaragua"><path class="land" d="${MAP_DATA.nic}"/><path class="lake" d="${MAP_DATA.cocibolca}"/><path class="lake" d="${MAP_DATA.xolotlan}"/><g id="rings"></g>${Object.entries(
      MAP_DATA.departments,
    )
      .map(([n, [x, y]]) => {
        const r = 5 + Math.sqrt(PLACES[n]) * 0.75,
          [dx, dy, a] = side[n] || [18, 8, "start"];
        return `<g class="pin" data-place="${n}" tabindex="0" role="button" aria-label="${n}, ${PLACES[n]} viejos" aria-pressed="${n === place}"><circle cx="${x}" cy="${y}" r="30" fill="transparent"/><circle class="dot" cx="${x}" cy="${y}" r="${r.toFixed(1)}"/><text x="${x + dx}" y="${y + dy}" text-anchor="${a}">${n}</text></g>`;
      })
      .join("")}</svg>`;
}
function pick(n) {
  place = n;
  $$(".pin").forEach((p) => {
    p.setAttribute("aria-pressed", p.dataset.place === n);
  });
  render();
}
$("#map").onclick = (e) => {
  const p = e.target.closest(".pin");
  if (p) pick(p.dataset.place);
};
$("#map").onkeydown = (e) => {
  const p = e.target.closest(".pin");
  if (p && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    pick(p.dataset.place);
  }
};
function burnMap() {
  const g = $("#rings"),
    calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  Object.entries(MAP_DATA.departments).forEach(([n, [x, y]], j) => {
    for (let i = 0; i < (calm ? 1 : Math.min(7, 2 + Math.round(PLACES[n] / 60))); i++)
      timers.push(
        setTimeout(
          () => {
            const o = document.createElementNS("http://www.w3.org/2000/svg", "circle"),
              a = Math.random() * 6.28,
              q = i ? Math.random() * 30 : 0;
            for (const [k, v] of [
              ["cx", x + Math.cos(a) * q],
              ["cy", y + Math.sin(a) * q],
              ["r", 20 + Math.random() * 40],
              ["class", "ring"],
            ])
              o.setAttribute(k, v);
            o.style.stroke = ["#e2ae54", "#c8473a", "#c98084", "#4f9285"][(i + j) % 4];
            g.append(o);
            setTimeout(() => o.remove(), 1500);
          },
          i * 320 + Math.random() * 500,
        ),
      );
  });
  for (let i = 0; i < 7; i++) timers.push(setTimeout(() => playSound(i % 3 ? "pop" : "burst"), i * 320));
}

/* ---------- Las doce ---------- */
let timers = [];
function midnight() {
  if (burned) return;
  wakeSound();
  if (doll.map) portrait();
  const from = scene.fuseAt,
    start = performance.now();
  $("#panel").innerHTML = "";
  setTheme("night");
  scene.ready();
  for (let i = 10; i >= 0; i--)
    timers.push(
      setTimeout(
        () => {
          if (i) {
            $("#say").innerHTML = `<b class="number">${i}</b>`;
            playSound("tick");
            scene.setFuse(Math.min(0.985, from + (1 - from) * ((performance.now() - start) / 1e4)));
          } else {
            $("#say").innerHTML = "";
            explode();
          }
        },
        (10 - i) * 1000,
      ),
    );
}
function explode() {
  burned = "yes";
  scene.explode(doll.gifts, {
    sound: playSound,
    onGift: (g) => {
      $("#say").innerHTML = `<p class="read">${esc(g.what)}<small>${esc(g.who)}</small></p>`;
    },
    boom: () => {
      $("#say").innerHTML = "";
    },
    dawn: () => {
      document.documentElement.dataset.theme = "day";
    },
    end: () => {
      burned = "end";
      if (screen === "midnight") {
        $("#say").innerHTML = "<h2>Feliz 2027</h2>";
        setTheme("day");
        render();
      }
    },
  });
}

/* ---------- Toques ---------- */
const DO = {
  add: () => {
    const what = $("#what").value.trim(),
      who = $("#who").value.trim();
    if (!what) {
      $("#what").focus();
      $("#inside").textContent = "Escribí qué se va con el viejo.";
      return;
    }
    doll.gifts.push({ type: powder, what, who: who || "Vos" });
    draft = { what: "", who };
    playSound("plop");
    scene.sway = 0.8;
    dress();
  },
  copy: () => {
    const b = $('[data-do="copy"]'),
      t = `${doll.name || "El viejo"} ya está en la acera. Metele tu pólvora antes de las doce del 31.`;
    (navigator.clipboard?.writeText(t) || Promise.reject()).then(
      () => (b.textContent = "Copiado"),
      () => (b.textContent = "No se pudo copiar"),
    );
  },
  midnight,
  again: () => {
    burned = "";
    scene.setDoll(doll, false);
    location.hash = "build";
  },
  burnMap: () => {
    if (screen === "map") return burnMap();
    location.hash = "map";
    timers.push(0);
    setTimeout(burnMap, 700);
  },
};
$("#panel").onclick = (e) => {
  const b = e.target.closest("button"),
    d = b?.dataset;
  if (!d) return;
  if (d.do) return DO[d.do]();
  if (d.tab) {
    tab = d.tab;
    scene.frame = TABS[tab][1];
    render();
    return $(`[data-tab="${tab}"]`).focus({ preventScroll: true });
  }
  if (d.color) {
    doll[`${tab}Color`] = d.color;
    playSound("plop");
    return dress();
  }
  if (!d.option) return;
  if (screen === "powder") {
    powder = d.option;
    render();
    $(`[data-option="${powder}"]`).focus({ preventScroll: true });
    return scene.show(powder, playSound); // para ver lo que hace antes de meterla
  }
  if (tab === "props")
    doll.props = doll.props.includes(d.option) ? doll.props.filter((x) => x !== d.option) : [...doll.props, d.option];
  else doll[tab] = d.option;
  playSound("plop");
  dress();
};
$("#panel").oninput = ({ target: t }) => {
  if (t.id === "what" || t.id === "who") draft[t.id] = t.value;
  if (t.id === "name") {
    doll.name = t.value;
    $(".card b").textContent = t.value || "El viejo";
  }
  if (t.id === "sign") {
    doll.sign = t.value;
    own = null;
    clearTimeout(t.wait);
    t.wait = setTimeout(() => scene.setDoll(doll, false), 250);
  }
  if (t.id === "onmap") {
    doll.map = t.checked;
    render();
    $("#onmap").focus();
  }
  if (t.id === "place") doll.place = place = t.value;
};
$("#theme").onclick = () => {
  theme = document.documentElement.dataset.theme === "night" ? "day" : "night";
  setTheme(theme);
};
const showSound = () => {
  $("#sound").innerHTML = ICONS[isSoundOn() ? "on" : "off"];
  $("#sound").setAttribute("aria-pressed", isSoundOn());
};
$("#sound").onclick = () => {
  setSound(!isSoundOn());
  showSound();
};
addEventListener("pointerdown", wakeSound, { once: true });

function count() {
  const s = Math.max(0, Math.floor((MIDNIGHT - Date.now()) / 1000)),
    d = Math.floor(s / 86400),
    h = Math.floor(s / 3600) % 24,
    m = Math.floor(s / 60) % 60,
    p = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`,
    w = $("#when");
  if (w)
    w.innerHTML = s
      ? `Se quema en<b>${d ? `${p(d, "día")}, ` : ""}${p(h, "hora")} y ${m} min</b>`
      : "<b>Feliz 2027</b>";
  if (!timers.length && !burned) scene.setFuse(Math.min(0.97, Math.max(0.03, 1 - s / (7 * 86400))));
}
new ResizeObserver(() => scene.resize($("#stage").clientWidth, $("#stage").clientHeight)).observe($("#stage"));
scene.turnWith($("#stage"), () => scene.greet());
addEventListener("hashchange", route);
document.addEventListener("visibilitychange", () =>
  document.hidden || screen === "map" ? scene.stop() : scene.start(),
);
document.fonts.load('40px "Bagel Fat One"').catch(() => {}); // la cuenta regresiva
document.fonts
  .load('40px "Permanent Marker"')
  .catch(() => {})
  .then(() => {
    if (!burned) scene.setDoll(doll, false);
  });
showSound();
scene.setDoll(doll, false);
route();
setInterval(count, 5000);
setTimeout(() => scene.greet(), 1200);
