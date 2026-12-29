// 伝説の演出の、動きの土台（three.js に頼らない。試験と、開発の側の点検からも読む）。
//
// - 時刻から 0〜1 を作る道具（prog・sm・pulse …）と、舞台の座標 ⇔ 現地の座標。
// - 道筋（track）: 折れ線の角を丸め、長さで位置と向きを引く。
// - 歩く人（walker）: 「歩く・待つ・向く」の台本から、位置・向き・足の運びを作る。**向きは、いつも進む向き**（横走りにならない）。
//   歩く速さは一定で、出だしと止まり際だけ、ゆるめる。向きを変えるときは、足踏みで回る。
// - 列（column）: 行列・獅子の後ろの人のように、先頭の通った道をなぞる。
//
// 向き（yaw）は、舞台の局所の度: 0 が前（+y）・90 が右（+x）。長さは m・時刻は秒。

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const lerp = (a, b, k) => a + (b - a) * k;
/** a 秒から b 秒までの進み（0〜1）。 */
export const prog = (t, a, b) => clamp01((t - a) / (b - a));
/** なめらかな 0〜1。 */
export const sm = (x) => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};
/** a 秒から b 秒で 0 → 1（なめらか）。 */
export const rise = (t, a, b) => sm(prog(t, a, b));
/** a〜b で上がり、c〜d で下がる。 */
export const hold = (t, a, b, c, d) => sm(prog(t, a, b)) * (1 - sm(prog(t, c, d)));
/** 時刻 at を中心に、前後 w 秒の山（0 → 1 → 0。なめらか）。 */
export const pulse = (t, at, w) => Math.max(0, 1 - ((t - at) / w) ** 2) ** 2;
/** 速く始まって、ゆっくり止まる／ゆっくり始まって、速く終わる（打ち下ろし）。 */
export const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
export const easeIn = (x) => clamp01(x) ** 3;
/** 番号から決まる 0〜1 の数（乱数の代わり。いつも同じ）。 */
export const hash = (i) => ((Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1 + 1) % 1;
/** 向き（北＝前から時計回りの度）。(dx, dy) のほうを向く。 */
export const face = (dx, dy) => (Math.atan2(dx, dy) * 180) / Math.PI;
/** 角度の差 b − a（−180〜180）。 */
export const angDiff = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;
/** 角度を、近いほうの回りでつなぐ。 */
export const lerpAng = (a, b, k) => a + angDiff(a, b) * k;

/** 舞台の局所 (lx, ly) を、東・北の座標へ。stage = [東, 北, 向き（北から時計回りの度）]。 */
export function toWorld(stage, lx, ly) {
  const h = (stage[2] * Math.PI) / 180;
  const fx = Math.sin(h), fy = Math.cos(h); // 前
  const rx = Math.cos(h), ry = -Math.sin(h); // 右
  return [stage[0] + rx * lx + fx * ly, stage[1] + ry * lx + fy * ly];
}
/** 東・北の座標を、舞台の局所へ。 */
export function toLocal(stage, wx, wy) {
  const h = (stage[2] * Math.PI) / 180;
  const dx = wx - stage[0], dy = wy - stage[1];
  return [Math.cos(h) * dx - Math.sin(h) * dy, Math.sin(h) * dx + Math.cos(h) * dy];
}
/** 局所の向き（度。前が 0）を、北から時計回りの向きへ。 */
export const toHeading = (stage, yaw) => stage[2] + yaw;

/**
 * なめらかな重みの平均。動く物を追うカメラや、折れ曲がる動きをならすのに使う。時刻だけで決まるので、止めて撮っても、流しても、同じ値になる。
 * fn は時刻から数の並びを返す関数。sigma は、ならす幅（秒）。lo〜hi の外は、端の値で延ばす。
 * 1/60 秒ごとの値を控え（同じ値は 2 度計算しない）、釣り鐘形の重みで平均して、間を 3 次の曲線でつなぐ。
 */
const HZ = 60;
export function smoothed(fn, sigma, lo = -Infinity, hi = Infinity) {
  if (!(sigma > 0)) return fn;
  const n = Math.ceil(2.6 * sigma * HZ), w = [];
  let sum = 0;
  for (let j = -n; j <= n; j++) { const v = Math.exp(-0.5 * (j / (sigma * HZ)) ** 2); w.push(v); sum += v; }
  const raw = new Map(), out = new Map();
  const rawAt = (i) => {
    const t = clamp(i / HZ, lo, hi);
    let v = raw.get(t);
    if (!v) { v = fn(t); raw.set(t, v); }
    return v;
  };
  const at = (i) => {
    let v = out.get(i);
    if (!v) {
      v = rawAt(i).map(() => 0);
      for (let j = -n; j <= n; j++) {
        const r = rawAt(i + j), k = w[j + n] / sum;
        for (let c = 0; c < v.length; c++) v[c] += r[c] * k;
      }
      out.set(i, v);
    }
    return v;
  };
  return (t) => {
    const x = t * HZ, i = Math.floor(x), u = x - i;
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return b.map((v, k) => v + 0.5 * u * (c[k] - a[k] + u * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + u * (3 * (v - c[k]) + d[k] - a[k]))));
  };
}

