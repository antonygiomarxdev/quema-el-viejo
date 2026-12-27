/* Quemá el Viejo · landing, design system and routing */
import {
  CLOTH_COLORS,
  DollScene,
  DYES,
  lathe,
  M,
  PIECES,
  POWDER,
  strawBunch,
  stuffedBall,
  ThumbStudio,
} from "./doll.js";
import { LOGO, toStandaloneSvg } from "./logo.js";
import {
  $,
  $$,
  CLOTH_NAMES,
  clearExplosion,
  copyText,
  DEFAULT_DOLL,
  doll,
  exploded,
  explodeMap,
  FIGURES,
  go,
  host,
  map,
  mountCanvas,
  playSound,
  reducedMotion,
  SAMPLE_GIFTS,
  STEPS,
  setGuest,
  setStep,
  stage,
  step,
  THUMBS,
  tile,
  timers,
  updateCountdowns,
} from "./prototype.js";

const SWATCHES = [
  ["--night", "#0b272e", "Noche", "Fondo de todo", "g"],
  ["--powder", "#d8322c", "Pólvora", "La acción. Una por pantalla.", "g"],
  ["--ember", "#ffb84d", "Brasa", "Luz, cuenta regresiva y foco"],
  ["--paper", "#fbf1de", "Papel", "Texto y opción elegida"],
  ["--horizon", "#1f6266", "Horizonte", "El cielo, abajo"],
  ["--night-2", "#123a42", "Noche 2", "Paneles"],
  ["--night-3", "#1c4f57", "Noche 3", "Fichas y campos"],
  ["--paper-2", "#b9cfca", "Papel 2", "Texto secundario"],
  ["--ink", "#1d1524", "Tinta", "Texto sobre papel"],
  ["--powder-dark", "#9d1d20", "Pólvora 2", "El canto del botón"],
];
const isLight = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  return r * 0.3 + g * 0.59 + b * 0.11 > 140;
};
function swatches() {
  $("#swatches").innerHTML = SWATCHES.map(([k, , n, u, c]) => {
    const h = getComputedStyle(document.documentElement).getPropertyValue(k).trim();
    return `<button type="button" class="${c || ""}" data-hex="${h}" style="--k:${h};--t:${isLight(h) ? "#1d1524" : "#fbf1de"}"><code>${k}<br>${h}</code><b>${n}</b>${u}</button>`;
  }).join("");
  $("#code-tokens").textContent = $("#code-tokens").textContent.replace(
    /(--[\w-]+): #[0-9a-f]{6}/g,
    (_, k) => `${k}: ${getComputedStyle(document.documentElement).getPropertyValue(k).trim()}`,
  );
}
$("#swatches").onclick = (e) => {
  const b = e.target.closest("button");
  if (b) copyText(b.dataset.hex, b.dataset.hex + " copiado");
};
for (const b of $$("[data-copy]")) b.onclick = () => copyText($("#" + b.dataset.copy).textContent, "Copiado");
function night(n, g = true) {
  if (n) document.documentElement.dataset.night = n;
  else delete document.documentElement.dataset.night;
  $$("#nights button").forEach((b) => {
    const s = b.dataset.n === n;
    b.setAttribute("aria-pressed", s);
    b.style.cssText = s ? "background:var(--paper);color:var(--ink)" : "";
  });
  swatches();
  if (g)
    try {
      localStorage.setItem("quema-night", n);
    } catch {}
}
$("#nights").onclick = (e) => {
  const b = e.target.closest("button");
  if (b) night(b.dataset.n);
};
let savedNight = "";
try {
  savedNight = localStorage.getItem("quema-night") || "";
} catch {}
night(savedNight, false);
$("#ds-cloths").innerHTML = CLOTH_COLORS.map(
  (t) =>
    `<span style="display:grid;justify-items:center;gap:6px;font-size:14px;font-weight:600"><span style="width:58px;height:58px;border-radius:50%;background:${DYES[t]};box-shadow:inset -7px -7px 0 #0003,inset 5px 5px 0 #fff3"></span>${CLOTH_NAMES[t]}</span>`,
).join("");
const MATERIALS = [
  ["suit", "Saco", "Piel del viejo"],
  ["cloth", "Tela", "Ropa de paca"],
  ["straw", "Paja", "Relleno y manos"],
  ["palm", "Palma", "Sombreros"],
  ["wood", "Madera", "Mecedora"],
  ["rubber", "Hule", "Botas y chinelas"],
];
$("#materials").innerHTML = MATERIALS.map(
  ([k, n, u]) =>
    `<div class="tile" style="cursor:default;padding:14px 8px">${`<i data-thumb="material-${k}" data-g="1" style="width:100px;height:100px"></i>`}${n}<span style="font-weight:500;color:var(--paper-2)">${u}</span></div>`,
).join("");
$("#catalog").innerHTML = Object.entries(PIECES)
  .map(
    ([c, d]) =>
      `<div><h4>${d.title}</h4><div class="tiles">${Object.entries(d.op)
        .filter(([k]) => k !== "none")
        .map(([k, o]) => `<div class="tile"><i data-thumb="${c}-${k}" style="width:96px;height:96px"></i>${o[0]}</div>`)
        .join("")}</div></div>`,
  )
  .join("");
