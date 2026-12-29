// つつじが岡の起源（川島維知『館林・邑楽の民話と伝説』188〜190 頁「竜神に見込まれた美女」）。城主の側室お辻の方が、腰元たちと城沼で船遊びをすると、沼の中ほどで船が動かなくなり、日が傾く。
// 竜神に見込まれた者がいると、めいめいの持ち物を投げて神意を問うと、お辻の方の品だけが、生き物のように水面を走って、沼の底へ引き込まれた。お辻の方が身を投じると、船は静かに岸へ動き出した。
// 城主は、沼の南岸に、お辻の方が愛したツツジを植えた。
// 舞台は、城沼の中ほど。原点 = 船が止まる所の水面、x = 東、y = 北。館林城（土居・白塀・櫓）は西 100〜210 m、夕日は西南西、ツツジを植える南岸の岬は (102, −132)（水面から 2.5 m）。
// 船の局所: 前（舳先）+z・左舷（東の側＝カメラの側）+x・床の高さ 0.3。船は南へ向く。
//
// 筋（秒）: 0〜5.6 うららかな春の日。琴と太鼓、扇の舞い。船頭が棹をさす ／ 5.6〜10 船ががくりと止まり、棹で押しても動かない。日が傾く ／ 10〜13.6 水の下を、大きな影が巡る ／
//   13.6〜18.6 1 人ずつ、品を額に押しいただいて投げる。どれも浮いて漂う ／ 18.6〜23.6 お辻の方の品だけが、水面を滑り、渦に引き込まれる ／ 23.6〜28 皆が息をのむ。お辻の方が船べりに立ち、手を合わせる ／
//   28〜33.6 身を投じる。水しぶきと輪、沈んでいく光の帯。花びらが浮き、船は静かに動き出す ／ 33.6〜45 南岸。沼と城を背に、城主が苗を抱いて来て、手ずから植える。ツツジが岸いっぱいに咲き広がる
import * as THREE from 'three';

import { angDiff, clamp01, hash, hold, lerp, lerpAng, pulse, rise, sm, walker } from '../legend_core.js';
import { shots } from '../legend_cam.js';
import { glowSprite, lam } from '../legend_kit.js';
import { boatMesh, makeDigSite, makeHoe, makeKotoDrum } from '../legend_props.js';
import { act, openHand, place, pray, rigFigure } from '../legend_rig.js';
import { makeBachi } from '../legend_tools.js';
import { makeAzaleas, makeMeadow } from './hana.js';
import { makeHime } from './hime.js';
import { cloth } from './kinu.js';
import { P, burstOf, groundPatch, makeCrowns, makeDrops, makeEnv, makeFlight, makeLake, makePool, makeRings, makeUnder, makeWhirl } from './mizu.js';

const DUR = 45, TAU = Math.PI * 2, RAD = Math.PI / 180;
const HEAD = 185; // 船の向き（北から時計回りの度）
const STUCK = 5.6, SHADE = 9.6, THROW = 13.9, GAP = 0.86, LAST = 18.9, SLIDE = 20.6, SINK = 22.2, GAZE = 23.6, RISE_UP = 24.0, LEAP = 28.2, PLUNGE = 28.95, DRIFT = 30.4, SHORE = 33.6;
const DECK = 0.3; // 船の床の高さ（船の局所）
const PORT = [102, -132]; // 南岸の、最初の一株（舞台の右・前）

// ---------------------------------------------------------------- 船
/** 船のまん中の、舞台の [右, 前] と向き。止まるまでは、北から来る。身を投じたあとは、城の側（西）へ、静かに回りながら動き出す。 */
function boatAt(t) {
  const h = HEAD * RAD, u = Math.max(0, STUCK - t), back = u > 0.5 ? 1.15 * (u - 0.25) : 1.15 * u * u; // 半秒で、がくりと止まる
  const go = Math.max(0, t - DRIFT), far = 0.34 * go * go * (go < 2.5 ? 1 : 0) + (go >= 2.5 ? 0.34 * 6.25 + 1.7 * (go - 2.5) : 0), yaw = HEAD + 38 * rise(t, DRIFT, DRIFT + 5), g = yaw * RAD;
  return { x: -Math.sin(h) * back + Math.sin(g) * far * 0.5 - 0.6 * far, y: -Math.cos(h) * back + Math.cos(g) * far * 0.5, yaw, v: t < STUCK ? 1.15 * Math.min(1, u * 2) : 0.6 * go };
}
/** 船の局所 (x 左舷, z 前) → 舞台の [右, 前]。 */
function offBoat(t, x, z) { const b = boatAt(t), h = b.yaw * RAD; return [b.x - Math.cos(h) * x + Math.sin(h) * z, b.y + Math.sin(h) * x + Math.cos(h) * z]; }

// ---------------------------------------------------------------- 品（投げる人・時刻・落ちる所）
/** 船の局所の、投げる人の立つ所 [x, z]。舳先から順に投げる。 */
const POSTS = { sasa: [0.42, 1.84], mai: [0.38, 1.28], uta: [0.42, 0.7], koto: [0.36, 0.14], roujo: [0.44, -0.44] };
const SEAT = [-0.05, -2.45], UNDER = [0.32, -2.56], SIDE = [0.72, -1.22]; // お辻の方: 屋形の中に座る所・立って投げる所・船べり
const IN = [2.75, -1.25], DROP = STUCK + 0.1; // お辻の方が、水に入る所・舞う腰元が、扇を取り落とす時刻
const ITEMS = [
  { by: 'sasa', kind: 'box', color: 0x8c2f2a, to: [3.0, 3.1] }, { by: 'mai', kind: 'fan', color: 0xe8b94c, to: [3.8, 2.5] }, { by: 'uta', kind: 'roll', color: 0x3f6fa8, to: [2.8, 1.8] },
  { by: 'koto', kind: 'bag', color: 0x7a9a52, to: [3.8, 1.2] }, { by: 'roujo', kind: 'box', color: 0x2f2a34, to: [2.9, 0.6] },
].map((o, i) => ({ ...o, t: THROW + GAP * i }));
const FLY = 0.78, HOLE = [6.3, -0.3]; // 飛ぶ秒数・渦のまん中（船の局所）
/** 投げる人のしぐさ: u（0〜1）で、胸 → 額に押しいただく → 前へ放る → 手を下ろす。放つのは 0.6。 */
const throwPose = (u) => ({ up: u < 0.42 ? sm(u / 0.42) : 1 - sm((u - 0.5) / 0.14), out: u < 0.48 ? 0 : sm((u - 0.48) / 0.14) * (1 - sm((u - 0.72) / 0.28)) });
const RELEASE = 0.6, TAKE = 1.15; // 放つ割合・1 人のしぐさの長さ（秒）
/** お辻の方の品: 落ちて、ひと息おいて、水面を滑り、弧を描いて渦へ。船の局所の [x, z] と、沈み。 */
const lastPath = [[3.0, -2.8], [3.9, -3.1], [5.3, -2.4], [5.9, -1.0], [5.0, 0.3], [5.2, 1.0], [6.6, 0.8], [7.2, -0.2], [6.7, -0.9], [6.0, -0.5], HOLE];
function lastAt(t) {
  const u = clamp01((t - SLIDE) / (SINK - SLIDE + 0.5)), k = u ** 1.35 * (lastPath.length - 1), i = Math.min(lastPath.length - 2, Math.floor(k)), f = k - i, q = (j) => lastPath[Math.min(lastPath.length - 1, Math.max(0, j))], cr = (c) => { const [a, b, d, e] = [q(i - 1)[c], q(i)[c], q(i + 1)[c], q(i + 2)[c]]; return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); };
  return { x: cr(0), z: cr(1), sink: rise(t, SINK, SINK + 0.9) };
}

