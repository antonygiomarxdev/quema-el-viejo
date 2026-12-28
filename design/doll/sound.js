/* Los sonidos, en un solo lugar.
   Para cambiar uno por una grabación, poné su archivo en RECORDINGS: `pop: "/sounds/pop.mp3"`.
   El que no tiene archivo, o no ha terminado de cargar, se hace con código y no hay nada que descargar */
export const RECORDINGS = {};

const board = { on: true, ctx: null, noise: null, loaded: {} };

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
  source.connect(filter).connect(gain).connect(ctx.destination);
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
  o.connect(gain).connect(ctx.destination);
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
  board.ctx = new AudioContext();
  board.noise = board.ctx.createBuffer(1, board.ctx.sampleRate * 2, board.ctx.sampleRate);
  const data = board.noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  for (const [name, url] of Object.entries(RECORDINGS)) {
    fetch(url)
      .then((r) => r.arrayBuffer())
      .then((bytes) => board.ctx.decodeAudioData(bytes))
      .then((sound) => {
        board.loaded[name] = sound;
      })
      .catch(() => {});
  }
}

export function playSound(name) {
  if (!board.on) return;
  try {
    open();
    if (!board.loaded[name]) return SOUNDS[name]?.();
    const source = board.ctx.createBufferSource();
    source.buffer = board.loaded[name];
    source.connect(board.ctx.destination);
    source.start();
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