// ---------------------------------------------------------------- 道筋
/** 折れ線の角を、半径 r 以内の弧で丸める（点は [x, y] か [x, y, z]）。 */
export function rounded(points, r = 0.7, n = 6) {
  if (points.length < 3 || !(r > 0)) return points.map((p) => p.slice());
  const out = [points[0].slice()];
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const d = Math.min(r, ab * 0.45, bc * 0.45);
    if (d < 0.02) { out.push(b.slice()); continue; }
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      out.push(b.map((v, k) => v + d * (((a[k] - v) * (1 - t) ** 2) / ab + ((c[k] - v) * t * t) / bc)));
    }
  }
  out.push(points[points.length - 1].slice());
  return out;
}

/**
 * 道筋。長さ s（m）で、位置と向きを引く。範囲の外は、両端の向きのまま延ばす。
 * 返り値: { len, pts, at(s) → { x, y, z, yaw, nx, ny } }（nx, ny は右手の向き）。yaw は、まわり look m の線から取るので、角でも急に変わらない。
 */
export function track(points, { r = 0.7, look = 0.45 } = {}) {
  const pts = rounded(points, r);
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = acc[acc.length - 1];
  const raw = (s) => {
    if (pts.length === 1) return pts[0];
    let lo = 0, hi = pts.length - 1;
    if (s > 0 && s < len) {
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (acc[m] <= s) lo = m; else hi = m; }
    } else if (s >= len) { lo = pts.length - 2; hi = lo + 1; } else hi = 1;
    while (hi < pts.length - 1 && acc[hi] - acc[lo] < 1e-9) hi++;
    while (lo > 0 && acc[hi] - acc[lo] < 1e-9) lo--;
    const k = (s - acc[lo]) / (acc[hi] - acc[lo] || 1);
    const kz = clamp01(k);
    return pts[lo].map((v, i) => v + (pts[hi][i] - v) * (i < 2 ? k : kz));
  };
  return {
    len, pts,
    at(s) {
      const p = raw(s), a = raw(s - look), b = raw(s + look);
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
      return { x: p[0], y: p[1], z: p[2] ?? 0, yaw: face(dx, dy), nx: dy / d, ny: -dx / d };
    },
  };
}

// ---------------------------------------------------------------- 歩く人
const TURN_SPEED = 240; // 向きを変える速さ（度/秒）
const RAMP = 0.45; // 出だしと止まり際の時間（秒）

/** 長さ len を速さ v で進む時間と、u 秒めの進んだ長さ（出だしと止まり際は、ゆるめる）。 */
function pace(len, v) {
  const ramp = Math.min(RAMP, len / v);
  const T = len / v + ramp;
  // 速さは、ramp 秒で 0 → v、最後の ramp 秒で v → 0（なめらかな山形）
  const f = (x) => x * x * x - 0.5 * x * x * x * x; // sm の積分（0〜1 で 0.5）
  const dist = (u) => {
    if (u <= 0) return 0;
    if (u >= T) return len;
    const a = u < ramp ? ramp * f(u / ramp) : ramp * 0.5 + Math.min(u, T - ramp) - ramp;
    const b = u > T - ramp ? ramp * (0.5 - f((T - u) / ramp)) : 0;
    return v * (a + b);
  };
  const speed = (u) => (u <= 0 || u >= T ? 0 : v * Math.min(sm(u / ramp), sm((T - u) / ramp)));
  return { T, dist, speed };
}

/**
 * 歩く人の台本。steps を順に行う:
 *   { go: [[x, y], …], speed: 1.1, r: 0.7 }  いまの所から、点をたどって歩く（向きは進む向き。始めに、行く先へ向き直る）
 *   { face: 度 または [x, y], dur }           その場で向きを変える（dur は無くてよい）
 *   { wait: 秒 }／{ until: 時刻 }             止まっている
 *   { mark: '名前' }                          そのときの時刻を marks に控える
 *   { run: true } を go に付けると、走る（state の run が真。速さは 2.6 m/s が既定）
 * 返り値: 関数 (t) → { x, y, yaw, travel, stride, v, run, moving }。.marks（名前 → 時刻）・.end（終わりの時刻）・.x/.y（最後の所）を持つ。
 * travel は、足の運びの元になる、歩いた長さ（足踏みで回る分も含む）。
 */