/** お辻の方の歩み（船の局所の [x, z] と、進む向き）: 屋形の中 → 立って投げる所 → 柱の内を抜けて、船べりへ（ゆるい弧）。 */
function ladyWalk(t) {
  const a = rise(t, 18.0, 18.8), b = rise(t, RISE_UP + 0.6, 26.3), mid = [0.27, -1.75], bend = (i) => (1 - b) ** 2 * UNDER[i] + 2 * b * (1 - b) * mid[i] + b * b * SIDE[i], slope = (i) => (1 - b) * (mid[i] - UNDER[i]) + b * (SIDE[i] - mid[i]);
  return { a, b, x: b > 0 ? bend(0) : lerp(SEAT[0], UNDER[0], a), z: b > 0 ? bend(1) : lerp(SEAT[1], UNDER[1], a), way: Math.atan2(slope(0), slope(1)) / RAD };
}
/** 水の下の影: 船のまわりの長い輪を、頭から巡る → 渦のまわりに、とぐろを巻く → お辻の方が沈むと、その光を抱いて、輪を縮める。 */
function underPath(t) {
  const coil = rise(t, 19.2, 21.9), next = rise(t, 24.4, 27.8), hole = offBoat(20, ...HOLE), into = offBoat(28, ...IN), tight = lerp(1, 0.62, rise(t, PLUNGE + 0.4, PLUNGE + 3));
  const cx = lerp(hole[0] * coil, into[0], next), cy = lerp(hole[1] * coil, into[1], next), rx = lerp(8.6, 4.3, coil) * tight, ry = lerp(7.4, 4.3, coil) * tight;
  const ph = 1.9 - 0.62 * (t - SHADE) + 1.05 * rise(t, 14, 20) - 0.5 * rise(t, 27, 31), span = Math.min(5.6, 26 / ((rx + ry) / 2 + 0.1));
  return (u) => { const a = ph + (1 - u) * span; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; };
}

// ---------------------------------------------------------------- 南岸
// 南東から、沼と城を背にして撮る。城主は、苗の向こう（沼の側）に立って、こちらを向く
const LORD = [PORT[0] - 0.37, PORT[1] + 0.17], LAKE = 303; // 城主の立つ所・沼と城のほう（向き）
const lordWalk = walker({ at: [PORT[0] - 2.14, PORT[1] - 1.41], t: SHORE - 0.4 }, [{ go: [LORD], speed: 1.3 }, { face: PORT }, { mark: '着く' }, { until: 39.0 }, { face: LAKE }]);
const SERVE = [walker({ at: [PORT[0] + 0.75, PORT[1] + 1.62], t: SHORE - 1 }, [{ face: PORT, dur: 0.2 }]), walker({ at: [PORT[0] - 3.9, PORT[1] - 2.5], t: SHORE - 0.4 }, [{ go: [[PORT[0] - 2.35, PORT[1] - 0.5]], speed: 1.0 }, { face: PORT }])]; // 鍬の中間・あとに従う家臣
const PLACE = [35.7, 36.55], PAT = [36.75, 37.55]; // 苗を下ろす・土を寄せる
/** ツツジの株: 最初の一株から、花の波が、岸の丘に広がる。城主のまわりと、カメラの通り道は空ける。 */
const BUSHES = (() => {
  const out = [{ p: P(PORT[0], PORT[1]), s: 0.42, t: -9, bloom: 37.7, hue: 0, grow: [37.5, 39.6, 3.1] }];
  for (let i = 0; out.length < 400 && i < 4200; i++) {
    const x = PORT[0] - 27 + 46 * hash(i * 1.37), y = PORT[1] - 22 + 30 * hash(i * 2.71 + 5), d = Math.hypot(x - PORT[0], y - PORT[1]);
    if (Math.hypot(x - LORD[0], y - LORD[1]) < 1.5 || d < 1.35 || SERVE.some((s) => Math.hypot(x - s.x, y - s.y) < 1.2)) continue;
    const e = [x - LORD[0], y - LORD[1]], along = e[0] * 0.8 - e[1] * 0.6, off = Math.abs(e[0] * 0.6 + e[1] * 0.8);
    if (along > 0 && along < 24 && off < 1.1 + 0.03 * along) continue; // 城主の後ろ（カメラと、来た道）は空ける
    const p = P(x, y);
    if (out.some((b) => b.p.distanceTo(p) < 0.95)) continue;
    out.push({ p, s: 1.2 + 0.75 * hash(i * 3.1), t: 37.7 + 0.1 * d + 0.3 * hash(i * 5.3), bloom: 38.5 + 0.11 * d + 0.4 * hash(i * 6.7), hue: Math.floor(hash(i * 9.1) * 7) });
  }
  return out;
})();

// ---------------------------------------------------------------- 時刻 → 姿
function state(t) {
  const b = boatAt(t), far = t >= SHORE;
  return {
    fade: hold(t, 0, 1.0, DUR - 1.4, DUR),
    sky: far ? { dawn: lerp(0.8, 0.22, rise(t, 34.4, 39.5)) } : { dusk: rise(t, STUCK + 0.6, 12.6) * (1 - 0.45 * rise(t, 29.5, SHORE)), night: 0.38 * rise(t, 27.5, SHORE) },
    far, boat: b,
    play: 1 - rise(t, STUCK, STUCK + 0.35), jolt: pulse(t, STUCK + 0.28, 0.5), stuck: hold(t, STUCK + 0.6, STUCK + 1.2, 10.2, 11.2),
    rock: 0.012 + 0.05 * pulse(t, STUCK + 0.35, 0.7) + 0.022 * hold(t, SHADE, 11, 18, 23) + 0.05 * pulse(t, PLUNGE + 0.1, 1.3),
    fear: hold(t, STUCK + 1.4, STUCK + 2.4, 12.8, 13.7), under: { k: 0.92 * hold(t, SHADE, SHADE + 1.4, 30.0, 32.6) * (1 - 0.55 * hold(t, 14.4, 15.4, 19.4, 21)) * (1 - 0.5 * rise(t, 24, 28)), eye: hold(t, SHADE + 0.8, SHADE + 1.8, 12.9, 13.8) + 0.8 * hold(t, SLIDE + 0.6, SINK - 0.2, SINK + 0.9, SINK + 1.8) },
    move: rise(t, 12.3, 13.7), tidy: rise(t, 11.8, 13.2), // 皆が、左舷に並ぶ・琴と太鼓を、右舷へ寄せる
    whirl: hold(t, SLIDE + 0.5, SINK, SINK + 1.3, SINK + 3.0), gaze: rise(t, GAZE, GAZE + 0.7),
    lady: { sit: 1 - rise(t, 17.9, 18.7) + rise(t, LAST + 1.6, LAST + 2.4) - rise(t, RISE_UP, RISE_UP + 0.8), leap: clamp01((t - LEAP) / (PLUNGE - LEAP)), gone: t > PLUNGE + 0.5, pray: hold(t, 26.3, 27.0, LEAP - 0.05, LEAP + 0.3), show: 1 - rise(t, PLUNGE - 0.12, PLUNGE + 0.45) },
    grief: rise(t, PLUNGE + 0.2, PLUNGE + 1.1),
    band: clamp01((t - PLUNGE - 0.1) / 3.4),
    lord: { s: lordWalk(t), kneel: hold(t, PLACE[0] - 0.1, PLACE[1] - 0.05, 38.0, 38.8), low: rise(t, ...PLACE), pat: rise(t, PLACE[1], PAT[0]), plant: 1 - rise(t, PAT[1], PAT[1] + 0.4), pray: hold(t, 40.4, 41.3, 99, 100) }, serve: SERVE.map((w) => ({ s: w(t), sit: rise(t, w.end - 0.05, w.end + 0.8) })),
  };
}

