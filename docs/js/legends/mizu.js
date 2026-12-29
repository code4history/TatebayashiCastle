// 伝説の景の、水と光（three.js）。しぶき・水の輪・あふれて広がる水・水路の水・噴き水・深い井戸の中・光の柱・飛び交う光の粒。
//
// - どれも、景の時刻 t（秒）だけで姿が決まる（前のこまを覚えない・乱数を使わない）。粒の動きは、描く側（GPU）が時刻から計算するので、数が多くても軽い。
// - 使い方: const env = makeEnv(); 形を作るときに渡し、毎こま env.set(st, c) を呼ぶ（時刻・空の色・灯りが、全部の水に効く）。
// - 座標: 舞台のまん中に、向き 0 で置いた物（root。c.put(root, 0, 0, 0, 0)）の局所。舞台の [右, 前, 高さ] からは P(右, 前, 高さ) で直す。
// - 水面は、空の色（夕暮れ・夜・夜明け）と、日（月）の照り返しと、景の灯り（env.lamp）を映す。
import * as THREE from 'three';

import { clamp01, hash, lerp } from '../legend_core.js';
import { glowTexture } from '../legend_kit.js';

const TAU = Math.PI * 2;
/** 舞台の [右, 前, 高さ] → root の局所の点。 */
export const P = (x, y, z = 0) => new THREE.Vector3(-x, z, y);

// ---------------------------------------------------------------- 空の色と灯り
const SKY = { // sky.js の光の組と同じ値（線形の色）
  day: { base: [0.86, 0.82, 0.71], top: [0.105, 0.32, 0.64], lit: [1, 0.97, 0.92], dir: [-0.86, 0.68, 0.41], sun: [1, 0.86, 0.62] },
  dusk: { base: [0.96, 0.5, 0.24], top: [0.16, 0.17, 0.38], lit: [0.72, 0.5, 0.42], dir: [-0.93, 0.3, 0.24], sun: [1, 0.5, 0.2] },
  dawn: { base: [0.94, 0.56, 0.33], top: [0.15, 0.2, 0.43], lit: [0.7, 0.54, 0.47], dir: [0.93, 0.3, 0.2], sun: [1, 0.62, 0.34] },
  night: { base: [0.048, 0.086, 0.16], top: [0.003, 0.008, 0.032], lit: [0.12, 0.17, 0.27], dir: [0.38, 0.74, 0.55], sun: [0.24, 0.32, 0.5] },
};
const v3 = (a) => new THREE.Vector3(...a);

/** 景の水と光が、いっしょに使う値。set(st, c) を毎こま呼ぶ。lamp(点（世界の座標）, 色, 強さ) で、水に映る灯りを決める（呼ばなければ、無し）。 */
export function makeEnv() {
  const u = {
    uT: { value: 0 }, uBase: { value: v3(SKY.day.base) }, uTop: { value: v3(SKY.day.top) }, uLit: { value: v3(SKY.day.lit) }, uSun: { value: v3(SKY.day.dir) }, uSunC: { value: v3(SKY.day.sun) },
    uLampP: { value: new THREE.Vector3(0, -99, 0) }, uLampC: { value: new THREE.Vector3() }, uPx: { value: 400 },
  };
  const col = new THREE.Color();
  return {
    u,
    set(st, c) {
      u.uT.value = c.t;
      const k = st.fade ?? 1, m = st.sky || {};
      for (const [key, name] of [['uBase', 'base'], ['uTop', 'top'], ['uLit', 'lit'], ['uSun', 'dir'], ['uSunC', 'sun']]) {
        u[key].value.set(...SKY.day[name]);
        for (const q of ['dusk', 'dawn', 'night']) if (m[q]) { const w = m[q] * k, o = SKY[q][name], v = u[key].value; v.set(lerp(v.x, o[0], w), lerp(v.y, o[1], w), lerp(v.z, o[2], w)); }
      }
      u.uSun.value.normalize();
      u.uLampC.value.set(0, 0, 0);
    },
    lamp(at, color, power) {
      u.uLampP.value.copy(at);
      col.set(color);
      u.uLampC.value.set(col.r, col.g, col.b).multiplyScalar(power);
    },
  };
}

const size2 = new THREE.Vector2();
/** 材料の opacity（景の始まりと終わりの fade が変える）と、画面の大きさを、描く直前に渡す。 */
function wire(o, mat, env) {
  o.onBeforeRender = (renderer) => {
    mat.uniforms.uA.value = mat.opacity;
    renderer.getDrawingBufferSize(size2);
    env.u.uPx.value = size2.y;
    mat.uniformsNeedUpdate = true;
  };
  o.frustumCulled = false;
  o.userData.ghost = true;
  return o;
}
function shader(env, uniforms, vertexShader, fragmentShader, o = {}) {
  return new THREE.ShaderMaterial({ uniforms: { ...env.u, uA: { value: 1 }, ...uniforms }, vertexShader, fragmentShader: `${fragmentShader}`, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o });
}

const NOISE = `
  float h21(vec2 p){ vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float vn(vec2 p){ vec2 b=floor(p), t=fract(p); t=t*t*(3.-2.*t); return mix(mix(h21(b),h21(b+vec2(1,0)),t.x),mix(h21(b+vec2(0,1)),h21(b+1.),t.x),t.y); }
  float fbm(vec2 p){ float s=0., w=.5; for(int i=0;i<4;i++){ s+=w*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; w*=.5; } return s; }
`;
/** 水面の色: 波の法線から、空の色の映りこみ・日の照り返し・灯りの照り返しを出す。 */
const WATER = `
  uniform vec3 uBase,uTop,uLit,uSun,uSunC,uLampP,uLampC; uniform float uT,uA;
  vec3 skyAt(vec3 d){ float h=max(d.y,0.); vec3 c=mix(uBase,uTop,1.-exp(-4.*h)); float s=max(0.,dot(uSun,d)); return c+uSunC*(.36*pow(s,12.)+.5*pow(s,120.)); }
  // さざ波の傾き。3 つの層を、互いに回して重ねる（格子の平らな所が、四角く映らないように）
  float swell(vec2 q){ vec2 a=q*2.3+vec2(uT*.35,uT*.22), b=mat2(.80,.60,-.60,.80)*q*4.7-vec2(uT*.5,-uT*.41), c=mat2(.45,-.89,.89,.45)*q*1.13+vec2(uT*.18,-uT*.13); return vn(a)*.8+.5*vn(b)+1.1*vn(c); }
  vec3 rip(vec2 q,float k){ float e=.07, n0=swell(q); return vec3((n0-swell(q+vec2(e,0.)))/e*k,1.,(n0-swell(q+vec2(0.,e)))/e*k); }
  // 流れに乗せてずらす模様は、2 つの位相を混ぜる（場所ごとに向きの違う流れを、時間だけずらし続けると、模様が縞にゆがむ）
  vec3 ripple(vec2 p,vec2 flow,float amp,float dist){
    float k=amp/(1.+dist*.035), a=fract(uT/1.6), b=fract(uT/1.6+.5);
    return normalize(mix(rip(p-flow*1.6*a,k),rip(p-flow*1.6*b+7.3,k),abs(2.*a-1.)));
  }
  float lace(vec2 p,vec2 flow){
    float a=fract(uT/1.3), b=fract(uT/1.3+.5); vec2 q=p-flow*1.3*a, r=p-flow*1.3*b+4.1;
    return mix(vn(q*3.1)*vn(q*7.3+2.),vn(r*3.1)*vn(r*7.3+2.),abs(2.*a-1.));
  }
  vec4 waterAt(vec3 w,vec3 N,vec3 tint,float body){
    vec3 V=normalize(cameraPosition-w), R=reflect(-V,N); R.y=abs(R.y);
    float f=.05+.95*pow(1.-max(dot(N,V),0.),4.);
    vec3 col=mix(tint*uLit,skyAt(R),clamp(f*.9+.1,0.,1.));
    col+=uSunC*1.6*pow(max(dot(R,uSun),0.),260.);
    vec3 L=uLampP-w; float d2=dot(L,L); L*=inversesqrt(d2+1e-4);
    col+=uLampC*(1.5*pow(max(dot(R,L),0.),36.)+.10*max(dot(N,L),0.))*30./(30.+d2);
    return vec4(col,clamp(body+f*.5,0.,1.));
  }
`;
const OUT = `
  #include <colorspace_fragment>
`;
const sizeOf = 'gl_PointSize=min(uPx*.07,max(1.2,S*uPx*.5*projectionMatrix[1][1]/max(.1,-mv.z)));';
/** カメラのすぐ前の粒は、薄くする（大きな丸になって、画面を隠すので）。 */
const nearFade = 'vA*=smoothstep(1.4,3.6,-mv.z);';

