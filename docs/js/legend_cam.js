// 伝説の演出のカメラワーク（three.js に頼らない。試験と点検からも読む）。
//
// 台本（shots）は、時刻の鍵ごとに「見る点・距離・向き・俯角」を書く。鍵の間は、速さが途切れない曲線でつなぐ
// （鍵ごとに止まらない・行き過ぎない）。値は丸めない（丸めると、ゆっくり動く所で、カクカク刻んで見える）。
// 見る点 at は、舞台の局所の座標 [右, 前, 高さ]（m。高さは、舞台のまん中の地面から）。動く物を追うときは、時刻から点を返す関数を渡す
// （関数の値は、まわり follow 秒でならす。揺れる物・はね返る物を追っても、画面は揺れない）。
// 向き az は、カメラのいる側（度。舞台の向きからの相対で、時計回り。0 = 舞台の前の側から見る）。俯角 el は、負にすると見上げる。
// 見ている人が自分で視点を動かしたら、その回は自動の視点を止める（controls.js の cine・main.js）。
import { angDiff, clamp, lerp, sm, smoothed, toWorld } from './legend_core.js';
import { SCENES } from './legends/index.js';

/** 点 (ts, vs) を通る、行き過ぎない 3 次の曲線（両端と、折り返す所で、速さ 0）。 */
export function spline(ts, vs) {
  const n = ts.length;
  if (n === 1) return () => vs[0];
  const h = [], d = [];
  for (let i = 0; i < n - 1; i++) {
    h.push(ts[i + 1] - ts[i]);
    d.push((vs[i + 1] - vs[i]) / h[i]);
  }
  const m = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] > 0) {
      const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  return (t) => {
    if (t <= ts[0]) return vs[0];
    if (t >= ts[n - 1]) return vs[n - 1];
    let i = 0;
    while (t > ts[i + 1]) i++;
    const u = (t - ts[i]) / h[i], u2 = u * u, u3 = u2 * u;
    return vs[i] * (2 * u3 - 3 * u2 + 1) + h[i] * m[i] * (u3 - 2 * u2 + u) + vs[i + 1] * (3 * u2 - 2 * u3) + h[i] * m[i + 1] * (u3 - u2);
  };
}

/**
 * カメラの台本。keys = [{ t, at, dist, az, el, cut, spin }]（時刻の順）。
 * - at: [右, 前, 高さ] か、時刻から [右, 前, 高さ] を返す関数。
 * - cut: true なら、その時刻で、つながずに切り替える（場面の切り替わり。使いすぎない）。
 * - spin: 1 か −1 で、前の鍵からの回る向きを決める（無ければ、近いほう）。
 * - lens: 望遠の倍率（既定 1）。カメラの場所を変えずに、大きく写す（1.6 で、人の芝居に寄った絵。背景も大きくなる）。
 * sigma は、台本の全体をならす幅（秒）。follow は、関数の at をならす幅（秒）。
 * 返り値: 時刻から [右, 前, 高さ, 距離, 向き, 俯角, 望遠] を返す関数。.cuts に、切り替わりの時刻。
 */