// ---------------------------------------------------------------- カメラ
const onBoat = (x, z, h) => (t) => { const [a, b] = offBoat(Math.min(t, DRIFT), x, z); return [a, b, h]; };
const lastCam = (t) => { const q = lastAt(Math.min(t, SINK)), [a, b] = offBoat(20, lerp(3.2, q.x, 0.8), lerp(-1.6, q.z, 0.8)); return [a, b, 0.25]; };
const SHOT = (r, d, h) => [PORT[0] + 0.588 * r - 0.809 * d, PORT[1] + 0.809 * r + 0.588 * d, h]; // 南岸の画の中の、右へ r・奥へ d
const cam = shots([
  { t: 0, at: onBoat(0, 0.2, 1.35), dist: 12, az: 112, el: 5, lens: 1.5 },
  { t: 3.0, at: onBoat(0, 0.1, 1.2), dist: 8.9, az: 102, el: 4, lens: 1.65 },
  { t: 5.3, at: onBoat(0.1, 0.9, 1.25), dist: 7.7, az: 94, el: 4, lens: 1.7 },
  { t: 7.0, at: onBoat(0.4, 2.0, 1.15), dist: 6.4, az: 82, el: 5, lens: 1.8 },
  { t: 8.5, at: onBoat(0.4, 1.8, 1.1), dist: 6.8, az: 82, el: 7, lens: 1.75 },
  { t: 11.4, at: onBoat(0.4, 0, 0.2), dist: 21, az: 98, el: 58, lens: 1.25 },
  { t: 12.8, at: onBoat(0.6, 0.3, 0.3), dist: 18, az: 97, el: 44, lens: 1.3 },
  { t: 14.7, at: onBoat(1.3, 1.5, 0.95), dist: 7.6, az: 88, el: 11, lens: 1.55 },
  { t: 16.4, at: onBoat(1.3, 0.5, 0.95), dist: 7.2, az: 91, el: 10, lens: 1.55 },
  { t: 18.0, at: onBoat(1.2, -0.9, 0.95), dist: 7.2, az: 97, el: 9, lens: 1.6 },
  { t: 19.4, at: onBoat(1.0, -2.2, 1.0), dist: 6.6, az: 101, el: 8, lens: 1.65 },
  { t: 20.9, at: lastCam, follow: 0.45, dist: 8.2, az: 100, el: 22, lens: 1.55 },
  { t: 22.5, at: lastCam, follow: 0.45, dist: 9.6, az: 96, el: 38, lens: 1.45 },
  { t: 24.5, at: onBoat(0.3, -1.1, 1.3), dist: 7.0, az: 97, el: 6, lens: 1.75 },
  { t: 27.0, at: onBoat(0.72, -1.14, 1.7), dist: 4.9, az: 86, el: 0, lens: 2.6 },
  { t: 28.1, at: onBoat(0.9, -1.2, 1.3), dist: 8.0, az: 96, el: 4, lens: 1.7 },
  { t: 29.3, at: onBoat(2.2, -1.2, 0.5), dist: 9.4, az: 104, el: 18, lens: 1.55 },
  { t: 31.2, at: onBoat(2.8, -1.1, 0.2), dist: 10.5, az: 108, el: 36, lens: 1.5 },
  { t: SHORE - 0.05, at: [1.6, 0.35, 0.4], dist: 13, az: 104, el: 26, lens: 1.4 },
  { t: SHORE, at: SHOT(-0.35, 0.3, 3.62), dist: 6.2, az: 130, el: 3, lens: 1.75, cut: true }, // 沼と城を背に、苗を抱いた城主が来る
  { t: 36.3, at: SHOT(0.0, 0.3, 3.22), dist: 4.5, az: 126, el: 3, lens: 1.9 },
  { t: 37.7, at: SHOT(0, 0.3, 3.12), dist: 4.7, az: 125, el: 4, lens: 1.85 },
  { t: 39.4, at: SHOT(0, 0.5, 3.4), dist: 8.4, az: 124, el: 10, lens: 1.6 },
  { t: 42.0, at: SHOT(-0.6, 2.2, 3.7), dist: 16, az: 123, el: 13, lens: 1.45 },
  { t: 45, at: SHOT(-1.0, 5.5, 4.3), dist: 24, az: 121, el: 14, lens: 1.45 },
]);
function hero(t) {
  if (t < 10.6) return { at: [...offBoat(t, 0, 0.6), 1.2] };
  if (t < 13.4) { const [x, y] = underPath(t)(0.96); return { at: [0.55 * x, 0.55 * y, 0.2] }; } // 船と、竜の影の頭の間
  if (t < 18.6) return { at: [...offBoat(t, 0.8, 0.5), 0.9] };
  if (t < GAZE) { const q = lastAt(t); return t < SLIDE ? { at: [...offBoat(t, 0.8, -2.2), 1.0] } : { at: [...offBoat(20, q.x, q.z), 0.15] }; }
  if (t < LEAP) return { at: [...offBoat(t, ...(t < 25.4 ? UNDER : SIDE)), 1.3] };
  if (t < 32) return { at: [...offBoat(DRIFT, 2.6, -1.2), 0.2] };
  if (t < SHORE) return null;
  return { at: [...(t < 39 ? LORD : PORT), 3.4] };
}

// ---------------------------------------------------------------- 形
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** 品（あっさりした形: 小箱・扇・巻いた布・小さな袋）。両手で持つ所を付ける。 */
function makeItem(kind, color) {
  const g = new THREE.Group(), m = lam(color, { emissive: color, ei: 0.12 }), trim = lam(0xe3c06a, { emissive: 0xe3c06a, ei: 0.15 });
  if (kind === 'box') { const a = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.1, 0.14), m), b = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.012, 0.145), trim); b.position.y = 0.02; g.add(a, b); }
  if (kind === 'fan') { const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, 0.24, Math.PI * 0.18, Math.PI * 0.82, false); s.lineTo(0, 0); const a = new THREE.Mesh(new THREE.ShapeGeometry(s, 10).rotateX(-Math.PI / 2).translate(0, 0, 0.1), new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.12 })); g.add(a); }
  if (kind === 'roll') { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.27, 12).rotateZ(Math.PI / 2), m), b = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12).rotateZ(Math.PI / 2), trim); g.add(a, b); }
  if (kind === 'bag') { const a = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), m), b = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 8), trim); a.scale.set(1.15, 0.8, 0.9); b.position.y = 0.08; g.add(a, b); }
  if (kind === 'robe') { const a = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.17), m), b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.175), trim), c = new THREE.Mesh(new THREE.BoxGeometry(0.265, 0.06, 0.03), trim); g.add(a, b, c); }
  g.traverse((o) => { o.castShadow = true; });
  g.userData.touch = g.userData.stay = true;
  g.userData.grips = [-1, 1].map((s) => ({ name: s < 0 ? 'right' : 'left', ...openHand(s, V(s * 0.1, -0.035, 0), [-s * 0.7, 0, 0.7], [0, 1, 0]) })); // 下から、両手で受ける
  return g;
}