// ---------------------------------------------------------------- しぶき
/**
 * しぶき・泥・火の粉。1 粒ごとに { t 生まれる秒, life 続く秒, p 始めの点（Vector3・root の局所）, v 速さ（Vector3 m/s）, s 大きさ（m）, a 濃さ } を、作るときに全部決めておく。
 * g は重さ（m/s²。負で落ちる）、floor より下では消える。lit は、暗い空で暗くなる割合（true = 1: 水・泥。0.5 なら、夕暮れでも白く立つ水しぶき）。petal = true で、ひるがえる花びらの形にする。
 */
export function makeDrops(env, list, { color = 0xf2fbff, g = -9.8, drag = 0, floor = -99, lit = true, additive = false, soft = 0.35, petal = false } = {}) {
  const n = list.length, a = new Float32Array(n * 3), v = new Float32Array(n * 3), b = new Float32Array(n * 4);
  list.forEach((d, i) => { d.p.toArray(a, i * 3); d.v.toArray(v, i * 3); b.set([d.t, d.life, d.s, d.a ?? 1], i * 4); });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(a, 3));
  geo.setAttribute('aV', new THREE.BufferAttribute(v, 3));
  geo.setAttribute('aB', new THREE.BufferAttribute(b, 4));
  const c = new THREE.Color(color);
  const mat = shader(env, { uC: { value: new THREE.Vector3(c.r, c.g, c.b) }, uG: { value: g }, uDrag: { value: drag }, uFloor: { value: floor }, uLight: { value: Number(lit) }, uSoft: { value: soft } }, `
    attribute vec3 aV; attribute vec4 aB; uniform float uT,uG,uDrag,uFloor,uPx; varying float vA; varying vec2 vR;
    void main(){
      float q=uT-aB.x, u=q/aB.y; vec3 p=position; vR=vec2(aB.x*37.+uT*(1.1+fract(aB.x*7.3)),fract(aB.x*13.7+aB.y));
      float e=uDrag>0.?(1.-exp(-uDrag*q))/uDrag:q;
      p+=aV*e+vec3(0.,.5*uG*(uDrag>0.?2.*(q-e)/uDrag:q*q),0.);
      vA=(u>0.&&u<1.&&p.y>uFloor)?aB.w*smoothstep(0.,.06,u)*(1.-smoothstep(.62,1.,u)):0.;
      vec4 mv=modelViewMatrix*vec4(p,1.); float S=aB.z*(1.+.5*u); ${nearFade}
      gl_Position=vA>0.?projectionMatrix*mv:vec4(2.,2.,2.,1.);
      ${sizeOf}
    }`, `
    uniform vec3 uC,uLit; uniform float uA,uLight,uSoft; varying float vA; varying vec2 vR;
    void main(){ vec2 q=(gl_PointCoord-.5)*2.; vec3 col=uC;
      ${petal ? 'float c=cos(vR.x), s=sin(vR.x); q=mat2(c,-s,s,c)*q; q.x*=1.55+1.1*abs(sin(vR.x*.7+vR.y*6.)); q.x+=.25*q.y*q.y; col=mix(uC,vec3(1.),.45*vR.y+.25*smoothstep(-.2,.9,q.y));' : ''}
      float k=1.-smoothstep(uSoft,1.,length(q)); if(k*vA<.01) discard; gl_FragColor=vec4(col*mix(vec3(1.),uLit,uLight),k*vA*uA); ${OUT} }`,
  additive ? { blending: THREE.AdditiveBlending } : {});
  const m = wire(new THREE.Points(geo, mat), mat, env);
  m.renderOrder = 5; // 水面（1〜4）より後に描く（先に描くと、水面の手前の粒が、水面に塗りつぶされる）
  return m;
}

/**
 * 水の冠: 飛びこんだ所から、めくれ上がって、ちぎれて消える、薄い水の膜。events = [{ t 秒, p 点（Vector3）, r 始まりの半径, up 上への速さ, out 横への速さ, life 続く秒, a 濃さ, seed }]。
 * 1 つ約 900 の三角形。粒（makeDrops）と重ねて使う。
 */
export function makeCrowns(env, events, { lit = 0.45 } = {}) {
  const cols = 64, rows = 7, n = events.length, geo = new THREE.InstancedBufferGeometry(), pos = [], idx = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { pos.push(i / cols, j / rows, 0); if (i && j) { const k = j * (cols + 1) + i; idx.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1); } }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const at = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 2);
  events.forEach((e, i) => { at.set([e.p.x, e.p.y, e.p.z, e.t], i * 4); b.set([e.r ?? 0.3, e.up ?? 4, e.out ?? 1.5, e.life ?? 0.9], i * 4); c.set([e.a ?? 1, e.seed ?? i], i * 2); });
  geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  geo.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4));
  geo.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 2));
  geo.instanceCount = n;
  const mat = shader(env, { uLight: { value: lit } }, `
    attribute vec4 aAt,aB; attribute vec2 aC; uniform float uT; varying vec3 vQ; varying float vA; ${NOISE}
    void main(){ float T=uT-aAt.w, u=T/aB.w, a=position.x*6.28318, v=position.y; vec2 d=vec2(cos(a),sin(a));
      float jag=.40+.75*vn(d*3.1+aC.y*7.3)+.55*pow(vn(d*7.7+aC.y*3.1),2.); // 縁は、ふぞろいの房
      float y=max(0.,v*jag*(aB.y*T-4.9*T*T)), r=aB.x+aB.z*T*(.42+.58*v)+.10*v*v*jag;
      vQ=vec3(d*2.+aC.y,v); vA=(T>0.&&u<1.)?aC.x*(1.-smoothstep(.45,1.,u)):0.; vec4 mv=modelViewMatrix*vec4(aAt.xyz+vec3(d.x*r,y,d.y*r),1.);
      gl_Position=vA>0.?projectionMatrix*mv:vec4(2.,2.,2.,1.); }`, `
    uniform vec3 uLit; uniform float uT,uA,uLight; varying vec3 vQ; varying float vA; ${NOISE}
    void main(){ float s=vn(vec2(vQ.x*9.+vQ.y*7.,vQ.z*2.-uT*5.)), h=vn(vQ.xy*6.5+vec2(0.,vQ.z*4.-uT*3.));
      float k=vA*mix(.30,.95,s)*(1.-.55*vQ.z)*smoothstep(1.05-vA*.9,1.25-vA*.75,h+.62); if(k<.01) discard;
      vec3 col=mix(vec3(.62,.78,.84),vec3(1.),.35+.65*s)*mix(vec3(1.),uLit,uLight); gl_FragColor=vec4(col,k*uA); ${OUT} }`);
  const m = wire(new THREE.Mesh(geo, mat), mat, env);
  m.renderOrder = 5;
  return m;
}

/** 1 か所からの、しぶきの粒の並び（makeDrops に渡す）。at = 点・t = 時刻・n = 数・up = 上への速さ・out = 横への速さ・spread = 始まりの半径。 */
export function burstOf({ t, at, n = 60, up = 3, out = 1.4, spread = 0.2, s = 0.05, life = 0.9, a = 0.9, dt = 0.12, seed = 0, dir = null }) {
  return Array.from({ length: n }, (_, i) => {
    const h = (k) => hash(i * 3.17 + k * 17.3 + seed * 5.1), ang = TAU * h(1), r = Math.sqrt(h(2)), w = out * (0.35 + 0.9 * h(3));
    const v = new THREE.Vector3(Math.cos(ang) * w, up * (0.35 + 0.75 * h(4)), Math.sin(ang) * w);
    if (dir) v.addScaledVector(dir, 0.6 + 0.8 * h(5));
    return { t: t + dt * h(6), life: life * (0.6 + 0.7 * h(7)), p: at.clone().add(new THREE.Vector3(Math.cos(ang) * spread * r, 0.02, Math.sin(ang) * spread * r)), v, s: s * (0.5 + h(8)), a };
  });
}