$("#kit-tiles").innerHTML = [
  ["hat-strawHat", "Sombrero", 1],
  ["hat-cap", "Gorra", 0],
  ["hat-partyHat", "De fiesta", 0],
]
  .map(([k, n, s]) => tile(k, n, !!s, ""))
  .join("");
$("#kit-tiles").onclick = (e) => {
  const b = e.target.closest("button");
  if (b) for (const x of $$("#kit-tiles button")) x.setAttribute("aria-pressed", x === b);
};
$("#powder-cards").innerHTML = Object.entries(POWDER)
  .map(
    ([k, p]) =>
      `<button type="button" data-p="${k}"><i data-thumb="powder-${k}" style="width:70px;height:84px"></i><span><b>${p.n}</b>${p.d}</span></button>`,
  )
  .join("");
$("#powder-cards").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b || !stage) return;
  const t = $("#workshop");
  if (host !== $("#workshop-slot")) mountCanvas($("#workshop-slot"), WORKSHOP_FRAME);
  const r = t.getBoundingClientRect();
  if (r.top < 0 || r.top > innerHeight * 0.5)
    t.scrollIntoView({ block: "center", behavior: reducedMotion ? "auto" : "smooth" });
  stage.playEffect(b.dataset.p, stage.toWorld(0, 2.95, 0.1), playSound);
  stage.push = b.dataset.p === "bigBang" ? 0.2 : 0.08;
};
const WORKSHOP_FRAME = { tall: 6.4, wide: 5, y: 2.6 };

