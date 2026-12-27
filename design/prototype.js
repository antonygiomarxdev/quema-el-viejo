/* Quemá el Viejo · prototype. Other people's data is sample data. */
import { CLOTH_COLORS, DollScene, DYES, PIECES, POWDER, rand } from "./doll.js";
import { MAP_DATA } from "./map-data.js";

const $ = (q, r = document) => r.querySelector(q),
  $$ = (q, r = document) => [...r.querySelectorAll(q)];

export { $, $$ };

const esc = (t) =>
  String(t).replace(/[&<>"']/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[x]);
export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const MIDNIGHT = Date.UTC(2027, 0, 1, 6); // midnight in Nicaragua
for (const s of $$(".volcano"))
  s.innerHTML =
    '<path transform="translate(236 74) scale(.84 .85)" d="M-300 500V430C-40 440 200 350 360 215C430 155 478 84 506 60C516 52 530 58 541 54C552 50 566 56 575 67C650 170 740 330 900 390C1010 420 1100 410 1240 420V500Z"/><path d="M0 500V452C200 424 380 452 600 457C820 442 1000 472 1200 442V500Z"/>' +
    Array.from(
      { length: 40 },
      (_, i) =>
        `<circle cx="${(rand(i) * 1200).toFixed(0)}" cy="${(462 + rand(i + 60) * 32).toFixed(0)}" r="${(1 + rand(i + 9) * 1.3).toFixed(1)}" opacity="${(0.3 + rand(i + 3) * 0.5).toFixed(2)}"/>`,
    ).join("");

export const SAMPLE_GIFTS = [
  { who: "Tía Nubia", what: "Las deudas del súper", type: "rocket" },
  { who: "Kevin, el primo", what: "La clase de mate", type: "crackle" },
  { who: "La abuela", what: "El dolor de rodilla", type: "romanCandle" },
];
export const DEFAULT_DOLL = {
  face: "happy",
  hair: "mustache",
  hat: "strawHat",
  hatColor: "powder",
  shirt: "plaid",
  shirtColor: "teal",
  pants: "solid",
  pantsColor: "indigo",
  shoes: "flipFlops",
  props: ["firecrackerNecklace", "nacatamal", "radio"],
  sign: "",
  name: "Don Chepe",
  gifts: SAMPLE_GIFTS,
  audience: "family",
  map: false,
  department: "Managua",
};
let v = structuredClone(DEFAULT_DOLL),
  step = "landing",
  category = "face",
  history = [],
  soundOn = true,
  isGuest = false,
  selectedPowder = "fountain",
  draft = { what: "", who: "" },
  selectedDepartment = "Managua",
  exploded = false;

export { CLOTH_NAMES, exploded, step, v as doll };
export const setStep = (name) => {
  step = name;
};
export const setGuest = (value) => {
  isGuest = value;
};
export const clearExplosion = () => {
  exploded = false;
};
try {
  const g = JSON.parse(localStorage.getItem("quema-el-viejo"));
  if (g) v = { ...v, ...g };
} catch {}
const save = () => {
  try {
    localStorage.setItem("quema-el-viejo", JSON.stringify(v));
  } catch {}
};
export let stage = null;
try {
  stage = new DollScene($("#doll-canvas"));
  stage.setDoll(v, false);
} catch (e) {
  console.warn(e);
  $("#doll-canvas").hidden = true;
  $("#hero-slot").innerHTML = '<p class="no-webgl">Este navegador no pudo abrir el 3D. Probá en otro.</p>';
}
export const THUMBS = {}; // filled by main.js

/* ---------- One canvas, moved between hosts ---------- */
export let host = null;
const sizeObserver = new ResizeObserver(() => {
  if (stage && host) {
    stage.resize(host.clientWidth, host.clientHeight);
    stage.draw();
  }
});
export function mountCanvas(el, frame) {
  if (!stage) return;
  stage.frame = frame || null;
  if (host !== el) {
    if (host) sizeObserver.unobserve(host);
    host = el;
    el.prepend($("#doll-canvas"));
    sizeObserver.observe(el);
  }
  stage.resize(el.clientWidth, el.clientHeight);
  stage.start();
}
if (stage) for (const q of ["#hero-slot", "#workshop-slot", "#stage"]) stage.enableSpin($(q));
document.addEventListener(
  "visibilitychange",
  () => stage && (document.hidden ? stage.stop() : host && !$("#doll-canvas").hidden && stage.start()),
);

/* ---------- Synthesized sound ---------- */
let AC = null,
  noise = null;
export function playSound(t) {
  if (!soundOn) return;
  try {
    AC ||= new AudioContext();
    if (!noise) {
      noise = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
  } catch {
    return;
  }
  const n = AC.currentTime,
    R = (dur, vol, f, type = "lowpass", sube = 0) => {
      const s = AC.createBufferSource(),
        q = AC.createBiquadFilter(),
        g = AC.createGain();
      s.buffer = noise;
      q.type = type;
      q.frequency.setValueAtTime(f, n);
      q.frequency.exponentialRampToValueAtTime(Math.max(60, f * 0.2), n + dur);
      g.gain.setValueAtTime(sube ? 0.0001 : vol, n);
      if (sube) g.gain.linearRampToValueAtTime(vol, n + sube);
      g.gain.exponentialRampToValueAtTime(0.0001, n + dur);
      s.connect(q).connect(g).connect(AC.destination);
      s.start(n, Math.random());
      s.stop(n + dur);
    };
  const T = (a, b, dur, vol, w = "sine") => {
    const o = AC.createOscillator(),
      g = AC.createGain();
    o.type = w;
    o.frequency.setValueAtTime(a, n);
    o.frequency.exponentialRampToValueAtTime(b, n + dur);
    g.gain.setValueAtTime(vol, n);
    g.gain.exponentialRampToValueAtTime(0.0001, n + dur);
    o.connect(g).connect(AC.destination);
    o.start(n);
    o.stop(n + dur);
  };
  (
    ({
      pop: () => R(0.09, 0.22, 3800, "bandpass"),
      burst: () => {
        R(0.7, 0.4, 900);
        T(130, 45, 0.4, 0.35);
      },
      whistle: () => T(500, 2300, 0.62, 0.06),
      hiss: () => R(1.7, 0.13, 6500, "highpass", 0.1),
      plop: () => {
        T(190, 70, 0.16, 0.28);
        R(0.12, 0.12, 1500);
      },
      boom: () => {
        R(1.9, 0.75, 650);
        T(95, 28, 1.1, 0.7);
      },
      tick: () => T(880, 700, 0.08, 0.1, "triangle"),
    })[t] || (() => {})
  )();
}
const updateSoundButton = () => {
  const b = $("#soundOn");
  b.setAttribute("aria-pressed", soundOn);
  $(".on", b).style.display = soundOn ? "" : "none";
  $(".off", b).style.display = soundOn ? "none" : "";
};
$("#soundOn").onclick = () => {
  soundOn = !soundOn;
  updateSoundButton();
  if (soundOn) playSound("tick");
};
updateSoundButton();

/* ---------- Countdown ---------- */
const digits = (n) =>
  String(n)
    .padStart(2, "0")
    .split("")
    .map((d) => `<i>${d}</i>`)
    .join("");
export function updateCountdowns() {
  const s = Math.max(0, Math.floor((MIDNIGHT - Date.now()) / 1000)),
    p = [
      [Math.floor(s / 86400), "días"],
      [Math.floor(s / 3600) % 24, "horas"],
      [Math.floor(s / 60) % 60, "min"],
      [s % 60, "seg"],
    ];
  $$("[data-countdown]").forEach((el) => {
    if (!el.firstChild) el.innerHTML = p.map((x) => `<div><b></b>${x[1]}</div>`).join("");
    $$("b", el).forEach((b, i) => {
      const h = digits(p[i][0]);
      if (b.innerHTML !== h) b.innerHTML = h;
    });
  });
  if (s === 0 && Date.now() - MIDNIGHT < 3000 && step === "midnight" && !exploded) explodeNow();
}
setInterval(updateCountdowns, 500);

let toastTimer;
const toast = (t) => {
  $(".toast")?.remove();
  const d = document.createElement("div");
  d.className = "toast enter";
  d.setAttribute("role", "status");
  d.textContent = t;
  document.body.append(d);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => d.remove(), 3200);
};
export const copyText = (t, ok) =>
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(
    () => toast(ok),
    () => toast("No se pudo copiar. Seleccioná el texto."),
  );

/* ---------- Screens ---------- */
export const STEPS = [
  ["build", "Armar"],
  ["powder", "Pólvora"],
  ["share", "Compartir"],
  ["map", "Mapa"],
  ["midnight", "Las doce"],
];
const stepNav = () => {
  const i = STEPS.findIndex((p) => p[0] === step);
  return `<nav class="steps" aria-label="Pasos">${STEPS.map((p, j) => `<button type="button" data-go="${p[0]}" class="${j < i ? "done" : ""}" ${j === i ? 'aria-current="step"' : ""}>${p[1]}</button>`).join("")}</nav>`;
};
const photo = (k) => (THUMBS[k] ? `<img src="${THUMBS[k]}" alt="" data-thumb="${k}">` : `<i data-thumb="${k}"></i>`);
export const tile = (k, name, on, attrs) =>
  `<button type="button" class="tile" aria-pressed="${on}" ${attrs}>${photo(k)}${name}</button>`;
const TABS = [
  ["face", "Cara"],
  ["hair", "Pelo"],
  ["hat", "Cabeza"],
  ["shirt", "Ropa"],
  ["pants", "Pantalón"],
  ["shoes", "Pies"],
  ["props", "Cosas"],
  ["sign", "Cartel"],
];
const COLOR = { hat: "hatColor", shirt: "shirtColor", pants: "pantsColor" },
  CLOTH_NAMES = {
    powder: "Rojo",
    mango: "Mango",
    pink: "Rosado",
    teal: "Verde agua",
    indigo: "Añil",
    leaf: "Verde hoja",
    white: "Blanco",
    ink: "Negro",
  };
const SIGN_IDEAS = ["Me voy debiendo", "Fui el 2026", "Ya no vuelvo", "Aquí va lo malo"];
const DEPARTMENT_COUNTS = {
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
const departmentPhrase = (c) => (c.startsWith("Caribe") ? "el " : "") + c;
/* Sample dolls for the map: only the figure, never a name, a sign or a message. main.js takes their pictures. */
export const FIGURES = Array.from({ length: 12 }, (_, i) => {
  const pick = (list, seed) => list[Math.floor(rand(i * 17 + seed) * list.length)],
    pieces = (part, seed) => pick(Object.keys(PIECES[part].op), seed);
  return {
    face: pieces("face", 1),
    hair: pieces("hair", 2),
    hat: pieces("hat", 3),
    hatColor: pick(CLOTH_COLORS, 4),
    shirt: pieces("shirt", 5),
    shirtColor: pick(CLOTH_COLORS, 6),
    pants: pieces("pants", 7),
    pantsColor: pick(CLOTH_COLORS, 8),
    shoes: pieces("shoes", 9),
    props: Object.keys(PIECES.props.op).filter((_, k) => rand(i * 23 + k + 40) > 0.75),
    sign: "",
    gifts: [],
  };
});
let own = { key: "", src: "" };
function ownFigure() {
  // this doll as others see it on the map: without its sign
  const key = JSON.stringify({ ...v, name: "", sign: "", department: "" });
  if (key !== own.key && stage && !exploded) {
    stage.setDoll({ ...v, sign: "" }, false);
    own = { key, src: portrait() };
    stage.setDoll(v, false);
  }
  return own.src;
}
function figures(department, total) {
  const mine = v.map && v.department === department ? ownFigure() : "",
    i = Object.keys(DEPARTMENT_COUNTS).indexOf(department),
    shown = [0, 1, 2, 3].slice(mine ? 1 : 0).map((k) => (i * 5 + k) % FIGURES.length);
  return `<ul class="figures" aria-label="Viejos en ${departmentPhrase(department)}">${mine ? `<li class="mine"><img src="${mine}" alt=""><small>El tuyo</small></li>` : ""}${shown
    .map((k) => `<li>${photo(`figure-${k}`)}</li>`)
    .join("")}<li class="more"><b>+${total - 4}</b><small>más</small></li></ul>`;
}

const P = {
  build: () => {
    let c;
    if (category === "sign")
      c = `<label class="field" for="sign">¿Qué dice el cartel?<input id="sign" maxlength="34" value="${esc(v.sign)}" placeholder="Me voy debiendo"></label><div class="row">${SIGN_IDEAS.map((f) => `<button type="button" class="secondary" data-phrase="${f}">${f}</button>`).join("")}</div>`;
    else {
      const d = PIECES[category];
      c = `<div class="tiles">${Object.entries(d.op)
        .map(([k, o]) =>
          tile(category + "-" + k, o[0], d.multiple ? v.props.includes(k) : v[category] === k, `data-op="${k}"`),
        )
        .join("")}</div>`;
      if (d.color && !(category === "hat" && v.hat === "none"))
        c += `<div class="cloths" role="group" aria-label="Color">${CLOTH_COLORS.map((t) => `<button type="button" style="--k:${DYES[t]}" data-cloth="${t}" aria-label="${CLOTH_NAMES[t]}" aria-pressed="${v[COLOR[category]] === t}"></button>`).join("")}</div>`;
    }
    return `${stepNav()}<div class="tabs" role="tablist" aria-label="Partes">${TABS.map(([k, n]) => `<button type="button" role="tab" data-category="${k}" aria-selected="${category === k}">${n}</button>`).join("")}</div>${c}<div class="row"><button type="button" class="secondary" data-action="undo" ${history.length ? "" : "disabled"}>Deshacer</button><button type="button" class="secondary" data-action="surprise">Sorpresa</button></div><div class="actions"><button type="button" class="primary" data-go="powder">Meterle pólvora</button></div>`;
  },
  powder: () => {
    const lleno = v.gifts.length >= 8;
    return `${stepNav()}<h2>${isGuest ? "Metele tu pólvora a " + esc(v.name) : "Metele tu pólvora"}</h2><p class="hint">Cada quien mete la suya. Lo que escribás se lee a las doce.</p>
    ${
      lleno
        ? "<p><b>Ya no le cabe más pólvora.</b></p>"
        : `<div class="tiles">${Object.entries(POWDER)
            .map(([k, p]) => tile("powder-" + k, p.n, selectedPowder === k, `data-powder="${k}"`))
            .join(
              "",
            )}</div><label class="field" for="what">¿Qué se va con el viejo?<input id="what" maxlength="60" value="${esc(draft.what)}" placeholder="Las deudas del súper"></label><label class="field" for="who">Tu nombre<input id="who" maxlength="24" value="${esc(draft.who)}" placeholder="Como te dicen en tu casa"></label><button type="button" class="secondary" data-action="addPowder">Meter ${POWDER[selectedPowder].n.toLowerCase()}</button>`
    }
    <ul class="gift-list" aria-label="Pólvora guardada">${v.gifts.map((a, i) => `<li>${photo("powder-" + a.type)}<span>${esc(a.who)}<small>${a.mine ? esc(a.what) : "Se lee a las doce"}</small></span>${a.mine ? `<button type="button" data-remove="${i}">Sacar</button>` : ""}</li>`).join("")}</ul>${v.gifts.some((a) => !a.mine) ? '<p class="hint">La familia es de ejemplo.</p>' : ""}<div class="actions"><button type="button" class="primary" data-go="share">${isGuest ? "Listo" : "Llamar a los demás"}</button></div>`;
  },
  share:
    () => `${stepNav()}<h2>¿Con quién lo quemás?</h2><div class="audiences" role="radiogroup" aria-label="Con quién">${[
      ["solo", "Solo yo", "Nadie más lo ve"],
      ["family", "Mi familia", "Entran con tu link"],
      ["block", "Mi cuadra", "Entran con tu link"],
      ["anyone", "Quien quiera", "Cualquiera le mete pólvora"],
    ]
      .map(
        ([k, n, d]) =>
          `<button type="button" class="tile" role="radio" data-audience="${k}" aria-checked="${v.audience === k}">${n}<small>${d}</small></button>`,
      )
      .join("")}</div>
    <label class="field" for="name">¿Cómo se llama?<input id="name" maxlength="22" value="${esc(v.name)}"></label>
    ${v.audience === "solo" ? "" : `<div class="share-card" id="share-card"><img alt="Retrato de tu viejo" src="${portrait()}"><div><b>${esc(v.name || "El viejo")}</b><span>Metele tu pólvora antes de las doce del 31.</span></div></div><p class="hint">Así llega el link al chat.</p>`}
    <label class="switch"><input type="checkbox" id="on-map" ${v.map ? "checked" : ""}><span></span><span>Ponerlo en el mapa</span></label>
    ${
      v.map
        ? `<label class="field" for="department">Tu departamento<select id="department">${Object.keys(DEPARTMENT_COUNTS)
            .map((c) => `<option ${v.department === c ? "selected" : ""}>${c}</option>`)
            .join(
              "",
            )}</select></label><p class="hint">Se ven tu viejo y el departamento. Tu nombre, el cartel y los mensajes no salen.</p>`
        : ""
    }
    <div class="actions">${v.audience === "solo" ? "" : '<button type="button" class="primary" data-action="copy">Copiar el link</button>'}<button type="button" class="${v.audience === "solo" ? "primary" : "secondary"}" data-go="map">Ver el mapa</button></div>`,
  map: () => {
    const n = DEPARTMENT_COUNTS[selectedDepartment] + (v.map && v.department === selectedDepartment ? 1 : 0);
    return `${stepNav()}<div class="departments" role="group" aria-label="Departamentos">${Object.keys(
      DEPARTMENT_COUNTS,
    )
      .map(
        (c) =>
          `<button type="button" class="secondary" data-department="${c}" aria-pressed="${c === selectedDepartment}">${c}</button>`,
      )
      .join(
        "",
      )}</div><h2>${n} viejos en ${departmentPhrase(selectedDepartment)}</h2>${figures(selectedDepartment, n)}<p class="hint">Solo los de quien quiso salir. Son de ejemplo.</p><div class="actions">${exploded ? '<button type="button" class="primary" data-action="explodeMap">Ver reventar el mapa</button>' : '<button type="button" class="primary" data-go="midnight">Esperar las doce</button>'}</div>`;
  },
  midnight: () =>
    exploded === "end"
      ? `${stepNav()}<h2>Se fue con ${esc(v.name || "el viejo")}</h2><ul class="gift-list">${v.gifts.map((a) => `<li>${photo("powder-" + a.type)}<span>${esc(a.what)}<small>${esc(a.who)}</small></span></li>`).join("") || "<li>Todo lo malo del 2026</li>"}</ul><div class="actions"><button type="button" class="primary" data-action="explodeMap">Ver reventar el mapa</button><button type="button" class="secondary" data-action="again">Otra vez</button></div>`
      : exploded
        ? `${stepNav()}<h2>¡Las doce!</h2>`
        : `${stepNav()}<h2>Falta esto para las doce</h2><div class="countdown" data-countdown></div><p class="hint" style="text-align:center">El 31 revienta solo, a la misma hora para todos en Nicaragua.</p><div class="actions"><button type="button" class="primary" data-action="skipToMidnight">Adelantar las doce</button></div>`,
};
function portrait() {
  if (!stage) return "";
  const m = stage.frame,
    g = [stage.spin, stage.zoom],
    w = stage.r.domElement.width,
    h = stage.r.domElement.height,
    pr = stage.r.getPixelRatio();
  stage.frame = { tall: 5.5, wide: 3.6, y: 2.4 };
  stage.zoom = 1;
  stage.r.setPixelRatio(1);
  stage.r.setSize(312, 372, false);
  stage.cam.aspect = 312 / 372;
  stage.world.rotation.y = -0.25;
  stage.frameCamera();
  stage.draw();
  const u = stage.r.domElement.toDataURL("image/png");
  stage.frame = m;
  [stage.spin, stage.zoom] = g;
  stage.r.setPixelRatio(pr);
  stage.r.setSize(w / pr, h / pr, false);
  stage.cam.aspect = w / h;
  stage.frameCamera();
  stage.draw();
  return u;
}

function render(key) {
  const pan = $("#panel"),
    y = pan.scrollTop,
    tabs = $(".tabs,.departments", pan)?.scrollLeft;
  pan.innerHTML = P[step]();
  updateCountdowns();
  if (key !== "top") pan.scrollTop = y;
  else pan.scrollTop = 0;
  const t = $(".tabs,.departments", pan);
  if (t) {
    t.scrollLeft = tabs || 0;
    const s = $("[aria-selected=true],[aria-pressed=true]", t);
    if (s && (s.offsetLeft < t.scrollLeft || s.offsetLeft + s.offsetWidth > t.scrollLeft + t.clientWidth))
      t.scrollLeft = s.offsetLeft - 60;
  }
}
const FRAMES = { build: null, powder: null, share: null, midnight: { tall: 6.3, wide: 5.1, y: 2.5 } };
const CLOSEUPS = {
  face: { tall: 2.9, wide: 2.6, y: 3.45, tilt: 0.06 },
  hair: { tall: 3.1, wide: 2.8, y: 3.4, tilt: 0.06 },
  hat: { tall: 3.2, wide: 3, y: 3.75, tilt: 0.08 },
};
export function go(n) {
  step = n;
  const a = $("#app");
  a.dataset.step = n;
  $("#design-system").hidden = $("#landing").hidden = true;
  a.hidden = false;
  document.body.style.overflow = "hidden";
  const e = $("#stage");
  for (const x of $$(":scope>:not(canvas)", e)) x.remove();
  if (n === "map") {
    stage?.stop();
    $("#doll-canvas").style.visibility = "hidden";
    e.append(map());
    a.dataset.light = "waiting";
  } else {
    $("#doll-canvas").style.visibility = "";
    if (stage) {
      if (exploded && n !== "midnight") {
        exploded = false;
        stage.reset();
      }
      if (!exploded) {
        stage.setDoll(v, false);
        stage.setLight("waiting");
        stage.spinTarget = -0.36;
        a.dataset.light = "waiting";
      } else a.dataset.light = "dawn";
    }
  }
  if (n === "midnight" && exploded === "end")
    e.insertAdjacentHTML("beforeend", '<div class="end"><h2>¡Feliz 2027!</h2></div>');
  render("top");
  if (n !== "map") mountCanvas(e, n === "build" ? CLOSEUPS[category] : FRAMES[n]);
}
function change(f, bounce = true) {
  history.push(JSON.stringify(v));
  if (history.length > 40) history.shift();
  f();
  save();
  stage?.setDoll(v, bounce);
}

$("#panel").addEventListener("click", (ev) => {
  const b = ev.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.go) {
    if (d.go === "share") isGuest = false;
    location.hash = d.go;
    return;
  }
  if (d.category) {
    category = d.category;
    render("top");
    if (stage) stage.frame = CLOSEUPS[category] || null;
    return;
  }
  if (d.op) {
    change(() => {
      if (category === "props")
        v.props = v.props.includes(d.op) ? v.props.filter((x) => x !== d.op) : [...v.props, d.op];
      else v[category] = d.op;
    });
    playSound("plop");
    return render();
  }
  if (d.cloth) {
    change(() => (v[COLOR[category]] = d.cloth));
    return render();
  }
  if (d.phrase) {
    change(() => (v.sign = d.phrase));
    return render();
  }
  if (d.selectedPowder) {
    selectedPowder = d.selectedPowder;
    return render();
  }
  if (d.remove) {
    change(() => (v.gifts = v.gifts.filter((_, i) => i !== +d.remove)));
    return render();
  }
  if (d.audience) {
    v.audience = d.audience;
    save();
    return render();
  }
  if (d.department) {
    selectDepartment(d.department);
    return;
  }
  (
    ({
      undo: () => {
        if (!history.length) return;
        v = JSON.parse(history.pop());
        save();
        stage?.setDoll(v);
        render();
      },
      surprise: () => {
        const z = (a) => a[Math.floor(Math.random() * a.length)];
        change(() => {
          for (const k of ["face", "hair", "hat", "shirt", "pants", "shoes"]) v[k] = z(Object.keys(PIECES[k].op));
          for (const k of ["hatColor", "shirtColor", "pantsColor"]) v[k] = z(CLOTH_COLORS);
          v.props = Object.keys(PIECES.props.op).filter(() => Math.random() > 0.55);
          v.sign = Math.random() > 0.5 ? z(SIGN_IDEAS) : "";
        });
        if (stage) stage.push = 0.1;
        playSound("plop");
        render();
      },
      addPowder: () => {
        const q = $("#what").value.trim(),
          n = $("#who").value.trim();
        if (!q) {
          toast("Escribí qué se va con el viejo");
          return $("#what").focus();
        }
        change(() => (v.gifts = [...v.gifts, { who: n || "Vos", what: q, type: selectedPowder, mine: true }]));
        draft = { what: "", who: n };
        playSound("plop");
        if (stage) stage.push = 0.07;
        render();
        toast("Ya está adentro");
      },
      copy: () =>
        copyText(
          `${v.name || "El viejo"} ya está en su mecedora. Metele tu pólvora antes de las doce del 31.`,
          "Copiado. En la web real va con tu link.",
        ),
      skipToMidnight: finalCountdown,
      again: () => {
        exploded = false;
        stage?.reset();
        go("midnight");
      },
      explodeMap: () => {
        go("map");
        setTimeout(explodeMap, 500);
      },
    })[d.action] || (() => {})
  )();
});
$("#panel").addEventListener("input", (ev) => {
  const t = ev.target;
  if (t.id === "sign") {
    v.sign = t.value;
    save();
    stage?.setDoll(v, false);
  }
  if (t.id === "what") draft.what = t.value;
  if (t.id === "who") draft.who = t.value;
  if (t.id === "name") {
    v.name = t.value;
    save();
    const b = $("#share-card b");
    if (b) b.textContent = t.value || "El viejo";
  }
  if (t.id === "on-map") {
    v.map = t.checked;
    save();
    render();
    $("#on-map").focus();
  }
  if (t.id === "department") {
    v.department = selectedDepartment = t.value;
    save();
  }
});
$("#panel").addEventListener("change", (ev) => {
  if (ev.target.id === "sign") history.push(JSON.stringify(v));
});

/* ---------- Midnight ---------- */
export let timers = [];
function finalCountdown() {
  if (!stage) return toast("Sin 3D no hay explosión en este navegador");
  playSound("tick");
  const e = $("#stage"),
    g = document.createElement("div");
  g.className = "big-number";
  g.setAttribute("aria-live", "assertive");
  e.append(g);
  $("#panel .actions").remove();
  timers.forEach(clearTimeout);
  timers = [];
  for (let i = 10; i >= 0; i--)
    timers.push(
      setTimeout(
        () => {
          if (step !== "midnight") return g.remove();
          if (i) {
            g.innerHTML = `<span>${i}</span>`;
            playSound("tick");
          } else {
            g.remove();
            explodeNow();
          }
        },
        (10 - i) * 1000,
      ),
    );
}
export function explodeNow() {
  if (exploded || !stage) return;
  if (v.map) ownFigure(); // the map may ask for it once the doll is gone
  exploded = true;
  const a = $("#app"),
    e = $("#stage"),
    t = document.createElement("div");
  t.className = "notes";
  t.setAttribute("aria-live", "polite");
  e.append(t);
  a.dataset.light = "midnight";
  render("top");
  stage.explode(v.gifts, {
    playSound,
    onGift: (x) => {
      const p = document.createElement("p");
      p.className = "enter";
      p.innerHTML = `${esc(x.what)}<small>${esc(x.who)}</small>`;
      t.append(p);
      if (t.children.length > 2) t.firstChild.remove();
    },
    boom: () => {
      t.innerHTML = "";
    },
    end: () => {
      exploded = "end";
      if (step === "midnight") {
        t.remove();
        e.insertAdjacentHTML("beforeend", '<div class="end enter"><h2>¡Feliz 2027!</h2></div>');
        render("top");
      }
    },
  });
  stage.later(0, () => {});
  const cu = () => {
    if (!exploded) return;
    if (stage.lightTarget === "dawn") {
      if (step === "midnight") a.dataset.light = "dawn";
    } else setTimeout(cu, 200);
  };
  cu();
}

/* ---------- Map ---------- */
export function map(live = true) {
  const d = document.createElement("div");
  d.className = "map enter";
  const M_ = MAP_DATA,
    r = (n) => 7 + Math.sqrt(n) * 1.05,
    labelPos = {
      Managua: [-26, -20, "end"],
      León: [-20, 14, "end"],
      Chinandega: [-30, -26, "start"],
      Masaya: [16, -12, "start"],
      Granada: [20, 14, "start"],
      Carazo: [-18, 22, "end"],
      Rivas: [18, 22, "start"],
      Estelí: [16, -14, "start"],
      Madriz: [-16, 2, "end"],
      "Nueva Segovia": [14, -16, "start"],
      Jinotega: [18, 8, "start"],
      Matagalpa: [22, 6, "start"],
      Boaco: [18, 8, "start"],
      Chontales: [18, 8, "start"],
      "Río San Juan": [18, 14, "start"],
      "Caribe Norte": [0, 38, "middle"],
      "Caribe Sur": [0, -26, "middle"],
    };
  d.innerHTML = `<svg viewBox="40 40 860 790" preserveAspectRatio="${live ? "xMidYMid" : "xMaxYMid"} meet" style="overflow:visible"><path class="map-land" d="${M_.hon}"/><path class="map-land" d="${M_.cri}"/><path d="${M_.nic}" transform="translate(7 11)" fill="#0004"/><path class="map-nicaragua" d="${M_.nic}"/><path class="map-lake" d="${M_.cocibolca}"/><path class="map-lake" d="${M_.xolotlan}"/><path d="${M_.ometepe}" fill="var(--horizon)"/><g class="rings"></g>${Object.entries(
    M_.departments,
  )
    .sort((a, b) => b[1][1] - a[1][1])
    .map(([n, [x, y]]) => {
      const k = r(DEPARTMENT_COUNTS[n]),
        g = labelPos[n];
      return `<g class="pin ${n === selectedDepartment ? "selected" : ""} ${v.map && v.department === n ? "mine" : ""}" data-department="${n}" ${live ? `tabindex="0" role="button" aria-label="${n}, ${DEPARTMENT_COUNTS[n]} viejos"` : ""}><circle cx="${x}" cy="${y}" r="24" fill="transparent"/><circle class="h" cx="${x}" cy="${y}" r="${(k * 1.75).toFixed(1)}"/><circle class="b" cx="${x}" cy="${y}" r="${(k * 0.52).toFixed(1)}"/>${g ? `<text x="${x + g[0]}" y="${y + g[1]}" text-anchor="${g[2]}">${n}</text>` : ""}</g>`;
    })
    .join("")}</svg>`;
  if (!live) return d;
  d.onclick = (e) => {
    const p = e.target.closest(".pin");
    if (p) selectDepartment(p.dataset.department);
  };
  d.onkeydown = (e) => {
    const p = e.target.closest(".pin");
    if (p && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      selectDepartment(p.dataset.department);
    }
  };
  return d;
}
function selectDepartment(c) {
  selectedDepartment = c;
  for (const p of $$(".pin")) p.classList.toggle("selected", p.dataset.department === c);
  render();
}
export function explodeMap(raiz) {
  const g = $(".rings", raiz instanceof Element ? raiz : $("#stage"));
  if (!g) return;
  const colors = ["var(--ember)", "var(--powder)", "#ff8fa3", "#fbf1de", "#7fe3d8"];
  let n = 0;
  Object.entries(MAP_DATA.departments).forEach(([c, [x, y]]) => {
    const k = reducedMotion ? 1 : Math.min(9, 2 + Math.round(DEPARTMENT_COUNTS[c] / 45));
    for (let i = 0; i < k; i++)
      setTimeout(
        () => {
          if (!g.isConnected) return;
          const R = 22 + Math.random() * 46,
            o = document.createElementNS("http://www.w3.org/2000/svg", "circle"),
            a = Math.random() * 6.28,
            q = i ? Math.random() * 34 : 0;
          o.setAttribute("cx", x + Math.cos(a) * q);
          o.setAttribute("cy", y + Math.sin(a) * q);
          o.setAttribute("r", R);
          o.setAttribute("class", "ring go");
          o.style.stroke = colors[n++ % 5];
          if (reducedMotion) o.style.opacity = 0.6;
          g.append(o);
          setTimeout(() => o.remove(), reducedMotion ? 4000 : 1500);
        },
        reducedMotion ? 0 : i * 330 + Math.random() * 500,
      );
  });
  for (let i = 0; i < 8; i++) setTimeout(() => g.isConnected && playSound(i % 3 ? "pop" : "burst"), i * 330);
}
