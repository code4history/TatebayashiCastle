// 武家の屋敷の菜園の作物を、近くの屋敷の分だけ描く（three.js）。畝と豆の竿は町の模型（ground.saien）にあり、ここは、その上に植わっている株。
// 遠くや、上から見たときは、模型の側の、低く寝た葉だけが、緑の列に見える。
//
// - 畝の並びは people.json の saien（model3d/people_shitsurai.py）。株の形は saien_props.js（作物 4 種 × 季節 × 姿 6 通り × 細かさ 2 段）。
// - 株は動かないので、見る人が STEP m 動いたとき・季節や町のタイルが替わったときだけ、並べ直す。1 種類の形を、まとめて 1 度に描く（InstancedMesh）。
// どの屋敷に何を植えたかは演出で、資料の裏づけは無い。
import * as THREE from 'three';
import { saienPlant } from './saien_props.js';

export const FAR = 75, // 株を描く距離（m）
  MAT = 66, // この中では、町の模型の、低く寝た葉を隠す（株とすり替わる所を、少し重ねる）
  FINE = 15, // 細かい形にする距離
  STEP = 2.5; // 見る人が、これだけ動いたら並べ直す
const KINDS = ['na', 'daikon', 'negi', 'mame'],
  LOOKS = 6, // 株の姿の数
  PITCH = { na: 0.33, daikon: 0.4, negi: 0.24 }, // 株の間（m）
  SIZE = { na: [0.8, 1.2], daikon: [0.85, 1.15], negi: [0.85, 1.15], mame: [0.92, 1.05] };

/** 場所で決まる 0〜1 の数。 */
const noise = (x, y, salt) => {
  const v = Math.sin(x * 12.9898 + y * 78.233 + salt * 37.719) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * 1 本の畝の株: [{ x, y, side, turn, size, look }, …]。bed = [作物の番号, 始まりの東, 北, 終わりの東, 北]。
 * 豆は、町の模型の竿（畝に沿って poles m おき・両側から上で交わる 2 本ずつ。model3d/parts/saien.py）の足もとに 1 株ずつ。turn は、株の +z の向き（北から時計回り）。
 */
export function plantsOf([k, ax, ay, bx, by], poles) {
  const kind = KINDS[k],
    long = Math.hypot(bx - ax, by - ay),
    ux = (bx - ax) / long,
    uy = (by - ay) / long,
    n = Math.floor(long / (kind === 'mame' ? poles : PITCH[kind])),
    out = [];
  const add = (x, y, i, more) => out.push({ x, y, size: SIZE[kind][0] + (SIZE[kind][1] - SIZE[kind][0]) * noise(x, y, 3 + i), look: Math.floor(LOOKS * noise(x, y, 5 + i)), ...more });
  for (let i = 0; i < n; i++) {
    const s = ((i + 0.5) * long) / n;
    if (kind === 'mame') {
      for (const side of [-1, 1]) add(ax + ux * s - uy * 0.24 * side, ay + uy * s + ux * 0.24 * side, side, { turn: Math.atan2(uy * side, -ux * side) }); // 竿は、列のまん中のほうへ傾く
      continue;
    }
    const t = s + (noise(ax + i, ay, 1) - 0.5) * 0.3 * PITCH[kind],
      x = ax + ux * t,
      y = ay + uy * t;
    if (noise(x, y, 2) < 0.06) continue; // ところどころ、抜いて食べた跡
    add(x - uy * 0.05 * (noise(x, y, 7) - 0.5), y + ux * 0.05 * (noise(x, y, 7) - 0.5), 0, { turn: 2 * Math.PI * noise(x, y, 4) });
  }
  return out;
}

const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  V = new THREE.Vector3(),
  S = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0);

export class Saien {
  constructor(group) {
    this.group = new THREE.Group();
    group.add(this.group);
    this.material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.shapes = new Map(); // 種類/季節/姿/細かさ → 形
    this.meshes = new Map(); // 種類/姿/細かさ → InstancedMesh
    this.beds = [];
  }

  load(data) {
    const s = data?.saien;
    this.rise = s?.rise ?? 0.13; // 畝の上の、地面からの高さ
    this.poles = s?.poles ?? 1.5;
    this.beds = (s?.beds || []).map((b) => ({ b, x: (b[1] + b[3]) / 2, y: (b[2] + b[4]) / 2, plants: null }));
    this.at = null;
  }

  shape(kind, season, look, detail) {
    const key = [kind, season, look, detail].join('/');
    let g = this.shapes.get(key);
    if (!g) this.shapes.set(key, (g = saienPlant(kind, { season, detail, seed: look })));
    return g;
  }

  /** now = { focus, season, version（タイルが入れ替わるたびに増える数） }。ground(x, y) は地面の高さ（タイルがまだ無い所は null）。 */
  update({ focus, season, version }, ground) {
    const old = this.at;
    if (old && old.season === season && old.version === version && Math.hypot(old.x - focus.x, old.y - focus.y) < STEP) return;
    this.at = { x: focus.x, y: focus.y, season, version };
    const rows = new Map(); // 種類/姿/細かさ → 株の並び
    for (const bed of this.beds) {
      if (Math.hypot(bed.x - focus.x, bed.y - focus.y) > FAR + 8) {
        bed.plants = null; // 離れたら忘れる
        continue;
      }
      bed.plants ||= plantsOf(bed.b, this.poles);
      const [k, ax, ay, bx, by] = bed.b,
        long = Math.hypot(bx - ax, by - ay),
        [ox, oy] = [(-0.4 * (by - ay)) / long, (0.4 * (bx - ax)) / long], // 畝と畝の間（畝の上でない所）で、地面の高さを引く
        za = ground(ax + ox, ay + oy),
        zb = ground(bx + ox, by + oy);
      if (za == null || zb == null) continue;
      for (const p of bed.plants) {
        const d = Math.hypot(p.x - focus.x, p.y - focus.y);
        if (d > FAR) continue;
        const u = ((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / (long * long),
          key = [k, p.look, d < FINE ? 2 : 1].join();
        (rows.get(key) || rows.set(key, []).get(key)).push([p, za + (zb - za) * u + (KINDS[k] === 'mame' ? 0 : this.rise)]);
      }
    }
    for (const [key, m] of this.meshes) if (!rows.has(key)) m.visible = false;
    for (const [key, list] of rows) {
      const [k, look, detail] = key.split(',').map(Number),
        shape = this.shape(KINDS[k], season, look, detail);
      let m = this.meshes.get(key);
      if (!m || m.instanceMatrix.count < list.length) {
        if (m) {
          this.group.remove(m);
          m.dispose();
        }
        m = new THREE.InstancedMesh(shape, this.material, Math.ceil(list.length * 1.3) + 8);
        m.frustumCulled = false;
        m.castShadow = detail === 2;
        m.receiveShadow = true;
        this.group.add(m);
        this.meshes.set(key, m);
      }
      m.geometry = shape;
      m.visible = true;
      m.count = list.length;
      list.forEach(([p, z], i) => {
        Q.setFromAxisAngle(UP, Math.PI - p.turn);
        m.setMatrixAt(i, M.compose(V.set(p.x, z, -p.y), Q, S.setScalar(p.size)));
      });
      m.instanceMatrix.needsUpdate = true;
    }
  }
}
