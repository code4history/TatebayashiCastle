// 武家の屋敷の暮らしの道具を、画面に出す（three.js）。形は buke_props.js、動きは people_kurashi.js が決め、ここは置くだけ。
//
// DRAW の c は people_props.js の carry の引数: { i, spec, motion, path, x, y, z（足もとのもとの地面。床の上の人は、家を据えた所の地面）, up（足もとの、z からの高さ）,
//   yaw, near, d, ground }。props は Props（use・put・aim・stand・hand・spot）。組の据え物は、0 番の人が持ち主になる。
// 形の向きの約束（buke_props.js）: 置物は使う人が −z の側。手に持つ物は、右の手が原点で、先が +z。
import * as THREE from 'three';
import { posed } from './gait.js';
import { out } from './people_koyomi.js';
import { Parts, makeIto, makeTeoke, node } from './street_props.js';
import * as B from './buke_props.js';
import { BONSAI, BUNBU, DOKUSHO, GO, GURUMA, HARIITA, HOSHI, IDO, IPPUKU, KOTO, NUI, SHINSHI, SODOKU, TENARAI, TENARAI_LINES, ZASHIKI, boardAt, bokutoScale, clothAt, fingerOf, goStone, stepAt, teamOf } from './people_kurashi.js';

const mix = (a, b, k) => a + (b - a) * k;
const RAD = Math.PI / 180,
  UP = new THREE.Vector3(0, 1, 0),
  A = new THREE.Vector3(),
  R = new THREE.Vector3(),
  L = new THREE.Vector3(),
  D = new THREE.Vector3(),
  Q = new THREE.Quaternion();

// ---- 置き方の部品 ----
/** 組の局所 [左, 高さ, 前] に、向き a（組の前から左回り）で据える。base は、高さのもと（床か地面）。 */
function place(props, v, g, [x, y, z], a, base) {
  const [e, n] = out(g, x, z);
  return props.put(v, e, n, base + y, g.turn * RAD - a);
}
/** 人の局所の点 [左, 高さ, 前] → 世界。高さは、足もと（c.z + c.up）から。 */
export function fromBody(v, c, [x, y, z]) {
  const s = Math.sin(c.yaw),
    k = Math.cos(c.yaw);
  return v.set(c.x - k * x + s * z, c.z + (c.up ?? 0) + y, -(c.y + s * x + k * z));
}
/** 人の局所の向き → 世界の向き。 */
function dirOf(v, c, [x, y, z]) {
  const s = Math.sin(c.yaw),
    k = Math.cos(c.yaw);
  return v.set(-k * x + s * z, y, -(s * x + k * z)).normalize();
}
/** 手のまん中（世界）。床の上の人・はねる人の、足もとの高さも入れる。 */
function hand(props, c, side, v) {
  props.hand(v, c, side);
  v.y += c.up ?? 0;
  return v;
}
/** 人の局所に、体と同じ向きで据える（膝の上の布など）。 */
function onBody(v, c, p, turn = 0) {
  fromBody(v.group.position, c, p);
  v.group.quaternion.setFromAxisAngle(UP, Math.PI - c.yaw + turn);
  return v;
}
const gap = (props, name, d) => props.audit && props.audit.push([name, d]);
const tips = new WeakMap();
/**
 * 手のひらの形の、指の先（下の端。世界）。動きの側が、腕の値の tip（people_kurashi.js の fingerOf）で行き先へ届かせた点を、体と同じ式で求める。
 * 手に付けた小さな物（碁石など）と、描いた手の形との間を、点検で測るのに使う。
 */
function finger(c, side, v) {
  let own = tips.get(c.spec);
  if (!own) tips.set(c.spec, (own = {}));
  const h = c.spec.h,
    off = fingerOf(h, c.spec.elderly ? 1 : 0),
    pts = (own[side] ||= [{ part: 'body', side, at: c.spec.hands[side].hand.map((w, n) => w * h + off[n]) }]),
    p = posed(pts, c.spec, c.build, c.motion, c.id, c.scale);
  return fromBody(v, c, [p[0], p[1], p[2]]);
}
/** 節を、中の形ごと、見せる・隠す（刺さりの点検は、形そのものの visible を見る）。 */
function show(o, on) {
  o.visible = on;
  for (const q of o.children) q.visible = on;
}
/**
 * 長い据え物（張った反物・物干し）を、人の立つ列（局所の前後 z）の地面の傾きに合わせて据える。half は、列の半分の長さ。
 * 人の手の行き先は、足もとの地面から測るので、列に沿って地面が傾いていると、水平に据えた物から手が離れる。返すのは { base: まん中の高さ, slope: 左へ 1 m 行くごとの上がり }。
 */
function along(props, v, c, g, half, z) {
  const g0 = c.ground(...out(g, -half, z)),
    g1 = c.ground(...out(g, half, z)),
    ok = g0 != null && g1 != null,
    slope = ok ? (g1 - g0) / (2 * half) : 0,
    base = ok ? (g0 + g1) / 2 : (c.ground(...g.c) ?? c.z);
  place(props, v, g, [0, 0, 0], 0, base);
  if (Math.abs(slope) > 1e-4) {
    // 形の +x が、組の +x（左）か −x かを見て、傾ける向きを決める
    v.group.updateMatrixWorld(true);
    const w = v.group.localToWorld(A.set(1, 0, 0)),
      [e, n] = out(g, 1, 0);
    v.group.rotateZ(Math.atan(slope) * (Math.hypot(w.x - e, -w.z - n) < 1 ? 1 : -1));
  }
  return { base, slope };
}
/** 世界の点 → 組の局所 [左, 前]。 */
function teamXZ(g, p) {
  const e = p.x - g.c[0],
    n = -p.z - g.c[1],
    a = g.turn * RAD;
  return [-Math.cos(a) * e + Math.sin(a) * n, Math.sin(a) * e + Math.cos(a) * n];
}
/** 床の高さ（世界）: 家を据えた所の地面 + その人の床。 */
const floorOf = (c) => c.z + (c.path.lift ?? 0);