// ---------------------------------------------------------------- 水の輪
/** 水の輪。events = [{ t 始まりの秒, p 点（Vector3）, r 広がりきった半径, life 続く秒, a 濃さ, n 輪の数 }]。1 つの板が、1 つの出来事。 */
export function makeRings(env, events, { color = 0xe4f3fa, additive = false, lit = true } = {}) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
  geo.setIndex([0, 2, 1, 0, 3, 2]);
  const at = new Float32Array(events.length * 4), b = new Float32Array(events.length * 4);
  events.forEach((e, i) => { at.set([e.p.x, e.p.y, e.p.z, e.r], i * 4); b.set([e.t, e.life ?? 2, e.a ?? 0.6, e.n ?? 3], i * 4); });
  geo.setAttribute('aP', new THREE.InstancedBufferAttribute(at, 4));
  geo.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4));
  geo.instanceCount = events.length;
  const c = new THREE.Color(color);
  const mat = shader(env, { uC: { value: new THREE.Vector3(c.r, c.g, c.b) }, uLight: { value: lit ? 1 : 0 } }, `
    attribute vec4 aP,aB; uniform float uT; varying vec2 vQ; varying vec4 vB; varying float vU;
    void main(){ vU=(uT-aB.x)/aB.y; vB=aB; vQ=position.xz; bool on=vU>0.&&vU<1.;
      gl_Position=on?projectionMatrix*modelViewMatrix*vec4(aP.xyz+position*aP.w,1.):vec4(2.,2.,2.,1.); }`, `
    uniform vec3 uC,uLit; uniform float uA,uLight; varying vec2 vQ; varying vec4 vB; varying float vU;
    void main(){ float r=length(vQ), R=1.-pow(1.-vU,1.7), k=0.;
      for(int i=0;i<4;i++){ if(float(i)>=vB.w) break; float q=R*(1.-.24*float(i))-.02*float(i); float w=.016+.03*vU; k+=(1.-.24*float(i))*smoothstep(w,0.,abs(r-q)); }
      k*=vB.z*(1.-vU)*(1.-vU)*smoothstep(1.,.92,r); if(k<.004) discard;
      gl_FragColor=vec4(uC*mix(vec3(1.),uLit*1.1,uLight),k*uA); ${OUT} }`,
  { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...(additive ? { blending: THREE.AdditiveBlending } : {}) });
  const m = wire(new THREE.Mesh(geo, mat), mat, env);
  m.renderOrder = 4;
  return m;
}

// ---------------------------------------------------------------- 飛び交う光の粒
/**
 * 光の粒が、点から点へ飛ぶ（姿がほどける・集まる・流れこむ）。list = [{ t, life, a 始めの点, b 終わりの点, bow ふくらみ（Vector3。まん中で寄り道する分）, s 大きさ, k 濃さ, c 色の番号 0〜1 }]。
 * 色は、c が 0 なら colors[0]、1 なら colors[1]。spin は、道のまわりを回る半径（m）。
 */
export function makeFlight(env, list, { colors = [0xfff0c0, 0xffffff], spin = 0.06, ease = 1.4 } = {}) {
  const n = list.length, a = new Float32Array(n * 3), b = new Float32Array(n * 3), w = new Float32Array(n * 3), q = new Float32Array(n * 4), e = new Float32Array(n * 2);
  list.forEach((d, i) => { d.a.toArray(a, i * 3); d.b.toArray(b, i * 3); (d.bow || new THREE.Vector3()).toArray(w, i * 3); q.set([d.t, d.life, d.s, d.k ?? 1], i * 4); e.set([d.c ?? hash(i * 9.1), hash(i * 3.3) * TAU], i * 2); });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(a, 3));
  geo.setAttribute('aE', new THREE.BufferAttribute(b, 3));
  geo.setAttribute('aW', new THREE.BufferAttribute(w, 3));
  geo.setAttribute('aB', new THREE.BufferAttribute(q, 4));
  geo.setAttribute('aC', new THREE.BufferAttribute(e, 2));
  const [c0, c1] = colors.map((h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); });
  const mat = shader(env, { uC0: { value: c0 }, uC1: { value: c1 }, uSpin: { value: spin }, uEase: { value: ease } }, `
    attribute vec3 aE,aW; attribute vec4 aB; attribute vec2 aC; uniform float uT,uPx,uSpin,uEase; uniform vec3 uC0,uC1; varying float vA; varying vec3 vC;
    void main(){ float u=(uT-aB.x)/aB.y; bool on=u>0.&&u<1.; u=clamp(u,0.,1.);
      float k=pow(u,uEase); k=mix(k,smoothstep(0.,1.,u),.5);
      vec3 p=mix(position,aE,k)+aW*4.*k*(1.-k); float th=aC.y+u*9.;
      p+=uSpin*4.*u*(1.-u)*vec3(cos(th),sin(th*1.3),sin(th));
      vA=on?aB.w*smoothstep(0.,.12,u)*(1.-smoothstep(.86,1.,u))*(.72+.28*sin(uT*9.+aC.y*7.)):0.; vC=mix(uC0,uC1,aC.x);
      vec4 mv=modelViewMatrix*vec4(p,1.); float S=aB.z; ${nearFade} gl_Position=on?projectionMatrix*mv:vec4(2.,2.,2.,1.); ${sizeOf} }`, `
    uniform float uA; varying float vA; varying vec3 vC;
    void main(){ float r=length(gl_PointCoord-.5)*2.; float k=pow(max(0.,1.-r),1.7)+.9*smoothstep(.32,0.,r); if(k*vA<.01) discard; gl_FragColor=vec4(vC,min(1.,k)*vA*uA); ${OUT} }`,
  { blending: THREE.AdditiveBlending });
  const m = wire(new THREE.Points(geo, mat), mat, env);
  m.renderOrder = 5; // 水面（1〜4）より後に描く（先に描くと、水面の手前の粒が、水面に塗りつぶされる）
  return m;
}

// ---------------------------------------------------------------- 光の柱・光のにじみ
/** 光の柱（下が明るく、上へ薄れる。筋がゆっくり流れる）。set(k 濃さ, h 高さ)。 */
export function makeShaft(env, { r0 = 0.45, r1 = 0.9, color = 0xffe7ab, n = 28 } = {}) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, n, 10, true).translate(0, 0.5, 0), c = new THREE.Color(color);
  const mat = shader(env, { uC: { value: new THREE.Vector3(c.r, c.g, c.b) }, uR: { value: new THREE.Vector2(r0, r1) }, uH: { value: 1 }, uK: { value: 0 } }, `
    uniform vec2 uR; uniform float uH; varying vec2 vQ; varying float vF;
    void main(){ float r=mix(uR.x,uR.y,position.y); vec3 p=vec3(position.x*r,position.y*uH,position.z*r); vQ=vec2(atan(position.x,position.z),position.y);
      vec4 mv=modelViewMatrix*vec4(p,1.); vec3 N=normalize(normalMatrix*vec3(position.x,0.,position.z)); vF=abs(dot(N,normalize(-mv.xyz))); gl_Position=projectionMatrix*mv; }`, `
    ${NOISE} uniform vec3 uC; uniform float uA,uT,uK; varying vec2 vQ; varying float vF;
    void main(){ float s=.55+.6*vn(vec2(vQ.x*3.2+uT*.12,uT*.25))+.35*vn(vec2(vQ.x*9.-uT*.2,vQ.y*2.-uT*.6));
      float k=uK*s*pow(1.-vQ.y,1.5)*smoothstep(0.,.75,vF); gl_FragColor=vec4(uC,clamp(k,0.,1.)*uA); ${OUT} }`, { blending: THREE.AdditiveBlending });
  const m = wire(new THREE.Mesh(geo, mat), mat, env);
  return { mesh: m, set(k, h) { m.visible = k > 0.005; mat.uniforms.uK.value = k; mat.uniforms.uH.value = h; } };
}
/** 地面や水面に映る、にじんだ光（平たい板）。color・w・d（m）。material.opacity で濃さ。 */
export function makePool(color, w, d = w) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTexture(), color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.userData.ghost = true;
  m.renderOrder = 3;
  return m;
}