/* Thumbnails: rendered one at a time to keep phones responsive */
function setThumb(k, u) {
  THUMBS[k] = u;
  $$(`[data-thumb="${k}"]`).forEach((i) => {
    if (i.tagName === "IMG") return;
    const m = new Image();
    m.src = u;
    m.alt = "";
    m.dataset.thumb = k;
    m.style.cssText = i.style.cssText;
    i.replaceWith(m);
  });
}
async function renderThumbs() {
  if (!stage) return;
  const s = new ThumbStudio(220),
    pause = () => new Promise((r) => setTimeout(r, 12)),
    color = {
      strawHat: "powder",
      cap: "indigo",
      partyHat: "pink",
      headscarf: "mango",
      cotona: "white",
      plaid: "teal",
      stripes: "powder",
      floral: "pink",
      suit: "ink",
      solid: "indigo",
      pajama: "teal",
    };
  for (const k in POWDER) {
    setThumb("powder-" + k, s.powder(k));
    await pause();
  }
  for (const c in PIECES)
    for (const k in PIECES[c].op) {
      if (k === "none" && c === "hair") {
        setThumb("hair-none", s.piece("face", "asleep"));
        continue;
      }
      setThumb(c + "-" + k, s.piece(c, k, c === "pants" && k === "plaid" ? "leaf" : color[k]));
      await pause();
    }
  const B = (m, e) => [stuffedBall(0.6, 0.6, 0.6, m, 0, 0, 0, { wrinkle: 0.05, typeScale: e || 1 })];
  for (const [k, o] of [
    ["suit", B(M.burlapTex())],
    ["cloth", B(M.cloth("plaid", "teal"))],
    ["straw", [strawBunch(0, 0, 0, [0, 1, 0], 90, 0.7, 1.2)]],
    [
      "palm",
      [
        lathe(
          [
            [0.001, -0.5],
            [0.35, -0.42],
            [0.55, -0.1],
            [0.55, 0.15],
            [0.35, 0.42],
            [0.001, 0.5],
          ],
          M.palm(),
          0,
          0,
          0,
          48,
          [8, 2],
        ),
      ],
    ],
    [
      "wood",
      [
        lathe(
          [
            [0.001, -0.7],
            [0.2, -0.7],
            [0.24, -0.5],
            [0.12, -0.4],
            [0.32, -0.2],
            [0.32, 0],
            [0.12, 0.2],
            [0.24, 0.3],
            [0.2, 0.7],
            [0.001, 0.7],
          ],
          M.wood(),
          0,
          0,
          0,
          40,
        ),
      ],
    ],
    ["rubber", B(M.solid("mango", 0.25))],
  ]) {
    setThumb("material-" + k, s.photo(o));
    await pause();
  }
  s.end();
}
async function renderShots() {
  // landing photos, the three lights and the blueprint, from the same 3D scene
  if (!stage) return;
  const cv = document.createElement("canvas"),
    X = new DollScene(cv, { photo: 1 }),
    w = { ...DEFAULT_DOLL, gifts: SAMPLE_GIFTS };
  X.reducedMotion = false;
  X.resize(480, 600, 1);
  const capture = () => {
      X.draw();
      return cv.toDataURL("image/png");
    },
    light = (n) => {
      X.setLight(n);
      X.applyLight(1);
    },
    advance = (s) => {
      for (let i = 0; i < s * 30; i++) X.step(1 / 30);
    },
    pause = () => new Promise((r) => setTimeout(r, 30));
  X.frame = { tall: 6, wide: 4.7, y: 2.35 };
  X.setDoll(w, false);
  light("waiting");
  X.step(0.01);
  $("#shot-waiting").src = capture();
  await pause();
  for (let i = 0; i < SHOWCASE.length; i++) {
    X.setDoll({ ...w, gifts: SAMPLE_GIFTS.slice(0, (i % 3) + 1), ...SHOWCASE[i] }, false);
    X.spin = X.spinTarget = i % 2 ? 0.34 : -0.36;
    X.step(0.001);
    const u = capture();
    $("#showcase-" + i).src = u;
    if (i === 1) $("#step-photo-1").src = u;
    await pause();
  }
  X.resize(240, 300, 1);
  for (let i = 0; i < FIGURES.length; i++) {
    X.setDoll(FIGURES[i], false);
    X.spin = X.spinTarget = i % 2 ? 0.34 : -0.36;
    X.step(0.001);
    setThumb(`figure-${i}`, capture());
    await pause();
  }
  X.resize(480, 600, 1);
  X.spin = X.spinTarget = -0.42;
  X.frame = { tall: 3.5, wide: 2.9, y: 3.0, tilt: 0.08 };
  X.setDoll(
    {
      ...w,
      props: ["firecrackerNecklace"],
      gifts: [...SAMPLE_GIFTS, { type: "bigBang" }, { type: "fountain" }, { type: "rocket" }, { type: "romanCandle" }],
    },
    false,
  );
  X.step(0.001);
  $("#step-photo-2").src = capture();
  await pause();
  X.frame = { tall: 6, wide: 4.7, y: 2.35 };
  X.setDoll(w, false);
  X.explode([]);
  advance(0.98);
  light("midnight");
  X.zoom = 1;
  X.frame = { tall: 6.7, wide: 4.9, y: 2.75 };
  X.frameCamera();
  $("#shot-midnight").src = $("#step-photo-3").src = capture();
  await pause();
  advance(2.4);
  await pause();
  advance(3);
  light("dawn");
  X.zoom = 1;
  X.frame = { tall: 6, wide: 4.7, y: 2.35 };
  X.frameCamera();
  $("#shot-dawn").src = capture();
  await pause();
  X.reset();
  X.resize(600, 600, 1);
  X.frame = { tall: 5.6, wide: 4.9, y: 2.2, tilt: 0.05 };
  X.spin = X.spinTarget = 0;
  X.setDoll(
    {
      face: "happy",
      hair: "none",
      hat: "none",
      shirt: "cotona",
      shirtColor: "white",
      pants: "solid",
      pantsColor: "indigo",
      shoes: "flipFlops",
      props: [],
      gifts: [],
    },
    false,
  );
  light("waiting");
  X.zoom = 1;
  X.t = 0;
  X.step(0.001);
  X.world.rotation.y = 0;
  $("#flatten").src = capture();
  X.reset();
  X.r.dispose();
  X.r.forceContextLoss();
}

