// 座敷と庭のしつらい（演出）を描く（three.js）: 箪笥・刀掛け・花入れ・火鉢・沓脱石・物干し・薪など、置いてある物と、開けた座敷の障子の開け閉め。
// 置き場所と、出す季節・昼夜は model3d/people_shitsurai.py（people.json の shitsurai・shoji）。形は buke_props.js。
//
// - 置いてある物は、屋敷 1 軒ぶんを 1 つの面の集まりにまとめて、近くの屋敷だけ描く（動かないので、毎こまの計算は要らない）。
//   物干しだけは、風で揺れるので別に置く。
// - 障子は、開けた口を閉める 2 枚。夜・雨・雪・寒い季節には閉まり、夜は灯のともる家の紙が明るい。遠くからも見えるように、町の全部を 1 度に描く。
import * as THREE from 'three';
import * as P from './buke_props.js';
import { sueru } from './people_shiro_goten_ma.js';
import { makeTeoke } from './street_props.js';
import { windAt } from './wind.js';

export const HARE = 128;
const SEASONS = { haru: 1, natsu: 2, aki: 4, fuyu: 8, yuki: 16 },
  FAR = 62, // 置いてある物を描く距離（m）
  FINE = 20; // 細かい形にする距離
const BLOOM = { haru: 'spring', natsu: 'summer', aki: 'autumn', fuyu: 'winter' };
const MAKE = {
  katanakake: P.makeKatanakake,
  hanaire: (o) => P.makeHanaire({ ...o, season: BLOOM[o.season] || 'spring' }),
  byobu: P.makeByobu,
  tansu: P.makeTansu,
  tsuitate: P.makeTsuitate,
  hibachi: P.makeHibachi,
  andon: P.makeAndon,
  kutsunugi: P.makeKutsunugi,
  hiyoke: P.makeHiyoke,
  kayari: P.makeKayari,
  chozubachi: P.makeChozubachi,
  hachi: P.makeHachi,
  hachidana: P.makeHachidana,
  monohoshi: P.makeMonohoshi,
  makiyama: P.makeMakiyama,
  hoshidaikon: P.makeHoshiDaikon,
  teoke: (o) => ({ group: makeTeoke(o) }), // 町の道具の手桶は、形をそのまま返す
  ochiba: P.makeOchiba,
};
/** 描ける物の名（試験用）。 */
export const KINDS = Object.keys(MAKE);

/** その物を、いま出すか。when は、季節・昼夜・晴れの印（people_shitsurai.py の冒頭）。 */
export const shownNow = (when, { season, night, wet }) => !!(when & (SEASONS[season] || 2)) && !!(when & (night ? 64 : 32)) && !((when & HARE) && (wet || season === 'yuki'));

/** 障子の開き（0 = 閉まっている・1 = 開いている）。flags は 1 昼は開けておく・2 夜も開けておく・8 春と夏の昼だけ開けておく（藩主の座敷）。寒い季節の昼は、人のいない部屋の 3 軒に 2 軒が閉める。 */
export function openNow(flags, seed, { season, night, wet }) {
  if (night) return flags & 2 ? 1 : 0;
  if (flags & 8) return season === 'haru' || season === 'natsu' ? 1 : 0;
  if (flags & 1) return 1;
  if (wet) return 0;
  if (season === 'fuyu' || season === 'yuki') return seed % 3 === 0 ? 1 : 0;
  return 1;
}

/** 物の並び [{ group }] を、頂点の色だけの 1 つの面の集まりにする。絵や透ける材料の面は、別に返す。 */
function bake(list) {
  const pos = [],
    nor = [],
    col = [],
    index = [],
    rest = [],
    v = new THREE.Vector3(),
    n3 = new THREE.Matrix3();
  let base = 0;
  for (const g of list) {
    g.updateMatrixWorld(true);
    g.traverse((m) => {
      if (!m.isMesh) return;
      for (let q = m; q; q = q.parent) if (!q.visible) return;
      const geo = m.geometry,
        { position, normal, color } = geo.attributes;
      if (m.material.map || m.material.transparent || !color || !normal) {
        rest.push(m);
        return;
      }
      n3.getNormalMatrix(m.matrixWorld);
      const glow = m.material.emissiveIntensity > 0 && m.material.emissive?.getHex() ? m.material.emissive : null;
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(m.matrixWorld);
        pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(normal, i).applyMatrix3(n3).normalize();
        nor.push(v.x, v.y, v.z);
        const k = m.material.color;
        col.push(color.getX(i) * k.r + (glow ? glow.r * 0.8 : 0), color.getY(i) * k.g + (glow ? glow.g * 0.8 : 0), color.getZ(i) * k.b + (glow ? glow.b * 0.8 : 0));
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) index.push(base + geo.index.getX(i));
      else for (let i = 0; i < position.count; i++) index.push(base + i);
      base += position.count;
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(index);
  return { geo, rest };
}

/** 障子紙の絵: 桟と、下の板。明るい所（紙）だけが夜に光るように、光の絵も返す。 */
function paper() {
  const w = 64,
    h = 128,
    px = new Uint8Array(w * h * 4),
    lit = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4,
        v = j / h, // 下から
        u = i / w,
        rim = u < 0.035 || u > 0.965 || v < 0.02 || v > 0.98,
        board = v < 0.18,
        bar = !board && (Math.abs(((u - 0.035) / 0.93) * 4 - Math.round(((u - 0.035) / 0.93) * 4)) < 0.045 || Math.abs(((v - 0.18) / 0.8) * 6 - Math.round(((v - 0.18) / 0.8) * 6)) < 0.05),
        c = rim ? [58, 42, 32] : board ? [122, 90, 60] : bar ? [140, 112, 80] : [228, 222, 206];
      px.set([...c, 255], k);
      const g = rim || board ? 0 : bar ? 70 : 215 + 40 * Math.exp(-(((u - 0.5) * 2.2) ** 2) - ((v - 0.52) * 2.6) ** 2);
      lit.set([g, g * 0.78, g * 0.5, 255], k);
    }
  const tex = (data) => {
    const t = new THREE.DataTexture(data, w, h);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  };
  return { map: tex(px), glow: tex(lit) };
}

const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  S = new THREE.Vector3(),
  V = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0);