// ---------------------------------------------------------------- 地面の高さ
/**
 * 舞台のまわりの、地面の高さ（舞台のまん中の地面から）を、step m おきに測って控える。返り値: { version, z: (右, 前) → 高さ }。
 * 景の始まりでは、隣のタイルがまだ読めていないことがある（高さが無い所は、まん中の高さで代える）。keep に前の返り値を渡すと、タイルが変わったときだけ、測り直す。
 */
export function groundPatch(c, keep, [x0, y0, x1, y1], step = 1) {
  const version = c.world.version ?? 0;
  if (keep && keep.version === version) return keep;
  const nx = Math.ceil((x1 - x0) / step) + 1, ny = Math.ceil((y1 - y0) / step) + 1, h = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [wx, wy] = c.at(x0 + i * step, y0 + j * step); h[j * nx + i] = c.groundAt(wx, wy) - c.baseZ; }
  const z = (x, y) => {
    const u = Math.min(nx - 1.001, Math.max(0, (x - x0) / step)), v = Math.min(ny - 1.001, Math.max(0, (y - y0) / step)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    return (h[j * nx + i] * (1 - a) + h[j * nx + i + 1] * a) * (1 - b) + (h[(j + 1) * nx + i] * (1 - a) + h[(j + 1) * nx + i + 1] * a) * b;
  };
  return { version, z };
}

// ---------------------------------------------------------------- あふれて広がる水
/**
 * あふれた水（まん中から広がる薄い水）。形は 1 度だけ作り、水ぎわは set({ d, wet, a }) の d（まん中からの長さ m）で決まる（ふぞろいな縁と、先の泡は、描く側で出る）。
 * reach(角度 rad。0 = 前・右回り) は、その向きへの広がりやすさ（1 = ふつう）。wet は、濡れた跡の残る広さ。foam は、まん中の泡立ち。
 */