/* Routing: app steps open the prototype; the rest is landing or design system */
const APP_ROUTES = STEPS.map((p) => p[0]);
/* Landing */
$("#sample-notes").innerHTML = [
  ["Las deudas del súper", "Tía Nubia"],
  ["La clase de mate", "Kevin, el primo"],
  ["El dolor de rodilla", "La abuela"],
  ["El ex", "Anónimo de la cuadra"],
]
  .map(([q, n]) => `<li>${q}<small>${n}</small></li>`)
  .join("");
$("#map-section").append(map(false));
$("#explode-map-button").onclick = () => {
  playSound("tick");
  explodeMap($("#map-section"));
};
$("[data-guest]").onclick = () => setGuest(true);
const wide = matchMedia("(min-width:760px)"),
  renderHeroLogo = () => ($("#hero-logo").innerHTML = LOGO[wide.matches ? "horizontal" : "stacked"]());
wide.addEventListener("change", renderHeroLogo);
renderHeroLogo();
$("#ds-logo").innerHTML = $("#footer-logo").innerHTML = $("#brand").innerHTML = LOGO.horizontal();
$("#logos").innerHTML =
  `<article class="featured"><div class="logo-large">${LOGO.horizontal()}</div><div class="logo-variants"><div style="background:var(--paper)">${LOGO.horizontal("var(--ink)", "var(--powder)")}</div><div style="background:var(--paper)">${LOGO.horizontal("var(--ink)", "var(--ink)")}</div><div class="logo-icon" style="background:var(--powder)">${LOGO.icon()}</div><div class="logo-mini"><span style="background:var(--powder)">${LOGO.icon()}</span></div></div><div class="logo-stack"><div>${LOGO.stacked()}</div><div class="logo-note"><b>La tilde encendida</b><p>La tilde de Quemá es una mecha prendida. Dice qué se hace, y solo se lee bien en voseo.</p><div class="row">${[
    ["horizontal", "En una línea"],
    ["stacked", "En dos"],
    ["appIcon", "Icono"],
  ]
    .map(([k, n]) => `<button type="button" class="secondary" data-logo="${k}">${n}</button>`)
    .join("")}</div><p class="hint">Tocá uno para copiar su SVG.</p></div></div></article>`;
