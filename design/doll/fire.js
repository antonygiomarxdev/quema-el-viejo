/* Fire and smoke with volume, made of the same clay as him: lumps that swell, cool down from white to brick to smoke, and
   break up. They are all one drawing, so a hundred cost the same as one. Each lump knows where it is at any moment of its
   life, so the show can go slow or jump ahead */
import * as THREE from "three";

const MOST = 130;

export class Fire {
  /* `fine` is how round each lump is, from 3 to 6 */
  constructor(scene, fine = 6) {
    this.t = 0;
    this.list = [];
    const ball = new THREE.IcosahedronGeometry(1, fine),
      g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", ball.attributes.position);
    this.where = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    this.how = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    g.setAttribute("where", this.where);
    g.setAttribute("how", this.how);
    g.instanceCount = 0;
    this.material = new THREE.ShaderMaterial({
      uniforms: { under: { value: 0 }, heart: { value: new THREE.Vector3(0, 1.5, 0) } },
      vertexShader: `attribute vec4 where;attribute vec4 how;varying vec3 n;varying vec3 p;varying float lump;varying vec3 h;varying vec3 q;
// round outside and creased inside, like smoke that billows
float soft(float v){return sqrt(v*v+.012);}
float bump(vec3 a,float s){a=a*1.9+s;float x=soft(sin(a.x+sin(a.z*1.3))*cos(a.y*1.2+s)+sin(a.z*1.1+a.y)*.5);
vec3 b=a*2.3;float y=soft(sin(b.x+b.y*.6)*cos(b.z+s*2.)+sin(b.y*1.2-b.x*.4)*.4);vec3 d=a*5.1;float z=soft(sin(d.x+d.z*.7)*cos(d.y+s*3.)+sin(d.z*1.1)*.3);return .2+x*.52+y*.32+z*.14;}
vec3 push(vec3 a,float s){return a*(.62+.62*bump(a,s));}
void main(){vec3 a=normalize(position);float s=how.z;float c=cos(how.w),e=sin(how.w);a=vec3(a.x*c-a.y*e,a.x*e+a.y*c,a.z);
vec3 t=normalize(cross(a,abs(a.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),b=cross(a,t);vec3 o=push(a,s),u=push(normalize(a+t*.06),s),v=push(normalize(a+b*.06),s);
n=normalize(cross(u-o,v-o));if(dot(n,a)<0.)n=-n;lump=bump(a,s);q=a*2.2+s;h=how.xyz;p=where.xyz+o*where.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 n;varying vec3 p;varying float lump;varying vec3 h;varying vec3 q;uniform float under;uniform vec3 heart;
void main(){vec3 z=q*2.6+vec3(sin(q.y*3.7+q.z),sin(q.z*3.3+q.x*2.),sin(q.x*3.9+q.y))*.8;float fine=sin(z.x*2.1+z.y)*sin(z.y*1.7+z.z*1.3)*sin(z.z*2.3+z.x*.7);float w=.5+.25*(sin(q.x*3.1+q.y)*sin(q.y*2.7+q.z)+sin(q.z*3.7+q.x*1.3)*sin(q.y*4.1));if(w<h.y)discard;
vec3 m=normalize(n),e=normalize(cameraPosition-p);float face=max(0.,dot(m,e));bool dust=h.x<0.;
float hot=dust?0.:h.x+min(1.,h.x*2.5)*((.5-lump)*1.15+(face-.75)*.5+(w-.5)*.4+fine*.34-.05);
vec3 smoke=mix(vec3(.055,.105,.125),vec3(.2,.27,.3),clamp(m.y*.5+.5,0.,1.)*(.5+.5*lump));
if(dust)smoke=mix(vec3(.13,.17,.18),vec3(.42,.4,.36),clamp(m.y*.5+.5,0.,1.));
vec3 d=heart-p;float r=length(d);smoke+=vec3(1.,.46,.16)*under*(.12+max(0.,dot(m,d/r)))/(1.+r*r*.05);
smoke+=vec3(.4,.62,.68)*pow(1.-face,3.)*.22;
vec3 c=mix(smoke,vec3(.72,.16,.07),smoothstep(.12,.34,hot));c=mix(c,vec3(1.,.42,.1),smoothstep(.34,.58,hot));
c=mix(c,vec3(1.,.76,.3),smoothstep(.58,.84,hot));c=mix(c,vec3(1.,.96,.82),smoothstep(.84,1.15,hot));
if(w<h.y+.05&&!dust)c=mix(c,vec3(1.,.5,.15),.8*step(.02,h.y)*clamp(h.x*3.,0.,1.));
gl_FragColor=vec4(c,1.);}`,
    });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }
  clear() {
    this.list = [];
    this.material.uniforms.under.value = 0;
    this.mesh.geometry.instanceCount = 0;
  }
  /* A lump. It leaves `p` at `v`, held back by `drag`, goes from `size` to `big`, and rises. It starts `heat` hot and takes
     `cool` seconds to become smoke. Dust has no heat: -1 */
  puff(p, v, o = {}) {
    if (this.list.length >= MOST) this.list.shift();
    this.list.push({
      p: p.clone(),
      v: v.clone(),
      drag: o.drag ?? 4,
      size: o.size ?? 0.4,
      big: o.big ?? 1.6,
      grow: o.grow ?? 4,
      rise: o.rise ?? 0.8,
      heat: o.heat ?? 1.3,
      cool: o.cool ?? 1.2,
      life: o.life ?? 3,
      seed: o.seed ?? 0,
      turn: o.turn ?? 0,
      born: this.t + (o.wait ?? 0),
    });
  }
  step(dt) {
    this.t += dt;
    this.list = this.list.filter((q) => this.t - q.born < q.life);
    const a = this.where.array,
      b = this.how.array;
    let n = 0;
    for (const q of this.list) {
      const t = this.t - q.born;
      if (t < 0) continue;
      const far = (1 - Math.exp(-q.drag * t)) / q.drag,
        k = t / q.life,
        size = q.big + (q.size - q.big) * Math.exp(-q.grow * t);
      a[n * 4] = q.p.x + q.v.x * far;
      a[n * 4 + 1] = Math.max(-0.3, q.p.y + q.v.y * far + q.rise * t * (1 - 0.25 * k));
      a[n * 4 + 2] = q.p.z + q.v.z * far;
      a[n * 4 + 3] = size;
      b[n * 4] = q.heat < 0 ? -1 : Math.max(0, q.heat * (1 - t / q.cool));
      b[n * 4 + 1] = Math.max(0, (k - 0.45) / 0.55) * 1.02;
      b[n * 4 + 2] = q.seed;
      b[n * 4 + 3] = q.seed * 3 + q.turn * t;
      n++;
    }
    this.mesh.geometry.instanceCount = n;
    this.mesh.visible = n > 0;
    this.where.needsUpdate = this.how.needsUpdate = true;
  }
}
