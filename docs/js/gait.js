// 道上を進んだ長さを一歩の位相に変換。手足を動かしても基準の形は書き換えない。
import * as THREE from 'three';
import { rainLift } from './figure_rain.js';
import { incline } from './figure_town.js';
import { HANG, bindArms, solveArm } from './people_arms.js';
import { hoofPoint, saddleUp, steedOrigin, steedPoint, umaPoint } from './people_uma.js';

const tau = Math.PI * 2;
const clamp = (x) => Math.max(0, Math.min(1, x));

// 接地中は歩いたぶんだけ足を後ろへ送り、遊脚期は膝を折り、つま先を持ち上げて戻す。
export function step(phase, cycle, contact, height) {
  const p = phase - Math.floor(phase);
  if (p < contact) return { forward: cycle * (contact * 0.5 - p), up: 0 };
  const t = (p - contact) / (1 - contact);
  return { forward: cycle * contact * (t * t * (3 - 2 * t) - 0.5), up: height * Math.sin(Math.PI * t) ** 2 };
}

// 座る・しゃがむ姿。立った形の高さ（身長比）を、足もとから膝・腰・胴へ続く 1 本の線に沿って置き直す。
// 角度は「真下」から前へ測る。脛・腿・胴の向きを滑らかにつなぎ、足は地面に、腰は座面の高さに置く。
const KNEE = 0.45,
  HIP = 0.77,
  TOP = 0.9,
  STEP = 0.01;
const SHAPES = {
  sit: { lean: 0.06, shin: 0.07 }, // 腿の向きは座面の高さから決める
  crouch: { lean: 0.6, shin: -0.42, thigh: 1.95 },
  seiza: { lean: 0.02, shin: -1.5, thigh: 1.42 }, // 正座: 脛を後ろへ寝かせ、腿をその上へ折り返す（伝説の景の、座って拝む人・上人）
};
const stances = new Map();
const ease = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};

function chain(lean, shin, thigh, sole = 1) {
  const angle = (h) =>
    h < 0.13
      ? shin * (1 - sole * (1 - ease((h - 0.05) / 0.08))) // 足の裏は傾けない（正座は sole = 0: 足の甲を寝かせる）
      : h < HIP - 0.07
        ? shin + (thigh - shin) * ease((h - KNEE + 0.06) / 0.12)
        : thigh + (-lean - thigh) * ease((h - HIP + 0.07) / 0.14);
  const n = Math.round(TOP / STEP);
  const a = new Float32Array(n + 1),
    y = new Float32Array(n + 1),
    z = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) {
    a[i] = angle(i * STEP);
    if (!i) continue;
    const mid = angle((i - 0.5) * STEP);
    y[i] = y[i - 1] + Math.cos(mid) * STEP;
    z[i] = z[i - 1] - Math.sin(mid) * STEP;
  }
  return { a, y, z, n, lean };
}

// depth は、立った姿（0）から、座る・しゃがむ姿（1）までの途中。
export function stanceOf(kind, k = 1, seat = 0.4, depth = 1) {
  if (kind === 'seiza') return seizaOf(k, depth);
  const d = Math.round(clamp(depth) * 60) / 60;
  const key = kind + '/' + k + '/' + seat + '/' + d;
  let s = stances.get(key);
  if (!s && d < 1) {
    const full = SHAPES[kind], thigh = full.thigh ?? stanceOf(kind, k, seat).thigh;
    s = chain(full.lean * d, full.shin * d, thigh * d);
    const hip = Math.round(HIP / STEP);
    s.shift = kind === 'crouch' ? 0 : -s.z[hip] * d;
    s.floor = -1;
    stances.set(key, s);
  }
  if (!s) {
    const { lean, shin } = SHAPES[kind];
    let { thigh } = SHAPES[kind];
    const hip = Math.round(HIP / STEP);
    if (thigh == null) {
      // 腰の高さが「座面 + 腿の厚みの半分」になる腿の向きを探す。座面が高ければ脚は伸びる。
      let lo = 0.15,
        hi = 2.2;
      for (let i = 0; i < 18; i++) {
        thigh = (lo + hi) / 2;
        if (chain(lean, shin, thigh).y[hip] > seat / k + 0.105) lo = thigh;
        else hi = thigh;
      }
    }
    s = chain(lean, shin, thigh);
    s.thigh = thigh;
    // 座る人は腰が、しゃがむ人は足が、その人の位置に来る。
    s.shift = kind === 'crouch' ? 0 : -s.z[hip];
    // 座面より下へ垂れる袖や裾は、座面の上に載せる。
    s.floor = kind === 'sit' ? seat + 0.012 : -1;
    stances.set(key, s);
  }
  return s;
}

/** 正座（depth 0 = 立つ 〜 1 = 座りきる）。腰が、その人の位置に来る。flat = 寝かせた脚と裾を、平たくつぶす割合。 */
function seizaOf(k, depth) {
  const d = Math.round(clamp(depth) * 60) / 60, key = 'seiza/' + d;
  let s = stances.get(key);
  if (!s) {
    const { lean, shin, thigh } = SHAPES.seiza;
    s = chain(lean * d, shin * d, thigh * d, 1 - d);
    s.shift = -s.z[Math.round(HIP / STEP)];
    s.flat = 0.5 * d;
    s.rise = 0.085 * d; // 寝かせた脛の、まん中の高さ
    s.floor = d > 0.6 ? 0.015 : -1;
    stances.set(key, s);
  }
  return s;
}