export class Shitsurai {
  /** group = 置いてある物を入れる所（人と一緒に、近くだけで描く）・scene = 障子を入れる所（人を描かない遠さでも、夜の灯が見えるように分ける。無ければ group）。 */
  constructor(group, scene = group) {
    this.group = new THREE.Group();
    group.add(this.group);
    this.panes = new THREE.Group();
    scene.add(this.panes);
    this.material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.homes = [];
    this.live = new Map(); // 屋敷の番号 → { key, group, racks }
    this.k = null; // 障子の、いまの開き（口ごと）
  }

  load(data) {
    for (const n of [...this.live.keys()]) this.drop(n);
    const s = data?.shitsurai;
    this.homes = (s?.homes || []).map((xy) => ({ xy, items: [] }));
    for (const q of s?.items || []) this.homes[q[0]]?.items.push(q);
    this.panels = data?.shoji || [];
    this.doors?.forEach((m) => {
      this.panes.remove(m);
      m.dispose();
    });
    this.doors = null;
    this.k = null;
  }

  drop(n) {
    const h = this.live.get(n);
    if (!h) return;
    this.group.remove(h.group);
    h.group.traverse((m) => m.geometry?.dispose());
    this.live.delete(n);
  }

  /** 屋敷 1 軒ぶんを作る。 */
  build(n, key, now, near, ground) {
    this.drop(n);
    const { xy, items } = this.homes[n],
      z0 = xy.length > 2 ? sueru(xy.slice(2), ground) : ground(xy[0], xy[1]); // 御殿は、据え付けの高さから（xy の 3 つめから先が、御殿の置き方）
    if (z0 == null) return;
    const group = new THREE.Group(),
      list = [],
      racks = [];
    for (const [, kind, x, y, yaw, lift, seed, when, opt] of items) {
      if (!shownNow(when, now) || !MAKE[kind]) continue;
      const v = MAKE[kind]({ ...(opt || {}), seed, detail: near }),
        z = lift ? z0 + lift : (ground(x, y) ?? z0);
      v.group.position.set(x, z, -y);
      v.group.rotation.y = Math.PI - (yaw * Math.PI) / 180;
      if (kind === 'monohoshi') {
        racks.push({ v, x, y, yaw: (yaw * Math.PI) / 180, n: opt?.n ?? 4 });
        group.add(v.group);
        continue;
      }
      if (kind === 'andon') v.set?.({ glow: now.night ? 1 : 0 });
      list.push(v.group);
    }
    const { geo, rest } = bake(list),
      mesh = new THREE.Mesh(geo, this.material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    for (const m of rest) {
      // 絵のある屏風など
      const q = new THREE.Mesh(m.geometry, m.material);
      q.matrixAutoUpdate = false;
      q.matrix.copy(m.matrixWorld);
      q.castShadow = q.receiveShadow = true;
      group.add(q);
    }
    this.group.add(group);
    this.live.set(n, { key, group, racks });
  }

  /** now = { focus, season, night, wet（雨が降っている）, wind（風の時計）, dt, free（時刻が飛んだこま） }。 */
  update(now, ground) {
    const { focus } = now,
      state = [now.season, now.night ? 1 : 0, now.wet ? 1 : 0].join();
    let quota = now.free ? 40 : 1; // 1 こまに作るのは 1 軒まで（飛んで来たときは、まとめて作る）
    const want = [];
    this.homes.forEach((h, n) => {
      const d = Math.hypot(h.xy[0] - focus.x, h.xy[1] - focus.y),
        have = this.live.get(n);
      if (d > FAR + (have ? 8 : 0)) {
        if (have) this.drop(n);
        return;
      }
      const near = d < FINE + (have?.key.endsWith('1') ? 5 : 0),
        key = `${state}/${near ? 1 : 0}`;
      if (!have || have.key !== key) want.push([d, n, key, near]);
    });
    want.sort((a, b) => a[0] - b[0]);
    for (const [, n, key, near] of want) {
      if (quota-- <= 0) break;
      this.build(n, key, now, near, ground);
    }
    for (const { racks } of this.live.values())
      for (const r of racks) {
        const w = windAt(now.wind, r.x, r.y, now.season);
        r.v.set({ n: r.n, wind: w * Math.sin(r.yaw) + 0.05 * Math.sin(now.wind * 1.7 + r.x) });
      }
    this.slide(now, ground);
  }

  /** 障子の開け閉め。口 1 つは people_shitsurai.py の shoji の行。13 番めは片側へ引く枚数（無ければ 1）・14 番めは御殿の置き方（people_shiro_goten.py）。 */
  slide(now, ground) {
    const list = this.panels;
    if (!list?.length) return;
    if (!this.doors) {
      const { map, glow } = paper(),
        geo = new THREE.BoxGeometry(1, 1, 1);
      let sum = 0;
      this.first = list.map((q) => (sum += 2 * (q[12] ?? 1)) - 2 * (q[12] ?? 1)); // 口ごとの、障子の番号の始まり
      this.sum = sum;
      const make = (lit) => {
        const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(lit ? { map, emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: 0.95 } : { map }), sum + (lit ? 2 * list.length : 0)); // 灯のともる家は、両脇の作り付けの障子にも、光る紙を重ねる
        m.frustumCulled = false;
        m.castShadow = m.receiveShadow = !lit;
        this.panes.add(m);
        return m;
      };
      this.doors = [make(false), make(true)];
      this.k = list.map(() => null);
      this.stale = true;
    }
    const night = !!now.night;
    let moved = this.stale || this.night !== night || this.version !== now.version;
    this.night = night;
    this.version = now.version;
    for (let n = 0; n < list.length; n++) {
      const q = list[n],
        to = openNow(q[8], q[9], now),
        k = this.k[n];
      if (k === to) continue;
      moved = true;
      const near = Math.hypot(q[4] - now.focus.x, q[5] - now.focus.y) < 70;
      this.k[n] = k === null || now.free || !near ? to : k + Math.sign(to - k) * Math.min(Math.abs(to - k), now.dt / 1.4);
    }
    if (!moved) return;
    this.stale = false;
    const none = M.clone().makeScale(0, 0, 0);
    for (let n = 0; n < list.length; n++) {
      const [ax, ay, bx, by, hx, hy, z0, z1, flags, , wl = 0, wr = 0, many = 1, sue = null] = list[n],
        g = sue ? sueru(sue, ground) : ground(hx, hy),
        lit = night && !!(flags & 4); // g が無い（町のタイルがまだ無い）所は、出さない。タイルが読めたら version が変わるので、置き直す
      const all = Math.hypot(bx - ax, by - ay),
        wide = all / 2 / many, // 1 枚の幅
        ux = (bx - ax) / all,
        uy = (by - ay) / all,
        k = this.k[n];
      Q.setFromAxisAngle(UP, Math.atan2(uy, ux));
      for (const s of [0, 1]) {
        // 閉まる障子（片側に many 枚）。開くと、両脇の障子の裏へ、重ねて引き込む
        for (let j = 0; j < many; j++) {
          const from = (j + 0.5) * wide,
            d = from + k * (-0.49 * wide - from), // 端から、障子のまん中まで
            m = s ? all - d : d,
            back = 0.075 + 0.028 * j; // 両脇の障子より部屋の側
          V.set(ax + ux * m - uy * back, (g ?? 0) + (z0 + z1) / 2, -(ay + uy * m + ux * back));
          S.set(wide, z1 - z0, 0.024);
          M.compose(V, Q, S);
          const at = this.first[n] + s * many + j;
          this.doors[lit ? 1 : 0].setMatrixAt(at, g == null ? none : M);
          this.doors[lit ? 0 : 1].setMatrixAt(at, none);
        }
        const w = s ? wr : wl, // 両脇の作り付けの障子
          c = s ? all + w / 2 : -w / 2;
        if (lit && g != null && w > 0.05) M.compose(V.set(ax + ux * c - uy * 0.02, g + (z0 + z1) / 2, -(ay + uy * c + ux * 0.02)), Q, S.set(w, z1 - z0, 0.006));
        this.doors[1].setMatrixAt(this.sum + 2 * n + s, lit && g != null && w > 0.05 ? M : none);
      }
    }
    for (const m of this.doors) m.instanceMatrix.needsUpdate = true;
  }
}
