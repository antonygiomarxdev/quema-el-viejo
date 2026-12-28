/* Las formas básicas y el acabado. Con esto se hacen todas las piezas del viejo y toda la pólvora */
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t;
const both = (f) => [...f(-1), ...f(1)];

/* ---------- Formas ---------- */

/* Suaviza un perfil de puntos [x, y] */
const round = (pts, n = 7) =>
  new THREE.CatmullRomCurve3(
    pts.map(([x, y]) => V(x, y, 0)),
    false,
    "centripetal",
  )
    .getPoints((pts.length - 1) * n)
    .map((p) => new THREE.Vector2(Math.max(0.0001, p.x), p.y));
// Cuántos lados tiene todo: con menos pesa menos, hasta que el borde se ve con esquinas
const FINE = 0.86;
const sides = (n) => Math.max(5, Math.round(n * FINE));
/* Una pieza torneada: el perfil gira alrededor del eje */
const turned = (pts, m, n = 72) => part(new THREE.LatheGeometry(round(pts, 6), sides(n)), m);
function part(g, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
/* Una bola, que se estira con `s` */
const ball = (r, m, x, y, z, s = [1, 1, 1], n = 28) => {
  const o = part(new THREE.SphereGeometry(r, sides(n), sides(n * 0.7)), m, x, y, z);
  o.scale.set(...s);
  return o;
};
/* Una extremidad: un tubo que cambia de grosor en el camino y termina redondo */
function limb(pts, radii, m, o = {}) {
  const seg = sides(o.seg || 32),
    rad = sides(o.rad || 18),
    c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))),
    g = new THREE.TubeGeometry(c, seg, 1, rad),
    p = g.attributes.position,
    v = V(),
    f = o.flat || [1, 1, 1];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg,
      at = c.getPointAt(t),
      k = t * (radii.length - 1),
      a = Math.min(radii.length - 2, Math.floor(k)),
      w = k - a,
      s = w * w * (3 - 2 * w);
    let r = mix(radii[a], radii[a + 1], s);
    const end = Math.min(t, 1 - t) * c.getLength();
    if (end < r) r = Math.sqrt(Math.max(0, r * r - (r - end) ** 2)) || 0.0005;
    for (let j = 0; j <= rad; j++) {
      const n = i * (rad + 1) + j;
      v.fromBufferAttribute(p, n)
        .sub(at)
        .multiplyScalar(r)
        .multiply(V(...f))
        .add(at);
      p.setXYZ(n, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  const q = g.attributes.normal;
  for (let i = 0; i <= seg; i++) {
    const a = i * (rad + 1),
      b = a + rad;
    v.fromBufferAttribute(q, a).add(V().fromBufferAttribute(q, b)).normalize();
    q.setXYZ(a, v.x, v.y, v.z);
    q.setXYZ(b, v.x, v.y, v.z);
  }
  return part(g, m);
}

/* ---------- Acabado ---------- */

/* Cada color se hace una sola vez y todas las piezas lo comparten. `lines` es para piezas repetidas, `two` se ve por los dos lados */
const store = {};
const satin = (color, r = 0.42, metal = 0, more = "") =>
  (store[dye(color) + r + metal + more] ||= new THREE.MeshStandardMaterial({
    color: dye(color),
    roughness: r,
    metalness: metal,
    side: more === "two" ? 2 : 0,
    vertexColors: more !== "lines",
  }));
const gold = (more) => satin("#e2ae54", 0.26, 0.92, more);
const SKIN = "#cf9a72",
  BONE = "#e6d8bc",
  INK = "#2a2228",
  WHITE = "#f4eee0",
  RED = "#a8332a";

/* Un aro dorado y una mecha, para la pólvora */
const ring = (r, y) => {
  const o = part(new THREE.TorusGeometry(r, 0.011, 8, 48), gold(), 0, y, 0);
  o.rotation.x = Math.PI / 2;
  return o;
};
const wick = (y) =>
  limb(
    [
      [0, y - 0.02, 0],
      [0.01, y + 0.06, 0],
      [0.05, y + 0.12, 0.01],
    ],
    [0.012, 0.012, 0.014],
    gold(),
    { rad: 8, seg: 12 },
  );

/* Los colores a elegir en sombrero, camisa y pantalón */
export const DYES = {
  brick: "#a2483b",
  ochre: "#b98338",
  jade: "#4a7f74",
  indigo: "#43607f",
  navy: "#33505f",
  rose: "#b9777a",
  bone: "#dccdb0",
};
export const CLOTH_NAMES = {
  brick: "Ladrillo",
  ochre: "Ocre",
  jade: "Jade",
  indigo: "Añil",
  navy: "Azul noche",
  rose: "Rosa viejo",
  bone: "Hueso",
};
export const CLOTH_COLORS = Object.keys(DYES);
/* Acepta un nombre de DYES o un color */
const dye = (color) => DYES[color] || color;

export {
  BONE,
  ball,
  both,
  dye,
  gold,
  INK,
  limb,
  mix,
  part,
  RED,
  ring,
  round,
  SKIN,
  satin,
  store,
  turned,
  V,
  WHITE,
  wick,
};