// ---- 仮の小さな形（形の担当の物が無い分）----
// 筆。握りが原点、穂先が +z
function makeFude({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 0);
  m.rod(0xb9a36a, [0, 0, -0.075], [0, 0, 0.085], 0.0045, 0.0045, detail ? 6 : 4);
  m.rod(0x2a2622, [0, 0, 0.085], [0, 0, 0.125], 0.0065, 0.0008, detail ? 6 : 4);
  m.add(group);
  return { group };
}
// 布の端切れと、着せかけの紙雛（手の中の小さな物）。原点は、雛の腰
function makeKire({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    c = [0x953329, 0x344d68, 0xb98743][seed % 3];
  m.rod(0xf1e4c7, [0, -0.045, 0], [0, 0.05, 0], 0.016, 0.012, detail ? 6 : 4); // 紙の胴
  m.oval(0xf1e4c7, 0, 0.066, 0, 0.016, 0.018, 0.015, 6);
  m.box(c, 0, 0, 0, 0.062, 0.05, 0.03);
  m.add(group);
  const flap = node(group),
    p = new Parts(detail, seed + 1);
  p.box(c, -0.04, 0.0, 0.0, 0.07, 0.045, 0.004);
  p.add(flap);
  return { group, set: (turn) => flap.rotation.set(0, 0.5 * Math.sin(turn), 0.25 * Math.cos(turn)) };
}

// 水甕（勝手口の脇に据える。口は広く、木の蓋を半分ずらして載せる）。原点は底のまん中
function makeMizugame({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    clay = [0x6b4a36, 0x5a4638, 0x74533a][seed % 3];
  m.loft(clay, [[0, 0.2, 0.2], [0.1, 0.3, 0.3], [0.33, 0.36, 0.36], [0.52, 0.33, 0.33], [0.6, 0.3, 0.3], [0.62, 0.315, 0.315]], { count: detail ? 16 : 8 });
  const n = detail ? 14 : 7,
    ring = (i, r, y) => [r * Math.sin((2 * Math.PI * i) / n), y, r * Math.cos((2 * Math.PI * i) / n)];
  for (let i = 0; i < n; i++) m.face(0x4f6a6c, [0, 0.52, 0], ring(i, 0.28, 0.52), ring(i + 1, 0.28, 0.52), null, 0.8 + 0.3 * m.rand()); // 水の面
  m.box(0xb08a5a, 0.16, 0.632, 0.02, 0.34, 0.022, 0.62); // 蓋（奥へ半分ずらす）
  m.box(0x8c6a42, 0.16, 0.655, 0.02, 0.05, 0.03, 0.5);
  m.add(group);
  return { group };
}
// あける水の筋。set(from, to, k): 世界の 2 点の間に、弧を描いて落ちる
function makeMizu({ detail = true } = {}) {
  const group = node(),
    mat = new THREE.MeshLambertMaterial({ color: 0xcfe2e6, transparent: true, opacity: 0.72, depthWrite: false }),
    geo = new THREE.CylinderGeometry(1, 1, 1, detail ? 6 : 4),
    rods = [0, 1, 2].map(() => {
      const r = new THREE.Mesh(geo, mat);
      r.castShadow = false;
      group.add(r);
      return r;
    }),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    d = new THREE.Vector3();
  return {
    group,
    set(from, to, k = 1) {
      rods.forEach((r, i) => {
        // 口を出た水は、はじめ前へ、あとは下へ
        const at = (q) => a.copy(from).lerp(to, q * q * 0.35 + q * 0.65).setY(from.y + (to.y - from.y) * q * q);
        b.copy(at(i / 3));
        at((i + 1) / 3);
        d.subVectors(a, b);
        const len = d.length() || 1e-6,
          w = 0.011 * (0.6 + 0.4 * k) * (1 + 0.25 * i);
        r.position.addVectors(a, b).multiplyScalar(0.5);
        r.quaternion.setFromUnitVectors(UP, d.divideScalar(len));
        r.scale.set(w, len, w);
      });
      group.visible = k > 0.02;
    },
  };
}
/** 釣瓶（形の担当の makeTsurube）。縄は、たぐる手を通るように別に張るので、形の中の縄は隠す。釣瓶の桶は、手で引き寄せて傾けるので、節を取り出しておく。 */
function makeIdoTsurube(opt) {
  const v = B.makeTsurube(opt),
    kids = v.group.children.filter((o) => !o.isMesh),
    ropes = kids.filter((o) => Math.abs(o.position.y - IDO.pulley) < 1e-6),
    tubs = kids.filter((o) => !ropes.includes(o)).sort((p, q) => p.position.x - q.position.x);
  if (ropes.length === 2 && tubs.length === 2) {
    for (const r of ropes) show(r, false);
    v.tubs = tubs; // [右（x が負）, 左]
  }
  return v;
}

// たらい（浅い桶に、絞った洗い物）。原点は底のまん中
function makeTarai({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    n = detail ? 16 : 8,
    r = 0.33,
    h = 0.2,
    at = (i, y, w) => [r * w * Math.sin((2 * Math.PI * i) / n), y, r * w * Math.cos((2 * Math.PI * i) / n)];
  for (let i = 0; i < n; i++) {
    m.face(i % 2 ? 0xc49560 : 0x885332, at(i, 0, 0.9), at(i + 1, 0, 0.9), at(i + 1, h, 1), at(i, h, 1));
    m.face(0x885332, at(i, h, 1), at(i + 1, h, 1), at(i + 1, h, 0.92), at(i, h, 0.92));
    m.face(0xc49560, at(i, h, 0.92), at(i + 1, h, 0.92), at(i + 1, 0.03, 0.84), at(i, 0.03, 0.84));
    m.face(0x885332, [0, 0.03, 0], at(i, 0.03, 0.85), at(i + 1, 0.03, 0.85));
    if (detail) for (const f of [0.2, 0.75]) m.face(0x664129, at(i, h * f, 0.91 + 0.09 * f), at(i + 1, h * f, 0.91 + 0.09 * f), at(i + 1, h * (f + 0.1), 0.92 + 0.09 * f), at(i, h * (f + 0.1), 0.92 + 0.09 * f));
  }
  // 絞って、ねじった洗い物
  const cloth = [0x344d68, 0xf1e4c7, 0xc09c83, 0x953329];
  for (let i = 0; i < 4; i++) {
    const a = 0.9 + i * 1.5,
      c = [0.12 * Math.cos(a), 0.11 + 0.035 * i, 0.12 * Math.sin(a)];
    m.rod(cloth[(i + seed) % 4], [c[0] - 0.13 * Math.sin(a), c[1], c[2] + 0.13 * Math.cos(a)], [c[0] + 0.13 * Math.sin(a), c[1] + 0.02, c[2] - 0.13 * Math.cos(a)], 0.045, 0.038, detail ? 7 : 4);
  }
  m.add(group);
  return { group };
}
// 手に持つ布。原点は両手のまん中。set({ mode, wide, long }): 'roll' = 絞ってねじった物・'open' = 両手で上の端を持って提げた物（幅 wide・丈 long）・'fold' = 畳んだ物
// 色は、形の担当の makeMonohoshi の、掛かる物と同じ順（藍・白・薄茶・赤）
const NUNO = [0x344d68, 0xf1e4c7, 0xc09c83, 0x953329];
function makeNuno({ detail = true, seed = 0 } = {}) {
  const group = node(),
    c = NUNO[seed % 4],
    roll = node(group),
    sheet = node(group),
    fold = node(group);
  let m = new Parts(detail, seed);
  m.rod(c, [-0.17, 0, 0], [0.17, 0, 0], 0.042, 0.04, detail ? 8 : 4);
  if (detail) for (const x of [-0.1, 0, 0.1]) m.rod(c, [x, -0.012, 0.03], [x + 0.03, 0.012, -0.03], 0.044, 0.044, 6);
  m.add(roll);
  m = new Parts(detail, seed + 1);
  m.box(c, 0, -0.5, 0, 1, 1, 0.012); // 幅 1・丈 1 の布（上の端が原点）。set で伸び縮みさせる
  m.add(sheet);
  m = new Parts(detail, seed + 2);
  m.box(c, 0, -0.005, 0.02, 0.34, 0.07, 0.24);
  if (detail) m.box(c, 0, 0.034, 0.02, 0.32, 0.012, 0.22);
  m.add(fold);
  const set = ({ mode = 'roll', wide = 0.4, long = 0.8, sway = 0 } = {}) => {
    show(roll, mode === 'roll');
    show(sheet, mode === 'open');
    show(fold, mode === 'fold');
    sheet.scale.set(wide, long, 1);
    sheet.rotation.x = 0.12 * sway;
  };
  set();
  return { group, set };
}
// 取り込んだ物を入れる籠（浅い竹の籠に、畳んだ物）。原点は底のまん中
function makeKago({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed),
    n = detail ? 14 : 7,
    at = (i, y, r) => [r * Math.sin((2 * Math.PI * i) / n), y, r * Math.cos((2 * Math.PI * i) / n)];
  for (let i = 0; i < n; i++) {
    m.face(i % 2 ? 0xc9a356 : 0xb08a48, at(i, 0, 0.21), at(i + 1, 0, 0.21), at(i + 1, 0.15, 0.27), at(i, 0.15, 0.27));
    m.face(0x9a7a3c, at(i, 0.15, 0.27), at(i + 1, 0.15, 0.27), at(i + 1, 0.15, 0.25), at(i, 0.15, 0.25));
    m.face(0xb08a48, at(i, 0.15, 0.25), at(i + 1, 0.15, 0.25), at(i + 1, 0.02, 0.2), at(i, 0.02, 0.2));
    m.face(0x9a7a3c, [0, 0.02, 0], at(i, 0.02, 0.2), at(i + 1, 0.02, 0.2));
  }
  m.box(NUNO[(seed + 1) % 4], -0.02, 0.06, 0.01, 0.3, 0.07, 0.22);
  m.box(NUNO[(seed + 2) % 4], 0.02, 0.115, -0.01, 0.28, 0.045, 0.2);
  m.add(group);
  return { group };
}
/** 物干し（形の担当の makeMonohoshi）。掛ける・取り込むのは 1 枚ずつなので、掛かっている物の節を取り出しておく。 */
function makeHoshi(opt) {
  const v = B.makeMonohoshi(opt),
    list = v.group.children.filter((o) => !o.isMesh && Math.abs(o.position.y - HOSHI.pole) < 1e-6).sort((p, q) => p.position.x - q.position.x);
  if (list.length === 4) v.garments = list; // [着物, 襦袢, 手拭い, 子の着物]
  return v;
}

// 篠綿（糸車で紡ぐ、綿の筒。左の手の中）。原点は手の中で、糸の出る先が −z（紡錘のほう）
function makeShino({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 0);
  m.rod(0xf3efe2, [0, 0, -0.035], [0, 0, 0.1], 0.011, 0.016, detail ? 7 : 4);
  m.add(group);
  return { group };
}

// 紡いだ糸（生成りの綿の糸）。set([[始め, 終わり], …]): 世界の 2 点の間に張る（あやとりの糸と同じ作りで、色と太さだけ替える）
const yarnMat = new THREE.MeshLambertMaterial({ color: 0xf1ece0 });
function makeYarn(opt) {
  const v = makeIto(opt);
  v.group.traverse((o) => {
    if (o.isMesh) o.material = yarnMat;
  });
  return {
    group: v.group,
    set(pairs) {
      v.set(pairs);
      v.group.traverse((o) => {
        if (o.isMesh) o.scale.x = o.scale.z = 0.4;
      });
    },
  };
}

// 字突き棒（細い竹の棒）。握りが原点、先が +z
function makeJitsuki({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 0);
  m.rod(0xb9a36a, [0, 0, -0.06], [0, 0, SODOKU.bo], 0.0045, 0.0025, detail ? 6 : 4);
  m.add(group);
  return { group };
}

// 指にはさんだ碁石（黒か白）。原点は、石のまん中
function makeGoishi({ detail = true, white = false } = {}) {
  const group = node(),
    m = new Parts(detail, 0);
  m.rod(white ? 0xf1e4c7 : 0x242025, [0, -0.0035, 0], [0, 0.0035, 0], 0.0103, 0.008, detail ? 6 : 4);
  m.add(group);
  return { group };
}

// 手習いの草紙（開いた綴じ本。まん中が綴じ目）と、右の丁に書いた字の線。原点は、机の上の、綴じ目のまん中。
// set({ ink, page }): ink は、書いた線の長さ（m。線が、そこまで出る）、page は、丁をめくる進み（0〜1。左の丁を、綴じ目を軸に、右へ返す）。
// 草紙は、何度も重ね書きするので、どの丁にも、前の字が薄く残っている。tehon は、手本（閉じた小さな本。表に、同じ字）。
function makeSoshi({ detail = true, tehon = false } = {}) {
  const group = node(),
    m = new Parts(detail, 0),
    T = TENARAI,
    [w, d] = T.size,
    STEP = 0.005,
    y = T.thick + 0.0006;
  if (tehon) m.box(0xddd3b8, -0.085, T.thick / 2, 0, w / 2, T.thick, d);
  else {
    m.box(0xebe5d3, 0, T.thick / 2, 0, w, T.thick, d);
    m.box(0xb9ae93, 0, T.thick + 0.0003, 0, 0.004, 0.0006, d); // 綴じ目
  }
  m.add(group);
  // 線: 5 mm ごとの、幅 5 mm の四角を、筆の順に並べる。shift は、左右のずれ、color は、墨の色、up は、紙からの高さ
  const lines = (shift, color = 0x1d1a18, up = 0) => {
    const p = new Parts(detail, 0);
    let n = 0;
    for (const line of TENARAI_LINES)
      for (let k = 1; k < line.pts.length; k++) {
        const a = line.pts[k - 1],
          b = line.pts[k],
          len = Math.hypot(b[0] - a[0], b[1] - a[1]),
          steps = Math.max(1, Math.round(len / STEP)),
          nx = (-(b[1] - a[1]) / len) * 0.0025,
          nz = ((b[0] - a[0]) / len) * 0.0025;
        for (let q = 0; q < steps; q++) {
          const at = (f) => [a[0] + (b[0] - a[0]) * f + shift, a[1] + (b[1] - a[1]) * f],
            [x0, z0] = at(q / steps),
            [x1, z1] = at((q + 1) / steps);
          p.face(color, [x0 - nx, y + up, z0 - nz], [x1 - nx, y + up, z1 - nz], [x1 + nx, y + up, z1 + nz], [x0 + nx, y + up, z0 + nz], 1);
          n++;
        }
      }
    return { mesh: p.add(group), n };
  };
  // 前に書いた字（薄い墨。少しずれている）を、両方の丁に。その上に、いま書く字
  if (!tehon) for (const shift of [0.003, w / 2 - 0.002]) lines(shift, 0x9a9486, -0.0003);
  const ink = lines(0),
    total = TENARAI_LINES.at(-1).from + TENARAI_LINES.at(-1).len,
    per = ink.mesh.geometry.index.count / ink.n;
  if (tehon) return { group, set() {} };
  // めくる丁: 綴じ目を軸に回る 1 枚（左の丁）
  const leaf = node(group, 0, T.thick + 0.001, 0),
    sheet = new Parts(detail, 0);
  sheet.face(0xe9e3d1, [0.003, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [0.003, 0, d / 2], 1);
  sheet.add(leaf);
  function set({ ink: len = total, page = 0 } = {}) {
    ink.mesh.geometry.setDrawRange(0, Math.round(Math.min(1, Math.max(0, len / total)) * ink.n) * per);
    show(leaf, page > 0.02 && page < 0.985);
    leaf.rotation.z = Math.PI * page;
  }
  set({ ink: 0 });
  return { group, set };
}
// 湯呑み（原点は、底のまん中。口は上）と、茶托
function makeYunomi({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 0),
    [r, h] = IPPUKU.cup;
  m.rod(0xd8d3c2, [0, 0, 0], [0, h, 0], 0.026, r, detail ? 10 : 5);
  m.rod(0x7b7f3c, [0, h - 0.014, 0], [0, h - 0.013, 0], r - 0.006, r - 0.006, detail ? 10 : 5); // 茶
  m.add(group);
  return { group };
}
// 足付きの盆（面の高さ IPPUKU.zen）と、その上の土瓶。原点は、床の上の、盆のまん中。使う人が −z の側（湯呑みは、別の形で、左の手前に載る）
function makeZen({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 0),
    h = IPPUKU.zen;
  m.box(0x3b2a22, 0, h - 0.009, 0, 0.3, 0.018, 0.3);
  for (const sx of [-1, 1]) {
    m.box(0x7a2f24, sx * 0.143, h + 0.006, 0, 0.014, 0.03, 0.3); // 縁（朱）
    m.box(0x7a2f24, 0, h + 0.006, sx * 0.143, 0.3, 0.03, 0.014);
    for (const sz of [-1, 1]) m.box(0x3b2a22, sx * 0.115, (h - 0.018) / 2, sz * 0.115, 0.03, h - 0.018, 0.03); // 足
  }
  // 土瓶（右の奥）: 胴・口・つる
  const [x, z] = [-0.06, -0.045];
  m.oval(0x4a3a2e, x, h + 0.052, z, 0.058, 0.05, 0.058, detail ? 10 : 6);
  m.rod(0x4a3a2e, [x, h + 0.094, z], [x, h + 0.102, z], 0.03, 0.026, detail ? 8 : 5);
  m.rod(0x4a3a2e, [x + 0.05, h + 0.06, z], [x + 0.092, h + 0.082, z], 0.012, 0.008, 5);
  if (detail)
    for (let i = 0; i < 6; i++) {
      const pt = (j) => [x, h + 0.094 + 0.062 * Math.sin((Math.PI * j) / 6), z - 0.05 + (0.1 * j) / 6];
      m.rod(0x8d7448, pt(i), pt(i + 1), 0.004, 0.004, 4);
    }
  m.add(group);
  return { group };
}
// 鉢を載せる台（丸太の輪切り）。原点は、地面のまん中。高さは BONSAI.dai（地面の高低に合わせて、下へも 15 cm のばしてある）
function makeDai({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 0),
    h = BONSAI.dai;
  m.rod(0x6f5438, [0, -0.15, 0], [0, h - 0.015, 0], 0.2, 0.185, detail ? 12 : 6);
  m.rod(0xb39a70, [0, h - 0.015, 0], [0, h, 0], 0.185, 0.18, detail ? 12 : 6);
  m.add(group);
  return { group };
}
// 墨（立てて持って、硯の陸の上でする）。原点は、墨のまん中。長い向きが y
function makeSumi({ detail = true } = {}) {
  const group = node(),
    m = new Parts(detail, 0);
  m.box(0x1b1917, 0, 0, 0, 0.02, TENARAI.sumi, 0.011);
  m.add(group);
  return { group };
}

// 盤の上の石（GO.moves の並び。黒から、代わる代わる）。原点は、盤の足もとのまん中。set({ n }) で、初めの n 手だけを出す。
// 形の担当の碁盤の石は、四隅の星から始まり、黒の初手が、黒から見て左上の隅になる（右の手が届かない）ので、使わずに、こちらの並びで描く。
function makeIshi({ detail = true } = {}) {
  const group = node(),
    p = new Parts(detail, 0),
    N = GO.moves.length;
  for (let i = 0; i < N; i++) {
    const [x, y, z] = goStone(i),
      c = i % 2 ? 0xf1e4c7 : 0x242025;
    if (detail) p.rod(c, [x, y - 0.0035, z], [x, y + 0.0035, z], 0.0103, 0.008, 6);
    else p.face(c, [x - 0.011, y, z], [x, y, z - 0.011], [x + 0.011, y, z], [x, y, z + 0.011]);
  }
  const geo = p.add(group).geometry;
  function set({ n = N } = {}) {
    geo.setDrawRange(0, (Math.min(N, Math.max(0, Math.floor(n))) * geo.index.count) / N);
  }
  set();
  return { group, set };
}
// 碁盤（形の担当の makeGoban）。碁笥は、形では盤の横のまん中（盤のまん中から 0.318）にあり、打つ人から遠い（1 手ごとに、深く身を乗り出すことになる）。
// めいめいの右ひざのわき（GO.bowl）へ、碁笥の頂点（盤より外の x）を動かして置き直す。石は、makeIshi で描くので、出さない。
function makeBan(o) {
  const v = B.makeGoban(o);
  v.group.traverse((q) => {
    const pos = q.geometry?.attributes.position;
    if (!pos) return;
    for (let n = 0; n < pos.count; n++) {
      const x = pos.getX(n),
        side = Math.sign(x);
      if (Math.abs(x) > 0.235) pos.setXYZ(n, x + side * (GO.bowl[0] - 0.318), pos.getY(n), pos.getZ(n) + side * GO.bowl[1]);
    }
    pos.needsUpdate = true;
    q.geometry.computeBoundingSphere();
  });
  v.set({ n: 0 });
  return v;
}

export const MAKE = {
  andon: B.makeAndon,
  hibachi: B.makeHibachi,
  tabakobon: B.makeTabakobon,
  kiseru: B.makeKiseru,
  yunomi: makeYunomi,
  zen: makeZen,
  dai: makeDai,
  hachi: B.makeHachi,
  hachidana: B.makeHachidana,
  soshi: makeSoshi,
  sumi: makeSumi,
  neko: B.makeNeko,
  goban: makeBan,
  ishi: makeIshi,
  goishi: makeGoishi,
  jitsuki: makeJitsuki,
  itoguruma: B.makeItoguruma,
  shino: makeShino,
  yarn: makeYarn,
  koto: B.makeKoto,
  shinshibari: B.makeShinshibari,
  hake: B.makeHake,
  noribon: B.makeNoribon,
  hariita: B.makeHariita,
  monohoshi: makeHoshi,
  tarai: makeTarai,
  nuno: makeNuno,
  kago: makeKago,
  kendai: B.makeKendai,
  kutsunugi: B.makeKutsunugi,
  bokuto: B.makeBokuto,
  kuwa: B.makeKuwa,
  zaru: B.makeZaru,
  na: makeNa,
  tsurube: makeIdoTsurube,
  teoke2: (opt) => ({ group: makeTeoke(opt) }),
  mizugame: makeMizugame,
  mizu: makeMizu,
  fuzukue: B.makeFuzukue,
  suzuri: B.makeSuzuri,
  makimono: B.makeEmaki,
  hina: B.makeHina,
  fude: makeFude,
  kire: makeKire,
  nuimono: B.makeNuimono,
  haribako: B.makeHaribako,
  hasami: B.makeHasami,
};

// ---- 山田家の座敷 ----
function emaki(props, c, id) {
  const { motion: m, path, near } = c,
    g = path.game,
    Z = ZASHIKI,
    sill = g.sill ?? -0.91,
    floor = floorOf(c);
  if (path.gear === 'otowa') {
    // 文机・巻紙・硯・雛は、音羽子が持ち主
    place(props, props.use('fuzukue', id, near), g, [Z.desk[0], 0, sill + Z.desk[1]], 0, floor);
    place(props, props.use('makimono', id, near), g, [Z.roll[0], Z.top, sill + Z.roll[1]], 0, floor);
    place(props, props.use('suzuri', id, near), g, [Z.suzuri[0], Z.top, sill + Z.suzuri[1]], 0, floor);
    place(props, props.use('hina', id, near, { seed: 1 }), g, [Z.hina[0], 0, sill + Z.hina[1]], 2.6, floor);
    // 筆は右の手に。穂先は、決めた向き
    hand(props, c, -1, R);
    props.aim(props.use('fude', c.i, near), R, dirOf(D, c, m.fude.d));
    if (props.audit && m.fude.on > 0.9) {
      // 描いている間の穂先は、紙の上
      A.copy(R).addScaledVector(D, Z.fude);
      gap(props, '筆の穂先と紙', Math.abs(A.y - (floor + Z.top + 0.012)));
    }
  } else if (path.gear === 'chizu' && m.kire) {
    // 膝の上の紙雛は、左の手のそば
    const v = onBody(props.use('kire', c.i, near, { seed: c.i % 3 }), c, m.kire.p);
    v.set(m.kire.turn);
    gap(props, '紙雛と左手', Math.max(0, hand(props, c, 1, L).distanceTo(v.group.position) - 0.06));
  }
}

// ---- 針仕事 ----
function hari(props, c, id) {
  const { motion: m, path, near } = c,
    g = path.game,
    q = m.nui;
  if (!q) return;
  const v = props.use('nuimono', c.i, near, { seed: c.i % 5 }),
    at = [q.at[0] + (q.shift ?? 0), q.at[1] + (q.lift ?? 0), q.at[2] + (q.fore ?? 0)];
  // 布は、腹の前から膝に掛けて、膝の先へ垂らす
  onBody(v, c, at).group.quaternion.multiply(Q.setFromAxisAngle(A.set(1, 0, 0), NUI.tilt));
  v.group.scale.set(1, 1, NUI.deep);
  v.set({ pull: q.pull });
  if (props.audit && q.held && !q.lift) {
    v.group.updateMatrixWorld(true);
    gap(props, '針と右手', Math.max(0, hand(props, c, -1, R).distanceTo(v.group.localToWorld(A.copy(v.grips.right))) - 0.035));
  }
  if (g.box && g.order === 0) place(props, props.use('haribako', id, near), g, [g.box[0], 0, g.box[1]], g.box[2] ?? 0, floorOf(c));
  // 夜なべの行灯（g.andon = [左, 前]）
  if (g.andon && g.order === 0) andon(props, c, id, g.andon);
  // 縁の猫（g.neko = [左, 前, 向き, 座るか, 毛の色]）
  if (g.neko && m.neko) place(props, props.use('neko', id, near, { pose: g.neko[3] ? 'suwaru' : 'neru', seed: g.neko[4] }), g, [g.neko[0], 0, g.neko[1]], g.neko[2], floorOf(c)).set(m.neko);
  if (q.hasami) {
    hand(props, c, -1, R);
    props.aim(props.use('hasami', c.i, near), R, dirOf(D, c, [0.5, -0.2, 0.6]));
  }
}

// ---- 井戸 ----
/**
 * 井戸の釣瓶・滑車・縄と、勝手口の脇の水甕。st は、釣瓶の様子（動きの決めた m.ido。持ち主がいない間は、放した形 IDLE）。
 * 返すのは { base: 井戸を据えた所の地面, spot: 組の局所の点 → 世界（lvl は、高さのもと） }。
 */
function wellGear(props, c, id, st) {
  const { path, near } = c,
    g = path.game,
    I = IDO,
    base = c.ground(...g.c) ?? c.z, // 井戸を据えた所の地面（釣瓶と縄の、高さのもと）
    spot = (p, lvl = base) => props.spot(new THREE.Vector3(), g, p, lvl);
  // 釣瓶と滑車
  const v = place(props, props.use('tsurube', id, near, { seed: g.id % 3 }), g, [0, 0, 0], 0, base),
    ys = st.tubs;
  if (v.tubs) {
    v.tubs.forEach((tub, n) => {
      const side = n ? 1 : -1,
        held = st.tub?.side === side ? st.tub : null;
      tub.position.set(...(held ? held.p : [side * I.rope, ys[n], 0]));
      tub.rotation.set(held ? -held.tilt : 0, 0, 0);
    });
    if (c.d < 60) {
      // 縄: 滑車から、握った手を通って、釣瓶の吊り手（井戸の中なら、暗がりまで）へ
      const lines = [];
      for (const side of [-1, 1]) {
        const n = side < 0 ? 0 : 1,
          top = spot([side * I.wheel, I.pulley, 0]),
          held = st.tub?.side === side ? st.tub : null,
          ear = held ? [held.p[0], held.p[1] + I.ear * Math.cos(held.tilt), held.p[2] - I.ear * Math.sin(held.tilt)] : [side * I.rope, Math.max(ys[n] + I.ear, 0.42), 0],
          grip = st.grip?.side === side && st.grip.on > 0.02 ? st.grip : null;
        if (grip) {
          // 握った手は、縄を手前へ引いている（手を掛ける間・放す間は、まっすぐ下がった所から寄る）
          const hang = (y) => [side * I.rope, y, 0],
            pts = grip.hands.slice().sort((p, q) => q[1] - p[1]).map((p) => p.map((q, k) => q * grip.on + hang(p[1])[k] * (1 - grip.on)));
          let from = top;
          for (const p of pts) {
            const to = spot(p);
            lines.push([from, to]);
            from = to;
          }
          lines.push([from, spot(ear)]);
        } else lines.push([top, spot(ear)]);
      }
      props.use('nawa', id, true).set(lines, 2.0);
    }
  } else v.set({ k: st.tubs[0] > st.tubs[1] ? 0.25 : 0.75 });
  // 勝手口の脇の水甕
  if (g.jar) place(props, props.use('mizugame', id, near, { seed: g.id % 3 }), g, [g.jar[0], 0, g.jar[1]], g.jar[2] ?? 0, c.ground(...out(g, g.jar[0], g.jar[1])) ?? base);
  return { base, spot };
}
function ido(props, c, id) {
  const { motion: m, path, near } = c,
    g = path.game,
    I = IDO,
    st = m.ido;
  if (!st) return;
  const { base, spot } = wellGear(props, c, id, st),
    feet = c.z + (c.up ?? 0); // その人の足もと（手桶と、水甕へ移す水の、高さのもと）
  // 手桶 2 つ（右・左）。提げている間は、手に付く
  st.oke.forEach((o, n) => {
    const side = n ? 1 : -1,
      w = props.use('teoke2', id + ':' + n + (o.water ? 'w' : ''), near, { seed: (g.id + n) % 3, water: !!o.water });
    if (o.p) {
      w.group.position.copy(spot(o.p, feet));
      // 器の −z が、組の局所の向き o.dir（0 = 前。左回りが正）。そちらへ傾けてあける
      w.group.quaternion.setFromAxisAngle(UP, (o.dir ?? 0) - g.turn * RAD);
      if (o.tilt) w.group.quaternion.multiply(Q.setFromAxisAngle(A.set(1, 0, 0), -o.tilt));
    } else {
      hand(props, c, side, R);
      w.group.position.copy(R).y -= I.grip;
      w.group.quaternion.setFromAxisAngle(UP, Math.PI - c.yaw + Math.PI / 2); // 持ち手の横木は、歩く向き
    }
  });
  // あける水（釣瓶から手桶へ・手桶から水甕へ）
  if (st.pour && c.d < 45) props.use('mizu', id, near).set(spot(st.pour.from, st.pour.well ? base : feet), spot(st.pour.to, feet), st.pour.k);
  if (props.audit)
    for (const side of [-1, 1]) {
      const q = m.reach?.[side];
      if (q) gap(props, q[0], hand(props, c, side, R).distanceTo(spot(q[1], q[0] === '釣瓶の吊り手と手' ? base : feet)));
    }
}

// ---- 菜園 ----
const X3 = new THREE.Vector3(),
  Y3 = new THREE.Vector3(),
  M4 = new THREE.Matrix4();
/** 握りが原点・先が +z の道具を、世界の点 at に、先を dir（その人の局所）・上の面を top に向けて置く。 */
function pose(v, c, at, dir, top) {
  v.group.position.copy(at);
  dirOf(D, c, dir);
  dirOf(Y3, c, top);
  X3.crossVectors(Y3, D).normalize();
  Y3.crossVectors(D, X3);
  v.group.quaternion.setFromRotationMatrix(M4.makeBasis(X3, Y3, D));
  return v;
}
// 摘んだ菜（手の中の、ひとつかみの葉）。握りが原点
function makeNa({ detail = true, seed = 0 } = {}) {
  const group = node(),
    m = new Parts(detail, seed);
  for (let i = 0; i < (detail ? 5 : 3); i++) {
    const a = i * 1.3,
      r = 0.05 + 0.02 * (i % 2);
    m.face(i % 2 ? 0x586737 : 0x819043, [0, -0.01, 0], [r * Math.cos(a) - 0.02, 0.09, r * Math.sin(a)], [r * Math.cos(a) + 0.02, 0.1, r * Math.sin(a) + 0.015], [0.01, -0.005, 0.005]);
  }
  m.rod(0xe8e4c8, [0, -0.045, 0], [0, 0.0, 0], 0.008, 0.012, 4);
  m.add(group);
  return { group };
}
function hatake(props, c, id) {
  const { motion: m, near, path } = c,
    g = path.game,
    q = m.kuwa,
    base = c.ground(...g.c) ?? c.z;
  if (m.zaru) {
    // ざる: 置いてある間は地面に、持つ間は両手の間に
    const v = props.use('zaru', id, near, { goods: g.goods || 'na', seed: g.id % 3 }),
      [e, n] = out(g, m.zaru.p[0], m.zaru.p[2]),
      low = m.zaru.p[1] < 0.02;
    props.put(v, e, n, (low ? (c.ground(e, n) ?? base) : base) + m.zaru.p[1], g.turn * RAD - m.zaru.a);
    if (props.audit && m.zaru.held) {
      // 運ぶ間は、右の手が、手前（体の側）の縁をつかんでいる。ざるは、+x が体の側
      v.group.updateMatrixWorld(true);
      gap(props, 'ざるの縁と手', hand(props, c, -1, R).distanceTo(v.group.localToWorld(A.copy(v.grips.left))));
    }
    if (m.na) {
      hand(props, c, -1, R);
      props.use('na', c.i, near, { seed: c.i % 3 }).group.position.copy(R);
    }
  }
  if (q) {
    // 鍬は、右の手に。柄の向きと刃の向きは、動きの決めたとおり。右の手を離す間（額をぬぐう）は、決めた所に残る
    fromBody(R, c, q.p).lerp(hand(props, c, -1, A), q.right ?? 1);
    pose(props.use('kuwa', c.i, near, { seed: c.i % 3 }), c, R, q.d, q.y);
    if (props.audit) {
      if (q.two || q.right != null) gap(props, '鍬の柄と左手', hand(props, c, 1, L).distanceTo(fromBody(A, c, q.left)));
      if (m.zaku != null && m.zaku < 0.2) gap(props, '打ち込んだ鍬の刃先と地面', Math.abs(fromBody(A, c, q.tip).y - (c.ground(A.x, -A.z) ?? c.z)));
    }
  }
}

// ---- 山田家の文と武 ----
function bunbu(props, c, id) {
  const { motion: m, path, near } = c,
    g = path.game,
    Bn = BUNBU,
    floor = floorOf(c),
    q = m.bokuto,
    sc = bokutoScale(c.spec.h);
  if (g.order === 0) {
    // 見台は縁の上、沓脱石は、その前の地面。石の高さは、縁から地面までの落差に合わせる（石の上の足もと = stepAt が、石の天端に載る）
    place(props, props.use('kendai', id, near), g, [Bn.kendai[0], 0, Bn.kendai[1]], 0, floor);
    const [e, n] = out(g, ...Bn.stone),
      gy = c.ground(e, n) ?? c.z,
      stone = place(props, props.use('kutsunugi', id, near, { pairs: 0, seed: g.id % 3 }), g, [Bn.stone[0], 0, Bn.stone[1]], 0, gy);
    stone.group.scale.y = Math.max(0.5, (stepAt(Bn.stone[1]) * (floor - gy)) / stone.top.y);
  }
  if (!q) return;
  const v = props.use('bokuto', c.i, near, { seed: g.order });
  v.group.scale.setScalar(sc);
  if (q.lie) {
    // 読む間は、右の脇の、縁の板の上に
    place(props, v, g, q.lie, 0, floor);
    if (props.audit && q.touch) gap(props, '置いた木刀の握りと右手', Math.max(0, hand(props, c, -1, R).distanceTo(v.group.position) - 0.035));
    return;
  }
  hand(props, c, -1, R);
  pose(v, c, R, q.d, q.y);
  if (props.audit && q.two > 0.99) gap(props, '木刀の柄と左手', hand(props, c, 1, L).distanceTo(A.copy(R).addScaledVector(dirOf(D, c, q.d), -Bn.grip * sc)));
}

// ---- 洗い張りと物干し ----
function shinshi(props, c, id) {
  const { motion: m, path, near } = c,
    g = path.game,
    S = SHINSHI,
    v = props.use('shinshibari', id, near, { length: g.len, seed: g.cloth ?? g.id % 5 }),
    { base, slope } = along(props, v, c, g, g.len / 2 - 0.5, S.stand);
  for (const w of v.group.userData.wind || []) w.mesh.visible = true;
  v.set({ wind: 0.35 * props.breeze(g.c[0], g.c[1], 0).w });
  // 刷毛は右の手。糊の盆は、左の手が縁を持つ
  hand(props, c, -1, R);
  pose(props.use('hake', c.i, near), c, R, m.hake.d, [0, 1, 0]);
  onBody(props.use('noribon', c.i, near), c, m.bon);
  if (props.audit) {
    gap(props, '糊の盆の縁と左手', hand(props, c, 1, L).distanceTo(fromBody(A, c, [m.bon[0] + S.rim[0], m.bon[1] + S.rim[1], m.bon[2] + S.rim[2]])));
    if (m.hake.dip > 0.95) gap(props, '刷毛の先と盆の糊', A.copy(R).addScaledVector(dirOf(D, c, m.hake.d), S.tip).distanceTo(fromBody(L, c, [m.bon[0], m.bon[1] + S.nori, m.bon[2]])) - 0.02);
    if (m.hake.on > 0.95) {
      // 引く刷毛の先は、布の面の上
      A.copy(R).addScaledVector(dirOf(D, c, m.hake.d), S.tip);
      const [lx, lz] = teamXZ(g, A);
      gap(props, '刷毛の先と布', Math.abs(A.y - base - slope * lx - clothAt(lx, lz, g.len)));
    }
  }
}
function hariita(props, c, id) {
  const { motion: m, path, near } = c,
    g = path.game,
    base = c.ground(...g.c) ?? c.z,
    at = HARIITA.boards.map((x) => {
      const [e, n] = out(g, x, 0),
        y = c.ground(e, n) ?? base;
      place(props, props.use('hariita', id + ':' + x, near, { seed: (g.id + (x > 0 ? 1 : 0)) % 3 }), g, [x, 0, 0], 0, y).set({ k: 1 });
      return y;
    });
  if (props.audit && m.palm?.on > 0.95)
    for (const side of [-1, 1]) {
      // なでる手のひらは、板に張った布の上
      const [lx, lz] = teamXZ(g, hand(props, c, side, R)),
        y = R.y - at[lx > 0 ? 1 : 0];
      gap(props, '手のひらと張り板の布', Math.abs(lz - boardAt(y) + 0.022));
    }
}
/** 物干しの柱と竿・掛かる物（on: 掛かっているか × 4。null なら、どれも無し）・たらいと籠（things）。返すのは { v, base, slope }。 */
function hoshiRack(props, c, id, on, spread, calm, things) {
  const { path, near } = c,
    g = path.game,
    H = HOSHI,
    v = props.use('monohoshi', id, near, { seed: g.id % 4 }),
    { base, slope } = along(props, v, c, g, 1.4, H.stand),
    w = props.breeze(g.c[0], g.c[1], (g.turn * RAD) % (2 * Math.PI)).w;
  v.set({ n: 4, wind: 0.5 * w * Math.sin(props.env.wind * 1.7 + g.id) });
  if (v.garments)
    v.garments.forEach((o, n) => {
      // 掛けたばかりの物は、竿の上に寄っている。両手で広げると、袖まで開く
      show(o, !!on?.[n]);
      const gathered = Math.min(1, Math.min(0.42, H.wide[n]) / H.full[n]);
      o.scale.x = gathered + (1 - gathered) * (spread?.[n] ?? 1);
      o.rotation.x *= 1 - (calm?.[n] ?? 0); // 手で扱っている間は、風で揺らさない
    });
  if (things)
    for (const [kind, at, turn] of [['tarai', H.tub, 0.4], ['kago', H.kago, -0.3]]) {
      const [e, n] = out(g, ...at);
      place(props, props.use(kind, id, near, { seed: g.id % 4 }), g, [at[0], 0, at[1]], turn, c.ground(e, n) ?? base);
    }
  return { v, base, slope };
}
function hoshi(props, c, id) {
  const { motion: m, path, near } = c,
    g = path.game,
    H = HOSHI,
    q = m.hoshi;
  if (!q) return;
  const { v, base, slope } = hoshiRack(props, c, id, q.on, q.spread, q.calm, true);
  v.hung = q.on.slice(); // 持ち主が離れたときに、そのまま残す分
  hand(props, c, -1, R);
  hand(props, c, 1, L);
  if (q.cloth) {
    // 手に持つ布は、両手の間に張る
    const b = props.use('nuno', c.i + ':' + q.cloth.slot, near, { seed: q.cloth.slot });
    b.group.position.addVectors(L, R).multiplyScalar(0.5);
    D.subVectors(L, R);
    b.group.quaternion.setFromAxisAngle(UP, Math.atan2(-D.z, D.x));
    // 提げた布の裾は、地面に着けない（長い物は、たくし上げて持ち、竿へ上げると伸びる）
    const room = (R.y + L.y) / 2 - (c.z + (c.up ?? 0)) - 0.2;
    b.set({ ...q.cloth, wide: Math.max(q.cloth.wide, D.length() + 0.05), long: Math.min(q.cloth.long, Math.max(0.15, room)) });
  }
  if (props.audit && q.dip) {
    // たらいの絞った物・籠の中へ入れた手
    const at = q.dip === 1 ? H.tub : H.kago,
      [e, n] = out(g, at[0], at[1] + H.into[q.dip - 1]);
    A.set(e, (c.ground(e, n) ?? base) + H.into[q.dip + 1], -n);
    gap(props, q.dip === 1 ? 'たらいの物と両手' : '籠の中と両手', Math.max(0, A.distanceTo(D.addVectors(L, R).multiplyScalar(0.5)) - 0.04));
  }
  if (props.audit && q.reach > 0.99)
    for (const P of [R, L]) {
      // 掛ける・外すときの手は、竿の上
      const [lx, lz] = teamXZ(g, P);
      gap(props, '物干しの竿と手', Math.hypot(P.y - (base + slope * lx + H.pole - H.grip[0]), lz - H.grip[1]));
    }
}

// ---- 糸車 ----
function guruma(props, c, id) {
  const { motion: m, path, near } = c,
    g = path.game,
    q = m.guruma;
  if (!q) return;
  // 糸車は、座る人の前（その人の局所の q.at）に、人と同じ向きで据える
  const [x, z, a] = g.seat,
    at = teamOf([q.at[0], 0, q.at[1]], [x, z], a),
    v = place(props, props.use('itoguruma', id, near, { seed: g.id % 3 }), g, [at[0], 0, at[2]], a, floorOf(c));
  v.set({ turn: q.turn });
  v.group.updateMatrixWorld(true);
  // 糸: 紡錘の先から、左の手の篠綿へ
  const tip = v.group.localToWorld(v.spindle());
  hand(props, c, 1, L);
  if (c.d < 40) props.use('yarn', id, true).set([[tip, L.clone()]]);
  D.subVectors(L, tip);
  if (D.lengthSq() > 1e-6) props.aim(props.use('shino', c.i, near), L, D.normalize());
  gap(props, '糸車の取っ手と右手', hand(props, c, -1, R).distanceTo(v.group.localToWorld(v.handle())));
}

// ---- 琴 ----
function koto(props, c, id) {
  const { motion: m, path, near } = c,
    g = path.game,
    v = place(props, props.use('koto', id, near, { seed: g.id % 3 }), g, [g.koto[0], 0, g.koto[1]], 0, floorOf(c));
  if (props.audit && m.koto?.on) {
    // 弾く瞬間の爪の先（手のまん中から、指の分だけ先）は、弦の上
    v.group.updateMatrixWorld(true);
    const t = m.koto.tip;
    gap(props, '琴の弦と右手', hand(props, c, -1, R).distanceTo(v.group.localToWorld(A.set(t[0] + 0.03, t[1] + 0.055, t[2] - 0.05))));
  }
}

// ---- 素読 ----
function sodoku(props, c, id) {
  const { motion: m, path, near } = c,
    g = path.game,
    S = SODOKU,
    floor = floorOf(c);
  if (g.order !== 0 || !m.jitsuki) return;
  // 見台は、子の前。字突き棒は、師の右の手に
  place(props, props.use('kendai', id, near), g, [g.seat[0], 0, g.seat[1] + S.kendai], 0, floor);
  hand(props, c, -1, R);
  pose(props.use('jitsuki', c.i, near), c, R, m.jitsuki.d, [0, 1, 0]);
  if (props.audit && m.jitsuki.on > 0.95) {
    // 字を追う棒の先は、開いた本の紙の上
    A.copy(R).addScaledVector(dirOf(D, c, m.jitsuki.d), S.bo);
    gap(props, '字突き棒の先と本', A.distanceTo(props.spot(L, g, m.jitsuki.tip, floor)));
  }
}

// ---- 碁 ----
function go(props, c, id) {
  const { motion: m, path, near } = c,
    g = path.game,
    q = m.go;
  if (!q) return;
  // 盤と、盤の上の石は、黒（0 番）が持ち主。盤の +z を、縁に沿う向き（組の +x）へ
  if (g.order === 0) {
    const base = floorOf(c),
      on = [g.ban[0], 0, g.ban[1]];
    place(props, props.use('goban', id, near, { seed: g.id % 3 }), g, on, Math.PI / 2, base);
    place(props, props.use('ishi', id, near), g, on, Math.PI / 2, base).set({ n: q.n });
  }
  if (q.stone) fromBody(props.use('goishi', c.i + (q.black ? 'b' : 'w'), near, { white: !q.black }).group.position, c, q.stone);
  if (!props.audit) return;
  // はさんだ石は、描いた手の形の、指の先のすぐ下。置く瞬間の指の先は、打つ所の石の上
  if (q.stone) gap(props, '碁石と指', Math.abs(finger(c, -1, R).distanceTo(fromBody(A, c, q.stone)) - GO.pinch));
  if (q.on && q.at) gap(props, '打った石と指', Math.abs(finger(c, -1, R).distanceTo(fromBody(A, c, q.at)) - GO.pinch));
}

// ---- 手習い ----
function tenarai(props, c, id) {
  const { motion: m, path, near } = c,
    g = path.game,
    q = m.tenarai,
    T = TENARAI,
    floor = floorOf(c),
    [dx, dz] = g.desk;
  if (!q) return;
  // 文机・硯箱・草紙・手本は、机の上。草紙の線は、書いた所まで
  place(props, props.use('fuzukue', id, near), g, [dx, 0, dz], 0, floor);
  place(props, props.use('suzuri', id, near), g, [dx + T.suzuri[0], T.top, dz + T.suzuri[1]], 0, floor);
  place(props, props.use('soshi', id, near), g, [dx + T.paper[0], T.top, dz + T.paper[1]], 0, floor).set({ ink: q.ink, page: q.page });
  place(props, props.use('soshi', id + 't', near, { tehon: true }), g, [dx + T.tehon[0] + 0.085, T.top, dz + T.tehon[1]], 0.1, floor);
  hand(props, c, -1, R);
  // 墨は、硯箱の手前に寝かせてある。する間は、右の手に取って、立てて持つ（墨の下の端が、陸の上）
  const sumi = place(props, props.use('sumi', c.i, near), g, [dx + T.suzuri[0] + T.rest[0], T.top + T.rest[1], dz + T.suzuri[1] + T.rest[2]], 0, floor);
  if (q.sumi) sumi.group.position.copy(R).y -= mix(0.03, 0.058 - T.sumi / 2, q.stand);
  sumi.group.rotateZ((Math.PI / 2) * (1 - (q.sumi ? q.stand : 0)));
  // 筆は、草紙と硯箱の間に寝かせてある。持っている間は、右の手に（軸の上の端に近い所を握る）
  const fude = place(props, props.use('fude', c.i, near), g, [dx + T.brush[0], T.top + T.brush[1], dz + T.brush[2]], 0, floor);
  if (q.fude.held) {
    dirOf(D, c, q.fude.d);
    props.aim(fude, A.copy(R).addScaledVector(D, T.grip).lerp(L.copy(fude.group.position), 1 - q.fude.grab), D);
    // 書いている間の穂先は、草紙の上
    if (props.audit && q.on > 0.9) gap(props, '筆の穂先と紙', Math.abs(A.copy(R).addScaledVector(D, T.grip + ZASHIKI.fude).y - (floor + T.top + T.thick)));
  }
  if (props.audit && q.grind > 0.95) gap(props, '墨と硯の陸', Math.abs(R.y - 0.058 - (floor + T.top + T.riku[1])));
}

// ---- 盆栽の手入れ ----
/** 鉢棚と、台に載せた松の鉢。松と台は、人の立つ所の地面の高さに据える（手の行き先は、足もとから測る）。鉢棚は、その場の地面に。 */
function bonsaiSet(props, c, id) {
  const g = c.path.game,
    Bo = BONSAI,
    at = (x, z) => {
      const [e, n] = out(g, x, z);
      return c.ground(e, n) ?? c.z;
    },
    base = at(Bo.matsu[0], Bo.matsu[1] - Bo.stand);
  place(props, props.use('hachidana', id, c.near, { seed: g.id % 3 }), g, [Bo.dana[0], 0, Bo.dana[1]], 0, at(...Bo.dana));
  place(props, props.use('dai', id, c.near), g, [Bo.matsu[0], 0, Bo.matsu[1]], 0, base);
  place(props, props.use('hachi', id, c.near, { kind: 'matsu', seed: g.id % 3 }), g, [Bo.matsu[0], Bo.dai, Bo.matsu[1]], 0, base);
}
function bonsai(props, c, id) {
  const { motion: m, near } = c,
    q = m.bonsai;
  if (!q) return;
  bonsaiSet(props, c, id);
  // 鋏は右の手に。切る瞬間の刃先は、葉のかたまりの手前の縁
  hand(props, c, -1, R);
  props.aim(props.use('hasami', c.i, near), R, dirOf(D, c, q.d));
  if (props.audit && q.cut && q.at) gap(props, '鋏の先と松の葉', A.copy(R).addScaledVector(D, BONSAI.tip).distanceTo(fromBody(L, c, q.at)));
}

// ---- 夜の行灯・夜の読書・冬の火鉢 ----
/** 行灯（形の担当の makeAndon）を、組の局所 [左, 前] に据える。夜は、紙を明るくして、灯りを 1 つ足す（炎は、わずかに揺れる）。 */
function andon(props, c, id, [x, z]) {
  const g = c.path.game,
    floor = floorOf(c),
    v = place(props, props.use('andon', id, c.near, { seed: g.id % 3 }), g, [x, 0, z], 0, floor),
    night = !!props.env.night,
    s = props.env.seconds;
  v.set({ glow: night ? 0.86 + 0.08 * Math.sin(s * 7.3 + g.id) * Math.sin(s * 2.1) : 0 });
  if (night) props.lamps.add(A.copy(v.group.position).setY(v.group.position.y + 0.36), floor, c.d, 1.1);
}
function dokusho(props, c, id) {
  const g = c.path.game;
  if (!c.motion.dokusho) return;
  place(props, props.use('kendai', id, c.near), g, [g.seat[0], 0, g.seat[1] + DOKUSHO.kendai], 0, floorOf(c));
  if (g.andon) andon(props, c, id, g.andon);
}
function hibachi(props, c, id) {
  const g = c.path.game;
  if (g.order === 0 && c.motion.hibachi) place(props, props.use('hibachi', id, c.near, { seed: g.id % 3 }), g, [g.hibachi[0], 0, g.hibachi[1]], 0, floorOf(c));
}

// ---- 一服（煙管と茶）----
function ippuku(props, c, id) {
  const { motion: m, path, near } = c,
    g = path.game,
    q = m.ippuku,
    I = IPPUKU,
    floor = floorOf(c);
  if (!q) return;
  place(props, props.use('tabakobon', id, near, { seed: g.id % 3 }), g, [g.bon[0], 0, g.bon[1]], g.bon[2], floor);
  place(props, props.use('zen', id, near), g, [g.zen[0], 0, g.zen[1]], g.zen[2], floor);
  hand(props, c, -1, R);
  // 煙管: 持っていない間は、盆の手前の縁に載せて置く（雁首が、盆の左）
  const ki = props.use('kiseru', c.i, near);
  if (q.kiseru.held) props.aim(ki, R, dirOf(D, c, q.kiseru.d), q.kiseru.roll);
  else {
    const at = teamOf(I.rest, [g.bon[0], g.bon[1]], g.bon[2]);
    place(props, ki, g, at, g.bon[2] + Math.PI / 2, floor);
    D.set(0, 0, 1).applyQuaternion(ki.group.quaternion);
  }
  // 火皿から上がる細い煙と、吐く煙
  if (c.d < 40) {
    if (q.kiseru.lit > 0.02) {
      const v = props.use('yuge', id + 's');
      v.group.position.copy(ki.group.position).addScaledVector(D, I.bowl[1]);
      v.group.scale.setScalar(0.3);
      v.set(props.env.seconds, 0.55 * q.kiseru.lit, 0.25);
    }
    if (q.kiseru.puff > 0.02) {
      const v = props.use('yuge', id + 'p');
      fromBody(v.group.position, c, [q.mouth[0], q.mouth[1] - 0.03, q.mouth[2] + 0.04]);
      v.group.scale.setScalar(0.42);
      v.set(props.env.seconds * 1.6, 0.8 * q.kiseru.puff, 0.5);
    }
  }
  // 湯呑み: 持っていない間は、盆の上。持つ手は、湯呑みの右の脇。傾けた湯呑みは、口の縁の手前が、口もとへ来る
  const cup = place(props, props.use('yunomi', c.i, near), g, teamOf([I.on[0], I.zen, I.on[1]], [g.zen[0], g.zen[1]], g.zen[2]), 0, floor);
  if (q.cup.held) {
    const t = q.cup.tilt,
      a = [0, Math.cos(t), -Math.sin(t)],
      base = [q.cup.to[0] + 0.045 - (a[0] * I.cup[1]) / 2, q.cup.to[1] - (a[1] * I.cup[1]) / 2, q.cup.to[2] - (a[2] * I.cup[1]) / 2];
    pose(cup, c, fromBody(A, c, base), [0, Math.sin(t), Math.cos(t)], a);
    gap(props, '湯呑みと右手', Math.max(0, R.distanceTo(fromBody(L, c, q.cup.to)) - 0.01));
  }
  if (!props.audit || !q.check) return;
  const [what, p] = q.check;
  fromBody(L, c, p);
  if (what === 'light') gap(props, '煙管の火皿と炭', Math.max(0, A.copy(R).addScaledVector(D, I.bowl[1]).distanceTo(L) - 0.035));
  else if (what === 'tap') gap(props, '煙管の雁首と灰吹', Math.max(0, A.copy(R).addScaledVector(D, I.neck).distanceTo(L) - 0.015));
  else if (what === 'mouth') gap(props, '煙管の吸い口と口', A.copy(R).addScaledVector(D, -I.mouthpiece).distanceTo(L));
  else if (what === 'sip') gap(props, '湯呑みの縁と口', Math.max(0, cup.group.localToWorld(A.set(0, I.cup[1], -I.cup[0])).distanceTo(L) - 0.01));
}

export const DRAW = { emaki, hari, ido, hatake, bunbu, shinshi, hariita, hoshi, guruma, koto, sodoku, go, tenarai, bonsai, ippuku, dokusho, hibachi };

// ---- 持ち主が場を離れている間（夜・季節の外・夕立で軒へ走った間）も、庭に残る据え物（people_props.js の Props.left が呼ぶ）----
// c.motion は、夕立で離れているときの、その人の姿（夜と季節の外は null）。夕立に気づいて手を止め、空を見ている間（まだ走り出す前）は、干した物も、そのまま。
// 井戸: 釣瓶は、放した形（片方は井戸の底、片方は口の中）。水甕は、そのまま。手桶は、人が持って行く。
// 物干し: 柱と竿だけ（掛けた物は、取り込んである）。伸子張りは、夕立の間だけ、両端の杭を残す（反物は取り込んである。夜と雪の日は、杭も片付けてある）。
// 張り板は、布ごと軒へ入れてある（何も置かない）。
const IDLE = { tubs: [IDO.low, IDO.idle], tub: null, grip: null };
/** 夕立に気づいて、まだ走り出す前か。 */
const noticing = (c) => !!c.motion && !c.motion.trip && !c.motion.sheltered && !c.motion.hidden;
export const AWAY = {
  ido: (props, c, id) => void wellGear(props, c, id, IDLE),
  bonsai: bonsaiSet, // 鉢棚と松の鉢は、庭に置いたまま
  hoshi(props, c, id) {
    const still = noticing(c),
      hung = props.use('monohoshi', id, c.near, { seed: c.path.game.id % 4 }).hung;
    hoshiRack(props, c, id, still ? hung || [true, true, true, true] : null, null, null, still);
  },
  shinshi(props, c, id) {
    if (!props.env.storm) return;
    const g = c.path.game,
      v = props.use('shinshibari', id, c.near, { length: g.len, seed: g.cloth ?? g.id % 5 });
    along(props, v, c, g, g.len / 2 - 0.5, SHINSHI.stand);
    for (const w of v.group.userData.wind || []) w.mesh.visible = noticing(c); // 反物と伸子
  },
  hariita(props, c, id) {
    if (noticing(c)) hariita(props, { ...c, motion: {} }, id);
  },
};