export function shots(keys, { sigma = 0.35, follow = 0.7 } = {}) {
  const groups = [];
  for (const k of keys) {
    if (k.cut || !groups.length) groups.push([]);
    groups[groups.length - 1].push(k);
  }
  const parts = groups.map((ks, gi) => {
    const t0 = ks[0].t, t1 = gi + 1 < groups.length ? groups[gi + 1][0].t - 1e-4 : Infinity;
    const ts = ks.map((k) => k.t);
    const az = [ks[0].az];
    for (let i = 1; i < ks.length; i++) {
      let d = angDiff(ks[i - 1].az, ks[i].az);
      if (ks[i].spin && Math.sign(d) !== Math.sign(ks[i].spin) && Math.abs(d) > 1e-6) d += 360 * Math.sign(ks[i].spin);
      az.push(az[i - 1] + d);
    }
    const fd = spline(ts, ks.map((k) => Math.log(k.dist))), fa = spline(ts, az), fe = spline(ts, ks.map((k) => k.el)), fl = spline(ts, ks.map((k) => Math.log(k.lens ?? 1)));
    // 見る点: 止まった点が続く所は 1 本の曲線に、関数の所は、ならした関数に
    const at = ks.map((k) => (typeof k.at === 'function' ? smoothed(k.at, k.follow ?? follow, 0) : null));
    for (let i = 0; i < ks.length; i++) {
      if (at[i]) continue;
      let j = i;
      while (j + 1 < ks.length && !at[j + 1] && typeof ks[j + 1].at !== 'function') j++;
      const run = ks.slice(i, j + 1), rt = run.map((k) => k.t);
      const f = [0, 1, 2].map((c) => spline(rt, run.map((k) => k.at[c] ?? 0.8)));
      for (let q = i; q <= j; q++) at[q] = (t) => [f[0](t), f[1](t), f[2](t)];
      at[i].run = i;
      i = j;
    }
    const point = (t) => {
      let i = 0;
      while (i < ks.length - 1 && t >= ks[i + 1].t) i++;
      if (i === ks.length - 1 || ks[i].at === ks[i + 1].at || (typeof ks[i].at !== 'function' && typeof ks[i + 1].at !== 'function')) return at[i](t);
      const k = sm((t - ks[i].t) / (ks[i + 1].t - ks[i].t));
      const a = at[i](t), b = at[i + 1](t);
      return a.map((v, c) => lerp(v, b[c], k));
    };
    const pose = (t) => [...point(t), Math.exp(fd(t)), fa(t), fe(t), Math.exp(fl(t))];
    return { t0, f: smoothed(pose, sigma, t0, t1) };
  });
  const fn = (t) => {
    let i = 0;
    while (i < parts.length - 1 && t >= parts[i + 1].t0) i++;
    return parts[i].f(Math.max(t, parts[i].t0));
  };
  fn.cuts = parts.slice(1).map((p) => p.t0);
  return fn;
}

const script = (act) => SCENES[act]?.cam || null;

/** 台本があるか。 */
export const hasCam = (act) => !!script(act);

/** 時刻 t（秒。負は 0 として）の [右, 前, 高さ, 距離, 向き, 俯角, 望遠]。 */
export function camLocal(act, t) {
  const f = script(act);
  return f ? f(clamp(t, 0, SCENES[act].info.dur)) : null;
}

/** 縦長の画面で、少し離れる倍率。 */
export const aspectFit = (aspect) => (aspect >= 1.2 ? 1 : Math.min(1.75, 1 + (1.2 - aspect) * 0.95));

/**
 * 時刻 t の、カメラの値 {x, y, z, dist, az, el, lens}（東・北 m。z は、舞台のまん中の地面からの、見る点の高さ。az は北から時計回りの度）。
 * stage = [東, 北, 向き]（見どころの舞台。placeStage の返り値）。fit は、画面の空いた所に合わせて、小さく写す倍率。
 */
export function camOrbit(act, stage, t, fit = 1) {
  const c = camLocal(act, t);
  if (!c) return null;
  const [lx, ly, lz, dist, azRel, el, lens = 1] = c;
  const [wx, wy] = toWorld(stage, lx, ly);
  // カメラの場所は台本のまま動かさず、画角だけを広げる（離れると、後ろの建物や木の中に入る・物が前をふさぐ）
  return { x: wx, y: wy, z: lz, dist, az: (((stage[2] + azRel) % 360) + 360) % 360, el, lens: Math.max(Math.min(lens, 0.58), lens / fit) };
}

/**
 * 横の狭い枠（スマートフォンの縦など）で、主役が枠に収まるように、絵を横へずらす量（画面の px。右へずらすと正）。
 * v は、カメラの値（z は標高）。view = { w, h 画面の大きさ, fov 縦の画角（度）, frame 空いた枠の幅, tall 空いた枠の高さ }。主役が決まっていない時刻・収まっているときは 0。
 * 長い物（獅子の列など）で、狭い枠では特に見せたい所（獅子の頭）があるときは、hero が pin（舞台の局所の点）を返す。
 */