export function walker(start, steps) {
  let [x, y] = start.at;
  let yaw = start.yaw ?? null;
  let t = start.t ?? 0;
  let travel = start.travel ?? 0;
  const segs = [], marks = {};
  const turn = (to, dur) => {
    if (yaw === null) { yaw = to; return; }
    const d = angDiff(yaw, to);
    if (Math.abs(d) < 1) { if (dur) segs.push({ kind: 'stand', t0: t, t1: (t += dur), x, y, yaw, travel }); return; }
    const T = dur ?? Math.max(0.22, Math.abs(d) / TURN_SPEED);
    const step = Math.min(1, Math.abs(d) / 60) * 0.34; // 足踏みの分
    segs.push({ kind: 'turn', t0: t, t1: t + T, x, y, yaw, d, travel, step });
    t += T; yaw += d; travel += step;
  };
  for (const s of steps) {
    if (s.mark) marks[s.mark] = t;
    if (s.go) {
      const tr = track([[x, y], ...s.go], { r: s.r ?? 0.7 });
      if (tr.len > 0.01) {
        const v = s.speed ?? (s.run ? 2.6 : 1.1);
        const first = tr.at(0.02).yaw;
        if (yaw === null) yaw = first;
        else if (Math.abs(angDiff(yaw, first)) > 25) turn(first);
        const p = pace(tr.len, v);
        segs.push({ kind: 'go', t0: t, t1: t + p.T, tr, p, yaw0: yaw, travel, run: !!s.run, full: v });
        t += p.T; travel += tr.len;
        [x, y] = tr.pts[tr.pts.length - 1];
        yaw = tr.at(tr.len).yaw;
      }
    }
    if (s.face !== undefined) turn(Array.isArray(s.face) ? face(s.face[0] - x, s.face[1] - y) : s.face, s.dur);
    const w = s.wait ?? (s.until !== undefined ? Math.max(0, s.until - t) : 0);
    if (w > 0) { segs.push({ kind: 'stand', t0: t, t1: t + w, x, y, yaw: yaw ?? 0, travel }); t += w; }
  }
  if (yaw === null) yaw = 0;
  const last = { kind: 'stand', t0: t, t1: Infinity, x, y, yaw, travel };
  const head = segs[0] || last;
  const fn = (time) => {
    let g = time < head.t0 ? null : segs.find((q) => time < q.t1) || last;
    if (!g) { // 始まる前: 始めの所に立つ
      if (head.kind === 'go') { const p = head.tr.at(0); return { x: p.x, y: p.y, yaw: head.yaw0, travel: head.travel, stride: 0, v: 0, run: false, moving: false }; }
      g = head;
      return { x: g.x, y: g.y, yaw: g.yaw, travel: g.travel, stride: 0, v: 0, run: false, moving: false };
    }
    if (g.kind === 'stand') return { x: g.x, y: g.y, yaw: g.yaw, travel: g.travel, stride: 0, v: 0, run: false, moving: false };
    if (g.kind === 'turn') {
      const k = sm((time - g.t0) / (g.t1 - g.t0));
      return { x: g.x, y: g.y, yaw: g.yaw + g.d * k, travel: g.travel + g.step * k, stride: 0.45 * Math.sin(Math.PI * k), v: 0, run: false, moving: true };
    }
    const u = time - g.t0, d = g.p.dist(u), v = g.p.speed(u), p = g.tr.at(d);
    // 向き直りの残り（25 度まで）は、歩き出しの 0.5 m でならす
    const yw = d < 0.5 ? lerpAng(g.yaw0, p.yaw, sm(d / 0.5)) : p.yaw;
    return { x: p.x, y: p.y, yaw: yw, travel: g.travel + d, stride: clamp01(v / Math.min(1, g.full)), v, run: g.run, moving: true };
  };
  return Object.assign(fn, { marks, end: t, x, y, yaw });
}

/** 道筋の上を、時刻 t0 から速さ v で進む長さ（出だし 1 秒でなめらかに速くなる。止める長さ end があれば、そこで止まる）。 */
export function advance(t, t0, v, end = Infinity) {
  const u = t - t0;
  if (u <= 0) return 0;
  if (Number.isFinite(end)) return pace(end, v).dist(u);
  return u < 1 ? v * (u * u * u - 0.5 * u * u * u * u) : v * (u - 0.5);
}
