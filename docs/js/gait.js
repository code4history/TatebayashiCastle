// 道上を進んだ長さを一歩の位相に変換。手足を動かしても基準の形は書き換えない。
import * as THREE from 'three';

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
};
const stances = new Map();
const ease = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};

function chain(lean, shin, thigh) {
  const angle = (h) =>
    h < 0.13
      ? shin * ease((h - 0.05) / 0.08) // 足の裏は傾けない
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

export function stanceOf(kind, k = 1, seat = 0.4) {
  const key = kind + '/' + k + '/' + seat;
  let s = stances.get(key);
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
    // 座る人は腰が、しゃがむ人は足が、その人の位置に来る。
    s.shift = kind === 'crouch' ? 0 : -s.z[hip];
    // 座面より下へ垂れる袖や裾は、座面の上に載せる。
    s.floor = kind === 'sit' ? seat + 0.012 : -1;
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
  const high = k * cy + z * Math.sin(a);
  return [lower ? high : Math.max(high, s.floor), k * (cz + s.shift) + z * Math.cos(a)];
}

export function movingGeometry(base) {
  const g = base.clone();
  g.attributes.position.setUsage(THREE.DynamicDrawUsage);
  g.boundingSphere.radius += 0.55;
  return g;
}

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
  const { feet, drop = 0, slope = 0, stoop = 0 } = motion;
  const stance = motion.stance ? stanceOf(motion.stance, k, motion.seat) : null;
  const jog = spec.band ? fast : 0;
  const cycle = running ? 1.17 : (spec.legs ? 1.22 : 1.02) * k;
  const phase = motion.travel / (cycle * scale) + id * 0.371;
  // 駈歩（早馬）は 1 完歩が長く、後ろ脚・前脚の順に続けて着き、4 本とも浮く間がある。
  const gallop = motion.gallop ?? 0,
    bound = 1.63 + 1.67 * gallop;
  const horsePhase = motion.travel / (bound * scale) + id * 0.213;
  const bob = Math.sin(tau * horsePhase);
  const rise = amount * (running ? 0.057 : 0.023) * k * Math.sin(tau * phase * 2);
  const saddle = gallop
    ? amount * 0.07 * Math.sin(tau * horsePhase - 0.9)
    : amount * (0.024 + 0.034 * fast) * Math.sin(tau * horsePhase * 2);
  const lift = ride ? saddle : rise;
  const lean = running ? 0.23 : 0.13 * jog;
  const swing = amount * (running ? 0.031 : 0.024) * Math.sin(tau * phase);
  const rest = base.attributes.position.array,
    pos = g.attributes.position.array;
  const parts = base.userData.parts;
  const legs = [-1, 1].map((s) =>
    step(phase + (s > 0 ? 0.5 : 0), cycle, running ? 0.37 : 0.56 - 0.17 * jog, k * (running ? 0.286 : 0.109 + 0.1 * jog)),
  );
  const offsetOf = (side) => parts.find((q) => q.name === 'leg' && q.side === side)?.rest ?? 0;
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
    const leg = legs[side > 0 ? 1 : 0];
    // 常歩の四拍から、対角の脚が一緒に出る速歩の二拍へ移る。
    const hoof =
      name === 'hoof' &&
      (gallop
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
    for (let a = start; a < end; a += 3) {
      let x = rest[a],
        y = rest[a + 1],
        z = rest[a + 2];
      const h = y / k;
      if (name === 'leg' && feet) {
        // 足は足場の上の決まった所に、腰は drop だけ下げる。縮んだぶん、膝を前へ出す。足の裏は足場の傾きに沿わせる。
        const q = clamp((0.73 - h) / 0.63);
        const [fz, fy] = feet[side > 0 ? 1 : 0];
        const sole = clamp((0.12 - h) / 0.04) * (z - offset * k - 0.04 * k) * slope;
        z += (fz - offset) * k * q + 4 * q * (1 - q) * Math.max(0, drop + fy) * k * 0.9;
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
      } else if (name === 'hoof') {
        const q = clamp((1.03 - y) / 0.89);
        const bias = side * (offset > 0 ? 0.042 : -0.048);
        z += q * (hoof.forward - bias) * amount + q * (1 - q) * hoof.up * (offset > 0 ? 1.9 : -1.65) * amount;
        y += q * hoof.up * amount + saddle * (1 - q);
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
          const front = z * cg - x * sg,
            dy = y - 1.345 * k;
          x = x * cg + z * sg;
          y = 1.345 * k + dy * cp - front * sp;
          z = dy * sp + front * cp;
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
              dz = z - elbowZ;
            y = elbowY + dy * 0.78 + dz * 0.626;
            z = elbowZ - dy * 0.626 + dz * 0.78;
          }
          const dy = y - 1.19 * k;
          y = 1.19 * k + dy * ca - z * sa;
          z = dy * sa + z * ca;
        }
        if (bendTorso) {
          const dy = y - 0.84 * k;
          y = 0.84 * k + dy * ct - z * st;
          z = dy * st + z * ct;
        }
        if (name === 'staff') {
          // 杖先は接地と振り出しを右腕に合わせる。
          const tip = clamp(1 - h);
          z += tip * legs[0].forward * amount;
          y += tip * legs[0].up * amount + lift * (1 - tip);
          x += swing * (1 - tip);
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
      if (feet && name !== 'leg') y -= drop * k;
      if (stance) [y, z] = seated(stance, k, y, z, lower);
      pos[a] = x;
      pos[a + 1] = y;
      pos[a + 2] = z;
    }
  }
  g.attributes.position.needsUpdate = true;
}
