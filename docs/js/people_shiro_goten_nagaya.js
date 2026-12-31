// 二の丸の長屋の前（昼）: 草鞋を編む中間と、井戸端で洗い物をする中間。three.js に頼らない。馬屋の前の馬と、馬場の引き馬は、いまある御厩の動き（people_bugei_umaya.js・people_bugei_baba.js）を使う。
//
// もとにした記録: 秋元図の「長屋」と井戸の印。だれが・何をしていたかは演出。
import { Mochi, Nin, SHAGAMU, smooth, unit } from './people_shiro_goten_kata.js';
import { jimen } from './people_shiro_goten_ma.js';
import { toru } from './people_shiro_goten_michi.js';

const LEN = 72,
  CHUGEN = { hem: 0.36, suneiro: 0x2a3140, momo: null, sleeve: 0.1, sodeguchi: 0.14, obi: 0x6a5a3a, hakimono: 'waraji' };
export const LOOK = {
  ami: { seed: 0, gray: 0.7, cloth: 0x2b2f3c, happi: 0xd9cfae, ...CHUGEN, h: 0.95, momo: 0x2a3140 },
  arai: { seed: 3, cloth: 0x1f3440, happi: 0xe2dac6, ...CHUGEN, sodeguchi: 0.2, h: 1.0 },
};
export const ORDER = Object.keys(LOOK);
const memo = new WeakMap();
export const cast = (g) => memo.get(g.sao) ?? memo.set(g.sao, make(g)).get(g.sao);
const jimenNo = (x, z) => (jimen.at ? jimen.at(x, z) : 0),
  st = (p, f, n, hold = 'hira') => ({ stage: true, p, f, n, hold }),
  up = ([x, h, z]) => [x, jimenNo(x, z) + h, z];
