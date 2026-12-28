/* The street where he burns, in 3D: houses with tile roofs, cables with colored bulbs, the pavers and the volcano at the
   end. It is only for the burn: from day to day, the same street is painted flat behind him (sky.js).
   It has no lights of its own. It takes them from `lights`, so the blast washes over the walls for almost nothing */
import * as THREE from "three";
import { paintSky } from "./sky.js";

const LOW = -0.345;
/* How many lights the walls and the ground notice at once: the blast and three more */
const MOST_LIGHTS = 4;
const WALLS = ["#c9764f", "#d9a55a", "#4f8f90", "#b9616a", "#e0cfa8", "#5a7fa6", "#8f9f63"];
const TILES = ["#8f4634", "#7d3d33", "#96523a"];
const BULBS = ["#ffd27a", "#ff8f7a", "#7fe0c4", "#8fb0ff", "#fff0c8"];
const dice = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/* What the walls and the ground share: the light of the night, that of the blast, and the haze of the distance */
const LIT = `
uniform vec4 lights[${MOST_LIGHTS}];uniform vec3 hue[${MOST_LIGHTS}];uniform vec3 haze;uniform float far;
vec3 lit(vec3 p,vec3 n){vec3 s=vec3(0.);for(int i=0;i<${MOST_LIGHTS};i++){vec3 d=lights[i].xyz-p;float r=length(d);
s+=hue[i]*lights[i].w*(.28+.72*max(0.,dot(n,d/r)))/(1.+r*r*.018);}return s;}
vec3 away(vec3 c,vec3 p){float k=smoothstep(20.,far,length(p-cameraPosition));return mix(c,haze,k*.82);}`;