$("#logos").onclick = (e) => {
  const b = e.target.closest("[data-logo]");
  if (b) copyText(toStandaloneSvg(LOGO[b.dataset.logo]()), "SVG copiado");
};
const SHOWCASE = [
  { n: "Don Chepe" },
  {
    n: "La Vieja Chayo",
    face: "flirty",
    hair: "braids",
    hat: "headscarf",
    hatColor: "mango",
    shirt: "floral",
    shirtColor: "pink",
    pants: "pajama",
    pantsColor: "teal",
    shoes: "sneakers",
    props: ["glasses"],
    sign: "",
  },
  {
    n: "El Compadre",
    face: "grumpy",
    hair: "beard",
    hat: "cap",
    hatColor: "indigo",
    shirt: "stripes",
    shirtColor: "powder",
    pants: "plaid",
    pantsColor: "leaf",
    shoes: "rubberBoots",
    props: ["broom"],
    sign: "Me voy debiendo",
  },
  {
    n: "Papá Beto",
    face: "asleep",
    hair: "bun",
    hat: "none",
    shirt: "suit",
    shirtColor: "ink",
    pants: "solid",
    pantsColor: "ink",
    shoes: "dressShoes",
    props: ["radio"],
    sign: "",
  },
  {
    n: "El Fiestero",
    face: "wink",
    hair: "none",
    hat: "partyHat",
    hatColor: "pink",
    shirt: "cotona",
    shirtColor: "white",
    pants: "solid",
    pantsColor: "powder",
    shoes: "flipFlops",
    props: ["firecrackerNecklace"],
    sign: "",
  },
];
$("#showcase").innerHTML = SHOWCASE.map(
  (d, i) =>
    `<figure><div class="frame" data-light="waiting"><div class="sky"></div><img id="showcase-${i}" alt="${d.n}, viejo de ejemplo"></div><figcaption>${d.n}</figcaption></figure>`,
).join("");

function route() {
  const h = location.hash.slice(1),
    app = APP_ROUTES.includes(h),
    designSystem = !app && h && h !== "landing" && !!document.getElementById(h)?.closest("#design-system");
  const current = app ? "#build" : designSystem ? "#design-system" : "#landing";
  for (const a of $$(".view-tabs a")) {
    if (a.hash === current) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  if (app) return go(h);
  const changed = $("#design-system").hidden === designSystem || !$("#app").hidden;
  $("#app").hidden = true;
  $("#design-system").hidden = !designSystem;
  $("#landing").hidden = designSystem;
  document.body.style.overflow = "";
  timers.forEach(clearTimeout);
  for (const x of $$("#stage>:not(canvas)")) x.remove();
  setStep(designSystem ? "design-system" : "landing");
  $("#doll-canvas").style.visibility = "";
  if (stage) {
    if (exploded) clearExplosion();
    if (stage.burned) stage.reset();
    stage.setLight("waiting");
    stage.spinTarget = -0.42;
    stage.setDoll(doll, false);
    designSystem ? mountCanvas($("#workshop-slot"), WORKSHOP_FRAME) : mountCanvas($("#hero-slot"), HERO_FRAME);
  }
  if (changed) scrollTo(0, 0);
  if (designSystem && h !== "design-system") document.getElementById(h).scrollIntoView();
}
const HERO_FRAME = { tall: 5.35, wide: 4.7, y: 2.2 };
const visibilityObserver = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      if (!$("#app").hidden || !stage) return;
      if (e.isIntersecting)
        mountCanvas(
          e.target === $("#workshop") ? $("#workshop-slot") : $("#hero-slot"),
          e.target === $("#workshop") ? WORKSHOP_FRAME : HERO_FRAME,
        );
      else if (host && e.target.contains(host)) stage.stop();
    }),
  { threshold: 0.12 },
);
visibilityObserver.observe($(".hero"));
visibilityObserver.observe($("#workshop"));
addEventListener("hashchange", route);
route();
updateCountdowns();
const fontsReady = document.fonts?.load('40px "Bagel Fat One"') || Promise.resolve();
fontsReady
  .catch(() => {})
  .then(() => {
    if (stage) {
      if (stage.parts.sign) stage.parts.sign.userData.signature = null;
      stage.setDoll(doll, false);
    }
    setTimeout(() => (step === "landing" ? renderShots().then(renderThumbs) : renderThumbs().then(renderShots)), 300);
  });