export function makeFlood(env, { max = 24, segs = 96, rings = 26, reach = () => 1, tint = 0x4f6a6c, body = 0.52, flow = 1.5 } = {}) {
  const n = (segs + 1) * (rings + 1), pos = new Float32Array(n * 3), d = new Float32Array(n), idx = [];
  const at = []; // [右, 前]
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * TAU, q = max * (j / rings) ** 1.35, r = q * reach(a), k = j * (segs + 1) + i;
    at.push([Math.sin(a) * r, Math.cos(a) * r]);
    d[k] = q;
    if (i && j) idx.push(k - segs - 2, k - segs - 1, k, k - segs - 2, k, k - 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aD', new THREE.BufferAttribute(d, 1));
  geo.setIndex(idx);
  const c = new THREE.Color(tint);
  const mat = shader(env, { uTint: { value: new THREE.Vector3(c.r, c.g, c.b) }, uD: { value: 0 }, uWet: { value: 0 }, uK: { value: 1 }, uFoam: { value: 0 }, uFlow: { value: flow }, uBody: { value: body } }, `
    attribute float aD; varying float vD; varying vec3 vW; varying vec2 vL;
    void main(){ vD=aD; vL=position.xz; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `
    ${NOISE} ${WATER} uniform vec3 uTint; uniform float uD,uWet,uK,uFoam,uFlow,uBody; varying float vD; varying vec3 vW; varying vec2 vL;
    void main(){
      float n=fbm(vL*.55)*2.2+vn(vL*2.4)*.5-1.35, e=uD-vD+n*min(1.6,.25+uD*.14);
      float on=smoothstep(0.,.22,e)*uK, dist=length(cameraPosition-vW);
      vec2 dir=normalize(vL+1e-4);
      vec3 N=ripple(vL,dir*uFlow*smoothstep(uD+1.,0.,vD),.055+.10*uFoam*exp(-vD*.2),dist);
      vec4 w=waterAt(vW,N,uTint,uBody);
      float lc=lace(vL,dir*uFlow*1.5);
      float f=smoothstep(.7,.0,e)*smoothstep(.16,.42,lc+.10)*.8+uFoam*exp(-vD*.26)*smoothstep(.22,.48,lc);
      vec3 col=mix(w.rgb,uLit*.96,clamp(f,0.,1.)*.85); float a=on*mix(w.a,1.,clamp(f,0.,1.)*.8);
      float wet=smoothstep(0.,.8,uWet-vD+n)*(1.-on);
      vec3 mud=vec3(.055,.045,.035)*uLit; float wa=wet*.42;
      float A=a+wa*(1.-a); if(A<.01) discard;
      gl_FragColor=vec4((col*a+mud*wa*(1.-a))/A,A*uA); ${OUT} }`,
  { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const mesh = wire(new THREE.Mesh(geo, mat), mat, env);
  mesh.renderOrder = 1;
  let laid = null;
  return {
    mesh,
    /** 地面にそわせる（地面が変わったときだけ）。ground = groundPatch の返り値。 */
    lay(ground, lift = 0.035) {
      if (laid === ground) return;
      laid = ground;
      at.forEach(([x, y], k) => { pos[k * 3] = -x; pos[k * 3 + 1] = ground.z(x, y) + lift; pos[k * 3 + 2] = y; });
      geo.attributes.position.needsUpdate = true;
    },
    set({ d: D, wet = 0, a = 1, foam = 0 }) {
      mesh.visible = D > 0.05 || wet > 0.05;
      Object.assign(mat.uniforms.uD, { value: D });
      mat.uniforms.uWet.value = wet; mat.uniforms.uK.value = a; mat.uniforms.uFoam.value = foam;
    },
  };
}

// ---------------------------------------------------------------- 水路
/**
 * 掘った水路。path = [[右, 前], …]（水の流れる向き。なめらかにつないで使う）。w = 水の幅。spill = 土手が終わって、水だけが広がって流れ落ちる所（始まりの長さ m）。
 * 土の溝（両わきに掘り上げた土）と、その中を走る水。set({ dug: [始, 終], head 水の先（m）, a }) … dug は、掘れている所（道にそった長さ m）。
 * narrow = [{ at 道にそった長さ, len その前後の長さ, k 幅の倍率 }]。柵の支柱の間などを抜ける所で、細くする。
 */
export function makeChannel(env, path, { w = 0.62, step = 0.45, tint = 0x5d7f86, bank = 0.16, spill = 1e9, narrow = [] } = {}) {
  const curve = new THREE.CatmullRomCurve3(path.map(([x, y]) => P(x, y)), false, 'centripetal');
  const len = curve.getLength(), n = Math.ceil(len / step), rows = curve.getSpacedPoints(n);
  // 溝: 断面 [横, 高さ, 明るさ]。底は暗く、両わきの土手は掘り上げた土
  const prof = [[-1.95, -0.05, 0.8], [-1.45, 0.55, 1.05], [-1.0, 1, 1.15], [-0.62, 0.5, 0.72], [-0.5, 0.1, 0.45], [0.5, 0.1, 0.45], [0.62, 0.5, 0.72], [1.05, 1, 1.15], [1.5, 0.5, 1.05], [2.0, -0.05, 0.8]];
  const M = prof.length, dp = new Float32Array((n + 1) * M * 3), dc = new Float32Array((n + 1) * M * 3), di = [];
  const wp = new Float32Array((n + 1) * 5 * 3), wa = new Float32Array((n + 1) * 5 * 2), wi = [];
  const earth = new THREE.Color(0x6e5238);
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j < M; j++) {
      const k = i * M + j, l = prof[j][2] * (0.82 + 0.34 * hash(i * 7.7 + j * 3.1));
      dc.set([earth.r * l, earth.g * l, earth.b * l], k * 3);
      if (i && j) di.push(k - M - 1, k - 1, k, k - M - 1, k, k - M);
    }
    for (let j = 0; j < 5; j++) {
      const k = i * 5 + j;
      wa.set([(i / n) * len, (j - 2) / 2], k * 2);
      if (i && j) wi.push(k - 6, k - 1, k, k - 6, k, k - 5);
    }
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  dg.setAttribute('color', new THREE.BufferAttribute(dc, 3));
  dg.setIndex(di);
  const ditch = new THREE.Mesh(dg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  ditch.frustumCulled = false; ditch.receiveShadow = true; ditch.userData.touch = true; ditch.userData.ghost = true;
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.BufferAttribute(wp, 3));
  wg.setAttribute('aS', new THREE.BufferAttribute(wa, 2));
  wg.setIndex(wi);
  const c = new THREE.Color(tint);
  const mat = shader(env, { uTint: { value: new THREE.Vector3(c.r, c.g, c.b) }, uH: { value: 0 }, uK: { value: 1 }, uV: { value: 6 }, uSpill: { value: Math.min(spill, 1e5) }, uLen: { value: len } }, `
    attribute vec2 aS; varying vec2 vS; varying vec3 vW; varying vec2 vL;
    void main(){ vS=aS; vL=position.xz; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `
    ${NOISE} ${WATER} uniform vec3 uTint; uniform float uH,uK,uV,uSpill,uLen; varying vec2 vS; varying vec3 vW; varying vec2 vL;
    void main(){
      float e=uH-vS.x+1.1*vn(vec2(vS.x*2.+uT*3.,vS.y*2.))-.9*vS.y*vS.y; if(e<0.) discard;
      vec2 q=vec2(vS.x-uV*uT,vS.y*.62); float dist=length(cameraPosition-vW);
      vec3 N=ripple(q*vec2(.7,2.4),vec2(0.),.11,dist);
      vec4 w=waterAt(vW,N,uTint,.86);
      float lc=vn(q*vec2(1.7,5.))*vn(q*vec2(4.3,9.)+3.), f=smoothstep(3.6,0.,e)*.95+smoothstep(.30,.55,lc)*.42+smoothstep(.72,1.,abs(vS.y))*.3*vn(q*vec2(3.,2.))+smoothstep(uSpill-.6,uSpill+2.5,vS.x)*(.35+.6*vn(q*vec2(1.2,7.)));
      float end=smoothstep(uLen,uLen-3.2,vS.x+1.3*vS.y*vS.y+1.6*vn(vec2(vS.x*1.3-uT*4.,vS.y*4.))); // 先は、ふぞろいに溶ける
      gl_FragColor=vec4(mix(w.rgb,uLit,clamp(f,0.,.95)),smoothstep(0.,.3,e)*uK*uA*end*smoothstep(1.06,mix(.86,.5,smoothstep(uSpill,uSpill+3.,vS.x)),abs(vS.y))); ${OUT} }`,
  { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const water = wire(new THREE.Mesh(wg, mat), mat, env);
  water.renderOrder = 2;
  const group = new THREE.Group();
  group.add(ditch, water);
  let laid = null;
  const T = new THREE.Vector3(), side = new THREE.Vector3();
  return {
    group, len,
    /** 道にそった長さ s の点 [右, 前]。 */
    at(s) { const p = curve.getPointAt(clamp01(s / len)); return [-p.x, p.z]; },
    dir(s) { const p = curve.getTangentAt(clamp01(s / len)); return [-p.x, p.z]; },
    /** 地面にそわせる（地面が変わったときだけ）。low = これより低い所（濠の水面など）へは、下げない。 */
    lay(ground, low = -99) {
      if (laid === ground) return;
      laid = ground;
      for (let i = 0; i <= n; i++) {
        const p = rows[i];
        T.copy(rows[Math.min(n, i + 1)]).sub(rows[Math.max(0, i - 1)]).normalize();
        side.set(T.z, 0, -T.x);
        const slim = narrow.reduce((q, e) => q * (1 - (1 - e.k) * Math.exp(-((((i / n) * len - e.at) / e.len) ** 4))), 1);
        for (let j = 0; j < M; j++) {
          const wob = 1 + 0.24 * slim * (hash(i * 3.3 + j * 11.1) - 0.5), x = p.x + side.x * prof[j][0] * w * 0.62 * wob * slim, z = p.z + side.z * prof[j][0] * w * 0.62 * wob * slim;
          dp.set([x, Math.max(low, ground.z(-x, z)) + prof[j][1] * bank * (0.75 + 0.5 * hash(i * 5.9 + j)), z], (i * M + j) * 3);
        }
        const over = clamp01(((i / n) * len - spill) / Math.max(0.1, len - spill)), wide = w * slim * (1 + 2.6 * over);
        for (let j = 0; j < 5; j++) {
          const x = p.x + (side.x * wide * (j - 2)) / 2.6, z = p.z + (side.z * wide * (j - 2)) / 2.6;
          wp.set([x, Math.max(low, ground.z(-x, z)) + bank * (0.42 - 0.2 * over), z], (i * 5 + j) * 3);
        }
      }
      dg.attributes.position.needsUpdate = wg.attributes.position.needsUpdate = true;
      dg.computeVertexNormals();
    },
    set({ dug = [0, len], head = 0, a = 1 }) {
      const i0 = Math.max(0, Math.round((dug[0] / len) * n)), i1 = Math.min(n, Math.round((Math.min(dug[1], spill + 0.5) / len) * n));
      ditch.visible = i1 > i0;
      dg.setDrawRange(i0 * (M - 1) * 6, Math.max(0, i1 - i0) * (M - 1) * 6);
      water.visible = head > 0.05 && a > 0.01;
      mat.uniforms.uH.value = head; mat.uniforms.uK.value = a;
    },
  };
}

// ---------------------------------------------------------------- 噴き水
/** 流れ落ちる・噴き上がる水の膜の材料（すじが、uv の v の向きに走る）。 */
function sheetMaterial(env, { speed = 3, tint = 0xc7e2ee, holes = 0.5, along = 5, around = 26, body = 0.8, from = -1 } = {}) {
  const c = new THREE.Color(tint);
  return shader(env, { uTint: { value: new THREE.Vector3(c.r, c.g, c.b) }, uK: { value: 1 }, uV: { value: speed }, uHole: { value: holes }, uN: { value: new THREE.Vector2(around, along) }, uBody: { value: body }, uFrom: { value: from } }, `
    varying vec2 vQ; varying float vF; varying vec3 vW;
    void main(){ vQ=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vec3 N=normalize(normalMatrix*normal); vF=abs(dot(N,normalize(-mv.xyz))); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*mv; }`, `
    ${NOISE} uniform vec3 uTint,uLit,uBase,uLampP,uLampC,uSun,uSunC; uniform vec2 uN; uniform float uA,uT,uK,uV,uHole,uBody,uFrom; varying vec2 vQ; varying float vF; varying vec3 vW;
    void main(){
      vec2 q=vec2(vQ.x*uN.x,vQ.y*uN.y-uT*uV); float s=.6*vn(q)+.4*vn(q*vec2(2.7,1.9)+5.), g=vn(q*vec2(6.,.7)+9.);
      float cut=smoothstep(uHole*vQ.y-.12,uHole*vQ.y+.16,s)*smoothstep(1.,.78,vQ.y)*smoothstep(uFrom,uFrom+.09,vQ.y); float a=cut*(uBody*(.5+.5*g))*smoothstep(0.,.4,vF);
      vec3 col=mix(uTint*(.72+.2*uBase),vec3(1.),smoothstep(.42,.86,s*.6+g*.55))*uLit; vec3 L=uLampP-vW; col+=uLampC*.05*30./(30.+dot(L,L));
      col+=uSunC*(.10+.75*pow(max(dot(normalize(vW-cameraPosition),uSun),0.),2.5))*(.35+.65*s)*uLit; // 日を透かす
      if(a*uK<.01) discard; gl_FragColor=vec4(col,a*uK*uA); ${OUT} }`);
}

/**
 * 井戸から噴き上がる水。井戸の屋根（軒の高さ eave・軒の出 over）を、まわりから包むように噴き出し、いちばん高い所が top m。
 * 形: まん中の太い柱（屋根の下まで）・四方へ飛び出して弧を描く膜 2 枚・軒から落ちる水・しぶきの粒・けむり。set({ k 勢い 0〜1, ms })。
 */
export function makeFountain(env, { mouth = 0.44, rim = 0.56, eave = 1.92, ridge = 2.72, over = [1.24, 1.34], top = 3.3, from = 0, to = 10 } = {}) {
  const group = new THREE.Group(), N = 56, M = 18;
  // まん中の柱
  const coreMat = sheetMaterial(env, { speed: 7, holes: 0.12, along: 3.2, around: 9, body: 1.15 });
  const core = wire(new THREE.Mesh(new THREE.CylinderGeometry(mouth * 1.35, mouth * 0.95, 1, 26, 8, true).translate(0, 0.5, 0), coreMat), coreMat, env);
  // 四方へ飛び出す膜: 縁から飛び出し、軒の外を通って、いちばん高い所へ、そして落ちる
  const crown = [0, 1, 2].map((q) => { // 0・1 = 弧を描いて遠くへ、2 = 屋根を包んで、まっすぐ上へ
    const geo = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * (M + 1) * 3), uv = new Float32Array((N + 1) * (M + 1) * 2), idx = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const k = i * (M + 1) + j; uv.set([i / N, j / M], k * 2); if (i && j) idx.push(k - M - 2, k - 1, k, k - M - 2, k, k - M - 1); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((N + 1) * (M + 1) * 3).fill(0.577), 3));
    geo.setIndex(idx);
    const mat = sheetMaterial(env, { speed: [2.9, 2.1, 4.2][q], holes: [0.6, 0.66, 0.6][q], along: [1.7, 2.2, 2.6][q], around: [22, 34, 20][q], body: [0.85, 0.75, 0.95][q], from: [0.05, 0.07, 0.12][q] });
    return { q, geo, pos, mat, mesh: wire(new THREE.Mesh(geo, mat), mat, env) };
  });
  // 軒から落ちる水（前と後ろの軒）
  const fallMat = sheetMaterial(env, { speed: 3.6, holes: 0.5, along: 2.4, around: 16, body: 0.75 });
  const falls = [-1, 1].map((s) => { const m = wire(new THREE.Mesh(new THREE.PlaneGeometry(over[0] * 2, eave, 14, 5).translate(0, -eave / 2, 0), fallMat), fallMat, env); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); m.position.set(0, eave, s * over[1]); return m; });
  // 屋根を流れ落ちる水（棟から軒へ）
  const roofMat = sheetMaterial(env, { speed: 2.6, holes: 0.62, along: 1.6, around: 20, body: 0.55 }), pitch = (ridge - eave) / over[1];
  const slopes = [-1, 1].map((s) => {
    const geo = new THREE.PlaneGeometry(over[0] * 2, 1, 10, 4), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const v = 1 - uv.getY(i); uv.setY(i, v); p.setXYZ(i, p.getX(i), ridge - pitch * over[1] * v + 0.05, s * over[1] * v); }
    geo.computeVertexNormals();
    return wire(new THREE.Mesh(geo, roofMat), roofMat, env);
  });
  group.add(core, ...crown.map((c) => c.mesh), ...falls, ...slopes);
  // しぶきの粒（始まりから終わりまで、時刻は先に決めておく）
  const list = [], rate = 420;
  for (let i = 0; i < (to - from) * rate; i++) {
    const h = (k) => hash(i * 2.31 + k * 13.7), a = TAU * h(1), t = from + i / rate, vz = Math.sqrt(2 * 9.8 * (top - rim)) * (0.72 + 0.36 * h(2)), out = (i % 3 ? 1.7 : 0.5) + 2.5 * h(3) ** 1.5;
    list.push({ t, life: 1.75, p: new THREE.Vector3(Math.cos(a) * mouth, rim + 0.1, Math.sin(a) * mouth), v: new THREE.Vector3(Math.cos(a) * out, vz, Math.sin(a) * out), s: 0.045 + 0.075 * h(4), a: 0.92 });
  }
  const drops = makeDrops(env, list, { floor: 0.03 });
  group.add(drops);
  // けむり
  const mist = Array.from({ length: 20 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xeaf4f8, transparent: true, opacity: 0, depthWrite: false }));
    s.userData.i = i;
    group.add(s);
    return s;
  });
  return {
    group,
    set({ k, t }) {
      group.visible = k > 0.004 || (t > from && t < to + 1.6);
      if (!group.visible) return;
      const vis = k > 0.02;
      core.visible = vis;
      for (const f of [...falls, ...slopes]) f.visible = vis;
      const high = lerp(0.3, 1, k);
      core.scale.set(1 + 0.05 * Math.sin(t * 23), Math.max(0.05, (eave + 0.32 - rim) * Math.min(1, k * 1.35)), 1 + 0.05 * Math.cos(t * 19));
      core.position.y = rim - 0.04;
      coreMat.uniforms.uK.value = Math.min(1, k * 2.4);
      fallMat.uniforms.uK.value = roofMat.uniforms.uK.value = clamp01((k - 0.45) * 2.2);
      const vz0 = Math.sqrt(2 * 9.8 * Math.max(0.05, (top - rim) * high * high));
      for (const { q, geo, pos, mat, mesh } of crown) {
        mesh.visible = k > 0.2;
        mat.uniforms.uK.value = clamp01((k - 0.2) * 3);
        for (let i = 0; i <= N; i++) {
          const a = ((i % N) / N) * TAU, puff = Math.sin(a * 5 + t * 6.1 + q * 2) * 0.5 + Math.sin(a * 9 - t * 8.7) * 0.32 + Math.sin(a * 2 + t * 3.3) * 0.4;
          const pillar = q === 2, vz = vz0 * (1 + (pillar ? 0.11 : 0.055) * puff) * [1, 0.9, 1.06][q], out = [2.35, 3.0, 0.75][q] * (1 + 0.1 * Math.sin(a * 3 + t * 2.3 + q)) * lerp(0.35, 1, k);
          const T = (vz + Math.sqrt(vz * vz + 2 * 9.8 * rim)) / 9.8;
          // 軒の外を通す: 軒の高さを越えるまでに、軒の出より外へ
          const box = (Math.abs(Math.cos(a) / over[1]) ** 5 + Math.abs(Math.sin(a) / over[0]) ** 5) ** -0.2; // 角を丸めた、軒の形
          const tr = Math.min(0.24, (vz - Math.sqrt(Math.max(0, vz * vz - 19.6 * (eave - rim)))) / 9.8 || 0.24);
          for (let j = 0; j <= M; j++) {
            const u = (j / M) * T, need = clamp01(u / Math.max(0.04, tr)) * (box + 0.1);
            const r = pillar ? need + out * Math.max(0, u - tr) : Math.max(mouth * 0.9 + out * u, need), y = Math.max(0.02, rim + vz * u - 4.9 * u * u), o = (i * (M + 1) + j) * 3;
            pos[o] = Math.sin(a) * r; pos[o + 1] = y; pos[o + 2] = Math.cos(a) * r;
          }
        }
        geo.attributes.position.needsUpdate = true;
      }
      const lit = env.u.uLit.value;
      for (const s of mist) {
        const i = s.userData.i, ph = (t * 0.42 + hash(i * 5.3)) % 1, a = TAU * hash(i * 3.1) + t * 0.2, low = i % 3 === 0;
        const r = low ? 2.0 + 2.6 * ph : 0.2 + 1.5 * ph;
        s.position.set(Math.cos(a) * r, low ? 0.35 + 0.4 * ph : lerp(1.6, top * 1.12, Math.sqrt(ph)) * high, Math.sin(a) * r);
        s.scale.setScalar((low ? 2.2 : 1.5) + 2.0 * ph);
        s.material.color.setRGB(lit.x, lit.y, lit.z);
        s.material.opacity = (low ? 0.3 : 0.46) * k * Math.sin(Math.PI * ph);
      }
    },
  };
}