// 立った形の (y, z) → 置き直した [y, z]。lower は腰から下の部位（脚・裾）。胴と持ち物は曲げずに、腰を軸に傾けて下ろす。
export function seated(s, k, y, z, lower) {
  const h = y / k,
    top = s.n * STEP;
  let a = -s.lean,
    cy = s.y[s.n] + (h - top) * Math.cos(s.lean),
    cz = s.z[s.n] + (h - top) * Math.sin(s.lean);
  if (lower && h < top) {
    const f = Math.max(0, h) / STEP,
      i = Math.min(s.n - 1, Math.floor(f)),
      t = f - i;
    a = s.a[i] + (s.a[i + 1] - s.a[i]) * t;
    cy = s.y[i] + (s.y[i + 1] - s.y[i]) * t;
    cz = s.z[i] + (s.z[i + 1] - s.z[i]) * t;
  }
  const thin = s.flat ? 1 - s.flat * Math.abs(Math.sin(a)) : 1;
  const high = k * (cy + (s.rise || 0)) + z * thin * Math.sin(a);
  return [lower ? (s.flat ? Math.max(high, 0.008) : high) : Math.max(high, s.floor), k * (cz + s.shift) + z * Math.cos(a)];
}

// 正弦の表（なびく布の点ごとに引くので、式で求めない）
const SINE = Float32Array.from({ length: 512 }, (_, i) => Math.sin((tau * i) / 512));
const wave = (p) => SINE[Math.floor(p * (512 / tau)) & 511];

// 首の付け根の [高さ, 前後]（身長比）。背の曲がった年寄りと、前へ倒れた姿では、前へ出ている。頭は、ここを軸に回す。
const napes = new WeakMap();
function napeOf(spec) {
  let n = napes.get(spec);
  if (!n) {
    let y = 1.345,
      z = 0;
    if (spec.tilt) [, y, z] = incline(spec, 0, y, z);
    if (spec.elderly) {
      const d = clamp((y - 0.81) / 0.54) * 0.54; // figure.js の年寄りの背と同じ式
      z += d * (0.14 + 0.32 * d);
      y -= d * 0.06;
    }
    napes.set(spec, (n = [y, z]));
  }
  return n;
}

// ---- 立ち止まっている人の、息と重心（motion.breath・motion.weight）----
// 高さ（身長比）ごとの効き。1/64 刻みの表を引く。
const STILL = 128,
  tableOf = (f) => Float32Array.from({ length: STILL }, (_, i) => f((i + 0.5) / 64));
const HIPS = tableOf((h) => (h < 0.8 ? ease(h / 0.8) : 1 - 0.5 * ease((h - 0.8) / 0.5))), // 腰の横ずれ（足は 0・腰は 1・肩から上は半分）
  AIR = tableOf((h) => ease((h - 0.96) / 0.12)), // 息で持ち上がる所（胸から上）
  CHEST = tableOf((h) => Math.exp(-(((h - 1.12) / 0.12) ** 2))), // 息でふくらむ胸
  LOOSE = tableOf((h) => {
    const q = clamp((0.73 - h) / 0.63);
    return 4 * q * (1 - q);
  }); // 体重の乗っていない脚の、ゆるんだ膝
const HIP_SIDE = 0.03, // 重心を片脚に乗せたときの、腰の横ずれ（身長比）
  SLACK = 0.045, // ゆるんだ膝が前へ出る長さ
  SHRUG = 0.06, // 肩の線の傾き（ラジアン。乗せた脚の側の肩が下がる）
  SHOULDER = 0.174, // 肩の付け根の、左右の位置
  LIFT = 0.006, // 息を吸ったときに肩が上がる高さ
  SWELL = 0.01; // 胸がふくらむ厚み

/** 足の、つま先を回す軸（くるぶし）の [左右, 前後]。左右は、その部位の下の端のまん中。形ごとに 1 度だけ求める。 */
function footOf(part, rest, start, end, z) {
  if (!part.ankle) {
    let low = Infinity, x0 = Infinity, x1 = -Infinity;
    for (let a = start + 1; a < end; a += 3) low = Math.min(low, rest[a]);
    for (let a = start; a < end; a += 3) if (rest[a + 1] < low + 0.04) [x0, x1] = [Math.min(x0, rest[a]), Math.max(x1, rest[a])];
    part.ankle = [(x0 + x1) / 2, z];
  }
  return part.ankle;
}

// 駈歩の、脚が地面に着き始める位相 [先に出る側の後ろ・前, 反対の側の後ろ・前]。3 拍: 外の後ろ脚 → 内の後ろ脚と外の前脚 → 内の前脚 → 4 本とも浮く
const CANTER = { hind: [0.25, 0], fore: [0.5, 0.27] };
/** 動いている馬（motion.uma）の蹄 1 つ: 常歩の 4 拍・速歩の 2 拍・駈歩の 3 拍を、割合 w で混ぜる。at は、その脚が地面に着いてからの位相（音の部品が使う）。 */
export function umaHoof(u, side, front) {
  const [walk, trot, canter] = u.w,
    out = { forward: 0, up: 0, at: 0 };
  let top = -1;
  const add = (k, p, contact, height) => {
    if (k <= 0) return;
    const s = step(p, u.bound, contact, height);
    out.forward += k * s.forward;
    out.up += k * s.up;
    if (k > top) [top, out.at] = [k, p - Math.floor(p)];
  };
  const half = side > 0 ? 0.5 : 0;
  add(walk, u.phase + half + (front ? 0.25 : 0), 0.61, 0.115);
  add(trot, u.phase + half + (front ? 0.5 : 0), 0.43, 0.19);
  add(canter, u.phase - CANTER[front ? 'fore' : 'hind'][side === u.lead ? 0 : 1], 0.37, 0.25);
  return out;
}