function build() {
  const g = new THREE.Group(), root = new THREE.Group(), env = makeEnv(), sea = new THREE.Group(), land = new THREE.Group();
  g.add(root, land);
  root.add(sea);
  // ---- 沼
  const lake = makeLake(env, { boxes: [[[0, 0.2, 0.1], [1.05, 0.42, 3.7], 0x7a4a28], [[0, 2.15, -2.57], [1.05, 0.1, 0.85], 0xc2a670], [[0, 0.95, 0.4], [0.45, 0.55, 2.2], 0xa06478]] });
  const under = makeUnder(env), whirl = makeWhirl(env, { r: 2.3 });
  // ---- 船と、音曲
  const boat = new THREE.Group(), hull = boatMesh(), { koto, drum } = makeKotoDrum();
  hull.userData.oar.visible = false; // 船頭は、棹をさす
  koto.position.set(0.33, 0.53, -0.35); koto.rotation.y = -0.12;
  drum.position.set(0.5, 0.52, -1.42);
  boat.add(hull, koto, drum);
  boat.userData.touch = true;
  const bachi = [makeBachi(), makeBachi()];
  const fan = (() => { const o = new THREE.Shape(); o.moveTo(0, 0); o.absarc(0, 0, 0.33, Math.PI * 0.16, Math.PI * 0.84, false); o.lineTo(0, 0); const f = new THREE.Mesh(new THREE.ShapeGeometry(o, 14), new THREE.MeshLambertMaterial({ color: 0xf4d27a, side: THREE.DoubleSide, emissive: 0xd9a441, emissiveIntensity: 0.2 })); f.castShadow = true; f.userData.touch = f.userData.stay = true; return f; })();
  let fell = null; // 扇を取り落とす瞬間の、扇の置き場（船の局所）
  const pole = cloth([{ rows: 12, cols: 6, color: (v) => [0xb9a463, 0.85 + 0.2 * Math.abs(Math.sin(v * 24))] }], new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  pole.mesh.castShadow = true;
  boat.add(pole.mesh);
  // ---- 人
  const who = (role, id, seed, label, o = {}) => { const f = rigFigure({ role, id, seed, ...o }); Object.assign(f.group.userData, { label, air: '船の上', water: true, close: true }); boat.add(f.group); return f; };
  const plain = (cloth_, obi, fabric = 3) => ({ key: `koshi${cloth_}${fabric}`, cloth: cloth_, fabric, tint: null, gain: 1, obi });
  const crew = {
    sasa: who('musume', 151, 5, '腰元（笹）', { dress: plain(0xd8b24c, 0x8a2f3a) }), mai: who('musume', 152, 3, '舞う腰元', { dress: plain(0xe58aa0, 0x3a4a7a, 4) }), uta: who('musume', 153, 1, '手拍子の腰元', { dress: plain(0x7fae8c, 0xb03a4a) }),
    koto: who('onna', 154, 3, '琴の腰元', { dress: plain(0x7a86b8, 0xc9a23a, 9) }), roujo: who('onna', 157, 0, '老女', { dress: plain(0x4a4656, 0x2a222c, 0) }),
  };
  const sendo = who('shokunin', 158, 2, '船頭');
  const lady = makeHime({ yosooi: 'otsuji', id: 8, seed: 3, len: 1.5 });
  Object.assign(lady.group.userData, { label: 'お辻の方', air: '船の上から、沼へ', water: true, close: true });
  lady.uchikake.userData.touch = true;
  lady.shine.edge.value.set(1.0, 0.72, 0.62);
  boat.add(lady.group);
  for (const b of bachi) b.userData.touch = true;
  // ---- 品
  const items = ITEMS.map((o) => { const m = makeItem(o.kind, o.color); sea.add(m); return m; }), last = makeItem('robe', 0xc23a68);
  last.userData.stay = false;
  sea.add(last);
  const lastGlow = glowSprite(0xffd0dc, 0.9, 0);
  last.add(lastGlow);
  // ---- しぶき・輪・光・花びら
  const drops = [], rings = [], at = (t, x, z, h = 0.16) => { const [a, b] = offBoat(t, x, z); return P(a, b, h); };
  for (let t = 0.2; t < STUCK; t += 0.42) { rings.push({ t, p: at(t, 0, 3.7, 0.15), r: 2.6, life: 2.4, a: 0.5, n: 2 }); drops.push(...burstOf({ t, at: at(t, 0.1, 3.95, 0.12), n: 7, up: 1.1, out: 0.6, spread: 0.2, s: 0.05, life: 0.5, seed: t * 9 })); }
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) rings.push({ t: STUCK + 0.15 + 0.3 * i, p: at(STUCK, 0.9 * k, 1.5 - i, 0.15), r: 3.2, life: 2.2, a: 0.6, n: 2 }); // 止まった船から
  ITEMS.forEach((o, i) => { const t = o.t + TAKE * RELEASE + FLY; drops.push(...burstOf({ t, at: at(t, ...o.to), n: 34, up: 2.6, out: 0.9, spread: 0.08, s: 0.05, life: 0.7, seed: i + 20 })); for (const d of [0, 0.5]) rings.push({ t: t + d, p: at(t, ...o.to, 0.15), r: 1.7, life: 2.2, a: 0.85, n: 3 }); for (let q = 1.4; t + q < 27; q += 1.7) rings.push({ t: t + q, p: at(t, ...o.to, 0.15), r: 0.9, life: 1.6, a: 0.35, n: 2 }); });
  for (let t = STUCK + 1.0 + 1.55 * 0.35; t < 11; t += 1.55) for (const d of [0, 0.22]) { rings.push({ t: t + d, p: at(STUCK, 1.55, 3.55, 0.15), r: 1.5, life: 1.3, a: 0.8, n: 2 }); drops.push(...burstOf({ t: t + d, at: at(STUCK, 1.55, 3.55, 0.12), n: 26, up: 1.9, out: 0.9, spread: 0.1, s: 0.04, life: 0.6, seed: t * 7 + d })); } // 棹の先が、水をかき立てる
  const tl = LAST + TAKE * RELEASE + FLY;
  drops.push(...burstOf({ t: tl, at: at(tl, ...lastPath[0]), n: 40, up: 2.8, out: 1.0, spread: 0.08, s: 0.05, life: 0.75, seed: 60 }));
  rings.push({ t: tl, p: at(tl, ...lastPath[0], 0.15), r: 1.9, life: 2.2, a: 0.9, n: 3 });
  for (let t = SLIDE + 0.15; t < SINK + 0.3; t += 0.085) { const q = lastAt(t); rings.push({ t, p: at(20, q.x, q.z, 0.15), r: 0.75, life: 1.1, a: 0.6, n: 1 }); drops.push(...burstOf({ t, at: at(20, q.x, q.z, 0.1), n: 7, up: 1.5, out: 0.7, spread: 0.1, s: 0.04, life: 0.5, seed: t * 31 })); } // 生き物のように、水を切って滑る
  drops.push(...burstOf({ t: PLUNGE, at: at(28, ...IN), n: 760, up: 4.6, out: 2.3, spread: 0.45, s: 0.045, life: 1.15, dt: 0.16, seed: 77 }), ...burstOf({ t: PLUNGE + 0.02, at: at(28, ...IN), n: 380, up: 2.2, out: 3.6, spread: 0.5, s: 0.04, life: 0.8, dt: 0.2, seed: 78 }), ...burstOf({ t: PLUNGE + 0.42, at: at(28, ...IN), n: 520, up: 5.4, out: 0.36, spread: 0.16, s: 0.042, life: 1.15, dt: 0.3, seed: 79 })); // 冠・横へ走る水・まん中から立つ水柱
  for (let i = 0; i < 7; i++) rings.push({ t: PLUNGE + 0.05 + 0.42 * i, p: at(28, ...IN, 0.15), r: 7.5 - 0.5 * i, life: 3.8, a: 1 - 0.09 * i, n: 4 });
  for (let t = DRIFT + 0.5; t < SHORE; t += 0.5) rings.push({ t, p: at(t, 0, -3.4, 0.15), r: 2.6, life: 2.6, a: 0.4, n: 2 });
  const spray = makeDrops(env, drops, { floor: 0.03, lit: 0.45 }), ripples = makeRings(env, rings);
  const crowns = makeCrowns(env, [[0, 0.32, 5.0, 1.5, 0.95, 1], [0.06, 0.25, 3.3, 2.7, 0.8, 0.8], [0.5, 0.1, 5.2, 0.3, 1.05, 0.95]].map(([d, r, up, out, life, a], i) => ({ t: PLUNGE + d, p: at(28, ...IN, 0.13), r, up, out, life, a, seed: i + 3 }))); // 水の膜の冠・横へ走る膜・まん中から立つ水柱
  // 沈んでいく光の帯: 水の下を、渦を巻いて小さくなる（水面のすぐ上に、水ごしの絵として置く）
  const bandGeo = cloth([{ rows: 60, cols: 3, color: (v, u) => [u === 0.5 ? 0xfff0d8 : 0xff8fb0, 1] }], new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  bandGeo.mesh.userData.ghost = true; bandGeo.mesh.renderOrder = 3;
  const deep = makePool(0xffb8c8, 5);
  const [ix, iy] = offBoat(28, ...IN);
  const sinkLight = makeFlight(env, Array.from({ length: 150 }, (_, i) => { const a = hash(i * 1.7) * TAU, r = 0.5 + 1.8 * hash(i * 2.9); return { t: PLUNGE + 0.15 + 1.5 * hash(i * 5.3), life: 1.5 + 1.2 * hash(i * 7.1), a: P(ix + Math.cos(a) * r, iy + Math.sin(a) * r, 0.1 + 0.6 * hash(i * 3.3)), b: P(ix + 0.2 * Math.cos(a), iy + 0.2 * Math.sin(a), 0.16), bow: P(-0.6 * Math.sin(a), 0.6 * Math.cos(a), 0.1), s: 0.05 + 0.05 * hash(i * 8), k: 0.8 }; }), { colors: [0xffc6d4, 0xfff0c8] });
  // 花びら: 輪の中から浮いて、広がって漂う → 岸では、風に舞う
  const petal = makeDrops(env, [
    ...Array.from({ length: 300 }, (_, i) => { const a = hash(i * 1.9) * TAU, r = 0.3 + 0.9 * hash(i * 2.3), v = 0.18 + 0.75 * hash(i * 3.1); return { t: PLUNGE + 1.0 + 1.9 * hash(i * 4.7), life: 6, p: P(ix + Math.cos(a) * r, iy + Math.sin(a) * r, 0.17), v: P(Math.cos(a) * v, Math.sin(a) * v, 0), s: 0.055 + 0.035 * hash(i * 5.9), a: 0.95 }; }),
    ...Array.from({ length: 620 }, (_, i) => ({ t: 38.9 + 5.9 * hash(i * 4.3), life: 3.4, p: P(PORT[0] - 14 + 30 * hash(i * 1.3), PORT[1] - 14 + 22 * hash(i * 2.1), 3.2 + 1.4 * hash(i * 3.7)), v: P(0.9 + 0.8 * hash(i * 5.1), 0.5 + 0.5 * hash(i * 6.3), 0.55 * (hash(i * 7.7) - 0.25)), s: 0.045 + 0.03 * hash(i * 8.3), a: 0.95 })),
  ], { color: 0xe8709a, g: 0, drag: 0.55, floor: -1, soft: 0.8, lit: 0.6, petal: true });
  root.add(lake.mesh);
  sea.add(boat, under.mesh, whirl.mesh, bandGeo.mesh, deep, sinkLight, ripples, crowns, spray);
  root.add(petal);
  // ---- 南岸の人と花
  const lord = rigFigure({ role: 'bushi', id: 160, seed: 2 }), serve = [rigFigure({ role: 'chugen', id: 14, seed: 1 }), rigFigure({ role: 'bushi', id: 171, seed: 4 })];
  lord.group.userData.label = '城主'; serve.forEach((f, i) => { f.group.userData.label = `供${i + 1}`; });
  land.add(lord.group, ...serve.map((f) => f.group));
  const bloom = makeAzaleas(BUSHES), meadow = makeMeadow({ at: PORT, max: 32 }), mound = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 6, 0, TAU, 0, Math.PI / 2), lam(0x5a4028));
  mound.receiveShadow = true; mound.userData.touch = mound.userData.stay = true;
  root.add(meadow.mesh, bloom.mesh, mound);
  // 掘ってある穴と土・苗（根を藁で巻いた玉）・中間の鍬
  const pit = makeDigSite({ radius: 0.34, seed: 5 }), sapling = new THREE.Group(), hoe = makeHoe(), straw = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 10), lam(0x9c7d4c));
  straw.scale.y = 0.86; straw.castShadow = true;
  sapling.add(straw, ...[[-0.045, 0.112], [0.01, 0.124], [0.06, 0.106]].map(([y, r]) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.009, 5, 18).rotateX(Math.PI / 2), lam(0x6b5230)); o.position.y = y; return o; }));
  for (const o of [pit.group, sapling, hoe]) o.userData.touch = o.userData.stay = true;
  pit.group.rotation.y = 0.94; // 掘り上げた土は、画の右
  root.add(pit.group, sapling);
  serve[0].group.add(hoe);
  hoe.position.set(-0.13, 1.35, 0.36); hoe.rotation.x = Math.PI / 2;
  let ground = null, laid = null;

  // しぐさ（k = 背丈の倍率。指の先の向きと、手のひらの向きで書く）
  const both = (fn) => ({ R: fn(-1), L: fn(1) }), TO_SELF = [0, 0, -1], DOWN = [0, -1, 0];
  const knees = (w = 1, k = 0.92) => both((s) => openHand(s, [s * 0.11 * k, 0.3 * k, 0.3 * k], [-s * 0.35, -0.1, 1], DOWN, { w }));
  const chestHold = (w = 1, k = 0.92) => both((s) => openHand(s, [s * 0.035, (1.08 + 0.03 * s) * k, 0.2], [-s * 0.9, 0.4, 0], TO_SELF, { w, chest: true })); // 胸を押さえる
  const gasp = (w, k = 0.92) => both((s) => openHand(s, [s * 0.052, 1.34 * k, 0.155], [-s * 0.6, 0.8, 0], TO_SELF, { w, chest: true })); // 口もとを、両手で覆う
  const toMouth = (w, k = 0.92) => ({ R: openHand(-1, [-0.045, 1.34 * k, 0.155], [0.65, 0.75, 0], TO_SELF, { w, chest: true }), L: openHand(1, [0.04, 1.08 * k, 0.2], [-0.9, 0.4, 0], TO_SELF, { w, chest: true }) }); // 片手で口もとを覆い、もう片手は胸に
  const stopHer = (w, k = 0.92) => ({ L: openHand(1, [0.2, 1.16 * k, 0.5], [0.15, 0.3, 1], [0, -0.85, 0.5], { w, chest: true }), R: openHand(-1, [-0.03, 1.08 * k, 0.2], [0.9, 0.4, 0], TO_SELF, { w, chest: true }) }); // 片手を差し伸べて、引き止める
  const weep = (w, k = 0.92) => ({ R: openHand(-1, [-0.02, 1.44 * k, 0.15], [0.85, 0.55, 0], TO_SELF, { w, chest: true }), L: openHand(1, [0.0, 1.13 * k, 0.21], [-1, 0.15, 0], TO_SELF, { w, chest: true }) }); // 袖で、目もとを押さえる
  const reachOut = (w, k = 0.92) => both((s) => openHand(s, [s * 0.15, 1.06 * k, 0.5], [-s * 0.1, 0.05, 1], [-s * 0.5, -0.8, 0], { w, chest: true })); // 両手を差し伸べる
  const letGo = (w, k = 0.92) => both((s) => openHand(s, [s * 0.12, 1.06 * k, 0.45], [s * 0.1, 0.25, 1], [0, 1, 0], { w, chest: true })); // 放ったあとの、上を向いた手
  const seatAt = (f, x, z, yaw, h = 0) => { f.group.position.set(x, DECK + h, z); f.group.rotation.set(0, yaw * RAD, 0); };
  const A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), D = V(0, 0, 0), N1 = V(0, 0, 0), N2 = V(0, 0, 0), Q = new THREE.Quaternion(), E3 = new THREE.Euler();

  /** 船の上の人々。 */
  function aboard(st, c) {
    const t = c.t, play = st.play, jolt = st.jolt, fear = st.fear, mv = st.move, gz = st.gaze, gr = st.grief;
    // 船頭: 棹をさす → 力いっぱい押す → あきらめて、しゃがみ込む
    {
      const hv = STUCK + 1.0, T = t < hv ? 2.6 : 1.55, u = (((t - hv) / T) % 1 + 1) % 1, push = u < 0.6 ? sm(u / 0.6) : 1 - sm((u - 0.6) / 0.4), free = play, lift = u > 0.6 ? Math.sin(Math.PI * (u - 0.6) / 0.4) : 0, strain = st.stuck * (0.75 + 0.25 * Math.sin(t * 17)), rest = rise(t, 12.2, 13.4), down = rise(t, 24, 25);
      seatAt(sendo, 0.05 + 0.08 * st.stuck * push, 2.46 + 0.08 * st.stuck * push, 58);
      sendo.group.updateMatrix();
      // 棹（船の局所）: 先は沼の底、手もとは胸の前。漕ぐと、先が後ろへ下がる
      A.set(1.75, lerp(-1.55, -1.55 + 1.7 * lift * free, 1 - rest), lerp(3.9, 2.7, push * free + 0.35 * push * st.stuck));
      B.set(0.42 + 0.14 * st.stuck * push, DECK + lerp(1.22, lerp(1.0, 0.82, st.stuck), push * (free + st.stuck)), 2.72 + 0.12 * push + 0.1 * st.stuck * push);
      D.copy(B).sub(A).normalize();
      C.copy(B).addScaledVector(D, 1.7);
      N1.set(D.z, 0, -D.x).normalize(); N2.crossVectors(D, N1);
      for (let j = 0; j < 12; j++) { const v = j / 11, bend = 0.46 * st.stuck * push * Math.sin(Math.PI * Math.min(1, v * 1.5)); for (let i = 0; i < 6; i++) { const a = (i / 5) * TAU, r = 0.024; pole.put(pole.sheets[0], j, i, lerp(A.x, C.x, v) + N1.x * r * Math.cos(a) + N2.x * (r * Math.sin(a) + bend), lerp(A.y, C.y, v) + N1.y * r * Math.cos(a) + N2.y * (r * Math.sin(a) + bend), lerp(A.z, C.z, v) + N1.z * r * Math.cos(a) + N2.z * (r * Math.sin(a) + bend)); } }
      pole.done();
      const loc = (q) => sendo.group.worldToLocal(boat.localToWorld(q.clone())), g0 = loc(B), ax = loc(N1.copy(B).add(D)).sub(g0).normalize();
      act(sendo, { travel: 0, stride: 0 }, { stoop: lerp(0.12, lerp(0.5, 0.95, st.stuck), push) * (free * 0.7 + 0.3 + 0.55 * strain) * (1 - down), drop: 0.05 + 0.16 * st.stuck * push, feet: [[-0.24 - 0.1 * st.stuck, 0], [0.24, 0]], nod: 0.2 - 0.3 * fear + 0.5 * down, look: 0.5 * fear * Math.sin(t * 1.3), stance: down > 0.01 ? 'crouch' : undefined, depth: 0.9 * down,
        hands: { R: { p: g0.clone().addScaledVector(ax, -0.2), axis: ax, slide: [-0.35, 0.35], w: 1 - down }, L: { p: g0.clone().addScaledVector(ax, 0.24), axis: ax, slide: [-0.35, 0.35], w: 1 - down } } });
      pole.mesh.visible = true;
    }
    // 琴と太鼓は、右舷へ寄せる（お辻の方の通り道を空ける）
    koto.position.set(lerp(0.33, -0.66, st.tidy), 0.53, lerp(-0.35, -0.2, st.tidy)); koto.rotation.y = -0.12 * (1 - st.tidy);
    drum.position.set(lerp(0.5, -0.6, st.tidy), 0.52, lerp(-1.42, -1.35, st.tidy));
    // 腰元たち: 音曲と舞い → うろたえる → 左舷に並んで、品を投げる → 息をのむ → 嘆く
    const home = { sasa: [-0.42, 1.75, 62, 1], mai: [0.02, 0.98, 82, 0], uta: [-0.5, 0.42, 74, 1], koto: [-0.09, -0.42, 90, 1], roujo: [-0.36, -1.42, 88, 1] }, order = ['sasa', 'mai', 'uta', 'koto', 'roujo'];
    const her = ladyWalk(t);
    order.forEach((key, i) => {
      const f = crew[key], k = f.spec.h, [hx, hz, hy, hs] = home[key], [px, pz] = POSTS[key], o = ITEMS[i], u = clamp01((t - o.t) / TAKE), tp = throwPose(u), done = t > o.t + TAKE;
      const after = rise(t, o.t + TAKE + 0.1, o.t + TAKE + 1.0), stand = Math.max(1 - hs, rise(t, 12.2 + 0.12 * i, 13.1 + 0.12 * i)) * (key === 'sasa' ? 1 - after : 1), lean = key === 'mai' ? after * (1 - gz) : 0, kneel = rise(t, PLUNGE + 0.3 + 0.12 * i, PLUNGE + 1.3 + 0.12 * i) * (key === 'uta' || key === 'mai' ? 0 : 1), sit = Math.max(1 - stand, kneel);
      const x = lerp(hx, px, mv), z = lerp(hz, pz, mv), dance = key === 'mai' ? play : 0, turn = dance * 46 * Math.sin(t * 0.95), beat = t * 3.1;
      // 見る先: 渦 → お辻の方 → 水面（体を半ば向け、残りは首で）
      const aim = (q) => angDiff(90, Math.atan2(q[0] - px, q[1] - pz) / RAD), hole = hold(t, SLIDE, SLIDE + 0.6, SINK + 0.6, GAZE + 0.3), th = aim(HOLE) * hole * (1 - gz) + aim([her.x, her.z]) * gz * (1 - gr) + aim(IN) * gr;
      seatAt(f, x, z, lerp(hy + turn, 90, mv) + 0.55 * th);
      let hands;
      if (t < STUCK + 0.6) {
        if (key === 'koto') hands = { R: { p: [-0.2 + 0.1 * Math.sin(beat * 1.9), 0.42, 0.4 + 0.05 * Math.sin(beat * 2.7 + 1)], axis: [0.25, 0.1, 1], hold: 'pinch', w: play }, L: openHand(1, [0.16 + 0.08 * Math.sin(beat * 0.9 + 2), 0.44 + 0.02 * Math.abs(Math.sin(beat)), 0.41], [-0.2, -0.3, 1], DOWN, { w: play }) };
        else if (key === 'roujo') { const h = (q) => 0.3 * Math.max(0, Math.sin(beat * 1.02 + (q > 0 ? Math.PI : 0))); hands = { R: { p: [-0.14, 0.62 + h(-1), 0.42], axis: [0.1, -0.35 + h(-1), 1], w: play }, L: { p: [0.14, 0.62 + h(1), 0.42], axis: [-0.1, -0.35 + h(1), 1], w: play } }; }
        else if (key === 'mai') { const a = t * 1.9, w = 1 - jolt; hands = { R: { p: [-0.34 - 0.08 * Math.sin(a), 1.18 * k + 0.24 * Math.sin(a * 0.9), 0.24 + 0.12 * Math.cos(a)], axis: [0.2 + 0.5 * Math.cos(a * 0.9), 0.9, 0.3], w }, L: openHand(1, [0.37, 1.0 * k + 0.17 * Math.sin(a * 0.9 + 2.2), 0.2], [0.55, 0.8, 0.25], [-0.2, -0.2, 1], { w }) }; }
        else { const cl = 0.02 + 0.14 * Math.abs(Math.sin(beat * 1.02)); hands = both((q) => openHand(q, [q * cl, 0.66, 0.3], [-q * 0.1, 0.6, 0.8], [-q, 0, 0], { w: play })); } // 手拍子
      }
      if (jolt > 0.02 && t >= STUCK && key === 'mai') hands = reachOut(jolt, k);
      if (t > STUCK + 0.6 && t < o.t) hands = [chestHold, gasp, toMouth, chestHold, knees][i](fear, k);
      const item = items[i], thrown = t > o.t + TAKE * RELEASE;
      if (t > 12.6 && !thrown) { // 品を、胸に持って待つ → 額に押しいただく → 放る
        f.group.updateMatrixWorld(true);
        A.set(0, lerp(1.0, 1.42, tp.up) * k - 0.12 * tp.out, 0.3 + 0.24 * tp.out + 0.02 * tp.up);
        f.group.localToWorld(A); sea.worldToLocal(A);
        item.position.copy(A); item.quaternion.setFromEuler(new THREE.Euler(0, f.group.rotation.y + boat.rotation.y, 0));
        item.visible = true;
        act(f, { travel: mv < 1 ? mv * 1.4 : 1.4, stride: 0.6 * Math.sin(Math.PI * mv) }, { hands: f.grab(item, { R: 'right', L: 'left' }, rise(t, 12.7, 13.4)), nod: 0.5 * tp.up * 0.4 + 0.15, stoop: -0.08 * tp.up + 0.22 * tp.out, bow: 0.3 * tp.up });
        return;
      }
      if (t >= o.t && !done) hands = letGo(1 - sm((u - 0.72) / 0.28), k);
      // 投げ終えてからの、1 人ずつの反応: 祈る・身を乗り出して見る・手を握りしめる … 渦に呑まれると、息をのむ
      if (done && gr <= 0.02) {
        const w = rise(t, o.t + TAKE, o.t + TAKE + 0.6), w2 = rise(t, SINK + 0.4 + 0.1 * i, SINK + 0.9 + 0.1 * i);
        if (w2 > 0) hands = [gasp, toMouth, weep, (a, h) => pray(a, 1.13 * h, 0.25 * h), stopHer][i](w2, k);
        else hands = key === 'mai' ? { R: openHand(-1, [-0.14, 0.84 * k, 0.42], [0.1, -0.1, 1], DOWN, { w }), L: toMouth(w, k).L } : key === 'uta' || key === 'roujo' ? chestHold(w, k) : pray(w, 1.13 * k, 0.25 * k);
      }
      if (gr > 0.02) hands = key === 'uta' || key === 'mai' ? reachOut(gr * (1 - rise(t, 31, 32)), k) : pray(gr, 1.13 * k, 0.25 * k);
      act(f, { travel: mv < 1 && mv > 0 ? mv * 1.4 : 0, stride: 0.6 * Math.sin(Math.PI * mv) }, {
        stance: sit > 0.01 ? 'seiza' : undefined, depth: sit, look: 0.45 * th * RAD + 0.7 * fear * Math.sin(t * 1.5 + i * 1.9) + 0.1 * play * Math.sin(beat * 0.5 + i), nod: 0.18 * play * Math.sin(beat * 1.02) + 0.35 * fear + 0.55 * gr + 0.2 * hole, bow: 0.5 * jolt + 0.8 * gr * (sit > 0.5 ? 1 : 0),
        stoop: 0.34 * lean + 0.32 * jolt * (key === 'mai' ? 1.4 : 0.8) + 0.24 * gr * (sit > 0.5 ? 0 : 1) + 0.16 * hole + (key === 'mai' ? 0.08 * play * Math.sin(t * 1.9) : 0), drop: dance * (0.05 + 0.04 * Math.sin(t * 1.9)), feet: dance > 0.5 ? [[-0.1 + 0.07 * Math.sin(t * 1.9), 0], [0.12 + 0.07 * Math.cos(t * 1.9), 0.03 * Math.max(0, Math.sin(t * 1.9))]] : undefined, hands,
      });
      if (key === 'roujo') bachi.forEach((b, n) => { b.visible = t < 12; f.carry(b, n ? 'L' : 'R'); });
      if (key === 'mai' && t < DROP) { if (fan.parent !== f.R) f.R.add(fan); fan.position.set(0, 0.06, 0.02); fan.rotation.set(0, Math.PI / 2, 0); }
    });
    if (t >= DROP && fell) { // 取り落とした扇は、ひらりと床へ落ちて、そのまま残る
      if (fan.parent !== boat) boat.add(fan);
      const u = clamp01((t - DROP) / 0.75), rock = 0.5 * Math.sin(u * 9) * (1 - u);
      fan.position.set(lerp(fell.p.x, -0.14, u), lerp(fell.p.y, DECK + 0.02, u * u), lerp(fell.p.z, 0.98, u));
      fan.quaternion.copy(fell.q).slerp(Q.setFromEuler(E3.set(-Math.PI / 2 + rock, 0.6 * rock, 0.5)), sm(u * 1.3));
    }
    // お辻の方
    const L = st.lady, k = lady.figure.spec.h, lp = L.leap, { a: walk1, b: walk2, x, z, way } = her;
    lady.group.visible = !L.gone;
    if (lady.group.visible) {
      const edge = rise(t, 27.2, 27.9); // 船べりに上がる
      seatAt(lady, x + 0.2 * edge, z, lerpAng(lerpAng(lerpAng(18, 90, rise(t, 13, 14.5)), way, rise(t, RISE_UP + 0.1, RISE_UP + 0.9)), 92, rise(t, 25.7, 26.5)), 0.33 * edge);
      if (lp > 0) { // 静かに、弧を描いて水へ
        const [ax, ay] = [x + 0.2, DECK + 0.33];
        lady.group.position.set(lerp(ax, IN[0], lp), lerp(ay, -0.75, lp ** 1.5) + 0.75 * 4 * lp * (1 - lp) * 0.42, lerp(z, IN[1], lp));
        lady.group.rotation.set(0, 92 * RAD, 0); lady.group.rotateX(0.5 * lp * lp);
      }
      const sit = clamp01(L.sit), u = clamp01((t - LAST) / TAKE), tp = throwPose(u), has = t > 18.4 && t < LAST + TAKE * RELEASE;
      let hands = sit > 0.3 ? knees(sm((sit - 0.45) / 0.55), k) : chestHold(0.9 * (1 - sit / 0.3), k);
      if (has) {
        lady.group.updateMatrixWorld(true);
        A.set(0, lerp(1.0, 1.42, tp.up) * k - 0.12 * tp.out, 0.3 + 0.24 * tp.out + 0.02 * tp.up); lady.group.localToWorld(A); sea.worldToLocal(A);
        last.position.copy(A); last.quaternion.setFromEuler(new THREE.Euler(0, lady.group.rotation.y + boat.rotation.y, 0));
        hands = lady.figure.grab(last, { R: 'right', L: 'left' }, rise(t, 18.4, 18.8));
      } else if (t >= LAST && t < LAST + TAKE) hands = letGo(1 - sm((u - 0.72) / 0.28), k);
      if (L.pray > 0.01) hands = pray(L.pray, 1.13 * k, 0.25 * k);
      if (lp > 0) hands = both((q) => openHand(q, [q * 0.34, 1.12 * k, 0.24], [q * 0.75, 0.25, 0.6], [0, 0.75, 0.65], { w: lp ** 0.5, chest: true }));
      const moving = Math.max(Math.sin(Math.PI * walk1), Math.sin(Math.PI * walk2));
      lady.shine.show.value = L.show;
      lady.shine.glow.value = 0.14 + 0.22 * rise(t, 25.5, LEAP) + 0.2 * lp;
      lady.set({ t, wind: 0.6 + 2.2 * lp, floor: lp > 0 ? -2.0 : 0.012 - 0.32 * edge, travel: 1.2 * (walk1 + walk2 * 1.6), stride: 0.55 * moving, stance: sit > 0.01 ? 'seiza' : undefined, depth: sit, bow: 0.35 * jolt + 0.45 * L.pray, nod: 0.15 + 0.35 * tp.up + 0.4 * L.pray * (1 - lp) - 0.1 * lp, look: 0.35 * hold(t, STUCK + 1, STUCK + 2, 12, 13) * Math.sin(t * 1.1), stoop: 0.2 * tp.out, hands });
    }
  }

  return {
    group: g,
    look: (name) => (name === 'lady' ? lady.figure.mesh.localToWorld(V(0, 1.4, 0)) : name === 'hand' ? sendo.R.getWorldPosition(V(0, 0, 0)) : name === 'koto' ? crew.koto.R.getWorldPosition(V(0, 0, 0)) : null),
    update(st, c) {
      const t = c.t;
      c.put(root, 0, 0, 0, 0);
      env.set(st, c);
      sea.visible = !st.far;
      land.visible = bloom.mesh.visible = mound.visible = meadow.mesh.visible = pit.group.visible = sapling.visible = st.far;
      if (!st.far) {
        const b = st.boat;
        boat.position.copy(P(b.x, b.y, 0.0 + 0.02 * Math.sin(t * 1.3)));
        boat.rotation.set(st.rock * 0.55 * Math.sin(t * 2.1 + 1), -b.yaw * RAD, st.rock * Math.sin(t * 2.7)); // root の中では、前 = +z・右 = −x
        boat.updateMatrixWorld(true);
        lake.mesh.position.set(0, 0, 0);
        lake.set({ boat, reflect: 1, a: 1 });
        under.set({ path: underPath(t), k: st.under.k, eye: st.under.eye });
        whirl.set({ k: st.whirl });
        const [hx, hy] = offBoat(20, ...HOLE);
        whirl.mesh.position.copy(P(hx, hy, 0.15));
        if (!fell) { const t0 = DROP - 1e-3; aboard(state(t0), { ...c, t: t0 }); boat.updateMatrixWorld(true); fell = { p: V(0, 0, 0), q: new THREE.Quaternion() }; new THREE.Matrix4().copy(boat.matrixWorld).invert().multiply(fan.matrixWorld).decompose(fell.p, fell.q, A); }
        aboard(st, c);
        // 投げた品: 弧を描いて落ち、浮いて漂う
        ITEMS.forEach((o, i) => {
          const m = items[i], t0 = o.t + TAKE * RELEASE, u = (t - t0) / FLY;
          if (t <= 12.6) { m.visible = false; return; }
          if (u < 0) return;
          const [px, pz] = POSTS[o.by], fx = lerp(px + 0.55, o.to[0], clamp01(u)), fz = lerp(pz, o.to[1], clamp01(u)), [sx, sy] = offBoat(Math.min(t, 27), fx, fz), drift = Math.max(0, t - t0 - FLY);
          m.position.copy(P(sx + 0.05 * drift + 0.05 * Math.sin(t * 0.8 + i), sy + 0.06 * Math.sin(t * 0.6 + i * 2), u < 1 ? lerp(1.2, 0.17, u) + 1.15 * 4 * u * (1 - u) * 0.62 : 0.17 + 0.028 * Math.sin(t * 2.3 + i * 1.7)));
          m.rotation.set(u < 1 ? 7 * u : 0.12 * Math.sin(t * 1.9 + i), i + 0.25 * drift, u < 1 ? 3 * u : 0.14 * Math.cos(t * 1.6 + i));
        });
        // お辻の方の品
        const t0 = LAST + TAKE * RELEASE, u = (t - t0) / FLY;
        last.visible = t > 18.4 && t < SINK + 0.95;
        if (u >= 0) {
          const q = lastAt(t), a = lastAt(t + 0.05), [fx, fz] = u < 1 ? [lerp(UNDER[0] + 0.54, lastPath[0][0], u), lerp(UNDER[1], lastPath[0][1], u)] : [q.x, q.z], [sx, sy] = offBoat(20, fx, fz);
          last.position.copy(P(sx, sy, u < 1 ? lerp(1.25, 0.18, u) + 1.15 * 4 * u * (1 - u) * 0.62 : 0.19 + 0.02 * Math.sin(t * 9) - 0.5 * q.sink));
          last.rotation.set(u < 1 ? 6 * u : 0.1 * Math.sin(t * 13), u < 1 ? 2 * u : Math.atan2(a.x - q.x, a.z - q.z) + boat.rotation.y + 7 * q.sink, u < 1 ? 0 : 0.18 * Math.sin(t * 11));
          last.scale.setScalar(1 - 0.75 * q.sink);
        } else last.scale.setScalar(1);
        lastGlow.material.opacity = 0.75 * hold(t, SLIDE - 0.4, SLIDE + 0.2, SINK + 0.3, SINK + 0.9);
        // 沈む光の帯
        const s = st.band, on = s > 0 && s < 1;
        bandGeo.mesh.visible = deep.visible = on;
        if (on) {
          bandGeo.mesh.material.opacity = 0.42 * Math.sin(Math.PI * s) ** 0.6 * (1 - 0.4 * s);
          for (let j = 0; j < 60; j++) { const v = j / 59, a = v * 7.5 + t * 1.5 + s * 5, r = (0.16 + 1.9 * v) * (1 - 0.72 * s), w = (0.05 + 0.13 * Math.sin(Math.PI * v)) * (1 - 0.5 * s); for (let i = 0; i < 3; i++) { const rr = r + (i - 1) * w; bandGeo.put(bandGeo.sheets[0], j, i, -(ix + Math.cos(a) * rr), 0.15, iy + Math.sin(a) * rr); } }
          bandGeo.done();
          deep.position.copy(P(ix, iy, 0.15)); deep.material.opacity = 0.42 * Math.sin(Math.PI * s) ** 0.7; deep.scale.setScalar(1.15 - 0.6 * s);
        }
        // 夕日の照り返し（逆光の人の顔が、つぶれないように）・沈む光
        if (t > PLUNGE - 0.6) c.lamp(lerp(ix + 1.5, ix, rise(t, PLUNGE, PLUNGE + 0.6)), iy, 1.0, 16 + 16 * Math.sin(Math.PI * clamp01(s)), { color: 0xffc0c0, reach: 13 });
        else if (t > STUCK) c.lamp(8.5, 0.4, 5.2, 95 * rise(t, STUCK + 0.6, 11), { color: 0xffb488, reach: 24 }); // 高く、遠くから（水面に、丸い明かりを落とさない）
        env.lamp(root.localToWorld(P(ix, iy, 0.6)), 0xffb0c0, 0.9 * Math.sin(Math.PI * clamp01(s)));
      } else {
        lake.mesh.position.copy(P(62, -62)); // 沼の水面は、岸の側へ寄せる
        lake.set({ a: 1 });
        const w = st.lord, pg = groundPatch(c, ground, [PORT[0] - 30, PORT[1] - 28, PORT[0] + 30, PORT[1] + 14], 1);
        ground = pg;
        if (laid !== pg) { laid = pg; bloom.place((b) => pg.z(-b.p.x, b.p.z)); }
        meadow.lay(pg); meadow.set(34 * rise(t, 37.6, 43.0));
        // 最初の一株: 城主が胸に抱いて来る → かがんで、穴へ下ろす → 土を寄せる → 立って、沼へ手を合わせる
        place(lord, w.s, c);
        lord.group.updateMatrixWorld(true);
        const gz = pg.z(...PORT), up = rise(t, 37.5, 39.6), hug = 1 - w.low;
        A.set(0, 1.0 - 0.14 * rise(t, PLACE[0] - 0.5, PLACE[0]), 0.33 + 0.02 * Math.sin(w.s.travel * 5)); root.worldToLocal(lord.group.localToWorld(A));
        sapling.position.lerpVectors(P(PORT[0], PORT[1], gz + 0.07), A, hug); sapling.position.y += 0.1 * Math.sin(Math.PI * w.low) * hug;
        sapling.rotation.set(0.05 * Math.sin(w.s.travel * 4.2) * hug, lord.group.rotation.y - root.rotation.y, 0);
        sapling.updateMatrixWorld(true);
        bloom.set(t, { i: 0, p: C.copy(sapling.position).setY(sapling.position.y + lerp(0.07, -0.07, up)) });
        pit.group.position.copy(P(PORT[0], PORT[1], gz)); pit.set(1 - 0.98 * w.pat * rise(t, PAT[0], PAT[1]));
        mound.position.copy(P(PORT[0], PORT[1], gz - 0.01)); mound.scale.setScalar(Math.max(0.01, rise(t, PAT[0] - 0.2, PAT[1]))); mound.scale.y *= 0.4;
        const hand = (s) => { // 苗の玉を両わきから支える手 → 土を寄せて、なでる手
          const q = w.pat, a1 = lord.group.worldToLocal(sapling.localToWorld(V(s * 0.112, lerp(-0.045, 0.035, w.low), -0.03 * w.low))), b1 = lord.group.worldToLocal(root.localToWorld(P(PORT[0] - 0.13, PORT[1] + 0.06, gz + 0.17))).add(V(s * (0.17 + 0.03 * Math.sin(t * 7)), 0.02 * Math.sin(t * 7 + s), 0));
          return openHand(s, a1.lerp(b1, q), [-s * 0.3, -0.15 * q, 1], q < 0.5 ? [-s * lerp(0.6, 1, q * 2), lerp(0.8, 0, q * 2), 0] : [-s * lerp(1, 0.25, q * 2 - 1), lerp(0, -1, q * 2 - 1), 0], { w: w.plant });
        };
        act(lord, w.s, { stance: w.kneel > 0.01 ? 'crouch' : undefined, depth: w.kneel, stoop: 0.44 * w.kneel, nod: 0.06 * w.kneel + 0.12 * hug + 0.35 * w.pray, bow: 0.5 * w.pray, hands: w.pray > 0.01 ? pray(w.pray) : w.plant > 0.01 ? both(hand) : undefined });
        serve.forEach((f, i) => {
          const q = st.serve[i];
          place(f, q.s, c);
          if (i) act(f, q.s, { stance: q.sit > 0.01 ? 'crouch' : undefined, depth: 0.9 * q.sit, nod: 0.45 * q.sit, bow: 0.4 * q.sit + 0.3 * w.pray, hands: q.sit > 0.3 ? both((s) => openHand(s, [s * 0.14, 0.52, 0.34], [-s * 0.25, -0.3, 1], DOWN, { w: q.sit })) : undefined });
          else act(f, q.s, { nod: 0.3 + 0.2 * w.pray, bow: 0.12 + 0.3 * w.pray, look: 0.1 * Math.sin(t * 0.8), hands: f.grab(hoe, { R: { ...hoe.userData.grips[0], slide: [-0.2, 0.3] }, L: { ...hoe.userData.grips[1], slide: [-0.3, 0.2] } }) }); // 鍬を立てて、控える
        });
      }
    },
  };
}

export default {
  act: 'tsutsuji',
  info: { dur: DUR, season: 'haru', stage: [810, -645, 0], reach: 3.4, stands: true, afloat: [7, 13], clear: [], zones: [[912, -777, 60], [660, -610, 70]] },
  state, cam, hero, build,
};