function make(g) {
  const who = {}, things = [], put = (kind, p, z, opt, y) => { const m = new Mochi(kind, p && { on: () => ({ p: up(p), y: [0, 1, 0], z }) }, opt, y); things.push(m); return m; };
  // ================================================================ 草鞋を編む: 筵に足を投げ出し、親指に縄を掛けて編む
  const NAGE = { hip: [0, 0.115, -0.02], pelvis: 0.02, feet: { R: { a: [-0.11, 0.082, 0.72], yaw: -0.12, pitch: 1.25, knee: [-0.25, 1, 0.25] }, L: { a: [0.11, 0.082, 0.72], yaw: 0.12, pitch: 1.25, knee: [0.25, 1, 0.25] } } },
    a = (who.ami = new Nin({ x: 2.0, z: 0.62, a: 0, shisei: NAGE, h: LOOK.ami.h, yuka: (x, z) => jimenNo(x, z) + (Math.abs(x - 2) < 0.5 && Math.abs(z - 1) < 0.9 ? 0.012 : 0), karada: { lean: 0.34, curl: 0.2 }, kao: [0, 0.42, 0] })),
    AMI = 46; // 編み上がるまで
  put('mushiro', [2.0, 0, 1.0], [1, 0, 0], { w: 1.75, l: 1.0 }, a);
  put('waraTaba', [2.95, 0, 0.75], [0, 0, 1], { n: 3 }, a);
  put('warajiTaba', [1.24, 0, 0.72], [0.3, 0, 1], { n: 6 }, a);
  const mune = (y, p, dY, dZ) => (t) => { const { where: w } = y.muneAt(t); return { p: Nin.stage(w, p), y: Nin.dirStage(w, dY), z: Nin.dirStage(w, dZ) }; };
  const KAKATO = [0, 0.235, 0.3], MUKI = unit([0, -0.12, 0.99]), waraji = put('warajiAmi', null, null, {}, a);
  waraji.keys[0].at = { on: mune(a, KAKATO, [0, 1, 0.12], MUKI) };
  const susumi = (t) => Math.min(1, Math.max(0, (t - 1) / AMI));
  waraji.shape = susumi;
  /** 編む手: 藁を、右と左から、代わる代わる縄にくぐらせ、指で手前へ詰める。 */
  const amu = (k) => (t) => { const z0 = 0.255 - 0.25 * susumi(t), p = KAKATO.map((v, i) => v + z0 * MUKI[i]), b = t * 2.6, f = Math.sin(b + (k > 0 ? 0 : 3.14)), tsume = Math.max(0, Math.sin(b * 0.5) - 0.8) * 5; return { p: [k * (0.055 + 0.045 * f), p[1] + 0.022 + 0.02 * Math.max(0, f), p[2] - 0.02 - 0.03 * tsume], f: [-k * 0.55, -0.55, 0.6], n: [-k * 0.35, -0.5, -0.75], hold: 'tsumami', free: true, pole: [k * 0.95, -0.1, -0.25] }; };
  a.keys.R[0].v = amu(-1);
  a.keys.L[0].v = amu(1);
  for (let q = Math.PI / 2 / 1.3; q < AMI; q += (2 * Math.PI) / 1.3) (a.oto.suru ||= []).push(q); // 音: 編んだ藁を、指で手前へ詰める（amu の tsume の山）
  // 井戸端の相棒を、ときどき見て、ひと言
  a.look(18, 0.7, [Math.max(-1.05, Math.min(1.05, Math.atan2(g.tarai[0] - 2, g.tarai[1] - 0.6))), 0.06, 0]);
  a.say(18.8, 20.6, { big: 0.5 });
  a.look(22.4, 0.7, [0, 0.42, 0]);
  // 編み上がり: 縄を引き締め、足の指から外し、ためつすがめつ見て、重ねる
  let t = AMI + 1.4;
  a.hand('RL', t, 0.6, { p: [-0.05, 0.3, 0.33], f: [0.3, -0.3, 0.9], n: [0.7, -0.3, -0.5], hold: 'kobushi', free: true, pole: [-0.95, 0, -0.25] });
  a.trunk(t + 0.6, 0.5, { lean: 0.1, curl: 0.12 }); // ぐいと引く
  a.trunk(t + 1.3, 0.5, { lean: 0.34, curl: 0.18 });
  const RYO = (u) => { const q = a.core(u), p = Nin.stage(q.where, q.R.p), r = Nin.stage(q.where, q.L.p); return { p: p.map((v, i) => (v + r[i]) / 2), y: Nin.dirStage(q.where, [0, 0.55, -0.84]), z: Nin.dirStage(q.where, [0, 0.84, 0.55]) }; };
  waraji.put(t + 1.8, { on: RYO }, 0.5);
  a.hand('RL', t + 1.8, 0.8, { p: [-0.06, 0.98, 0.34], f: [0.4, 0.4, 0.8], n: [0.5, 0.2, -0.8], hold: 'tsumami', pole: [-0.9, -0.7, 0] });
  a.trunk(t + 1.8, 0.8, { lean: 0.04, curl: 0.09 });
  a.look(t + 2.2, 0.6, [0, 0.3, 0.1]);
  a.look(t + 3.6, 0.6, [0, 0.3, -0.12]);
  a.look(t + 4.8, 0.3, [0, 0.45, 0]);
  const KASA = [1.24, 0.09, 0.72];
  a.look(t + 5.3, 0.5, [-0.8, 0.5, 0]);
  a.trunk(t + 5.3, 0.7, { lean: 0.26, curl: 0.1, twist: -0.5 });
  a.hand('R', t + 5.3, 0.8, () => st(up([KASA[0] + 0.12, KASA[1] + 0.05, KASA[2] + 0.02]), [-0.8, -0.5, 0.2], [0, -1, 0]));
  a.hand('L', t + 5.3, 0.8, { p: [0.15, 0.2, 0.22], f: [-0.4, -0.2, 0.9], n: [0, -1, 0], hold: 'hira', free: true, pole: [1, 0.1, -0.3] });
  waraji.put(t + 5.4, { on: () => ({ p: up(KASA), y: [0, 1, 0], z: [0.3, 0, 1] }) }, 0.7);
  waraji.put(t + 8.6, null);
  // 藁を取り、縄を足の指に掛けて、また編み始める
  t += 6.6;
  a.look(t, 0.5, [0.8, 0.5, 0]);
  a.trunk(t, 0.7, { lean: 0.4, curl: 0.12, twist: 0.5 });
  a.hand('R', t, 0.6, { p: [-0.13, 0.22, 0.24], f: [0.4, -0.2, 0.9], n: [0, -1, 0], hold: 'hira', free: true, pole: [-1, 0.1, -0.3] });
  a.hand('L', t, 0.7, () => st(up([2.72, 0.16, 0.74]), [0.8, -0.5, 0.2], [0, -1, 0], 'kobushi'));
  const tsuki = put('warajiAmi', null, null, {}, a);
  tsuki.shape = () => 0;
  tsuki.put(t + 0.8, { on: (u) => { const q = a.core(u), p = Nin.stage(q.where, q.L.p); return { p, y: [0, 1, 0], z: Nin.dirStage(q.where, [0.2, -0.3, 0.93]) }; } });
  a.trunk(t + 1.0, 0.8, { lean: 0.72, curl: 0.26, twist: 0 });
  a.look(t + 1.0, 0.6, [0, 0.6, 0]);
  a.hand('RL', t + 1.0, 0.8, { p: [-0.06, 0.24, 0.66], f: [0.25, -0.3, 0.9], n: [0.6, -0.6, -0.3], hold: 'tsumami', free: true, pole: [-0.95, 0.1, -0.2] });
  tsuki.put(t + 1.7, { on: mune(a, KAKATO, [0, 1, 0.12], MUKI) }, 0.4);
  a.trunk(t + 3.4, 0.8, { lean: 0.34, curl: 0.2 });
  a.look(t + 3.4, 0.6, [0, 0.42, 0]);
  a.hand('R', t + 3.4, 0.7, () => amu(-1)(0.001));
  a.hand('L', t + 3.4, 0.7, () => amu(1)(0.001));
  waraji.put(LEN - 0.3, { on: mune(a, KAKATO, [0, 1, 0.12], MUKI) });
  tsuki.put(LEN - 0.02, null);
  a.hand('R', LEN - 0.6, 0.5, (u) => amu(-1)(u - LEN));
  a.hand('L', LEN - 0.6, 0.5, (u) => amu(1)(u - LEN));
  const shape = waraji.shape;
  waraji.shape = (u) => (u > LEN - 0.4 ? 0 : shape(u));
  // ================================================================ 洗い物: 乾いた布を取り込み → たらいで洗って → 絞って → 干す
  const S = g.sao, T = [g.tarai[0], 0, g.tarai[1]], HO = [S[0], S[1]], B0 = [T[0], T[2] + 0.6];
  const b = (who.arai = new Nin({ x: HO[0], z: HO[1] + 0.52, a: Math.PI, shisei: 'sugu', h: 1, yuka: jimenNo, haku: true, karada: { lean: 0.04, curl: 0.04 }, kao: [0, -0.12, 0] }));
  put('hoshizao', [HO[0], 0, HO[1]], [0, 0, 1], {}, b);
  const tarai = put('tarai', T, [0, 0, 1], {}, b);
  put('zaru', [T[0] + 0.58, 0, T[2] + 0.44], [0, 0, 1], { goods: 'nashi' }, b);
  const nuno = put('nunoAra', [HO[0] - 0.05, 1.63, HO[1]], [0, 0, 1], { iro: 0xa9b7c0 }, b), arau = put('nunoAra', [T[0], 0.17, T[2]], [0, 0, 1], { iro: 0xa9b7c0 }, b);
  things.push(new Mochi('nunoAra', { on: () => ({ p: up([HO[0] + 0.86, 1.63, HO[1]]), y: [0, 1, 0], z: [0, 0, 1] }) }, { iro: 0xc9bfa8 }, b));
  things.at(-1).shape = () => ({ hiro: 1 });
  // 取り込む
  const SAO = (k) => (u) => { const w = b.whereAt(u); void w; return st(up([HO[0] - 0.05 - k * 0.26, 1.62, HO[1] + 0.04]), [0, 0.6, -0.8], [0, -0.6, -0.6], 'tsumami'); };
  b.hand('R', 0.4, 0.7, SAO(-1));
  b.hand('L', 0.4, 0.7, SAO(1));
  const RY = (dy = 0) => (u) => { const q = b.core(u), p = Nin.stage(q.where, q.R.p), r = Nin.stage(q.where, q.L.p); return { p: p.map((v, i) => (v + r[i]) / 2 + (i === 1 ? dy : 0)), y: [0, 1, 0], z: Nin.dirStage(q.where, [0, 0, 1]) }; };
  nuno.put(1.3, { on: RY() });
  b.hand('RL', 1.4, 0.8, { p: [-0.26, 1.16, 0.36], f: [0.2, 0.2, 0.95], n: [0.4, -0.8, 0], hold: 'tsumami', pole: [-0.9, -0.6, 0] });
  b.look(1.6, 0.6, [0, 0.25, 0]);
  // 二つに畳んで、ざるへ
  b.hand('RL', 2.8, 0.7, { p: [-0.07, 1.06, 0.33], f: [0.4, 0, 0.9], n: [0.5, 0.8, 0], hold: 'hira', pole: [-0.85, -0.7, 0] });
  const hiroi = (u) => (u < 2.8 ? 1 : u < 4.4 ? 1 - 0.95 * smooth((u - 2.8) / 1.0) : u > 60 ? smooth((u - 60.4) / 0.9) : 0);
  nuno.shape = (u) => ({ hiro: u < 10 ? hiroi(u) : 0 });
  b.trunk(4.0, 0.5, b.todoku({ lean: 0.06, curl: 0.05 }));
  let s = b.turn(3.9, Math.atan2(B0[0] - b.x, B0[1] - b.z), 0.8);
  s = toru(b, s, [B0], { v: 1.0, step: 0.46, end: Math.PI });
  const Z = [T[0] + 0.58, 0.1, T[2] + 0.44];
  b.pose(s, 0.8, SHAGAMU);
  b.trunk(s, 0.8, { lean: 0.72, curl: 0.16, twist: -0.7 });
  b.look(s, 0.6, [-0.5, 0.6, 0]);
  b.hand('R', s + 0.2, 0.8, () => st(up([Z[0] + 0.05, 0.16, Z[2] + 0.04]), [0.6, -0.7, -0.3], [0, -1, 0]));
  b.hand('L', s + 0.2, 0.8, () => st(up([Z[0] - 0.1, 0.18, Z[2] + 0.02]), [0.6, -0.7, -0.3], [0, -1, 0]));
  nuno.put(s + 1.0, null);
  // もみ洗い
  s += 1.4;
  const ARAI = s, momi = (k) => (u) => st(up([T[0] - k * (0.075 + 0.03 * Math.sin((u - ARAI) * 7.2 + (k > 0 ? 0 : 3.14))), 0.2 + 0.025 * Math.sin((u - ARAI) * 7.2 + (k > 0 ? 1.5 : 4.6)), T[2] + 0.02 + 0.05 * Math.sin((u - ARAI) * 7.2 + (k > 0 ? 0 : 3.14))]), [k * 0.35, -0.75, -0.6], [k * -0.8, -0.2, 0], 'kobushi');
  b.trunk(s, 0.8, (u) => ({ lean: 0.98 + 0.05 * Math.sin((u - ARAI) * 7.2), curl: 0.22 }));
  b.look(s, 0.6, [0, 0.6, 0]);
  b.hand('R', s + 0.35, 0.7, momi(-1));
  b.hand('L', s + 0.35, 0.7, momi(1));
  tarai.shape = (u) => ({ nami: Math.sin(u * 7.2) * smooth((u - ARAI) / 1) * smooth((44 - u) / 2) });
  // 相棒の声に、顔を上げて笑う
  b.look(19.6, 0.6, [T[0] < 2 ? -0.75 : 0.75, -0.05, 0]);
  b.trunk(19.6, 0.7, { lean: 0.5, curl: 0.12 });
  b.hand('RL', 19.4, 0.7, { p: [-0.15, 0.43, 0.27], f: [0.35, -0.35, 0.85], n: [0, -0.9, -0.4], hold: 'hira', free: true, pole: [-1, 0, -0.3] }); // 濡れた手を、膝に置く
  b.hand('R', 25.2, 0.7, momi(-1));
  b.hand('L', 25.2, 0.7, momi(1));
  b.laugh(21, 23, 0.7);
  b.say(23.2, 24.8, { big: 0.5 });
  b.trunk(25, 0.8, (u) => ({ lean: 0.98 + 0.05 * Math.sin((u - ARAI) * 7.2), curl: 0.22 }));
  b.look(25, 0.6, [0, 0.6, 0]);
  // すすいで、持ち上げ、ねじって絞る
  s = 41;
  for (const u of [s, s + 1.4]) for (const [sd, k] of [['R', -1], ['L', 1]]) (b.hand(sd, u, 0.6, () => st(up([T[0] - k * 0.12, 0.42, T[2] + 0.06]), [k * 0.3, -0.5, -0.8], [-k * 0.8, 0, 0], 'kobushi')), b.hand(sd, u + 0.7, 0.55, () => st(up([T[0] - k * 0.1, 0.2, T[2] + 0.02]), [k * 0.3, -0.75, -0.6], [-k * 0.8, 0, 0], 'kobushi')));
  s += 3.0;
  arau.put(s, { on: RY(0.0) }, 0.15);
  arau.shape = (u) => ({ hiro: u > 10 ? hiroi(u) : 0 });
  b.trunk(s, 0.8, { lean: 0.42, curl: 0.12 });
  const shibo = s + 0.8;
  for (const [sd, k] of [['R', -1], ['L', 1]]) b.hand(sd, s, 0.8, (u) => { const w = smooth((((u - shibo) / 1.7) % 1) / 0.7), on = u > shibo ? 1 : 0; return { p: [k * 0.085, 0.92 + 0.012 * k * Math.sin(on * w * 3.1), 0.4], f: [-k * 0.35, 0.1 + on * k * 0.7 * (w - 0.5), 0.9], n: [0, k * 0.4 * on * w - 0.2, -1], hold: 'kobushi', pole: [k * 0.9, -0.6, 0] }; });
  // 立って、竿へ行き、広げて、ぱんとはたいて、干す
  s = shibo + 5.2;
  b.pose(s, 1.0, 'sugu');
  b.trunk(s, 1.0, { lean: 0.08, curl: 0.05 });
  b.look(s, 0.7, [0, 0.1, 0]);
  s = b.turn(s + 1.0, Math.atan2(HO[0] - b.x, HO[1] + 0.52 - b.z), 0.8);
  b.trunk(s, 0.4, b.todoku({ lean: 0.06, curl: 0.05 }));
  s = toru(b, s, [[HO[0], HO[1] + 0.52]], { v: 1.0, step: 0.46, end: Math.PI });
  s = Math.max(s, 60);
  b.hand('RL', s, 0.9, { p: [-0.26, 1.2, 0.36], f: [0.2, 0.2, 0.95], n: [0.4, -0.8, 0], hold: 'tsumami', pole: [-0.9, -0.6, 0] });
  for (const u of [s + 1.5, s + 2.3]) (b.hand('RL', u, 0.22, { p: [-0.26, 1.38, 0.3], f: [0.2, 0.6, 0.8], n: [0.4, -0.8, 0], hold: 'tsumami', pole: [-0.9, -0.6, 0] }), b.hand('RL', u + 0.24, 0.14, { p: [-0.27, 1.06, 0.42], f: [0.2, -0.3, 0.95], n: [0.4, -0.8, 0], hold: 'tsumami', pole: [-0.9, -0.6, 0] }));
  (b.oto.pata ||= []).push(s + 1.5 + 0.38, s + 2.3 + 0.38); // 音: 振り下ろしきった所
  b.look(s + 2.8, 0.6, [0, -0.12, 0]);
  b.hand('R', s + 2.9, 0.8, SAO(-1));
  b.hand('L', s + 2.9, 0.8, SAO(1));
  arau.put(s + 3.75, { on: () => ({ p: up([HO[0] - 0.05, 1.63, HO[1]]), y: [0, 1, 0], z: [0, 0, 1] }) }, 0.12);
  b.te('RL', s + 4.6, 0.7, 'waki');
  b.trunk(s + 4.6, 0.7, { lean: 0.04, curl: 0.04 });
  b.trunk(s + 6, 0.8, { lean: -0.08, curl: -0.02 }); // 腰を伸ばす
  b.trunk(LEN - 1.2, 0.8, { lean: 0.04, curl: 0.04 });
  arau.put(LEN - 0.02, { on: () => ({ p: up([T[0], 0.17, T[2]]), y: [0, 1, 0], z: [0, 0, 1] }) });
  for (const y of Object.values(who)) for (const m of Object.values(y.keys)) m.sort((p, q) => p.t0 - q.t0);
  for (const m of things) m.keys.sort((p, q) => p.t - q.t);

  return { who, things, len: LEN, marks: { s } };
}
/** 夕立のとき（people_shiro_goten_ame.js）: 2 人とも、長屋の軒の下に立つ。 */
export const ame = { tomeru: true, yado: () => ({ ami: { to: [3.45, 0.42], a: 0.1 }, arai: { to: [6.7, 0.42], a: -0.15 } }) };