export function movingGeometry(base) {
  const g = base.clone();
  g.attributes.position.setUsage(THREE.DynamicDrawUsage);
  g.boundingSphere.radius += 0.55;
  return g;
}

// 町の人の動きを増やしたときに足した値（どれも、渡さなければ、前と同じ姿）:
//   beat   歩みの始まりのずれ（0〜1。無ければ人の番号から）。駕籠かきの前と後ろで、左右の足を互い違いにする
//   jog    小走りの割合（0〜1）   dash  駈ける姿（play）の強さ（0〜1。無ければ 1。止まるとき、前傾と肘の曲げをなだらかに戻す）   calm  体の上下・左右のゆれの大きさ（1 = ふつう）
//   dip    膝を曲げて腰を落とす高さ（身長比）。足は地面に残る
//   arms   手の行き先 { [-1]: { p, w, to, k }, 1: … }（m。人の局所。people_arms.js）。p は、まっすぐ立った体の座標（体と一緒に傾く。無ければ基準の手の所）、w は基準の手から p への割合、
//          to は、かがみ・ゆれを加えたあとの座標（地面や乗り物に合わせる手）、k は p から to への割合（to だけなら 1）、elbow は肘を張る向き（弓を引く腕など）
//   pace   歩幅の割合（1 = ふつう。雪の日は小さい）
//   breath 息（-1 = 吐いた 〜 1 = 吸った）。胸がわずかにふくらみ、肩が上がる   weight 重心（-1 = 右脚に乗せる 〜 1 = 左脚）。腰が横へずれ、乗っていない脚の膝がゆるむ
//   steed  立ち止まっている馬の首・尾・脚（people_uma.js）   man { x, z, a }: 馬を引く人が、馬はそのままに、自分だけ動いた所（左・前・左へ向いた角）
//   feet   足の置き場所 [右, 左] = [[前後, 上下, 横, つま先の向き], …]（身長比と、左が正のラジアン）。横（3 つめ）まで渡した人は、裾も足に付いて行く（武芸の構え・踏み込み）
//   footing 立った姿の足から、feet の足へ移した割合（0〜1。無ければ 1）。歩いて来て構える間に使う
//   twist  腰から上のひねり（ラジアン。胸を左へ向けるのが正）。足と裾は動かさない。手の行き先（to）は、ひねったあとの座標のまま渡してよい
//   uma    動いている馬の体と、乗り手の腰（people_uma.js）
//   wind   風 { f: なびく強さ（0〜1）, x, z: 風の吹いて行く向きの [左, 前], t: 秒 }。裾と、袖の袋の先が、風下へなびく（people_wind.js）
export function pose(g, base, spec, motion, id, scale) {
  const k = spec.h,
    ride = spec.horse === 'ride',
    running = motion.play;
  const amount = motion.stride ?? 1;
  const {
    trot: fast = 0,
    gesture = 0,
    nod = 0,
    bow = 0,
    chat = 0,
    look = 0,
    sip = 0,
    scrub = 0,
    work = 0,
    swing: strike = 0,
  } = motion;
  const reach = motion.reach || [0, 0, 0],
    cs = Math.cos(strike),
    ss = Math.sin(strike);
  // 斜めの足場（材の上）に、足を前後に開いて立つ人。feet は右足・左足の [前後, 上下]、drop は膝を曲げて腰を落とす高さ。
  let { feet, drop = 0 } = motion;
  const { slope = 0, stoop = 0, calm = 1, twist = 0 } = motion;
  const parts = base.userData.parts;
  const offsetOf = (side) => parts.find((q) => q.name === 'leg' && q.side === side)?.rest ?? 0;
  if (!feet && motion.dip) {
    feet = [
      [offsetOf(-1), 0],
      [offsetOf(1), 0],
    ];
    drop = motion.dip;
  }
  const stance = motion.stance && motion.depth !== 0 ? stanceOf(motion.stance, k, motion.seat, motion.depth) : null;
  const jog = motion.jog ?? (spec.band ? fast : 0);
  // 年寄りは、歩幅が小さく、足をあまり上げず、両足の着いている間が長い。
  const aged = spec.elderly ? 1 : 0;
  const cycle = running ? 1.17 : (spec.legs ? 1.22 : 1.02) * k * (1 - 0.2 * aged) * (motion.pace ?? 1);
  const phase = motion.travel / (cycle * scale) + (motion.beat ?? id * 0.371);
  // 駈歩（早馬）は 1 完歩が長く、後ろ脚・前脚の順に続けて着き、4 本とも浮く間がある。
  const gallop = motion.gallop ?? 0,
    bound = 1.63 + 1.67 * gallop;
  const horsePhase = motion.travel / (bound * scale) + id * 0.213;
  const bob = Math.sin(tau * horsePhase);
  const rise = amount * calm * (running ? 0.057 : 0.023 - 0.009 * aged) * k * Math.sin(tau * phase * 2);
  const saddle = gallop
    ? amount * 0.07 * Math.sin(tau * horsePhase - 0.9)
    : amount * (0.024 + 0.034 * fast) * Math.sin(tau * horsePhase * 2);
  const up0 = ride ? saddleUp(k) : 0, // 馬上の人は、鞍の高さの分だけ持ち上げてある
    waist = 0.84 * k + up0, // かがむ軸（腰）
    uma = ride ? (motion.uma ?? null) : null,
    fore = uma ? uma.seat[1] : 0;
  const lift = uma ? uma.seat[0] : ride ? saddle : rise;
  const dash = motion.dash ?? 1;
  const lean = running ? 0.23 * dash : 0.13 * jog;
  const swing = ride ? 0 : amount * calm * (running ? 0.031 : 0.024) * Math.sin(tau * phase);
  const rest = base.attributes.position.array,
    pos = g.attributes.position.array;
  const legs = [-1, 1].map((s) =>
    step(
      phase + (s > 0 ? 0.5 : 0),
      cycle,
      running ? 0.37 : 0.56 - 0.17 * jog + 0.08 * aged,
      k * (running ? 0.286 : 0.109 + 0.1 * jog - 0.047 * aged),
    ),
  );
  const nape = napeOf(spec);
  const wind = motion.wind?.f > 0.02 ? motion.wind : null;
  const { breath = 0, weight = 0, steed = null, man = null } = motion,
    hip = ride ? 0 : HIP_SIDE * k * weight,
    alive = !!(hip || breath);
  const cm = man ? Math.cos(man.a) : 1,
    sm = man ? Math.sin(man.a) : 0;
  const bends = motion.arms ? reachOut(base, spec, motion, { k, lift, swing, lean, drop: feet ? drop : 0, stance, hip, waist, fore }) : null;
  const ctw = Math.cos(twist),
    stw = Math.sin(twist),
    footing = motion.footing ?? 1;
  // 裾を、足の置き場所に付いて行かせる分 [前後, 横, 上下]（右・左）
  const spread = feet?.[0].length > 2 ? feet.map((f, n) => [(f[0] - offsetOf(n ? 1 : -1)) * k * footing, f[2] * k * footing, Math.max(0, f[1]) * k * footing]) : null;
  const bit = [0, 0, 0]; // 轡（手綱の先）の、いまの所
  for (let j = 0; j < parts.length; j++) {
    const { name, side, rest: offset, start } = parts[j],
      end = parts[j + 1]?.start ?? rest.length;
    if (name === 'ground' || name === 'ball') {
      // 地面に置いた物（たらい・腰掛け・独楽）は、体のしぐさと一緒に動かさない。鞠は、ついた高さだけ上げる。
      pos.set(rest.subarray(start, end), start);
      if (name === 'ball' && motion.ball) for (let a = start + 1; a < end; a += 3) pos[a] += motion.ball;
      continue;
    }
    if (name === 'stilt') {
      // 竹馬の竹・赤貝馬の貝殻とひも。下の端は同じ側の足と一緒に動き、握った手の高さでは動かない。
      const foot = legs[side > 0 ? 1 : 0],
        top = 1.0 * k;
      for (let a = start; a < end; a += 3) {
        const q = clamp((top - rest[a + 1]) / top);
        pos[a] = rest[a];
        pos[a + 1] = rest[a + 1] + q * foot.up * amount + rise * (1 - q);
        pos[a + 2] = rest[a + 2] + q * (foot.forward - offsetOf(side) * k) * amount;
      }
      continue;
    }
    const leg = legs[side > 0 ? 1 : 0],
      low = parts[j].low; // 馬上の人の脚と鐙
    // 常歩の四拍から、対角の脚が一緒に出る速歩の二拍へ移る。
    const hoof =
      name === 'hoof' &&
      (uma ? umaHoof(uma, side, offset > 0) : gallop
        ? step(horsePhase + (offset > 0 ? 0.42 : 0) + (side > 0 ? 0.11 : 0), bound, 0.3, 0.27)
        : step(
            horsePhase + (side > 0 ? 0.5 : 0) + (offset > 0 ? 0.25 + 0.25 * fast : 0),
            1.63,
            0.61 - 0.18 * fast,
            0.128 + 0.082 * fast,
          ));
    const angle =
      -side * amount * (running ? 0.85 : 0.39 + 0.25 * jog) * Math.cos(tau * phase) - gesture * (side === 1 ? 0.97 : 0.19);
    const gaze = name === 'head' ? -offset * chat + 0.085 * gesture + look : 0;
    const lower = name === 'leg' || name === 'hem';
    const pitch = name === 'head' ? 0.29 * nod + 0.1 * bow : 0;
    const bendTorso = 0.23 * bow + 0.065 * nod + 0.042 * gesture + stoop;
    const cg = Math.cos(gaze),
      sg = Math.sin(gaze),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    const ct = Math.cos(bendTorso),
      st = Math.sin(bendTorso);
    const ca = Math.cos(angle),
      sa = Math.sin(angle);
    const bend = bends?.[j],
      hold = wind && side ? spec.hands?.[side]?.hand : null;
    if (steed && (name === 'horse' || name === 'hoof')) {
      standing(rest, pos, start, end, name, side, offset, steed, ride);
      continue;
    }
    if (uma && name === 'horse') {
      const p = [0, 0, 0];
      for (let a = start; a < end; a += 3) {
        [p[0], p[1], p[2]] = [rest[a], rest[a + 1], rest[a + 2]];
        umaPoint(uma, p, p);
        [pos[a], pos[a + 1], pos[a + 2]] = p;
      }
      continue;
    }
    const ankle = name === 'leg' && feet?.[side > 0 ? 1 : 0][3] ? footOf(parts[j], rest, start, end, offset * k) : null; // つま先を回す軸
    if (steed && name === 'rein') {
      // 手綱: 手の側は手と、先は轡と一緒に動く
      const [gx, gy, gz] = gripAt(base, bends, { k, bendTorso, lift, swing, lean, hip, drop: feet ? drop : 0, man, cm, sm, waist }),
        [ox, oz] = steedOrigin(ride);
      steedPoint(steed, ride, [ox - 0.119, 1.44, oz + 1.076], bit);
      const mx = bit[0] - (ox - 0.119),
        my = bit[1] - 1.44,
        mz = bit[2] - (oz + 1.076);
      for (let a = start; a < end; a += 3) {
        const tip = clamp((rest[a + 2] - 0.3) / (ride ? 0.76 : 1.04));
        pos[a] = rest[a] + gx * (1 - tip) + mx * tip;
        pos[a + 1] = rest[a + 1] + gy * (1 - tip) + my * tip;
        pos[a + 2] = rest[a + 2] + gz * (1 - tip) + mz * tip;
      }
      continue;
    }
    // 立ち止まっている人の息と重心: 1 = 脚・2 = 裾・3 = 腕・4 = 突いた杖・5 = 胴と頭
    const mode = !alive ? 0 : name === 'leg' ? 1 : name === 'hem' ? 2 : name === 'staff' ? 4 : side ? 3 : 5,
      loose = mode === 1 && side * weight < 0 ? SLACK * k * Math.abs(weight) : 0;
    for (let a = start; a < end; a += 3) {
      let x = rest[a],
        y = rest[a + 1],
        z = rest[a + 2];
      const h = y / k;
      if (bend) {
        // 決めた所へ伸ばす腕。上腕は肩を軸に、前腕は新しい肘を軸に回し、肘のまわりは 2 つを混ぜる。
        const { S, E, E2, up, fo, k: grow } = bend,
          w = bend.fore[(a - start) / 3],
          bag = w === HANG; // 袂の袋
        const ux = (x - S[0]) * grow,
          uy = (y - S[1]) * grow,
          uz = (z - S[2]) * grow,
          vx = x - E[0],
          vy = y - E[1],
          vz = z - E[2];
        if (bag) {
          // 肘から、まっすぐ下へ垂れる。このあとに胴の傾きが掛かるので、その分を先に戻しておく
          const lead = bendTorso + (stance?.lean ?? 0),
            c = Math.cos(lead),
            s = Math.sin(lead);
          x = E2[0] + vx;
          y = E2[1] + vy * c + vz * s;
          z = E2[2] + vz * c - vy * s;
          if (wind) {
            const d = clamp(-vy / (0.24 * k)) * wind.f * k * (0.1 + 0.035 * wave(8.3 * wind.t + 2 * side - (9 * y) / k));
            x += wind.x * d;
            z += wind.z * d;
          }
        } else {
          x = (S[0] + up[0] * ux + up[1] * uy + up[2] * uz) * (1 - w) + (E2[0] + fo[0] * vx + fo[1] * vy + fo[2] * vz) * w;
          y = (S[1] + up[3] * ux + up[4] * uy + up[5] * uz) * (1 - w) + (E2[1] + fo[3] * vx + fo[4] * vy + fo[5] * vz) * w;
          z = (S[2] + up[6] * ux + up[7] * uy + up[8] * uz) * (1 - w) + (E2[2] + fo[6] * vx + fo[7] * vy + fo[8] * vz) * w;
        }
        if (bendTorso) {
          const dy = y - waist;
          y = waist + dy * ct - z * st;
          z = dy * st + z * ct;
        }
        if (twist) [x, z] = [x * ctw + z * stw, z * ctw - x * stw];
        y += lift;
        const tall = bag ? E[1] / k : h, // 袂の袋は、肘と一緒にゆれる
          torso = clamp((tall - 0.74) / 0.55);
        x += swing * torso;
        if (running) x += 0.054 * motion.speed * torso;
        z += lean * (tall - 0.74) * k + fore;
        if (bag && !stance) y = Math.max(y, 0.012 * k + (feet ? drop * k : 0)); // しゃがんでも、地面にめり込まない
      } else if (name === 'leg' && feet) {
        // 足は足場の上の決まった所に、腰は drop だけ下げる。縮んだぶん、膝を前へ出す。足の裏は足場の傾きに沿わせる。
        const q = clamp((0.73 - h) / 0.63);
        const [fz, fy, fx = 0, ft = 0] = feet[side > 0 ? 1 : 0];
        const sole = clamp((0.12 - h) / 0.04) * (z - offset * k - 0.04 * k) * slope;
        if (ankle) {
          const w = ft * footing * clamp((0.3 - h) / 0.18),
            c = Math.cos(w),
            s = Math.sin(w),
            dx = x - ankle[0],
            dz = z - ankle[1];
          x = ankle[0] + dx * c + dz * s;
          z = ankle[1] + dz * c - dx * s;
        }
        x += fx * k * q * footing;
        z += (fz - offset) * k * q * footing + 4 * q * (1 - q) * Math.max(0, drop + fy) * k * 0.9;
        y += (fy * q - drop * (1 - q)) * k + sole;
      } else if (name === 'leg') {
        const q = clamp((0.73 - h) / 0.63);
        const bend = 4 * q * (1 - q);
        // 膝は前へ。接地中、履物には胴の上下動を伝えない。
        z += (leg.forward - offset * k) * q * amount + bend * leg.up * 0.7 * amount;
        y += q * leg.up * amount + rise * (1 - q);
      } else if (name === 'hem') {
        const q = clamp((0.75 - h) / 0.64);
        const left = clamp(0.5 + x / (0.24 * k));
        // 裾の前後を両脚で押し広げ、短い上着では腰の動きだけを残す。
        const push = legs[0].forward * (1 - left) + legs[1].forward * left;
        z += q * amount * (push * 0.88 + Math.sign(z) * Math.abs(push) * 0.21);
        y += rise * (1 - q) + q * (legs[0].up * (1 - left) + legs[1].up * left) * amount * 0.86;
        if (spread) {
          // 前の面は前に出た足に、後ろの面は後ろの足に寄る（まん中の裾が、脚の間に落ち込まないように）
          const [r, l] = spread,
            lead = z > 0 === l[0] > r[0] ? 1 : 0, // この面を押す足（1 = 左）
            w = left + (lead - left) * 0.45 * (1 - Math.abs(2 * left - 1));
          z += q * 0.94 * (r[0] * (1 - w) + l[0] * w);
          x += q * 0.94 * (r[1] * (1 - left) + l[1] * left);
          y += q * 0.7 * (r[2] * (1 - left) + l[2] * left);
        }
        if (wind && !stance && q > 0) {
          // 風上の側は脚に張り付き、風下の側がふくらんで、ひるがえる
          const lee = Math.max(0, (x * wind.x + (z - rest[a + 2] * 0.5) * wind.z) / (0.17 * k)),
            d = q * Math.sqrt(q) * wind.f * k * (0.035 + 0.1 * Math.min(1.2, lee)) * (1 + 0.32 * wave(9.5 * wind.t - 7 * h + (9 / k) * (rest[a + 2] * wind.x - rest[a] * wind.z)));
          x += wind.x * d;
          z += wind.z * d;
          y += 0.2 * d * Math.min(1, lee);
        }
      } else if (name === 'hoof') {
        const q = clamp((1.03 - y) / 0.89);
        const bias = side * (offset > 0 ? 0.042 : -0.048);
        z += q * (hoof.forward - bias) * amount + q * (1 - q) * hoof.up * (offset > 0 ? 1.9 : -1.65) * amount;
        y += q * hoof.up * amount + (uma ? uma.y + uma.pitch * offset * 0.46 : saddle) * (1 - q); // 脚の付け根は、揺れる体と一緒に上下する
      } else if (name === 'horse') {
        const nose = clamp((z - (ride ? 0.5 : 0.78)) / 0.55),
          tail = clamp((-z - (ride ? 0.65 : 0.37)) / 0.24);
        y += saddle + nose * bob * 0.039 * amount;
        x += tail * bob * 0.115 * amount;
      } else if (name === 'rein') {
        const tip = clamp((z - 0.3) / (ride ? 0.76 : 1.04));
        y += lift * (1 - tip) + (saddle + bob * 0.039 * amount) * tip;
      } else {
        if (name === 'head' && (chat || bow || nod || look)) {
          // 先に相手を向き、首の付け根を軸にうなずく。
          z -= nape[1] * k;
          const front = z * cg - x * sg,
            root = nape[0] * k + up0,
            dy = y - root;
          x = x * cg + z * sg;
          y = root + dy * cp - front * sp;
          z = dy * sp + front * cp + nape[1] * k;
        }
        if (name === 'folded' && gesture) {
          // 両手を前にそろえた姿は、袖口をそろえて持ち上げる。
          const w = clamp((1.19 - h) / 0.26) * gesture;
          y += 0.145 * k * w;
          z += 0.1 * k * w;
        }
        if ((name === 'sip' && sip) || (name === 'scrub' && scrub)) {
          // 肩は動かさず、肘から先ほど大きく動かす。湯呑みは口もとへ、洗い物は前後に。
          const w = ease(Math.hypot(y - 1.2 * k, z) / (0.42 * k));
          if (name === 'sip') {
            x -= side * 0.07 * k * w * sip;
            y += 0.3 * k * w * sip;
            z -= 0.13 * k * w * sip;
          } else {
            z += 0.07 * k * w * scrub;
            x += side * 0.025 * k * w * scrub;
          }
        }
        if (name === 'work' && work) {
          // 道具を持つ手。肩は動かさず、手先と道具ほど大きく、しぐさごとの向き（reach）へ送る。
          const w = ease(Math.hypot(y - 1.2 * k, z) / (0.42 * k)) * work * k;
          x += reach[0] * w;
          y += reach[1] * w;
          z += reach[2] * w;
        }
        if (name === 'swing' && strike) {
          // 槌を持つ腕。肩を軸に振り上げる（腕の長さは変えない）。
          const dy = y - 1.19 * k;
          y = 1.19 * k + dy * cs + z * ss;
          z = z * cs - dy * ss;
        }
        if (name === 'arm' || name === 'forearm') {
          // 走る子の前腕は、肘で曲げてから肩を軸に振る。
          if (running && name === 'forearm') {
            const elbowY = 0.964 * k,
              elbowZ = 0.048 * k;
            const dy = y - elbowY,
              dz = z - elbowZ,
              ce = 1 - 0.22 * dash,
              se = 0.626 * dash;
            y = elbowY + dy * ce + dz * se;
            z = elbowZ - dy * se + dz * ce;
          }
          const dy = y - 1.19 * k;
          y = 1.19 * k + dy * ca - z * sa;
          z = dy * sa + z * ca;
        }
        if (wind && side && h < 0.95 && !stance) {
          // 袖の袋の先（肘より下で、手より後ろ）。手は動かさない
          let w = clamp((0.95 - h) / 0.26) * clamp((0.155 - rest[a + 2] / k) / 0.06) * clamp((Math.abs(rest[a]) / k - 0.13) / 0.05);
          if (w > 0 && hold) w *= clamp((Math.hypot(rest[a] / k - hold[0], h - hold[1], rest[a + 2] / k - hold[2]) - 0.075) / 0.06);
          if (w > 0) {
            const d = w * wind.f * k * (0.1 + 0.035 * wave(8.3 * wind.t + 2 * side - 9 * h));
            x += wind.x * d;
            z += wind.z * d;
            y += 0.18 * d;
          }
        }
        if (bendTorso && !low) {
          const dy = y - waist;
          y = waist + dy * ct - z * st;
          z = dy * st + z * ct;
        }
        if (twist && name !== 'staff') {
          // 胸と腕と頭は、そろって回る。腰のあたりで、だんだんにほどく
          const w = side || name === 'head' ? 1 : ease(((h - up0 / k) - 0.8) / 0.24),
            c = w === 1 ? ctw : Math.cos(twist * w),
            s = w === 1 ? stw : Math.sin(twist * w);
          [x, z] = [x * c + z * s, z * c - x * s];
        }
        if (name === 'staff') {
          // 杖先は接地と振り出しを右腕に合わせる。
          const tip = clamp(1 - h);
          z += tip * legs[0].forward * amount + (spec.fork ? lean * (h - 0.74) * k * (1 - tip) : 0);
          y += tip * legs[0].up * amount + lift * (1 - tip);
          x += swing * (1 - tip);
        } else if (uma) {
          // 馬上の人: 足は鐙（馬の腹と一緒に揺れる）に、腰から上は乗り手の腰に付いて動く
          const q = low ? ease((rest[a + 1] - 0.86) / (waist - 0.9)) : 1;
          y += (uma.y + uma.pitch * 0.19) * (1 - q) + lift * q;
          z += fore * q;
        } else {
          y += lift;
          if (!ride) {
            const torso = clamp((h - 0.74) / 0.55);
            x += swing * torso;
            // 左回り。走る速さに合わせて身体を内側に傾ける。
            if (running) x += 0.054 * motion.speed * torso;
            z += lean * (h - 0.74) * k;
          }
        }
      }
      if (feet && name !== 'leg' && name !== 'staff') y -= drop * k; // 腰を落としても、突いた杖は地面に残る
      if (mode) {
        const n = h < 0 ? 0 : h < 1.98 ? (h * 64) | 0 : STILL - 1;
        if (mode === 5) {
          x += hip * HIPS[n];
          y += breath * LIFT * k * AIR[n] - SHRUG * weight * rest[a] * AIR[n];
          if (rest[a + 2] > 0) z += breath * SWELL * k * CHEST[n];
        } else if (mode === 3) {
          // 腕は、肩と一緒に動く（手が道具から離れないように、腕の中ではずらさない）
          x += 0.5 * hip;
          y += breath * LIFT * k - SHRUG * weight * side * SHOULDER * k;
        } else if (mode === 4) x += 0.5 * hip * (1 - clamp(1 - h));
        else {
          x += hip * HIPS[n];
          if (loose) z += loose * LOOSE[n];
          else if (mode === 2 && rest[a] * weight < 0 && rest[a + 2] > 0) z += 0.55 * SLACK * k * Math.abs(weight) * LOOSE[n] * clamp((Math.abs(rest[a]) / k) * 9);
        }
      }
      if (stance) [y, z] = seated(stance, k, y, z, lower);
      if (man) {
        const q = x;
        x = man.x + q * cm + z * sm;
        z = man.z + z * cm - q * sm;
      }
      pos[a] = x;
      pos[a + 1] = y;
      pos[a + 2] = z;
    }
  }
  g.attributes.position.needsUpdate = true;
}