export class Street {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    this.lights = Array.from({ length: MOST_LIGHTS }, () => new THREE.Vector4(0, 2, 0, 0));
    this.hue = Array.from({ length: MOST_LIGHTS }, () => new THREE.Color(1, 0.55, 0.22));
    this.shared = {
      lights: { value: this.lights },
      hue: { value: this.hue },
      haze: { value: new THREE.Color(0.055, 0.17, 0.2) },
      far: { value: 78 },
      wave: { value: 0 }, // how far the blast has got: windows light up as it goes by
      glow: { value: 0 }, // how much the sky answers
    };
    this.ground();
    this.houses();
    this.cables();
    this.sky();
    scene.add(this.group);
  }
  ground() {
    const m = new THREE.ShaderMaterial({
      uniforms: { ...this.shared, burnt: { value: 0 } },
      vertexShader:
        "varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
      fragmentShader: `varying vec3 p;uniform float wave;uniform float burnt;${LIT}
float hex(vec2 q){q=abs(q);return max(q.x*.5+q.y*.866,q.x);}
void main(){vec2 q=p.xz*1.55;vec2 r=vec2(1.,1.732),h=r*.5;vec2 a=mod(q,r)-h,b=mod(q-h,r)-h;vec2 g=dot(a,a)<dot(b,b)?a:b;
vec2 id=q-g;float edge=smoothstep(.5,.44,hex(g));float near=1.-smoothstep(9.,24.,length(p-cameraPosition));
float tone=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);float road=step(abs(mod(p.x+11.,22.)-11.),4.7);
vec3 c=mix(vec3(.047,.135,.16),vec3(.062,.165,.19),road);c*=mix(1.,(.72+.28*edge)*(.86+.28*tone),near);
float d=length(p.xz);c*=1.-.75*burnt*smoothstep(5.5,1.6,d);
c+=(.55*(.7+.3*edge)*(.8+.4*tone*near)*vec3(.62,.5,.42)*(1.-.5*burnt*smoothstep(5.5,1.6,d)))*lit(p,vec3(0.,1.,0.));
float ring=exp(-pow((d-wave)/(1.2+wave*.05),2.))*step(.01,wave)*exp(-wave*.045);c+=vec3(1.,.62,.3)*ring*.5;
gl_FragColor=vec4(away(c,p),1.);}`,
    });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(260, 200).rotateX(-Math.PI / 2), m);
    o.position.set(0, LOW, -40);
    this.floor = m;
    this.group.add(o);
  }
  houses() {
    const P = [],
      N = [],
      C = [],
      W = [],
      roll = dice(4127),
      tint = new THREE.Color();
    // `win` says when a window lights up: 0 it is no window, up to 1 it is on from the start, and more, when the blast wakes them
    const quad = (a, b, c, d, color, win = 0) => {
      const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
      tint.set(color);
      for (const v of [a, b, c, a, c, d]) {
        P.push(v.x, v.y, v.z);
        N.push(n.x, n.y, n.z);
        C.push(tint.r, tint.g, tint.b);
        W.push(win);
      }
    };
    /* `x` is where its front is, `side` which way it looks, and `z` where it starts */
    const house = (x, side, z, wide, tall, roof, deep) => {
      const v = (q, y, e) => new THREE.Vector3(x - side * q, LOW + y, side > 0 ? z + wide * (1 - e) : z + wide * e),
        wall = WALLS[Math.floor(roll() * WALLS.length)],
        tile = TILES[Math.floor(roll() * TILES.length)];
      quad(v(0, 0, 0), v(0, 0, 1), v(0, tall, 1), v(0, tall, 0), wall);
      quad(v(deep, 0, 0), v(0, 0, 0), v(0, tall, 0), v(deep, tall, 0), wall);
      quad(v(0, 0, 1), v(deep, 0, 1), v(deep, tall, 1), v(0, tall, 1), wall);
      const mid = deep / 2,
        top = tall + roof;
      quad(v(-0.55, tall - 0.16, -0.03), v(-0.55, tall - 0.16, 1.03), v(mid, top, 1.03), v(mid, top, -0.03), tile);
      quad(
        v(mid, top, -0.03),
        v(mid, top, 1.03),
        v(deep + 0.4, tall - 0.1, 1.03),
        v(deep + 0.4, tall - 0.1, -0.03),
        tile,
      );
      quad(v(deep, tall, 0), v(0, tall, 0), v(mid, top, 0), v(mid, top, 0), wall);
      quad(v(0, tall, 1), v(deep, tall, 1), v(mid, top, 1), v(mid, top, 1), wall);
      // a door and its windows, each with its frame
      const n = wide > 5.4 ? 4 : 3,
        door = Math.floor(roll() * n);
      for (let i = 0; i < n; i++) {
        const c = (i + 0.5) / n,
          h = 0.62 / wide,
          low = i === door ? 0 : tall * 0.34,
          high = tall * 0.76,
          on = roll(),
          win = on < 0.17 ? 0.5 : on < 0.8 ? 1 + roll() : 0.001;
        quad(
          v(-0.03, low, c - h * 1.25),
          v(-0.03, low, c + h * 1.25),
          v(-0.03, high + 0.12, c + h * 1.25),
          v(-0.03, high + 0.12, c - h * 1.25),
          "#e9dcc0",
        );
        quad(v(-0.06, low, c - h), v(-0.06, low, c + h), v(-0.06, high, c + h), v(-0.06, high, c - h), "#33242a", win);
      }
    };
    for (const street of [0, -22, 22, -44, 44])
      for (const side of [1, -1])
        for (let z = street ? 8 : 26; z > -66; ) {
          const wide = 4.4 + roll() * 2.2;
          z -= wide + 0.12;
          if (Math.abs(((((z + wide / 2 + 9) % 24) + 24) % 24) - 12) > 9.4) {
            z -= 1.6;
            continue; // a street crosses here
          }
          house(street - side * 6.4, side, z, wide, 2.9 + roll() * 0.9, 1.1 + roll() * 0.5, 4.3);
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("tone", new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute("win", new THREE.Float32BufferAttribute(W, 1));
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: this.shared,
      vertexShader: `attribute vec3 tone;attribute float win;uniform float wave;varying vec3 c;varying vec3 p;varying float w;${LIT}
void main(){p=position;vec3 n=normal;c=tone*(vec3(.16,.27,.31)+vec3(.2,.3,.34)*max(0.,dot(n,normalize(vec3(-.45,.8,.4))))+vec3(1.25,1.15,1.05)*lit(p,n));
w=win<.01?0.:win<=1.?1.:smoothstep(0.,3.,wave-length(p.xz)-(win-1.)*14.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 c;varying vec3 p;varying float w;${LIT}
void main(){gl_FragColor=vec4(mix(away(c,p),vec3(1.,.72,.36),w),1.);}`,
    });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    this.group.add(o);
  }
  cables() {
    const line = [],
      spots = [],
      tones = [],
      tint = new THREE.Color(),
      roll = dice(977);
    const hang = (a, b, sag, bulbs) => {
      let last = a;
      for (let i = 1; i <= 14; i++) {
        const k = i / 14,
          p = a.clone().lerp(b, k);
        p.y -= Math.sin(k * Math.PI) * sag;
        line.push(...last.toArray(), ...p.toArray());
        if (bulbs && i < 14) {
          spots.push(p.x, p.y - 0.13, p.z);
          tint.set(BULBS[Math.floor(roll() * BULBS.length)]);
          tones.push(tint.r, tint.g, tint.b);
        }
        last = p;
      }
    };
    const v = (x, y, z) => new THREE.Vector3(x, LOW + y, z),
      posts = [];
    for (let z = 15; z > -62; z -= 12) {
      for (const s of [-1, 1]) {
        posts.push([s * 5.25, z]);
        for (const y of [6.9, 6.5]) hang(v(s * 5.25, y, z), v(s * 5.25, y, z - 12), 0.45);
      }
      hang(v(-5.25, 6.2, z), v(5.25, 6.2, z - 4), 1.2, true);
      hang(v(-5.25, 6.1, z - 7), v(5.25, 6.1, z - 5), 1.4, true);
    }
    const wires = new THREE.BufferGeometry();
    wires.setAttribute("position", new THREE.Float32BufferAttribute(line, 3));
    this.group.add(new THREE.LineSegments(wires, new THREE.LineBasicMaterial({ color: "#07171d", toneMapped: false })));
    const post = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.07, 0.1, 7.4, 7),
        new THREE.MeshBasicMaterial({ color: "#0b2229", toneMapped: false }),
        posts.length,
      ),
      at = new THREE.Matrix4();
    for (const [i, [x, z]] of posts.entries()) post.setMatrixAt(i, at.makeTranslation(x, LOW + 3.7, z));
    post.frustumCulled = false;
    this.group.add(post);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
    g.setAttribute("tone", new THREE.Float32BufferAttribute(tones, 3));
    this.bulbs = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { e: { value: 1 }, on: { value: 1 } },
      vertexShader:
        "attribute vec3 tone;uniform float e;uniform float on;varying vec3 c;void main(){c=tone*on;vec4 m=viewMatrix*vec4(position,1.);gl_PointSize=min(90.,e*.62/-m.z);gl_Position=projectionMatrix*m;}",
      fragmentShader:
        "varying vec3 c;void main(){float x=smoothstep(.5,0.,length(gl_PointCoord-.5));gl_FragColor=vec4(c*(x*x*.7+pow(x,9.)*1.6),x);}",
    });
    const dots = new THREE.Points(g, this.bulbs);
    dots.frustumCulled = false;
    this.group.add(dots);
  }
  sky() {
    const w = 1024,
      h = 1408,
      c = document.createElement("canvas"),
      wide = 100,
      unit = 118,
      low = 0.9;
    c.width = w;
    c.height = h;
    paintSky(c.getContext("2d"), w, h, { low, unit, middle: 0.4 });
    const map = new THREE.CanvasTexture(c),
      tall = (wide * h) / w,
      sunk = 3.4, // the painted houses stay behind the real ones
      z = -72;
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
    const o = new THREE.Mesh(
      new THREE.PlaneGeometry(wide * 1.6, tall),
      new THREE.ShaderMaterial({
        uniforms: { ...this.shared, map: { value: map }, low: { value: 1 - low } },
        vertexShader:
          "varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 q;uniform sampler2D map;uniform float glow;uniform float low;
void main(){vec2 u=vec2(.5+(q.x-.5)*1.6,q.y);u.x=abs(mod(u.x+1.,2.)-1.);vec3 c=texture2D(map,u).rgb;float y=max(0.,q.y-low);
c+=vec3(1.,.42,.16)*glow*exp(-y*7.)*.55+vec3(.5,.2,.35)*glow*exp(-y*2.4)*.16;gl_FragColor=vec4(c,1.);}`,
      }),
    );
    o.position.set(0, LOW - sunk + tall * (low - 0.5), z);
    this.group.add(o);
    // where the volcano opens
    this.mouth = new THREE.Vector3(
      ((0.4 - 0.5) * w + unit * 1.52) * (wide / w),
      LOW - sunk + 2.05 * unit * (wide / w),
      z + 1,
    );
  }
}