// ---------------------------------------------------------------- 深い井戸の中
/**
 * 井戸の口に張る 1 枚の板で、深い井戸の中（石の壁と、底の水）を見せる（板の向こうを、見る向きから計算して描く。模型の井戸は、水が口まであるので）。
 * half = 口の半分（m）・depth = 底の水までの深さ。set({ k 板の濃さ, glow 底の光 0〜1, fig 底に見える姿 0〜1, stir 底の水のゆれ })。fig の絵は picture（CanvasTexture）。up = 絵の上の向き（root の局所の度）・lift = 上へずらす割合・zoom = 縮める倍率（ななめから見ると、底は向こうの半分しか見えないので、そこへ寄せる）。
 */
export function makeWellShaft(env, { half = 0.5, depth = 0.95, glow = 0xffe2a0, deep = 0x3fae9c, picture = null, up = 0, lift = 0, zoom = 1 } = {}) {
  const g = new THREE.Color(glow), d = new THREE.Color(deep), a = (up * Math.PI) / 180;
  const mat = shader(env, { uHalf: { value: half }, uDepth: { value: depth }, uGlow: { value: new THREE.Vector3(g.r, g.g, g.b) }, uDeep: { value: new THREE.Vector3(d.r, d.g, d.b) }, uK: { value: 0 }, uFig: { value: 0 }, uStir: { value: 0 }, uPic: { value: picture }, uUp: { value: new THREE.Vector2(Math.sin(a), Math.cos(a)) }, uLift: { value: lift }, uZoom: { value: zoom } }, `
    varying vec3 vP,vD; void main(){ vP=position; vD=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, `
    ${NOISE} uniform vec3 uLit,uGlow,uDeep,uTop,uBase; uniform vec2 uUp; uniform float uT,uA,uHalf,uDepth,uK,uFig,uStir,uLift,uZoom; uniform sampler2D uPic; varying vec3 vP,vD;
    void main(){
      vec3 r=normalize(vD); r.y=min(r.y,-1e-3); float h=uHalf;
      float tx=(sign(r.x)*h-vP.x)/r.x, tz=(sign(r.z)*h-vP.z)/r.z, tb=-uDepth/r.y, t=min(min(tx,tz),tb); vec3 q=vP+r*t; vec3 col;
      if(t==tb){
        vec2 w=q.xz; float n=vn(w*9.+uT*vec2(.8,.5))-.5, m=vn(w*9.-uT*vec2(.6,.9)+7.)-.5; w+=(.012+.05*uStir)*vec2(n,m);
        float e=length(w)/h; vec3 sky=mix(uTop,uBase,.35)*.35;
        vec2 o=vec2(w.x*uUp.y-w.y*uUp.x,w.x*uUp.x+w.y*uUp.y)/h-vec2(0.,uLift); float halo=exp(-dot(o,o)*3.4);
        col=sky*(.5+.8*n)+uDeep*uK*(.10+.55*halo)*(.8+.7*n)+uGlow*uK*uK*(.50*halo*halo+.10*smoothstep(.18,.5,n)); // 底の水は暗く、姿のまわりだけが、ほのかに光る
        if(uFig>.001){ vec2 s=vec2(w.x*uUp.y-w.y*uUp.x,w.x*uUp.x+w.y*uUp.y)/h; s=vec2(s.x,s.y-uLift)*uZoom; vec4 f=abs(s.x)<1.&&abs(s.y)<1.?texture2D(uPic,s*.5+.5):vec4(0.); col=mix(col,f.rgb*(1.05+.25*sin(uT*2.1)),f.a*uFig); }
      } else {
        float along=(t==tx?q.z:q.x)+(t==tx?3.1:0.), y=-q.y; vec2 g=vec2(along/.15,y/.115), id=vec2(0.); float f1=9., f2=9.;
        for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 b=floor(g)+vec2(i,j), o=b+.14+.72*vec2(h21(b),h21(b+17.)); float e=length(o-g); if(e<f1){ f2=f1; f1=e; id=b; } else if(e<f2) f2=e; }
        float round_=smoothstep(.0,.46,f2-f1), grain=.55+.6*vn(g*3.1)+.35*vn(g*8.3+4.);
        vec3 stone=mix(vec3(.022,.021,.019),vec3(.21,.20,.18)*(.6+.7*h21(id+3.))*grain,round_)*(1.15-.6*f1);
        float up=exp(-y*4.8), low=exp(-(uDepth-y)*4.4), k2=uK*uK, wet=pow(max(0.,1.-f1*1.5),3.)*round_; // 濡れた石: 口の近くだけ空の明るさ・底からの光は、下の段の石の肩に、細く照り返す
        col=stone*vec3(.62,.70,.74)*uLit*(.012+.62*up)+stone*(uDeep*1.2*uK*low+uGlow*k2*1.5*low)+(uDeep*.30*uK+uGlow*.45*k2)*wet*low;
      }
      gl_FragColor=vec4(col,uA); ${OUT} }`, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const m = wire(new THREE.Mesh(new THREE.PlaneGeometry(2 * half, 2 * half).rotateX(-Math.PI / 2), mat), mat, env);
  m.renderOrder = 1;
  return { mesh: m, set({ glow: k = 0, fig = 0, stir = 0 }) { mat.uniforms.uK.value = k; mat.uniforms.uFig.value = fig; mat.uniforms.uStir.value = stir; } };
}

// ---------------------------------------------------------------- 広い沼
/**
 * 沼の水面（まん中のまわり size m 四方。縁は、町の模型の水面へ溶ける）。空の色・日の照り返し・さざ波と、船の映りこみ。
 * boxes = 映す物の箱 [[まん中（船の局所の x, y, z）], [半分の幅, 高さ, 長さ], 色] の並び（4 つまで）。set({ boat 船の Object3D か null, reflect 映りこみの濃さ, a 濃さ })。
 */
export function makeLake(env, { size = 460, tint = 0x39574c, body = 0.62, boxes = [], lift = 0.13 } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, 12, 12).rotateX(-Math.PI / 2).translate(0, lift, 0), c = new THREE.Color(tint), n = 4;
  const arr = (f) => Array.from({ length: n }, (_, i) => f(boxes[i]));
  const mat = shader(env, {
    uTint: { value: new THREE.Vector3(c.r, c.g, c.b) }, uBody: { value: body }, uHalf: { value: size / 2 }, uK: { value: 1 }, uInv: { value: new THREE.Matrix4() }, uRef: { value: 0 },
    uBC: { value: arr((b) => new THREE.Vector3(...(b ? b[0] : [0, -999, 0]))) }, uBH: { value: arr((b) => new THREE.Vector3(...(b ? b[1] : [0.01, 0.01, 0.01]))) }, uBT: { value: arr((b) => { const q = new THREE.Color(b ? b[2] : 0); return new THREE.Vector3(q.r, q.g, q.b); }) },
  }, `
    varying vec3 vW; varying vec2 vL; void main(){ vL=position.xz; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `
    ${NOISE} ${WATER} uniform vec3 uTint,uBC[4],uBH[4],uBT[4]; uniform mat4 uInv; uniform float uBody,uHalf,uK,uRef; varying vec3 vW; varying vec2 vL;
    void main(){
      float dist=length(cameraPosition-vW), edge=1.-smoothstep(uHalf*.72,uHalf*.98,length(vL));
      float px=length(fwidth(vL)), calm=1./(1.+px*px*22.); // 遠くの、1 画素に入りきらない波は、ならす
      vec3 N=normalize(rip(vL*.62,.085*calm)+rip(vL*2.1+3.,.032*calm/(1.+px*9.))*vec3(1.,0.,1.));
      vec4 w=waterAt(vW,N,uTint,uBody); vec3 col=w.rgb;
      vec3 V=normalize(cameraPosition-vW), R=reflect(-V,N); R.y=abs(R.y)+1e-3;
      float land=smoothstep(.055,.012,R.y)*.55; col=mix(col,vec3(.05,.065,.045)*(uLit+.15),land*step(.02,uK)); // 岸の土居の、暗い映りこみ
      if(uRef>.01){ // 船の映り: 波でゆがめ、縁をぼかすため、少しずつ向きを変えて 3 度見る
        vec3 o=(uInv*vec4(vW,1.)).xyz, sum=vec3(0.); float got=0.; float fine=vn(vL*vec2(3.1,3.1)+uT*.6)-.5;
        for(int s=0;s<3;s++){ vec3 N2=normalize(vec3(N.x*.55+(float(s)-1.)*.022+fine*.05,1.,N.z*.55+(float(s)-1.)*.03-fine*.05)), Q=reflect(-V,N2); Q.y=abs(Q.y)+1e-3; vec3 d=(uInv*vec4(Q,0.)).xyz; float best=1e9; vec3 hit=vec3(0.);
          for(int i=0;i<4;i++){ vec3 m=1./d, k=(uBC[i]-o)*m, h=abs(m)*uBH[i], a=k-h, b=k+h; float t0=max(max(a.x,a.y),a.z), t1=min(min(b.x,b.y),b.z); if(t1>max(t0,0.)&&t0<best){ best=t0; hit=uBT[i]*(.8+.3*vn(vec2((o+d*t0).z*4.,1.))); } }
          if(best<1e8){ sum+=hit; got+=1.; } }
        if(got>0.) col=mix(col,(sum/got)*(uLit*.8+.12),uRef*.74*got/3.); }
      gl_FragColor=vec4(col,w.a*edge*uK*uA); ${OUT} }`, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = wire(new THREE.Mesh(geo, mat), mat, env);
  mesh.renderOrder = 2;
  return { mesh, set({ boat = null, reflect = 0, a = 1 }) { mat.uniforms.uK.value = a; mat.uniforms.uRef.value = boat ? reflect : 0; if (boat) { boat.updateWorldMatrix(true, false); mat.uniforms.uInv.value.copy(boat.matrixWorld).invert(); } } };
}

/** 水の下を泳ぐ、大きな竜の影（上から見た形の帯を、道にそって曲げる）。set({ path(u) 尾 0 〜 頭 1 の [右, 前], k 濃さ, eye 目の光 })。 */
export function makeUnder(env, { len = 26, wide = 4.0, z = 0.145 } = {}) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 192;
  const x = cv.getContext('2d'), mid = 96;
  x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineCap = 'round';
  x.beginPath(); // 胴（左が尾・右が頭）
  for (let i = 0; i <= 60; i++) { const u = i / 60, r = 5 + 27 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.08)) ** 0.8, px = 18 + 850 * u; if (i) x.lineTo(px, mid - r); else x.moveTo(px, mid - r); }
  for (let i = 60; i >= 0; i--) { const u = i / 60, r = 5 + 27 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.08)) ** 0.8; x.lineTo(18 + 850 * u, mid + r); }
  x.closePath(); x.fill();
  for (const s of [-1, 1]) {
    for (const [a, l] of [[330, 46], [640, 52]]) { x.lineWidth = 15; x.beginPath(); x.moveTo(a, mid + s * 16); x.quadraticCurveTo(a + 14, mid + s * (30 + l * 0.5), a - 26, mid + s * (24 + l)); x.stroke(); for (const q of [-12, 0, 12]) { x.lineWidth = 5; x.beginPath(); x.moveTo(a - 26, mid + s * (22 + l)); x.lineTo(a - 44 + q, mid + s * (36 + l)); x.stroke(); } }
    x.lineWidth = 7; x.beginPath(); x.moveTo(884, mid + s * 16); x.quadraticCurveTo(840, mid + s * 60, 786, mid + s * 58); x.stroke(); x.lineWidth = 5; x.beginPath(); x.moveTo(838, mid + s * 53); x.lineTo(822, mid + s * 78); x.stroke(); // 角
    for (let i = 0; i < 5; i++) { x.lineWidth = 9 - i; x.beginPath(); x.moveTo(872 - i * 4, mid + s * (12 + i * 4)); x.quadraticCurveTo(830 - i * 9, mid + s * (30 + i * 9), 782 - i * 14, mid + s * (26 + i * 13)); x.stroke(); } // たてがみ
    x.lineWidth = 3.4; x.beginPath(); x.moveTo(980, mid + s * 10); x.bezierCurveTo(1010, mid + s * 60, 950, mid + s * 84, 890, mid + s * 78); x.stroke(); // 髭
  }
  x.beginPath(); x.ellipse(900, mid, 46, 29, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(955, mid, 44, 17, 0, 0, 7); x.fill();
  for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(36, mid); x.lineTo(2, mid + (i - 4) * 9); x.lineTo(30, mid + 4); x.fill(); }
  const map = new THREE.CanvasTexture(cv), N = 64, geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array((N + 1) * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage), uv = [], idx = [];
  for (let i = 0; i <= N; i++) { uv.push(i / N, 0, i / N, 1); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); } }
  geo.setAttribute('position', pos);
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mat = shader(env, { uMap: { value: map }, uK: { value: 0 }, uEye: { value: 0 } }, `
    varying vec2 vQ; varying vec3 vW; void main(){ vQ=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `
    ${NOISE} uniform sampler2D uMap; uniform float uA,uT,uK,uEye; varying vec2 vQ; varying vec3 vW;
    void main(){ vec2 q=vQ+vec2(.006,.05)*vec2(vn(vW.xz*1.3+uT*.8)-.5,vn(vW.xz*1.3-uT*.7+9.)-.5); float a=0.;
      for(int i=0;i<5;i++) a+=texture2D(uMap,q+vec2(.0028,.02)*vec2(cos(float(i)*1.26),sin(float(i)*1.26))).a*.2; // 水ごしに、にじむ
      vec2 e=vec2((q.x-.905)*28.,abs(q.y-.5)*7.-.72); float g=uEye*exp(-dot(e,e)*2.6);
      float up=normalize(cameraPosition-vW).y, see=mix(.10,1.,smoothstep(.14,.62,up)); a*=see; g*=see; // 見下ろすほど、水の下がよく見える
      if(a*uK+g<.01) discard; vec3 col=mix(vec3(.004,.022,.026),vec3(1.,.82,.30),clamp(g,0.,1.)); gl_FragColor=vec4(col,clamp(a*uK+g,0.,1.)*uA); ${OUT} }`);
  const mesh = wire(new THREE.Mesh(geo, mat), mat, env);
  mesh.renderOrder = 3; // 水面（2）の上から、暗く重ねる
  return {
    mesh, len,
    set({ path, k, eye = 0 }) {
      mesh.visible = k > 0.005;
      if (!mesh.visible) return;
      mat.uniforms.uK.value = k; mat.uniforms.uEye.value = eye;
      for (let i = 0; i <= N; i++) {
        const u = i / N, [ax, ay] = path(u - 0.012), [bx, by] = path(u + 0.012), [px, py] = path(u), dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, w = wide / 2;
        pos.setXYZ(i * 2, -(px - (dy / l) * w), z, py + (dx / l) * w);
        pos.setXYZ(i * 2 + 1, -(px + (dy / l) * w), z, py - (dx / l) * w);
      }
      pos.needsUpdate = true;
    },
  };
}

/** 渦（水面の板）。set({ k 強さ 0〜1 })。r = 半径（m）。 */
export function makeWhirl(env, { r = 2.2 } = {}) {
  const mat = shader(env, { uK: { value: 0 } }, 'varying vec2 vQ; void main(){ vQ=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', `
    ${NOISE} uniform vec3 uLit; uniform float uA,uT,uK; varying vec2 vQ;
    void main(){ float R=length(vQ)/${r.toFixed(2)}; if(R>1.) discard; float a=atan(vQ.y,vQ.x), s=a/6.2832*3.+log(R+.05)*1.5+uT*1.5; float f=vn(vec2(fract(s)*5.,R*7.-uT*.8))*.6+vn(vec2(fract(s)*11.+7.,R*15.-uT))*.4; float arm=pow(abs(sin(s*3.1416)),3.);
      float foam=arm*smoothstep(.28,.75,f)*smoothstep(1.,.62,R)*smoothstep(.05,.22,R); float hole=smoothstep(.34,.02,R);
      vec3 col=mix(uLit*.95,vec3(.006,.016,.02),clamp(hole*1.2,0.,1.)); gl_FragColor=vec4(col,clamp(foam*.9+hole*.92,0.,1.)*uK*uA); ${OUT} }`);
  const m = wire(new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2), mat), mat, env);
  m.renderOrder = 3;
  return { mesh: m, set({ k }) { m.visible = k > 0.005; mat.uniforms.uK.value = k; } };
}