/** 立ち止まっている馬の、体と脚。 */
function standing(rest, pos, start, end, name, side, offset, steed, ride) {
  const lean = steed.lean ?? 0;
  if (name === 'horse') {
    const p = [0, 0, 0];
    for (let a = start; a < end; a += 3) {
      p[0] = rest[a];
      p[1] = rest[a + 1];
      p[2] = rest[a + 2];
      steedPoint(steed, ride, p, p);
      pos[a] = p[0];
      pos[a + 1] = p[1];
      pos[a + 2] = p[2];
    }
    return;
  }
  const front = offset > 0,
    up = steed.hooves?.[(side > 0 ? 1 : 0) + (front ? 0 : 2)] ?? 0,
    fold = front && steed.fold?.side === side ? steed.fold.k : 0,
    oz = steedOrigin(ride)[1];
  for (let a = start; a < end; a += 3) {
    const h = rest[a + 1],
      [y, z] = fold || up ? hoofPoint(front, up, fold, h, rest[a + 2] - oz) : [h, rest[a + 2] - oz];
    pos[a] = rest[a] + lean * (1 - clamp((1.03 - h) / 0.89));
    pos[a + 1] = y;
    pos[a + 2] = z + oz;
  }
}

/** 手綱を持つ左の手が、基準の姿から動いた分（曲げる腕のときだけ。ほかは、体と一緒に動く）。 */
function gripAt(base, bends, { k, bendTorso, lift, swing, lean, hip, drop, man, cm, sm, waist }) {
  const j = (base.userData.arms || []).findIndex((q) => q?.side === 1),
    bend = j >= 0 ? bends?.[j] : null,
    from = j >= 0 && base.userData.arms[j] ? base.userData.arms[j].H : null;
  if (!from) return [0, 0, 0];
  let [x, y, z] = bend ? bend.H2 : from;
  if (bendTorso) {
    const dy = y - waist,
      c = Math.cos(bendTorso),
      s = Math.sin(bendTorso);
    y = waist + dy * c - z * s;
    z = dy * s + z * c;
  }
  const torso = clamp((from[1] / k - 0.74) / 0.55);
  x += swing * torso + 0.5 * hip;
  y += lift - drop * k;
  z += lean * (from[1] / k - 0.74) * k;
  if (man) [x, z] = [man.x + x * cm + z * sm, man.z + z * cm - x * sm];
  return [x - from[0], y - from[1], z - from[2]];
}

