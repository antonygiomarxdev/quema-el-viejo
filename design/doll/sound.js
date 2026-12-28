/* Los sonidos, en un solo lugar. Son grabaciones de pólvora de verdad: están en `design/sounds/`,
   y de quién es cada una, en CREDITS.md.
   Cada línea es un sonido: cuántas tomas tiene (`burst-1.mp3`, `burst-2.mp3`…), qué tan fuerte suena
   y cuánto cambia de tono cada vez, para que dos truenos seguidos no suenen iguales.
   El que no está aquí, o no ha cargado, se hace con código */
export const RECORDINGS = {
  snap: { takes: 4, volume: 0.6, vary: 0.14 },
  pop: { takes: 3, volume: 0.55, vary: 0.1 },
  crack: { takes: 2, volume: 0.85, vary: 0.06 },
  burst: { takes: 3, volume: 0.85, vary: 0.08 },
  whistle: { takes: 1, volume: 0.28, vary: 0.08 },
  hiss: { takes: 1, volume: 0.55, vary: 0.05 },
  buzz: { takes: 1, volume: 0.45, vary: 0.08 },
  launch: { takes: 1, volume: 0.5, vary: 0.12 },
  quake: { takes: 1, volume: 1, vary: 0.03 },
  boom: { takes: 1, volume: 1, vary: 0 },
};
const fileOf = (name, take) => new URL(`../sounds/${name}-${take}.mp3`, import.meta.url).href;

const board = { on: true, ctx: null, out: null, noise: null, loaded: {}, last: {} };

/* Ruido que se apaga: `type` es el filtro, `f` por dónde empieza y `rise` cuánto tarda en subir */
function noise(dur, vol, f, type = "lowpass", rise = 0) {
  const { ctx } = board;
  const n = ctx.currentTime;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = board.noise;
  filter.type = type;
  filter.frequency.setValueAtTime(f, n);
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, f * 0.2), n + dur);
  gain.gain.setValueAtTime(rise ? 0.0001 : vol, n);
  if (rise) gain.gain.linearRampToValueAtTime(vol, n + rise);
  gain.gain.exponentialRampToValueAtTime(0.0001, n + dur);
  source.connect(filter).connect(gain).connect(board.out);
  source.start(n, Math.random());
  source.stop(n + dur);
}
/* Un tono que va de `a` a `b` */
function tone(a, b, dur, vol, wave = "sine") {
  const { ctx } = board;
  const n = ctx.currentTime;
  const o = ctx.createOscillator();
  const gain = ctx.createGain();
  o.type = wave;
  o.frequency.setValueAtTime(a, n);
  o.frequency.exponentialRampToValueAtTime(b, n + dur);
  gain.gain.setValueAtTime(vol, n);
  gain.gain.exponentialRampToValueAtTime(0.0001, n + dur);
  o.connect(gain).connect(board.out);
  o.start(n);
  o.stop(n + dur);
}

export const SOUNDS = {
  pop: () => noise(0.09, 0.22, 3800, "bandpass"),
  // un truenito seco, de triquitraca
  snap: () => noise(0.05, 0.3, 2600 + Math.random() * 2600, "bandpass"),
  // el triángulo
  crack: () => {
    noise(0.13, 0.55, 5200, "highpass");
    noise(0.1, 0.35, 1400);
  },
  burst: () => {
    noise(0.7, 0.4, 900);
    tone(130, 45, 0.4, 0.35);
  },
  whistle: () => tone(500, 2300, 0.62, 0.06),
  hiss: () => noise(1.7, 0.13, 6500, "highpass", 0.1),
  // el cachiflín corriendo por el piso
  buzz: () => {
    noise(1.5, 0.12, 4200, "bandpass", 0.05);
    tone(900, 320, 0.35, 0.05, "sawtooth");
    tone(420, 1100, 0.9, 0.035, "sawtooth");
  },
  // la vela romana cuando escupe una bola
  launch: () => SOUNDS.plop(),
  // al poner una pieza
  plop: () => {
    tone(190, 70, 0.16, 0.28);
    noise(0.12, 0.12, 1500);
  },
  // la mata suegra: se siente más de lo que se oye
  quake: () => {
    noise(2.2, 0.9, 480);
    tone(74, 22, 1.4, 0.9);
    noise(0.16, 0.5, 3600);
  },
  // el viejo
  boom: () => {
    noise(1.9, 0.75, 650);
    tone(95, 28, 1.1, 0.7);
  },
  tick: () => tone(880, 700, 0.08, 0.1, "triangle"),
};

function open() {
  if (board.ctx) return;
  const ctx = new AudioContext();
  board.ctx = ctx;
  // muchos truenos a la vez se pasan del límite: esto los aprieta en vez de dejar que raspen
  board.out = ctx.createDynamicsCompressor();
  board.out.threshold.value = -12;
  board.out.ratio.value = 8;
  board.out.attack.value = 0.002;
  board.out.release.value = 0.18;
  board.out.connect(ctx.destination);
  board.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = board.noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  for (const [name, { takes }] of Object.entries(RECORDINGS)) for (let i = 1; i <= takes; i++) load(name, i);
}
async function load(name, take) {
  try {
    const file = await fetch(fileOf(name, take));
    if (!file.ok) return;
    const sound = await board.ctx.decodeAudioData(await file.arrayBuffer());
    board.loaded[name] = [...(board.loaded[name] ?? []), sound];
  } catch {
    /* sin la grabación suena el de código */
  }
}
/* Una toma al azar, que no sea la de hace un momento */
function record(name, takes) {
  const { ctx } = board;
  const { volume, vary } = RECORDINGS[name];
  const others = takes.filter((t) => t !== board.last[name]);
  const take = (others.length ? others : takes)[Math.floor(Math.random() * (others.length || takes.length))];
  board.last[name] = take;
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = take;
  source.playbackRate.value = 1 + (Math.random() * 2 - 1) * vary;
  gain.gain.value = volume * (1 - Math.random() * vary);
  source.connect(gain).connect(board.out);
  source.start();
}

export function playSound(name) {
  if (!board.on) return;
  try {
    open();
    const takes = board.loaded[name];
    if (takes) record(name, takes);
    else SOUNDS[name]?.();
  } catch {
    /* aquí no hay sonido */
  }
}
export const isSoundOn = () => board.on;
export const setSound = (on) => {
  board.on = on;
  if (on) playSound("tick");
};
/* El teléfono solo deja sonar después de un toque */
export const wakeSound = () => {
  try {
    open();
    if (board.ctx.state === "suspended") board.ctx.resume();
  } catch {
    /* aquí no hay sonido */
  }
};
