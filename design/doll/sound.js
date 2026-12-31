/* All the sounds in one place. They are recordings of real gunpowder: the files are in `design/sounds/`,
   and who made each one, in CREDITS.md.
   Each line is a sound: how many takes it has (`burst-1.mp3`, `burst-2.mp3`…), how loud it plays
   and how much the pitch varies each time, so two bangs in a row never sound the same.
   Any sound missing here, or not loaded yet, is made with code */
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
  butterfly: { takes: 1, volume: 0.5, vary: 0.04 },
  glitter: { takes: 1, volume: 0.55, vary: 0.05 },
  far: { takes: 3, volume: 0.9, vary: 0.12 },
  rooster: { takes: 1, volume: 0.5, vary: 0 },
};
const fileOf = (name, take) => new URL(`../sounds/${name}-${take}.mp3`, import.meta.url).href;

const board = { on: true, ctx: null, end: null, out: null, noise: null, loaded: {}, last: {} };

/* Fading noise: `type` is the filter, `f` where it starts and `rise` how long it takes to build up */
function noise(dur, vol, f, type = "lowpass", rise = 0, to = f * 0.2) {
  const { ctx } = board;
  const n = ctx.currentTime;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = board.noise;
  filter.type = type;
  filter.frequency.setValueAtTime(f, n);
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, to), n + dur);
  gain.gain.setValueAtTime(rise ? 0.0001 : vol, n);
  if (rise) gain.gain.linearRampToValueAtTime(vol, n + rise);
  gain.gain.exponentialRampToValueAtTime(0.0001, Math.max(n + dur, n + rise + 0.05));
  source.connect(filter).connect(gain).connect(board.out);
  source.loop = true;
  source.start(n, Math.random());
  source.stop(n + dur + 0.05);
}
/* A tone that goes from `a` to `b` */
function tone(a, b, dur, vol, wave = "sine", wait = 0) {
  const { ctx } = board;
  const n = ctx.currentTime + wait;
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
  // a dry little bang, from a triquitraca
  snap: () => noise(0.05, 0.3, 2600 + Math.random() * 2600, "bandpass"),
  // the triángulo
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
  // the cachiflín running on the ground
  buzz: () => {
    noise(1.5, 0.12, 4200, "bandpass", 0.05);
    tone(900, 320, 0.35, 0.05, "sawtooth");
    tone(420, 1100, 0.9, 0.035, "sawtooth");
  },
  // the roman candle spitting out a ball
  launch: () => SOUNDS.plop(),
  // when a piece is added
  plop: () => {
    tone(190, 70, 0.16, 0.28);
    noise(0.12, 0.12, 1500);
  },
  // the mata suegra: felt more than heard
  quake: () => {
    noise(2.2, 0.9, 480);
    tone(74, 22, 1.4, 0.9);
    noise(0.16, 0.5, 3600);
  },
  // the viejo
  boom: () => {
    noise(1.9, 0.75, 650);
    tone(95, 28, 1.1, 0.7);
  },
  // the mariposa, spinning faster and faster
  butterfly: () => {
    noise(3, 0.12, 5200, "bandpass", 0.4);
    tone(260, 1500, 3, 0.05, "triangle");
  },
  // little lights that crackle as they fall
  glitter: () => noise(1.6, 0.1, 8000, "highpass", 0.1),
  // the ones from other streets
  far: () => noise(1.2, 0.3, 320),
  tick: () => tone(880, 700, 0.08, 0.1, "triangle"),
};

/* Every sound goes through here. Many bangs at once add up to far more than a phone can play, and its speaker breaks.
   So: first something that holds the loud ones back without flattening them, then the level (about -14 LUFS in the middle
   of the show, like any video), and at the end a ceiling that nothing goes over, with rounded corners so it can't be heard */
const LEVEL = 0.78; // the browser's compressor turns everything up by itself, and this takes it back
const CEILING = 0.8; // 1.9 dB under the top: a speaker, or a video made from this, still has room
const ROOM = 4; // how many times over the ceiling something can arrive and still be rounded
function master(ctx) {
  const press = ctx.createDynamicsCompressor();
  press.threshold.value = -16;
  press.knee.value = 10;
  press.ratio.value = 4;
  press.attack.value = 0.004;
  press.release.value = 0.2;
  const level = ctx.createGain();
  level.gain.value = LEVEL / ROOM;
  const roof = ctx.createWaveShaper(),
    curve = new Float32Array(4097),
    straight = CEILING * 0.55;
  for (let i = 0; i < curve.length; i++) {
    const x = ((i / (curve.length - 1)) * 2 - 1) * ROOM,
      a = Math.abs(x),
      left = CEILING - straight;
    curve[i] = a <= straight ? x : Math.sign(x) * (straight + left * Math.tanh((a - straight) / left));
  }
  roof.curve = curve;
  roof.oversample = "4x";
  press.connect(level).connect(roof).connect(ctx.destination);
  return press;
}

/* The night of the 31st: several recordings at once, slower and deeper than they are, over tones that are felt more than
   heard. `loud` goes from 0 to 1 */