// 手の行き先（motion.arms）から、曲げる腕の部位ごとの回し方を求める。to の行き先は、このあとに加える、
// かがみ・上下左右のゆれ・重心のずれ・小走りの前傾・腰を落とした分・座る姿勢を、先に引いておく。man（馬を引く人の動いた所）は引かない（to も、その人の局所で渡す）。
// 腕の値に with（もう一方の手の側）があれば、to は、その手に持った物に合わせた行き先（その手が重心の移しで動く分だけ、一緒に動かす）。
// 腕の値に tip（基準の姿での、手のまん中から、手の形に付いた点まで）があれば、手のまん中でなく、その点を行き先へ届かせる。
function reachOut(base, spec, motion, { k, lift, swing, lean, drop, stance, hip = 0, waist, fore = 0 }) {
  base.userData.arms ||= bindArms(base, spec, base.userData.build ?? 1);
  const out = [];
  base.userData.arms.forEach((arm, j) => {
    const want = motion.arms[arm.side];
    if (!want) return;
    let [x, y, z] = want.p || arm.H;
    if (want.p && spec.rain) y += rainLift(spec) * k; // 足駄の高さ
    if (want.p && spec.tilt) [x, y, z] = incline(spec, x / k, y / k, z / k).map((v) => v * k); // 前へ倒れた形の人では、行き先も一緒に倒す
    if (want.w != null) [x, y, z] = [x, y, z].map((v, n) => arm.H[n] + (v - arm.H[n]) * want.w);
    const mix = want.to ? (want.k ?? 1) : 0;
    if (mix > 0) {
      const { bow = 0, nod = 0, gesture = 0, stoop = 0, twist = 0 } = motion;
      const h = arm.H[1] / k,
        torso = clamp((h - 0.74) / 0.55),
        a = 0.23 * bow + 0.065 * nod + 0.042 * gesture + stoop,
        c = Math.cos(a),
        s = Math.sin(a);
      let [tx, ty, tz] = want.to;
      if (stance) {
        // seated() の逆（腰から上は、曲げずに傾けて下ろしてある）
        const top = stance.n * STEP,
          dy = ty - k * (stance.y[stance.n] + (stance.rise || 0)),
          dz = tz - k * (stance.z[stance.n] + stance.shift),
          cl = Math.cos(stance.lean),
          sl = Math.sin(stance.lean);
        ty = k * top + dy * cl + dz * sl;
        tz = dz * cl - dy * sl;
      }
      ty += SHRUG * (motion.weight ?? 0) * arm.side * SHOULDER * k; // 重心を移して下がった肩の分
      if (want.with) {
        // 行き先が、もう一方の手（with = その側。左 1・右 -1）に持った物のとき: その手は、重心の移しで体と一緒に動くので、同じだけ動かす
        tx += 0.5 * hip;
        ty -= SHRUG * (motion.weight ?? 0) * want.with * SHOULDER * k;
      }
      tx -= swing * torso + 0.5 * hip + (motion.play ? 0.054 * motion.speed * torso : 0);
      tz -= lean * (h - 0.74) * k + fore;
      if (twist) [tx, tz] = [tx * Math.cos(twist) - tz * Math.sin(twist), tz * Math.cos(twist) + tx * Math.sin(twist)];
      const dy = ty + drop * k - lift - waist;
      ty = waist + dy * c + tz * s;
      tz = tz * c - dy * s;
      x += (tx - x) * mix;
      y += (ty - y) * mix;
      z += (tz - z) * mix;
    }
    if (want.tip) {
      // 手のまん中でなく、手の形に付いた点（指の先など）を行き先へ届かせる。tip は、基準の姿での、手のまん中からその点まで（m）。
      // 前腕の回し方で点の向きが変わるので、繰り返して合わせる（1 度ごとに、ずれが 1/4 ほどになる）
      const [gx, gy, gz] = [x, y, z],
        [ox, oy, oz] = want.tip;
      for (let n = 0; n < 4; n++) {
        const { fo } = solveArm(arm, [x, y, z], (arm.solved ||= {}), want.elbow);
        x = gx - (fo[0] * ox + fo[1] * oy + fo[2] * oz);
        y = gy - (fo[3] * ox + fo[4] * oy + fo[5] * oz);
        z = gz - (fo[6] * ox + fo[7] * oy + fo[8] * oz);
      }
    }
    out[j] = solveArm(arm, [x, y, z], (arm.solved ||= {}), want.elbow);
  });
  return out;
}

const probes = new WeakMap();
/**
 * 人に付いた点（握り・肩など）が、姿勢 motion で動いた先。人の局所の座標（m）。形と同じ計算を通すので、手に持たせた物が手から離れない。
 * points は [{ part: 部位の名前, side: 右 -1・左 1・胴 0, at: [x, y, z]（基準の姿の座標。m） }]。同じ人では、同じ配列を渡し続ける。
 */
export function posed(points, spec, build, motion, id, scale) {
  let own = probes.get(points);
  if (!own) probes.set(points, (own = new Map()));
  let q = own.get(spec);
  if (!q || q.base.userData.build !== build) {
    const array = new Float32Array(points.length * 3);
    points.forEach((p, n) => array.set(p.at, n * 3));
    const parts = points.map(({ part = 'body', side = 0, rest = 0 }, n) => ({ name: part, side, rest, start: n * 3 }));
    q = {
      base: { attributes: { position: { array } }, userData: { parts, build } },
      g: { attributes: { position: { array: new Float32Array(array.length) } } },
    };
    own.set(spec, q);
  }
  pose(q.g, q.base, spec, motion, id, scale);
  return q.g.attributes.position.array;
}