export function heroPan(act, stage, t, v, z0, view) {
  const h = heroAt(act, t);
  if (!h) return 0;
  const p = h.pin ?? h.local, [hx, hy] = toWorld(stage, p[0], p[1]), a = (v.az * Math.PI) / 180, e = (v.el * Math.PI) / 180;
  const back = [Math.cos(e) * Math.sin(a), Math.cos(e) * Math.cos(a), Math.sin(e)]; // 見る点 → カメラ
  const d = [hx - v.x - v.dist * back[0], hy - v.y - v.dist * back[1], z0 + p[2] - v.z - v.dist * back[2]];
  const deep = -(d[0] * back[0] + d[1] * back[1] + d[2] * back[2]);
  const side = -d[0] * Math.cos(a) + d[1] * Math.sin(a);
  if (deep < 0.3 || Math.abs(side) > 1.6 * deep) return 0; // 後ろや真横にいる主役は、いま見せる相手ではない
  const px = ((side / deep) * (view.h / 2)) / (Math.tan((view.fov * Math.PI) / 360) / (v.lens || 1));
  const room = view.frame * (view.frame < 1.2 * view.tall ? 0.24 : 0.4);
  return clamp(px - clamp(px, -room, room), -0.8 * view.w, 0.8 * view.w);
}

/**
 * 「立って見る」で、時刻 t に、目 eye = {x, y, z 標高} から主役を見る向き {heading, pitch}（度）と、主役までの長さ dist（m）。主役が決まっていない時刻・すぐ足もとにいるときは null。
 * z0 は、舞台のまん中の地面の標高。
 */
export function gazeAt(act, stage, t, eye, z0) {
  const h = heroAt(act, t);
  if (!h) return null;
  const to = (p) => { const [x, y] = toWorld(stage, p[0], p[1]), d = Math.hypot(x - eye.x, y - eye.y); return { d, heading: (Math.atan2(x - eye.x, y - eye.y) * 180) / Math.PI, pitch: (Math.atan2(z0 + p[2] - eye.z, d) * 180) / Math.PI }; };
  const a = to(h.local), b = h.also ? to(h.also) : a, turn = angDiff(a.heading, b.heading);
  if (a.d < 0.8) return null;
  const k = Math.abs(turn) < 56 ? 0.5 : 0; // いっしょに入れたい物（also）があれば、2 つの間を見る。離れすぎなら、主役だけ
  return { heading: a.heading + k * turn, pitch: clamp(a.pitch + k * (b.pitch - a.pitch), -28, 40), dist: k && h.also ? null : a.d };
}

/** 立って見るときの望遠: 離れた主役ほど大きく写す（目の前は等倍・5.8〜30 m は 1.6 倍・沖の船のように遠い物は 5 倍まで）。d = 主役までの長さ（m。無ければ等倍）。 */
export const gazeZoom = (d) => (d === null || d === undefined ? 1 : d < 30 ? clamp(d / 3.6, 1, 1.6) : Math.min(5, 1.6 * (d / 30) ** 0.7));

/**
 * 値 x を、目当て to へ、なめらかに近づける（速さが途切れず、行き過ぎない。目で追う動き）。s = { v: いまの速さ } を書き換える。
 * T は追いつくまでのおよその秒、max は速さの上限（毎秒）。返り値: 新しい値。
 */
export function chase(x, to, s, dt, T = 0.9, max = 70) {
  const w = 2 / T, k = w * dt, e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
  const d = clamp(x - to, -max * T, max * T), q = (s.v + w * d) * dt;
  s.v = (s.v - w * q) * e;
  return x - d + (d + q) * e;
}

/** 点検用: 時刻 t の、カメラが見せるべき主役の位置（舞台の局所 [lx, ly, lz]）と、顔の向き（舞台の向きからの相対の度。無ければ null）・狭い枠で見せたい所 pin・いっしょに見せたい所 also。見せたい主役が決まっていない時刻は null。 */
export function heroAt(act, t) {
  const h = SCENES[act]?.hero?.(clamp(t, 0, SCENES[act].info.dur));
  return h ? { local: h.at, facing: h.facing ?? null, pin: h.pin ?? h.at, also: h.also ?? null } : null;
}