const MIXES = {
  // the count in the sky, one each second
  beat: (loud) => {
    tone(130, 50, 0.32, 0.5 * loud);
    tone(620, 540, 0.12, 0.05 * loud, "triangle");
  },
  bell: (loud) => {
    for (const [f, dur, vol] of [
      [196, 3.4, 0.16],
      [392.6, 2.4, 0.1],
      [470, 1.8, 0.07],
      [588, 1.4, 0.05],
      [786, 1, 0.04],
    ])
      tone(f, f * 0.998, dur, vol * loud);
  },
  // under the whole last minute, a low note that never stops growing
  drone: (loud) => {
    const { ctx } = board,
      n = ctx.currentTime,
      long = 58;
    for (const [f, vol, wave] of [
      [41, 0.2, "sine"],
      [41.7, 0.2, "sine"],
      [82.5, 0.07, "triangle"],
      [165.6, 0.02, "sawtooth"],
    ]) {
      const o = ctx.createOscillator(),
        gain = ctx.createGain();
      o.type = wave;
      o.frequency.setValueAtTime(f, n);
      o.frequency.exponentialRampToValueAtTime(f * 1.34, n + long);
      gain.gain.setValueAtTime(vol * 0.08 * loud, n);
      gain.gain.exponentialRampToValueAtTime(vol * loud, n + long);
      o.connect(gain).connect(board.out);
      o.start(n);
      o.stop(n + long);
    }
  },
  // he grows: the ground gives way
  grow: (loud) => {
    recorded("boom", 0.5 * loud, { rate: 0.8, low: 420 });
    recorded("quake", 0.35 * loud, { rate: 0.9 });
    tone(72, 26, 1.5, 0.6 * loud);
  },
  // everything stops at once, and the light of the town goes into him
  pull: (loud) => {
    hush();
    noise(1.35, 0.2 * loud, 240, "bandpass", 1.2, 1500);
    tone(5200, 5150, 1.9, 0.008 * loud);
  },
  heart: (loud) => {
    tone(76, 40, 0.28, 0.75 * loud);
    tone(70, 38, 0.24, 0.5 * loud, "sine", 0.19);
  },
  // the blow, in slow motion
  blast: (loud) => {
    hush();
    recorded("boom", 1.1 * loud);
    recorded("boom", loud, { rate: 0.5 });
    recorded("quake", 0.9 * loud, { rate: 0.55 });
    recorded("crack", 0.9 * loud, { rate: 0.7 });
    tone(92, 24, 2.9, 0.95 * loud);
    noise(2.9, 0.5 * loud, 520);
  },
  // time comes back: the second one, and its echo against the houses
  again: (loud) => {
    recorded("quake", 1.1 * loud);
    recorded("boom", loud);
    recorded("crack", 0.8 * loud);
    tone(82, 22, 1.8, 0.9 * loud);
    for (const [wait, vol] of [
      [0.55, 0.45],
      [1.05, 0.3],
      [1.75, 0.18],
    ])
      recorded("boom", vol * loud, { wait, low: 700 });
  },
};
/* A recording made slower (`rate`), muffled (`low`) or later (`wait`). If it isn't here yet, the one made with code */
function recorded(name, loud, o) {
  const takes = board.loaded[name];
  if (takes) record(name, takes, loud, o);
  else SOUNDS[name]?.();
}
/* Cuts whatever was still sounding */
function hush() {
  const { ctx, out, end } = board,
    n = ctx.currentTime;
  out.gain.setValueAtTime(1, n);
  out.gain.linearRampToValueAtTime(0.0001, n + 0.06);
  board.out = ctx.createGain();
  board.out.connect(end);
}

function open() {
  if (board.ctx) return;
  const ctx = new AudioContext();
  board.ctx = ctx;
  board.end = master(ctx);
  board.out = ctx.createGain();
  board.out.connect(board.end);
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
    /* without the recording, the one made with code plays */
  }
}
/* A random take, but not the last one played */
function record(name, takes, loud, { rate = 1, wait = 0, low = 0 } = {}) {
  const { ctx } = board;
  const { volume, vary } = RECORDINGS[name];
  const others = takes.filter((t) => t !== board.last[name]);
  const take = (others.length ? others : takes)[Math.floor(Math.random() * (others.length || takes.length))];
  board.last[name] = take;
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = take;
  source.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary);
  gain.gain.value = loud * volume * (1 - Math.random() * vary);
  gain.connect(board.out);
  if (low) {
    const filter = ctx.createBiquadFilter();
    filter.frequency.value = low;
    source.connect(filter).connect(gain);
  } else source.connect(gain);
  source.start(ctx.currentTime + wait);
}

/* `loud` goes from 0 to 1 */
export function playSound(name, loud = 1) {
  if (!board.on) return;
  try {
    open();
    const takes = board.loaded[name];
    if (MIXES[name]) MIXES[name](loud);
    else if (takes) record(name, takes, loud);
    else SOUNDS[name]?.();
  } catch {
    /* no sound here */
  }
}
export const isSoundOn = () => board.on;
export const setSound = (on) => {
  board.on = on;
  if (on) playSound("tick");
};
/* Phones only allow sound after a tap */
export const wakeSound = () => {
  try {
    open();
    if (board.ctx.state !== "running") board.ctx.resume(); // an iPhone says "interrupted" after being locked
  } catch {
    /* no sound here */
  }
};
/* Whether the phone already lets the page play */
export const isSoundAwake = () => board.ctx?.state === "running";
