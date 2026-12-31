// 狂言の稽古の、道具の居場所の帳面: いつ・誰の・どこ（手・帯・膝・床）にあるか。three.js に頼らない。
//
// frame(t) は、舞台の座標での置き方 { p: 所, y: 物の +y の向き, z: 物の +z の向き }（無ければ null = 見えない）を返す。
// 手に持つ物は、持つ人の手の骨から取るので、手から離れない。人から人へ渡すときは、受ける手を同じ所へ運んでから、持ち主を替える。
import { cross, flat, frameOf, mix, quatOf, slerp, smooth, unit } from './people_yukari_hone.js';
import { Yaku } from './people_yukari_kata.js';

/** 帯に差す所（「まっすぐ立ったときの胸」の座標）。 */
export const OBI = {
  kogatana: { p: [0.118, 0.93, 0.15], y: [-0.5, 0.32, 0.8], z: [0.1, -0.92, 0.38] },
  ogi: { p: [0.052, 0.985, 0.148], y: [0.2, -0.97, -0.14], z: [0.95, 0.2, -0.1] },
};
/** 手の骨 { p, f, n }（体の局所）→ 握った物の置き方。side は 'R'・'L'。 */
export function gripOf(h, side) {
  const s = side === 'R' ? -1 : 1, z = unit(h.f), x = unit(flat(h.n, z)).map((v) => -v * s), y = cross(z, x);
  return { p: h.p, y, z };
}
const turnAbout = (v, axis, a) => {
  const c = Math.cos(a), s = Math.sin(a), k = cross(axis, v), d = (axis[0] * v[0] + axis[1] * v[1] + axis[2] * v[2]) * (1 - c);
  return [0, 1, 2].map((i) => v[i] * c + k[i] * s + axis[i] * d);
};

/** 舞台の座標そのまま（形の側が、舞台の点で描く物。縄など）。 */
const HERE = { p: [0, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
/** 縄。at に、いつ・どんな形かを書く（people_yukari_kozuka.js の nawaShape が、点の並びにする）。 */
export class Nawa {
  constructor(at, shapeOf) {
    this.kind = 'nawa';
    this.opt = {};
    this.at = [{ t: -1e9, ...at }];
    this.keys = [{ t: -1e9, long: 0, at: null }];
    this.shape = shapeOf(this);
  }
  frame() {
    return HERE;
  }
}
export class Mono {
  /** kind は形の名前（people_yukari_dogu.js）。at は始めの居場所。 */
  constructor(kind, at, opt = {}) {
    this.kind = kind;
    this.opt = opt;
    this.keys = [{ t: -1e9, long: 0, at }];
    this.opens = [{ t: -1e9, long: 0, v: 0 }];
  }
  /**
   * 時刻 t に、居場所を at に替える。long 秒かけて移す（置く・投げる。手から手へは 0）。
   * at: { on: 'R'・'L', who, slide: 握る所から先へのずれ, spin: 軸のまわりの回し } ／ { on: 'obi', who } ／ { on: 'hiza', who, p, y, z }（体の局所）／ { on: 'yuka', p, y, z }（舞台）／ null
   */
  put(t, at, long = 0) {
    this.keys.push({ t, long, at });
    return this;
  }
  /** 開き（扇）など、形の値。 */
  open(t, v, long = 0.3) {
    this.opens.push({ t, long, v });
    return this;
  }
  value(t) {
    let v = 0;
    for (const q of this.opens) {
      if (q.t > t) break;
      v = q.long ? v + (q.v - v) * smooth((t - q.t) / q.long) : q.v;
    }
    return v;
  }
  place(at, t) {
    if (!at) return null;
    if (at.on === 'yuka') return { p: at.p, y: unit(at.y ?? [0, 1, 0]), z: unit(at.z ?? [0, 0, 1]) };
    if (typeof at.on === 'function') return at.on(t);
    const q = at.who.core(t);
    let f;
    if (at.on === 'R' || at.on === 'L') {
      f = gripOf(q[at.on], at.on);
      if (at.spin) f.z = turnAbout(f.z, f.y, at.spin);
      if (at.flip) (f.y = f.y.map((v) => -v)), (f.z = f.z.map((v) => v));
      if (at.slide) f.p = f.p.map((v, i) => v + f.y[i] * at.slide);
      if (at.off) f.p = f.p.map((v, i) => v + at.off[0] * cross(f.y, f.z)[i] + at.off[1] * f.y[i] + at.off[2] * f.z[i]);
    } else if (at.on === 'obi') {
      const o = OBI[this.kind];
      f = { p: q.chest.point(o.p), y: q.chest.dir(o.y, 0.95), z: q.chest.dir(o.z, 0.95) };
    } else f = { p: at.p, y: unit(at.y ?? [0, 1, 0]), z: unit(at.z ?? [0, 0, 1]) };
    return { p: Yaku.stage(q.where, f.p), y: Yaku.dirStage(q.where, f.y), z: Yaku.dirStage(q.where, f.z) };
  }
  frame(t) {
    let i = this.keys.length - 1;
    while (i > 0 && this.keys[i].t > t) i--;
    const q = this.keys[i], now = this.place(q.at, t);
    if (!q.long || t - q.t >= q.long || i === 0) return now;
    const was = this.place(this.keys[i - 1].at, t);
    if (!now || !was) return now ?? was;
    const k = smooth((t - q.t) / q.long), sq = (f) => ({ y: unit(f.y), z: unit(flat(f.z, unit(f.y))) });
    return { p: mix(was.p, now.p, k).map((v, n) => v + (n === 1 ? (q.at.arc ?? 0) * Math.sin(Math.PI * k) : 0)), ...frameOf(slerp(quatOf(sq(was)), quatOf(sq(now)), k)) };
  }
}
