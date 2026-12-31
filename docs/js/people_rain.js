// 夏の夕立のときの、町の人の段取り（演出。館林の資料の裏づけは無い）。three.js に頼らない（試験から読める）。
//
// 雲が湧くと、何人かが足を止めて空を見上げ、歩く人は少し急ぎ、遊ぶ子は手を止めて空を指す。降り出すと、傘を持って出ていた人は傘を開き、
// 持っていない人は、道の先の軒下へ走る。雨具のある人は、近い家へ駆け込み、着けて出て来る。上がると、手のひらを出して確かめ、もとの道へ戻る。
// 三把イネ（南西から来る回）は前触れが短く、みんながあわてる。
//
// 決まり: 夕立の 1 巡り（storm.js の STORM.cycle 秒）が始まるたびに、全員の足取りを 1 度だけ組み立てる（Shower.plan）。
// 歩く人は、道筋の時計の表（table。巡りの始まりからの秒 → 道筋の時計の進み）と、道から外れている間（軒下への行き帰り）を持つ。
// 毎こまは表を引くだけなので、同じ時刻なら同じ姿になる。道から外れるのは、いまの線と軒のあいだだけで、線の先の所へ戻る。
// 雨宿りで失った時間は、巡りの終わりに、その人の時計の遅れ（People.waits の lag）へ移す。
import { rainOf } from './figure_rain.js';
import { KEIKO } from './people_bugei_acts.js';
import { KASANASHI } from './people_niwa_acts.js';
import { AME as SHIGOTO_AME } from './people_shiro_shigoto.js';
import { KASANASHI as SHIGOTO_KASANASHI } from './people_shiro_shigoto_acts.js';
import { kumiAt } from './people_games.js';
import { motionAt } from './people_motion.js';
import { CART, KAGO, rigAt } from './people_rigs.js';
import { toteMaki } from './people_town.js';
import { FROM, STORM, boltsOf, fromOf, stormAt } from './storm.js';

const TAU = Math.PI * 2,
  RAD = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, k) => a + (b - a) * k;
const wrap = (a) => a - TAU * Math.round(a / TAU);
/** 人の番号 i と、使い道の番号 k から決まる 0〜1 の数。 */
export function chance(i, k) {
  let x = Math.imul((i + 1) ^ Math.imul(k + 7, 0x9e3779b1), 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** その巡りの、時刻の目印。quick は三把イネ、az は夕立の来る向き（ラジアン。北から時計回り）、bolts は近くで光る時刻。 */
export function marksOf(round) {
  const quick = fromOf(round) === FROM[1],
    [g0, g1] = quick ? STORM.quick : STORM.gather,
    [r0, r1, r2, r3] = STORM.rain;
  return { round, quick, az: fromOf(round) * RAD, g0, g1, r0, r1, r2, r3, bolts: boltsOf(round).filter((b) => !b.far).map((b) => b.at) };
}

// ---- 道から外れて歩く線 ----
/** 点の並び（3 次の曲線を折れ線にした物。4 点ずつ、いくつかをつなぐ）。at(d) は、始めから d m の所と向き。 */
class Track {
  constructor(...curves) {
    this.p = [];
    this.l = [0];
    if (typeof curves[0][0] === 'number') curves = [curves];
    for (const [p0, p1, p2, p3] of curves)
      for (let n = this.p.length ? 1 : 0; n <= 18; n++) {
        const t = n / 18,
          u = 1 - t,
          q = [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]),
          last = this.p.at(-1);
        if (last) this.l.push(this.l.at(-1) + Math.hypot(q[0] - last[0], q[1] - last[1]));
        this.p.push(q);
      }
    this.length = this.l.at(-1);
  }

  at(d) {
    let i = 1;
    while (i < this.p.length - 1 && d > this.l[i]) i++;
    const a = this.p[i - 1],
      b = this.p[i],
      k = clamp((d - this.l[i - 1]) / (this.l[i] - this.l[i - 1] || 1));
    return [mix(a[0], b[0], k), mix(a[1], b[1], k), Math.atan2(b[0] - a[0], b[1] - a[1])];
  }
}
/** 速さ v で length を進む秒 time と、始めから t 秒の道のり d(t)・速さ v(t)。from は始めの速さ（m/s）、to は終わりで止まるか。 */
function paceOf(length, v, from, to) {
  const A = 2.1, // 速くなる
    B = 3, // 止まる
    v0 = Math.min(from, v);
  const need = (u) => (u * u - v0 * v0) / (2 * A) + (to ? (u * u) / (2 * B) : 0);
  let top = v;
  if (need(v) > length) top = Math.max(v0, Math.sqrt(Math.max(0, (length + (v0 * v0) / (2 * A)) / (1 / (2 * A) + (to ? 1 / (2 * B) : 0))))); // 短い道のりでは、最高の速さまで上がらない
  const t1 = (top - v0) / A,
    d1 = ((top + v0) / 2) * t1,
    slow = to ? Math.min(length - d1, (top * top) / (2 * B)) : 0,
    t3 = slow ? (2 * slow) / top : 0,
    t2 = Math.max(0, length - d1 - slow) / top,
    time = t1 + t2 + t3;
  return {
    time,
    d(t) {
      const u = clamp(t, 0, time);
      if (u < t1) return v0 * u + 0.5 * A * u * u;
      if (u <= t1 + t2) return d1 + top * (u - t1);
      return length - slow * ((time - u) / t3) ** 2;
    },
    v(t) {
      if (t < 0 || t > time) return 0;
      return t < t1 ? v0 + A * t : t <= t1 + t2 ? top : (top * (time - t)) / t3;
    },
  };
}
// 右の手のひらの行き先（形の座標。身長比）: 下ろす・頭にかざす・軒の外へ出す
export const DOWN = [-0.24, 0.8, 0.06];
const BROW = [-0.075, 1.5, 0.215],
  OUT = [-0.16, 1.12, 0.47];
/** 耳をふさぐ手の行き先（side は右 -1・左 1、e は 0 = 下ろしている 〜 1 = 耳）。 */
export const earOf = (side, e) => [side * mix(0.24, 0.112, e), mix(0.8, 1.47, e), mix(0.06, 0.035, e) + 0.16 * Math.sin(Math.PI * e)];
const between = (a, b, k) => a.map((v, n) => mix(v, b[n], k));
const ahead = (yaw, d) => [Math.sin(yaw) * d, Math.cos(yaw) * d];
const plus = (p, q) => [p[0] + q[0], p[1] + q[1]];

const GAP = 1.35, // 同じ戸口を続けて通る人の間（秒）
  MEET = 2.7; // 出て来た人が離れてから、次の人が入るまで（秒）
const STEP = 0.25, // 表の刻み（秒）
  HALT = 0.65; // 手を止める人の時計が、止める時刻より手前で止まる秒（stander の表の、ゆるめる 0.9 秒の分）
const SIZE = STORM.cycle / STEP + 1;
const HORSE = { long: 1.3, wide: 0.42 }; // 馬の、前後と左右の半分
const read = (table, s) => {
  const f = clamp(s / STEP, 0, SIZE - 1),
    n = Math.min(SIZE - 2, Math.floor(f));
  return table[n] + (table[n + 1] - table[n]) * (f - n);
};

/** 行き先を持って歩く人が、道筋の時計 u で家の中にいるなら、出て来るまでの秒。外にいるなら 0。 */
export function indoors(path, u) {
  if (!path.trip) return 0;
  const { walk, far, near, cycle, offset } = path,
    t = (((u + offset) % cycle) + cycle) % cycle;
  if (path.end[1] === 'in' && t >= walk && t < walk + far) return walk + far - t;
  if (path.home[1] === 'in' && t >= 2 * walk + far) return cycle - t;
  return 0;
}

/** 屋根の無い行き先（高札の前・門の前の拝み）に立っている人が、引き返し始めるまでの秒。向き直り終える前と、ほかの時は 0。 */
function standing(path, u) {
  if (!path.trip || (path.end[1] !== 'read' && path.end[1] !== 'pray')) return 0;
  const { walk, cycle, offset } = path,
    t = ((((u + offset) % cycle) + cycle) % cycle) - walk;
  return t >= 0.8 ? Math.max(0, path.end[0] - t) : 0;
}

export class Shower {
  constructor() {
    this.stirred = false; // 夕立で、人の時計がずれたことがあるか
    this.now = null; // いまの巡り { marks, T0（人の時計での、巡りの始まり）, table… }
    this.houses = null;
  }

  /** 人と軒のデータを受け取る。who(i) は、その人の役柄・体・雨具（people.js が渡す）。rigs は昼の乗り物の組。 */
  load(data, paths, who, rigs = []) {
    this.rigs = rigs;
    this.data = data;
    this.paths = paths;
    this.who = who;
    this.now = null;
    this.ame = new Map(Object.entries(data?.ame || {}).map(([k, v]) => [Number(k), v]));
    // 軒: 立ち所の並びのもと・通りの側への向き・並びの向き
    this.houses = (data?.noki || []).map(([x, y, yaw, slots, door, reach = 8.5], n) => {
      // reach: 前の何 m までの道から走り込めるか（高札場の台が前を塞ぐ軒は、短い）
      const a = yaw * RAD;
      return { n, x, y, yaw: a, out: [Math.sin(a), Math.cos(a)], along: [Math.cos(a), -Math.sin(a)], slots, door, reach };
    });
    this.cells = new Map();
    for (const h of this.houses) {
      const key = Math.floor(h.x / 10) * 4096 + Math.floor(h.y / 10);
      (this.cells.get(key) || this.cells.set(key, []).get(key)).push(h);
    }
  }

  /**
   * 空模様を受け取り、巡りが変わったら段取りを組み直す。sky は { storm, since }（main.js の weather）か null。seconds は人の時計。
   * 時刻が飛んだとき（人の時計と空の時計の差が変わったとき）も、組み直す。lags は人ごとの時計の遅れ（People.waits）。
   */
  tune(sky, seconds, lags) {
    const live = !!this.houses?.length && sky?.storm?.from != null;
    if (!live) {
      if (this.now) this.close(lags);
      return;
    }
    const since = Math.max(0, sky.since),
      round = Math.floor(since / STORM.cycle),
      s = since - round * STORM.cycle,
      T0 = seconds - s;
    const old = this.now;
    if (old && old.marks.round === round && Math.abs(old.T0 - T0) < 1) {
      old.s = seconds - old.T0; // 空の時計とのわずかなずれは、人の時計の側に合わせる
      // 段取りは重いので、雲が湧く前に、少しずつ組み立てておく
      if (!old.plans && old.s > 2 && old.s < old.marks.g0 - 1) this.build(2.5);
      return;
    }
    const next = old && round === old.marks.round + 1 && Math.abs(old.T0 + STORM.cycle - T0) < 1;
    if (old) next ? this.close(lags) : (this.now = null);
    const start = next ? old.T0 + STORM.cycle : T0;
    this.now = { marks: marksOf(round), T0: start, s: seconds - start, plans: null, lags, work: null };
  }

  /** 巡りが終わった: 雨宿りで失った時間を、その人の時計の遅れへ移す。 */
  close(lags) {
    const { plans } = this.now;
    this.now = null;
    if (!plans) return;
    for (const [i, p] of plans) {
      const lost = p.table ? STORM.cycle - p.table[SIZE - 1] : 0;
      if (Math.abs(lost) < 1e-6) continue;
      const w = lags.get(i) || { lag: 0, held: 0, ease: 1 };
      w.lag += lost;
      lags.set(i, w);
    }
  }

  /** 夕立の間（雲が湧き始めてから、みんながもとに戻るまで）か。 */
  get on() {
    return !!this.now && this.now.s >= this.now.marks.g0 - 1;
  }

  /** 全員の足取りを組み立てる（巡りに 1 度）。budget（ミリ秒）があれば、その分だけ進める。 */
  build(budget = Infinity) {
    const now = this.now,
      t0 = budget < Infinity ? performance.now() : 0;
    now.work ||= this.plan();
    while (!now.work.next().done) if (budget < Infinity && performance.now() - t0 > budget) return;
    now.plans = now.draft;
    this.stirred = true;
  }

  *plan() {
    const { marks, T0, lags } = this.now;
    const plans = (this.now.draft = new Map());
    this.now.taken = new Map(); // 軒の番号 → ふさがった立ち所
    this.now.doors = new Map(); // 戸口・門 → 人の通る時刻
    this.now.moves = []; // もう決まった、道を外れて歩く線
    // だれも急がないときの、時計の進み（雲が湧いてから、雨が上がるまで、少し急ぐ）
    const hurry = new Float32Array(SIZE);
    for (let n = 1; n < SIZE; n++) {
      const { cloud, rain } = stormAt(marks.round * STORM.cycle + (n - 0.5) * STEP);
      hurry[n] = hurry[n - 1] + STEP * Math.max(smooth((cloud - 0.3) / 0.4) * ((n - 0.5) * STEP < marks.r2 ? 1 : 0), rain);
    }
    // 乗り物の通る所（この前を横切って走らない）。cars は、組ごとの [東, 北, 向き] の表と、動き回る範囲
    // 馬も、人をよけて止まれないので、同じ表に入れる（家の中にいる間の早馬は除く）
    this.now.cars = [];
    const horses = [...this.paths.values()].filter((path) => path.horse || path.gallop);
    for (const rig of [...(this.rigs || []), ...horses]) {
      const at = new Float32Array(3 * SIZE),
        size = horses.includes(rig) ? HORSE : rig.kind === 'kago' ? KAGO : CART;
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let n = 0; n < SIZE; n++) {
        const q = size === HORSE ? motionAt(rig, T0 + n * STEP) : rigAt(rig, T0 + n * STEP);
        at.set(q.hidden ? [1e6, 1e6, 0] : [q.x, q.y, q.yaw], 3 * n);
        if (!q.hidden) [x0, x1, y0, y1] = [Math.min(x0, q.x), Math.max(x1, q.x), Math.min(y0, q.y), Math.max(y1, q.y)];
        if (n % 160 === 0) yield -1;
      }
      if (x1 >= x0) this.now.cars.push({ at, long: size.long, half: size.wide, mid: [(x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0) / 2 + 4] });
    }
    const groups = new Map(); // 遊びの組・立ち話の組 → 組の全員の番号（そろって戻る）
    for (const [i, path] of this.paths) {
      const w = this.who(i);
      if (!w || w.post || path.leader != null || path.tsure != null) continue;
      const c0 = T0 - (lags.get(i)?.lag ?? 0);
      yield i;
      if (path.mise != null) plans.set(i, this.keeper(i, path, marks));
      else if (path.points && !path.gear?.endsWith('uma') && !path.horse) {
        const p = this.walker(i, path, c0, w, marks, hurry);
        plans.set(i, p);
        if (path.chat != null) this.join(groups, 'c' + path.points.at(-1).map((v) => Math.round(v / 3)).join(), i);
      } else if (path.idle || path.game || path.play || path.kotoro || path.maki || path.gear?.endsWith('uma')) {
        const p = this.stander(i, path, c0, w, marks);
        if (!p) continue;
        plans.set(i, p);
        const key = path.game ? 'g' + path.game.id : path.play ? 'p' + path.play : path.kotoro ? 'k' + path.kotoro : null;
        if (key) this.join(groups, key, i);
      }
    }
    // 人の道筋を持たない、ただ立っている人
    for (const [i] of this.ame) if (!plans.has(i) && !this.paths.has(i)) plans.set(i, this.stander(i, null, T0, this.who(i), marks));
    yield* this.schedule([...plans.values()].filter((p) => p.off?.still));
    // 組は、いちばん遅い子に合わせて、そろって再開する
    for (const list of groups.values()) this.together(list, plans, marks);
  }

  /**
   * その場にいる人の、走り出す時刻と戻る時刻を決める。隣どうしで立つ 2 人は、奥の人が先に着き、手前の人が先に出る（立っている人を通り抜けない）。
   * 同じ戸口・門は 1 人ずつ。乗り物や、先に決まった人の線に重なるときは、少し遅らせる。
   */
  *schedule(list) {
    const cells = new Map();
    for (const p of list) {
      const k = Math.floor(p.off.x / 4) * 65536 + Math.floor(p.off.y / 4);
      (cells.get(k) || cells.set(k, []).get(k)).push(p);
      p.off.after = { out: [], back: [] };
    }
    // track が、o の立つ所を通るか
    const over = (track, o) => track.p.some(([x, y], n) => n > 1 && n < track.p.length - 2 && Math.hypot(x - o.x, y - o.y) < 0.55);
    for (const p of list)
      for (const dx of [-4, 0, 4])
        for (const dy of [-4, 0, 4])
          for (const q of cells.get(Math.floor((p.off.x + dx) / 4) * 65536 + Math.floor((p.off.y + dy) / 4)) || []) {
            if (q === p || Math.hypot(q.off.x - p.off.x, q.off.y - p.off.y) > 2.2) continue;
            if (over(q.off.back, p.off)) p.off.after.back.push(q); // q の帰り道が p の所を通るなら、p は q が着いてから
            if (over(q.off.out, p.off)) q.off.after.out.push(p); // q の行きの道が p の所を通るなら、q は p が出てから
          }
    for (const way of ['out', 'back']) {
      const done = new Set();
      const visit = (p) => {
        if (done.has(p)) return;
        done.add(p);
        for (const q of p.off.after[way]) visit(q);
        this.fix(p, way);
      };
      for (const p of [...list].sort((a, b) => a.off.want[way] - b.off.want[way])) {
        visit(p);
        yield p.i;
      }
    }
  }

  fix(p, way) {
    const o = p.off,
      out = way === 'out',
      [track, pace] = out ? [o.out, o.go] : [o.back, o.home],
      door = out ? pace.time : 0; // 戸口を通る時刻（始めから）
    let t = o.want[way];
    for (const q of o.after[way]) if (q.off.set?.[way]) t = Math.max(t, out ? q.off.sD + 0.7 : q.off.sB + 0.9 - pace.time);
    for (let n = 0; ; n++) {
      if (o.door) t = this.vacant(o.E, t + door, out ? 'in' : 'out') - door;
      if (o.gate) t = this.vacant(o.gate.at, t + o.gate[way], out ? '>' : '<', o.gate.gap[way]) - o.gate[way];
      if (n > 30 || !(this.busy(track, pace, t) || (n < (out ? 7 : 16) && this.crowded(track, pace, t)))) break;
      t += 0.4;
    }
    if (o.door) this.pass(o.E, t + door, out ? 'in' : 'out');
    if (o.gate) this.pass(o.gate.at, t + o.gate[way], out ? '>' : '<');
    this.mark(track, pace, t);
    o.set = { ...o.set, [way]: true };
    if (out) {
      if (!p.table) o.sC += t - o.want.out;
      o.sD = o.sA = t;
      o.sE = t + pace.time;
    } else {
      o.sGo = t;
      o.sB = o.sR = t + pace.time + 0.6; // 着いてから、向き直る
    }
  }

  /**
   * 戸口（門）[x, y] を通りたい時刻 t から、前の人と gap 秒より空いた、いちばん早い時刻。kind は、入る 'in'・出る 'out'・門の行き '>'・門の帰り '<'。
   * 戸口では、出る人が先のとき、入る人は表で鉢合わせないように、その人が離れるまで（MEET 秒）待つ。門は、行きと帰りがすれ違ってよい。
   */
  vacant([x, y], t, kind, gap = GAP) {
    const gate = kind === '>' || kind === '<',
      used = [];
    for (const dx of [-3, 0, 3])
      for (const dy of [-3, 0, 3])
        for (const q of this.now.doors.get(Math.floor((x + dx) / 3) * 65536 + Math.floor((y + dy) / 3)) || []) if (Math.hypot(q[0] - x, q[1] - y) < 1.7 && (gate ? q[3] === kind : q[3] === 'in' || q[3] === 'out')) used.push(q);
    const clash = (q) => {
      const d = t - q[2];
      if (kind === 'in' && q[3] === 'out') return d > -gap + 1e-6 && d < MEET - 1e-6;
      if (kind === 'out' && q[3] === 'in') return d > -MEET + 1e-6 && d < gap - 1e-6;
      return Math.abs(d) < gap - 1e-6;
    };
    while (used.some(clash)) t += 0.25 * gap;
    return t;
  }

  /** その時刻に戸口（門）を通る、と決める。 */
  pass([x, y], t, kind) {
    const key = Math.floor(x / 3) * 65536 + Math.floor(y / 3);
    (this.now.doors.get(key) || this.now.doors.set(key, []).get(key)).push([x, y, t, kind]);
    return t;
  }

  /** 決まった線を覚える（あとの人が、重ならないように）。 */
  mark(track, pace, s0) {
    const x = track.p.map((q) => q[0]),
      y = track.p.map((q) => q[1]);
    this.now.moves.push({ track, pace, s0, s1: s0 + pace.time, box: [Math.min(...x) - 0.5, Math.max(...x) + 0.5, Math.min(...y) - 0.5, Math.max(...y) + 0.5] });
  }

  /** 線 track を、時刻 s0 から pace で進むと、先に決まった人と 0.5 秒より長く重なるか。 */
  crowded(track, pace, s0) {
    const s1 = s0 + pace.time,
      [a, b] = [track.p[0], track.p.at(-1)];
    for (const m of this.now.moves) {
      if (m.s1 < s0 || m.s0 > s1 || Math.max(a[0], b[0]) < m.box[0] || Math.min(a[0], b[0]) > m.box[1] || Math.max(a[1], b[1]) < m.box[2] || Math.min(a[1], b[1]) > m.box[3]) continue;
      let n = 0;
      for (let t = Math.max(s0, m.s0); t <= Math.min(s1, m.s1); t += 0.25) {
        const p = track.at(pace.d(t - s0)),
          q = m.track.at(m.pace.d(t - m.s0));
        n = Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.46 ? n + 1 : 0;
        if (n > 1) return true;
      }
    }
    return false;
  }

  join(groups, key, i) {
    (groups.get(key) || groups.set(key, []).get(key)).push(i);
  }

  together(list, plans, marks) {
    const all = list.map((i) => [i, plans.get(i)]).filter(([, p]) => p?.table);
    if (all.some(([, p]) => p.off?.still)) {
      // 遊びと稽古: 全員が戻ったら始める（屋根の下で手を止めていた人も、いっしょに）
      const back = Math.max(...all.map(([, p]) => p.off?.sB ?? 0)) + 0.8;
      for (const [, p] of all) {
        if (p.off) p.off.sR = back;
        for (let n = Math.ceil(back / STEP); n < SIZE; n++) p.table[n] = p.table[n - 1] + STEP * smooth((n * STEP - back) / 0.8);
      }
      return;
    }
    // 立ち話で行き会う 2 人: 失う時間をそろえる（また同じ所で行き会える）
    if (all.some(([, p]) => p.kind !== 'eave')) {
      // どちらかに軒が無ければ、2 人とも、いつものとおりにする
      for (const [i, p] of all) {
        this.now.taken.get(p.off?.h.n)?.delete(p.off.s);
        plans.delete(i);
      }
      return;
    }
    const lost = all.map(([, p]) => STORM.cycle - p.table[SIZE - 1]),
      most = Math.max(...lost);
    all.forEach(([i, p], n) => {
      if (most - lost[n] > 0.05) plans.set(i, this.walker(i, this.paths.get(i), p.c0, this.who(i), marks, null, most - lost[n], p));
    });
  }

  // ---- 歩いている人 ----
  /** 道の先の軒（door なら戸口）を探す。u0 は道筋の時計、v は道筋の速さ、far は先を見る道のり（m）。 */
  seek(i, path, u0, v, door, far) {
    let best = null;
    for (let d = 0; d <= far; d += 1.2) {
      if (best && d > best.score) break;
      const u = u0 + d / v;
      if (indoors(path, u) || (path.trip && indoors(path, u + 1))) break;
      const q = motionAt(path, u),
        cx = Math.floor(q.x / 10),
        cy = Math.floor(q.y / 10);
      for (let ix = -1; ix <= 1; ix++)
        for (let iy = -1; iy <= 1; iy++)
          for (const h of this.cells.get((cx + ix) * 4096 + cy + iy) || []) {
            const dx = q.x - h.x,
              dy = q.y - h.y,
              front = dx * h.out[0] + dy * h.out[1],
              side = dx * h.along[0] + dy * h.along[1];
            if (front < 0.7 || front > h.reach) continue;
            const used = this.now.taken.get(h.n);
            if (door) {
              if (h.door == null || Math.abs(h.door - side) > 1.4 || (used?.door ?? 0) >= 2) continue;
              const score = d + 1.4 * front + 5 * chance(i, 40 + (h.n % 7));
              if (!best || score < best.score) best = { score, h, s: h.door, u, front };
              continue;
            }
            for (const s of h.slots) {
              const off = Math.abs(s - side);
              if (off > 1.6 || used?.has(s)) continue;
              const score = d + 1.4 * front + 1.2 * off + 6 * chance(i, 40 + (h.n % 7)) + 0.8 * (used?.size ?? 0);
              if (!best || score < best.score) best = { score, h, s, u, front };
            }
          }
    }
    return best;
  }

  /** 歩いている人の 1 巡り。wait は余分に待つ秒（立ち話の相手にそろえる）、like は、軒と時刻をそのまま使う前の組み立て。 */
  walker(i, path, c0, w, marks, hurry, wait = 0, like = null) {
    const { g0, g1, r0, r2, r3, quick } = marks,
      h = (k) => chance(i, k + 31 * (marks.round % 5));
    if (like) hurry = like.hurry;
    const base = path.speed || 1,
      fast = w.horse || path.chat != null ? 0 : w.elder ? 0.04 : w.rank ? 0.07 : 0.12 + 0.12 * h(2) + (quick ? 0.08 : 0);
    // 足を止めて空を見上げる人（3 人に 1 人）
    const gaze = !w.horse && path.chat == null && h(3) < 0.34 ? { at: mix(g0 + 0.35 * (g1 - g0), g1 - 1, h(4)), hold: 1.8 + 1.6 * h(5) } : null;
    // 降り出してから、気づいて動き出すまで
    const sD = r0 + (quick ? 0.2 + 1.8 * h(6) : 0.6 + 3.4 * h(6));
    const open = w.carry;
    const run = w.kid ? 2.4 : w.role === 'komori' ? 1.6 : w.elder ? 1.15 : w.rank ? 1.65 : w.woman ? 1.95 : 2.3;
    const p = { kind: 'go', i, c0, hurry, gaze, sD, run: run + 0.3 * (h(7) - 0.5), open, lend: Infinity, table: new Float32Array(SIZE), off: null, dash: null, dry: r3 - 2.5 + 7 * h(8) + wait };
    const T = p.table;
    let mode = 0, // 0 降る前・1 走る・2 ふつう
      rate = 1,
      u = 0;
    for (let n = 1; n < SIZE; n++) {
      const s = (n - 0.5) * STEP;
      if (p.off && s >= p.off.sA && n * STEP < p.off.sB) {
        T[n] = p.off.uA;
        continue;
      }
      if (p.off && !p.off.done && n * STEP >= p.off.sB) {
        p.off.done = true;
        rate = 1;
        u = p.off.uB + (n * STEP - p.off.sB);
        T[n] = u;
        mode = 2;
        continue;
      }
      if (mode === 0 && s >= sD) {
        mode = 2;
        const inside = indoors(path, c0 + u);
        if (!inside && !open && !w.horse) mode = this.shelter(p, i, path, w, u, marks, wait, like) ? 1 : 2;
      }
      // 雨具の無い人は、雨の間は家から出ない
      const inn = !p.off && !open && s > r0 - 4 && s < p.dry ? indoors(path, c0 + u) : 0;
      if (inn && w.hand && w.free) p.lend = Math.min(p.lend, s); // 家から、傘を持って出て来る
      const left = !w.gear && !w.hand ? inn : 0,
        stay = left > 0 && left < STEP * 1.7;
      if (stay) {
        T[n] = u;
        rate = 0;
        continue;
      }
      let goal = 1 + (hurry ? ((hurry[n] - hurry[n - 1]) / STEP) * fast : 0);
      if (gaze && s > gaze.at && s < gaze.at + gaze.hold) goal = 0;
      if (mode === 1) goal = p.run / base;
      if (p.dash && s >= sD && s < r2 + 6 && !indoors(path, c0 + u)) goal = p.dash / base;
      rate += clamp(goal - rate, -STEP * (goal === 0 ? 2.2 : 3.4) * Math.max(1, rate), STEP * (mode === 1 || p.dash ? 5 : 2));
      let next = u + rate * STEP;
      // 屋根の無い所で読む・拝む人は、降って来たら切り上げて、走って帰る（読み終えて向き直るところへ、時計を進める）
      const rest = p.dash && !p.cut && s >= sD && s < r2 ? standing(path, c0 + next) : 0;
      if (rest) {
        p.cut = { s: n * STEP, from: u, to: next };
        next += rest;
      }
      if (p.off && !p.off.done && next >= p.off.uA) {
        // 道を外れる所に着いた（表の刻みに合わせる）。乗り物が来ていれば、通り過ぎるまで待つ
        const held = this.leave(p, path, n * STEP, Math.min(p.run, rate * base));
        T[n] = u = held ? Math.min(next, p.off.uA - 1e-4) : p.off.uA;
        rate = 0;
        if (!held) mode = 2;
        continue;
      }
      T[n] = u = next;
    }
    return p;
  }

  /** 降り出したときに、どうするかを決める。軒へ行くなら真。 */
  shelter(p, i, path, w, u, marks, wait, like) {
    const { quick } = marks,
      h = (k) => chance(i, k + 31 * (marks.round % 5));
    const v = path.speed || 1,
      now = motionAt(path, p.c0 + u);
    // 家まで近い人は、そのまま走って帰る
    const home = path.trip ? this.toHome(path, p.c0 + u) : Infinity;
    const gear = w.gear && !w.pole && !w.kid && h(9) < 0.85;
    if (like?.off) {
      p.off = { ...like.off, done: false, sB: 1e9, sA: 1e9 };
      p.kind = like.kind;
      return true;
    }
    if (path.chat == null && (home < (gear ? 14 : 38) || w.pole)) {
      p.kind = 'dash';
      p.dash = w.pole ? 1.45 + 0.35 * h(11) : p.run;
      return false;
    }
    const spot = (gear && this.seek(i, path, p.c0 + u, v, true, 26)) || this.seek(i, path, p.c0 + u, v, false, quick ? 30 : 34);
    if (!spot) {
      if (path.chat != null) return false;
      p.kind = 'dash';
      p.dash = w.rank ? 1.5 : 0.82 * p.run;
      return false;
    }
    const door = spot.s === spot.h.door && !spot.h.slots.includes(spot.s);
    const used = this.now.taken.get(spot.h.n) || this.now.taken.set(spot.h.n, new Set()).get(spot.h.n);
    if (door) used.door = (used.door ?? 0) + 1;
    else used.add(spot.s);
    // 線を外れる所と、戻る所（軒の真ん前の、少し手前と少し先）
    const uQ = spot.u - p.c0,
      lead = (0.9 + 0.55 * spot.front) / v;
    let uA = Math.max(u + 0.02, uQ - lead),
      uB = uQ + lead;
    if (indoors(path, p.c0 + uB) || (path.trip && Math.hypot(...['x', 'y'].map((k) => motionAt(path, p.c0 + uB)[k] - motionAt(path, p.c0 + uQ)[k])) < 0.3)) uB = uQ;
    if (now.speed === 0) uA = uB = u + 0.02; // 店先で立ち止まっている人は、同じ所へ戻る
    p.kind = door ? 'change' : 'eave';
    p.off = { h: spot.h, s: spot.s, door, uA, uB, sA: 1e9, sB: 1e9, done: false };
    return true;
  }

  toHome(path, u) {
    const { walk, far, cycle, offset, speed } = path,
      t = (((u + offset) % cycle) + cycle) % cycle;
    if (t < walk && path.end[1] === 'in') return (walk - t) * speed;
    if (t >= walk + far && t < 2 * walk + far && path.home[1] === 'in') return (2 * walk + far - t) * speed;
    return Infinity;
  }

  /** 線を外れて軒へ行き、雨が上がったら戻る。sA は外れる時刻、v0 はそのときの速さ。乗り物にぶつかるときは、外れずに真を返す。 */
  leave(p, path, sA, v0) {
    const o = p.off,
      { h, s, door } = o,
      a = motionAt(path, p.c0 + o.uA),
      b = motionAt(path, p.c0 + o.uB);
    const at = (d) => [h.x + h.along[0] * s + h.out[0] * d, h.y + h.along[1] * s + h.out[1] * d];
    const E = at(door ? -1.05 : 0),
      near = at(door ? 1.5 : 1.15);
    const reach = Math.hypot(E[0] - a.x, E[1] - a.y),
      still = a.speed === 0;
    const out = new Track([a.x, a.y], plus([a.x, a.y], ahead(a.yaw, still ? 0.05 : 0.36 * reach)), near, E),
      go = paceOf(out.length, p.run, v0, !door);
    if ((p.tries = (p.tries ?? 0) + 1) < 40 && (this.busy(out, go, sA) || (p.tries < 8 && (this.crowded(out, go, sA) || (door && this.vacant(E, sA + go.time, 'in') > sA + go.time))))) return true;
    this.mark(out, go, sA);
    if (door) this.pass(E, sA + go.time, 'in');
    o.out = out;
    o.go = go;
    o.sA = sA;
    o.sE = sA + o.go.time;
    // 戸口へ入った人は、雨具を着けて出て来る。軒の人は、上がるまで待つ
    const ready = door ? o.sE + 7 + 7 * chance(p.i, 12) : Math.max(o.sE + 3, p.dry);
    // 戻る線に乗り物がいれば、通り過ぎるまで待つか、少し先（手前）へ戻る。止まって荷を下ろしている車は、よけて戻る
    let best = null;
    for (const more of b.speed ? [0, 2.5, 5, 7.5, -2.5] : [0]) {
      const uB = o.uB + more / (path.speed || 1),
        q = more ? motionAt(path, p.c0 + uB) : b;
      if (more && (uB <= o.uA || !q.speed || indoors(path, p.c0 + uB) || Math.abs(Math.hypot(q.x - b.x, q.y - b.y) - Math.abs(more)) > 0.6)) continue;
      const back = new Track(E, near, plus([q.x, q.y], ahead(q.yaw, q.speed === 0 ? 0.05 : -0.36 * reach)), [q.x, q.y]),
        home = paceOf(back.length, Math.max(0.9, Math.min(1.3, path.speed || 1)), door ? 9 : 0, q.speed === 0);
      let sB = Math.ceil((ready + home.time) / STEP) * STEP, // 戻る時刻も、表の刻みに合わせる
        n = 0;
      while (n < 40 && (this.busy(back, home, sB - home.time) || (n < 24 && (this.crowded(back, home, sB - home.time) || (door && this.vacant(E, sB - home.time, 'out') > sB - home.time))))) (sB += STEP), n++;
      const score = n * STEP + 0.15 * Math.abs(more);
      if (!best || score < best.score) best = { score, uB, q, back, home, sB };
      if (!n) break;
    }
    Object.assign(o, { uB: best.uB, back: best.back, home: best.home, sB: best.sB, sGo: best.sB - best.home.time });
    this.mark(o.back, o.home, o.sGo);
    if (door) this.pass(E, o.sGo, 'out');
    o.travelA = a.travel;
    o.travelB = best.q.travel - o.back.length;
    o.yawB = best.q.yaw;
    o.from = Math.atan2(h.out[0], h.out[1]);
    return false;
  }

  /** 線 track を、時刻 s0 から pace で進むと、駕籠や大八車の前後に割り込むか（1.6 秒の余裕を見る）。 */
  busy(track, pace, s0) {
    const { cars } = this.now;
    if (!cars?.length) return false;
    for (let t = 0; t <= pace.time; t += 0.25) {
      const [x, y] = track.at(pace.d(t));
      for (const c of cars) {
        if (Math.abs(x - c.mid[0]) > c.mid[2] || Math.abs(y - c.mid[1]) > c.mid[2]) continue;
        for (const ahead of [-0.4, 0, 0.8, 1.6]) {
          const n = 3 * clamp(Math.round((s0 + t + ahead) / STEP), 0, SIZE - 1),
            dx = x - c.at[n],
            dy = y - c.at[n + 1],
            sin = Math.sin(c.at[n + 2]),
            cos = Math.cos(c.at[n + 2]);
          if (Math.abs(dy * sin - dx * cos) < c.half + 0.45 && Math.abs(dx * sin + dy * cos) < c.long + 0.5) return true;
        }
      }
    }
    return false;
  }

  // ---- その場にいる人・遊ぶ子 ----
  stander(i, path, c0, w, marks) {
    const to = this.ame.get(i),
      { g0, g1, r0, r3, quick } = marks;
    const group = path?.game ? path.game.id : path?.play ? Math.round(path.play[0]) : path?.kotoro ? Math.round(path.kotoro[0]) : i,
      h = (k) => chance(group, k + 31 * (marks.round % 5)),
      own = (k) => chance(i, k + 31 * (marks.round % 5));
    const moving = !!(path && !path.idle); // 遊びの時計を止める人
    if (!to || path?.mizu) return path?.idle || path?.mizu ? { kind: 'keep', i, c0, still: true, h: own(3) } : null;
    // 手を止める（遊ぶ子は、組でそろって）→ 空を見る → 降り出して走る
    // 水まきの子は、店の者が覆いを持って出て来る前に、同じ戸口から入り終える（三把イネの回は、すぐに気づく）
    let sC = path?.maki ? g0 + (quick ? 1.6 + 2.2 * own(1) : 4 + 11 * own(1)) : quick ? r0 - 2.6 + 1.2 * h(1) : mix(g1 - 6, r0 - 3, h(1));
    const kit = path?.game && SHIGOTO_AME[path.game.kind];
    if (kit) {
      // 弓と鉄炮の稽古は、雲を見て、切りのよい所で止める（下の表が止まるのは、sC より HALT 秒ぶん手前の時計）
      const [ago, next] = kit.kiri(kumiAt(path.game, c0 + sC - HALT));
      sC += sC - ago > g0 + 1 ? -ago : next;
    }
    const order = path?.game?.order ?? path?.order ?? 0; // 組の子は、少しずつずれて走り出す
    // 店の者は、雲を見て、覆いを取りに入る（代わりの人が、覆いを持って出て来る）
    const clerk = path?.idle === 'clerk';
    const sD = path?.maki ? sC + 0.6 : kit ? sC + 2.2 + 0.4 * own(2) + 0.5 * order : clerk ? g0 + 0.4 + 0.8 * own(2) : r0 + (quick ? 0.1 + 1.2 * own(2) : 0.5 + 2.6 * own(2)) * (order ? 0.4 : 1) + 0.55 * order;
    const table = moving ? new Float32Array(SIZE) : null;
    if (table) for (let n = 1; n < SIZE; n++) table[n] = table[n - 1] + STEP * (1 - smooth(((n - 0.5) * STEP - sC + 1.1) / 0.9));
    const m = path ? motionAt(path, c0 + (moving ? table[SIZE - 1] : sD)) : null;
    if (kit && Math.hypot(to[0] - m.x, to[1] - m.y) < 0.3) return { kind: 'keep', i, c0, still: true, table, sC, h: own(3) }; // 行き先が自分の所: 屋根の下で、手を止めて待つ
    const [x, y, yaw] = moving ? [m.x, m.y, m.yaw] : (path?.home ?? [this.data.people[i][0], this.data.people[i][1], this.data.people[i][2] * RAD]);
    const run = w.kid ? 2.5 : w.elder ? 1.1 : w.rank || w.role === 'bannin' ? 1.0 : w.woman ? 1.9 : 2.2;
    const E = [to[0], to[1]],
      face = to[2] * RAD,
      door = !!to[3];
    const o = { still: true, door, sC: moving ? sC : m?.stance ? sD - 0.9 : sD, sD, x, y, yaw, stance: m?.stance ?? null, seat: m?.seat, travelA: m?.travel ?? 0, from: door ? face : face };
    let via = to.length > 4 ? [to[4], to[5]] : null; // 境内の門など、途中で通る所
    if (via) {
      // 門は、まん中から少し左右に寄って通る
      const a = Math.atan2(E[0] - x, E[1] - y),
        d = 0.36 * (2 * own(6) - 1);
      via = [via[0] + Math.cos(a) * d, via[1] - Math.sin(a) * d];
    }
    const reach = via ? Math.hypot(via[0] - x, via[1] - y) + Math.hypot(E[0] - via[0], E[1] - via[1]) : Math.hypot(E[0] - x, E[1] - y),
      aim = via ? Math.atan2(via[0] - x, via[1] - y) : Math.atan2(E[0] - x, E[1] - y);
    const outward = door ? face + Math.PI : face; // 通りの側
    const near = plus(E, ahead(outward, Math.min(1.1, 0.4 * reach)));
    const inside = door ? plus(E, ahead(face, 1.25)) : E;
    if (via) {
      // 門のまん中を通る向きは、前後の線の向きの間
      const a1 = Math.hypot(via[0] - x, via[1] - y),
        a2 = Math.hypot(E[0] - via[0], E[1] - via[1]),
        turn = wrap(Math.atan2(E[0] - via[0], E[1] - via[1]) - aim),
        mid = aim + 0.5 * turn,
        k = Math.min(1.6, 0.3 * a1, 0.3 * a2);
      const one = [[x, y], plus([x, y], ahead(aim, 0.4 * a1)), plus(via, ahead(mid, -k)), via],
        two = [via, plus(via, ahead(mid, k)), near, inside];
      o.out = new Track(one, two);
      o.back = new Track([...two].reverse(), [...one].reverse());
    } else {
      o.out = new Track([x, y], plus([x, y], ahead(aim, 0.3 * reach)), near, inside);
      o.back = new Track(inside, near, plus([x, y], ahead(aim, 0.3 * reach)), [x, y]);
    }
    const late = Math.min(1, reach / 6);
    o.go = paceOf(o.out.length, path?.maki ? 1.0 : Math.max(0.7, run * (0.45 + 0.55 * late)), 0, !door);
    o.home = paceOf(o.back.length, w.kid ? 1.9 : 0.95, door ? 9 : 0, true);
    // 走り出したい時刻と、戻りたい時刻。まわりの人と合わせて、あとで決める（schedule）
    o.want = { out: sD, back: path?.maki ? 198 + 14 * own(4) : clerk ? 214 + 4 * own(4) : r3 + (moving ? 4 + 8 * h(4) : 1 + 9 * own(4)) };
    o.E = E;
    if (via) {
      const when = (pace, d) => {
        let t = 0;
        while (t < pace.time && pace.d(t) < d) t += 0.1;
        return t;
      };
      const first = o.out.l[18]; // 門までの道のり
      o.gate = { at: [to[4], to[5]], out: when(o.go, first), back: when(o.home, o.back.length - first), gap: { out: 0.55, back: w.kid ? 0.5 : 0.95 } };
    }
    o.travelB = -o.back.length;
    return { kind: door ? 'home' : 'eave', i, c0, still: true, table, off: o, h: own(3) };
  }

  /** 店の者: 降り出しに出て来て、雨覆いを張り出し、上がったら畳んで入る。ふだんは家の中。 */
  keeper(i, path, marks) {
    const h = (k) => chance(i, k + 31 * (marks.round % 5)),
      [x, y, yaw, wide] = this.data.mise[path.mise],
      a = yaw * RAD,
      out = [Math.sin(a), Math.cos(a)],
      along = [Math.cos(a), -Math.sin(a)];
    const [dx, dy] = path.door,
      side = (dx - x) * along[0] + (dy - y) * along[1] > 0 ? 1 : -1;
    const at = (s, d) => [x + along[0] * s + out[0] * d, y + along[1] * s + out[1] * d];
    const inside = [dx - out[0] * 1.1, dy - out[1] * 1.1],
      step = [dx + out[0] * 1.0, dy + out[1] * 1.0],
      stand = at(side * (wide / 2 + 0.28), 1.15);
    // 出て来て軒の端に立ち、覆いを引き出しながら 0.45 m 前へ出る（畳むときは、下がりながら押し戻す）
    const front = plus(stand, ahead(a, 0.45));
    const trip = (start, v, from, to) => {
      const go = new Track(inside, step, plus(from, ahead(a, 0.5)), from),
        back = new Track(to, plus(to, ahead(a, 0.5)), step, inside);
      const p1 = paceOf(go.length, v, 9, true),
        p2 = paceOf(back.length, v, 0, false);
      this.mark(go, p1, start);
      this.mark(back, p2, start + p1.time + 2.6);
      this.pass(path.door, start, 'out');
      this.pass(path.door, start + p1.time + 2.6 + p2.time, 'in');
      return { s0: start, from, to, go, back, p1, p2, s1: start + p1.time, s2: start + p1.time + 2.6, s3: start + p1.time + 2.6 + p2.time };
    };
    const { r0, r3, quick } = marks;
    return { kind: 'mise', i, still: true, yaw: a, side, out: trip(this.vacant(path.door, quick ? r0 - 2.4 + 1.6 * h(1) : r0 - 5 + 4.5 * h(1), 'out'), quick ? 2.3 : 1.8, stand, front), in: trip(this.vacant(path.door, r3 + 12 + 10 * h(2), 'out'), 1.1, front, stand) };
  }

  /** 駕籠と荷に、雨覆いを掛けておく間か。 */
  covered() {
    return this.on && this.now.s > this.now.marks.g1 && this.now.s < this.now.marks.r3 + 12;
  }

  /** 店先の雨覆いの出ぐあい（0 = 畳んである 〜 1 = 張り出した）。 */
  cover(n) {
    if (!this.on) return 0;
    if (!this.now.plans) this.build();
    const p = this.now.plans.get(this.data.mise[n][4]),
      { s } = this.now;
    return p ? smooth((s - p.out.s1 - 0.5) / 1.6) * (1 - smooth((s - p.in.s1 - 0.5) / 1.6)) : 0;
  }

  // ---- 毎こま ----
  /**
   * その人の、いまの姿。null なら、ふだんのとおり（motionAt）。clock は、その人の時計（人の時計 − 待った遅れ）。
   * 返す motion には、ふだんの値のほかに act（しぐさを替える。null は、手ぶらの立ち姿）・sheltered・kasa（傘）などが入る。
   */
  motion(i, path, clock) {
    if (!this.on) return null;
    const { marks } = this.now;
    if (!this.now.plans) this.build();
    const p = this.now.plans.get(i);
    if (!p) return null;
    const s = p.table || p.c0 != null ? clock - p.c0 : this.now.s;
    if (p.kind === 'mise') return this.serve(p, this.now.s);
    if (p.still) return this.standing(p, path, s, marks);
    return this.walking(p, path, s, marks);
  }

  walking(p, path, s, marks) {
    const o = p.off,
      { r0, r2 } = marks;
    let m;
    if (o && s >= o.sA && s < o.sB) m = s < o.sE ? this.going(o, s, p) : s < o.sGo ? this.waiting(o, s, p, marks) : this.leaving(o, s);
    else {
      const cut = p.cut && s < p.cut.s ? p.cut : null, // 切り上げる手前
        u = cut && s > cut.s - STEP ? mix(cut.to, cut.from, (cut.s - s) / STEP) : read(p.table, s);
      m = motionAt(path, p.c0 + u);
      if (cut && s > cut.s - 0.5) {
        // 見上げていた顔と、笠に添えた手を戻してから、向き直る
        const k = smooth((cut.s - s) / 0.45);
        for (const f of ['look', 'nod', 'stoop', 'bow']) if (m[f]) m[f] *= k;
        if (m.arms?.[-1]?.p) m.arms = { ...m.arms, [-1]: { ...m.arms[-1], p: between(DOWN, m.arms[-1].p, k) } };
      }
      const lo = o && s >= o.sB ? Math.max(s - 0.13, o.sB) : s - 0.13,
        hi = o && s < o.sA ? Math.min(s + 0.13, o.sA) : s + 0.13;
      const rate = (read(p.table, hi) - read(p.table, lo)) / (hi - lo || 1);
      if (m.speed) {
        m.speed *= rate;
        m.stride = Math.min(m.stride ?? 1, smooth(rate / 0.5));
        // 見える所で止まる人は、手前の 1 m で、走る姿をほどく
        const hot = smooth(((m.speed || 0) - 1.35) / 0.55) * (path.trip && path.end[1] !== 'in' ? smooth(m.edge ?? 9) : 1);
        if (hot && !path.horse) this.hurried(m, hot, p, s);
      }
      if (p.gaze) this.skyward(m, smooth((s - p.gaze.at + 0.2) / 0.5) * smooth((p.gaze.at + p.gaze.hold + 0.3 - s) / 0.5), marks.az, chance(p.i, 5) < 0.5);
    }
    if (p.open || s >= p.lend) this.umbrella(m, p, s, marks);
    else if (s > r0 && s < r2 + 6) m.wet = true;
    this.startle(m, p.i, s, marks);
    return m;
  }

  /** 走っている人の姿: 前かがみで小走り。半分ほどの人は、袖を頭にかざす。 */
  hurried(m, k, p, s) {
    const w = this.who(p.i);
    if (w.kid) Object.assign(m, { play: true, dash: 0.8 * k });
    else m.jog = Math.max(m.jog ?? 0, k);
    m.stoop = (m.stoop ?? 0) + 0.12 * k;
    if (w.bare && !w.kid && s > p.sD && !m.act) {
      const up = k * smooth((s - p.sD) / 0.5);
      m.act = 'te';
      m.palm = between(DOWN, BROW, up);
      m.nod = (m.nod ?? 0) + 0.5 * up;
      m.cover = up > 0.85; // 手が頭に届いている（手拭いは、この間にかぶる）
    }
  }

  going(o, s, p) {
    const t = s - o.sA,
      d = o.go.d(t),
      [x, y, yaw] = o.out.at(d),
      v = o.go.v(t);
    const m = { x, y, yaw, travel: o.travelA + d, speed: v, stride: smooth(v / 0.5), trip: true, tx: Math.sin(yaw), ty: Math.cos(yaw), edge: o.door ? Math.max(0, o.out.length - d - 0.6) : 9, off: true, run: d, rest: o.out.length - d - (o.door ? 1 : 0) };
    m.hidden = o.door && o.out.length - d < 0.55;
    if (o.still) m.yaw = o.yaw + wrap(yaw - o.yaw) * smooth(t / 0.6); // 立っていた向きから、向き直りながら走り出す
    this.hurried(m, smooth((v - 1.2) / 0.5), p, 1e9);
    return m;
  }

  leaving(o, s) {
    const t = s - o.sGo,
      d = o.home.d(t),
      [x, y, yaw] = o.back.at(d),
      v = o.home.v(t);
    const m = { x, y, yaw, travel: o.travelB + d, speed: v, stride: smooth(v / 0.5), trip: true, tx: Math.sin(yaw), ty: Math.cos(yaw), edge: o.door ? Math.max(0, d - 0.6) : 9, off: true, run: d - (o.door ? 1 : 0), rest: o.back.length - d };
    m.hidden = o.door && d < 0.55;
    if (!o.door) m.yaw = o.from + wrap(yaw - o.from) * smooth(t / 0.7);
    return m;
  }

  /** 軒下で待つ間: 通りのほうを向き、袖と裾の水を払い、空を見て、隣と話す。上がる間際に、手のひらを出して確かめる。 */
  waiting(o, s, p, marks) {
    const [x, y, yaw0] = o.out.at(o.out.length);
    if (o.door) return { x, y, yaw: o.from, hidden: true, speed: 0, stride: 0, travel: 0, off: true };
    const t = s - o.sE,
      left = o.sGo - s,
      i = p.i,
      w = this.who(i);
    const wave = (period, k) => Math.sin(TAU * (s / period + chance(i, k)));
    const beat = (period, at, wide) => {
      const u = (((s + 40 * chance(i, 20)) % period) + period) % period;
      return smooth((u - at) / 0.5) * smooth((at + wide - u) / 0.5);
    };
    const settle = smooth((t - 0.3) / 0.8) * smooth(left / 0.4);
    const brush = o.sE < marks.r0 + 1 ? 0 : smooth((t - 1) / 0.3) * smooth((4.6 - t) / 0.4) * settle, // 降り出す前に入った人は、濡れていない
      check = o.still && s > marks.r3 + 30 ? 0 : smooth((3.4 - left) / 0.5) * smooth((left - 0.5) / 0.4);
    const calm = settle * (1 - brush) * (1 - check);
    const up = calm * beat(9.5 + 3 * chance(i, 21), 2, 2.6),
      talk = calm * beat(16 + 4 * chance(i, 22), 8, 5) * (1 - up);
    const m = {
      x,
      y,
      yaw: yaw0 + wrap(o.from + 0.25 * (chance(i, 23) - 0.5) - yaw0) * smooth(t / 0.7),
      travel: o.travelA + o.out.length,
      speed: 0,
      stride: 0.35 * Math.sin(Math.PI * clamp(t / 0.7)),
      chat: 1,
      look: talk * (chance(i, 24) < 0.5 ? 0.75 : -0.75) + calm * (1 - talk) * 0.3 * wave(7.3, 25),
      nod: 0.85 * brush - 1.25 * up - 0.95 * check + talk * Math.max(0, wave(2.7, 26)) * 0.6,
      bow: 0.75 * brush * (0.6 + 0.4 * Math.sin(s * 5)),
      gesture: w.bare && !w.kid ? 0 : brush * (0.6 + 0.38 * Math.sin(s * 13)) + 1.12 * check,
      roll: 0.012 * calm * wave(5.1, 27),
      sheltered: true,
      off: true,
    };
    if (w.bare && !w.kid && (t < 5.2 || check > 0)) {
      // 頭の手を下ろして袖を払い、また下ろす。上がる間際に、軒の外へ手のひらを出す
      const wipe = [0.17 + 0.03 * Math.sin(s * 11), 0.97 + 0.13 * Math.sin(s * 5.5), 0.21];
      m.act = 'te';
      m.palm = t < 5.2 ? between(between(BROW, wipe, smooth((t - 0.35) / 0.6)), DOWN, smooth((t - 4.3) / 0.7)) : between(DOWN, OUT, check);
      m.cover = t < 0.4;
    }
    if (w.kid && chance(i, 28) < 0.45) Object.assign(m, { stance: 'crouch', depth: smooth((t - 5) / 0.8) * smooth((left - 4) / 0.8), bow: 0 });
    return m;
  }

  standing(p, path, s, marks) {
    const o = p.off,
      kit = path?.game && SHIGOTO_AME[path.game.kind],
      { g0, g1, r0, r2, az } = marks;
    let m;
    if (p.kind === 'keep' || !o || s < o.sC || s >= o.sB) {
      // ふだんのしぐさのまま（ときどき空を見る）。水たまりの子は、走りながら跳ねる
      if (!path) {
        const [x, y, yaw] = this.data.people[p.i];
        m = { x, y, yaw: yaw * RAD, travel: 0, speed: 0, stride: 0, chat: 1 };
      } else m = motionAt(path, p.table ? p.c0 + read(p.table, s) : p.c0 + s);
      if (path?.mizu) this.splash(m, p, s, marks);
      else if (!p.table || p.kind === 'keep') {
        const at = p.table ? r0 + 2 + 8 * p.h : mix(g0 + 0.3 * (g1 - g0), g1, p.h);
        this.skyward(m, (p.h < 0.75 ? 1 : 0) * smooth((s - at) / 0.6) * smooth((at + 3.2 - s) / 0.6), az, false, p.table ? 0 : 0.25);
      }
      if (s >= r0 && s < r2 + 5 && !o && !p.table) m.wet = true;
      this.startle(m, p.i, s, marks);
      return m;
    }
    if (s < o.sA) {
      // 手を止めて、空を指す・見上げる（遊ぶ子）
      const t = s - o.sC,
        w = p.table ? smooth(t / 0.7) * smooth((o.sA - s) / 0.4) : 0;
      m = { x: o.x, y: o.y, yaw: o.yaw, travel: o.travelA, speed: 0, stride: 0, chat: 1, act: null, off: true };
      if (o.stance) Object.assign(m, { stance: o.stance, seat: o.seat, depth: 1 - smooth(t / 0.7) });
      this.skyward(m, w, az, !kit && chance(p.i, 30) < 0.55, kit ? 0.4 : 0.9);
      if (path?.maki) Object.assign(m, { act: undefined, nod: -1.2 * w, gesture: 0 });
    } else if (s < o.sE) m = { ...this.going(o, s, p), act: null };
    else if (s < o.sGo) m = { ...this.waiting(o, s, p, marks), act: null };
    else {
      m = { ...this.leaving(o, Math.min(s, o.sGo + o.home.time)), act: null };
      const turn = smooth((s - o.sGo - o.home.time) / 0.6);
      if (turn) Object.assign(m, { yaw: m.yaw + wrap(o.yaw - m.yaw) * turn, stride: 0, speed: 0 });
      if (o.stance) Object.assign(m, { stance: o.stance, seat: o.seat, depth: turn });
    }
    if (path?.maki) {
      // 手桶と柄杓を持ったまま入る（道具は、手から消えない）。手を止めたときの姿から、提げた姿へ、なだらかに移り、戻って撒き始める前に、逆に移る
      const was = motionAt(path, p.c0 + (p.table ? read(p.table, o.sC) : o.sC)),
        tote = toteMaki(path, was, Math.min(s - o.sC, (o.sB ?? 1e9) - s));
      Object.assign(m, tote.motion, { act: undefined, bow: (m.bow ?? 0) + tote.keep * (was.bow ?? 0), nod: (m.nod ?? 0) + tote.keep * (was.nod ?? 0), sway: (m.sway ?? 0) + tote.keep * (was.sway ?? 0) });
    }
    if (kit) {
      // 稽古の道具は、持ったまま入る。手を止めたときの姿とは、始めと終わりの 0.7 秒で、なだらかにつなぐ
      const w = smooth((s - o.sC) / 0.7) * smooth(((o.sB ?? 1e9) - s) / 0.7);
      Object.assign(m, kit.moti(path, motionAt(path, p.c0 + read(p.table, o.sC)), w, m), { motsu: true });
    }
    if (o.stance && s >= o.sA && s < o.sGo && !m.stance) m.stance = undefined;
    if (m.act === null || m.act === undefined || m.act === 'te') this.startle(m, p.i, s, marks);
    return m;
  }

  serve(p, s) {
    const hidden = { x: 0, y: 0, yaw: 0, hidden: true, speed: 0, stride: 0, travel: 0 };
    const q = s < p.in.s0 - 1 ? p.out : p.in;
    if (s < q.s0 || s > q.s3) return hidden;
    let m;
    if (s < q.s1 || s >= q.s2) {
      const back = s >= q.s2,
        track = back ? q.back : q.go,
        pace = back ? q.p2 : q.p1,
        t = s - (back ? q.s2 : q.s0),
        d = pace.d(t),
        [x, y, yaw] = track.at(d),
        v = pace.v(t);
      const edge = back ? track.length - d : d;
      m = { x, y, yaw, travel: d, speed: v, stride: smooth(v / 0.5), jog: smooth((v - 1.3) / 0.5), stoop: 0.08 * smooth((v - 1.3) / 0.5), hidden: edge < 0.8, trip: true, tx: Math.sin(yaw), ty: Math.cos(yaw), edge };
    } else {
      // 庇の先へ手を伸ばし、覆いを引き出す（畳むときは、押し戻す）
      const t = s - q.s1,
        [, , yaw0] = q.go.at(q.go.length),
        pull = smooth((t - 0.5) / 1.6);
      const face = p.yaw - p.side * 1.45; // 覆いのまん中のほうを向く
      m = { x: mix(q.from[0], q.to[0], pull), y: mix(q.from[1], q.to[1], pull), yaw: yaw0 + wrap(face - yaw0) * smooth(t / 0.4), travel: 0.5 * pull, speed: 0, stride: 0.5 * Math.sin(Math.PI * pull), chat: 1 };
      m.gesture = 1.95 * smooth(t / 0.45) * smooth((2.5 - t) / 0.4);
      m.nod = -1.1 * smooth(t / 0.45) * smooth((2.5 - t) / 0.4);
    }
    return m;
  }

  /** 空を見上げる。w は度合い、point は手をかざす（子は空を指す）、body は体ごと向く割合。 */
  skyward(m, w, az, point, body = 0.55) {
    if (!w) return;
    const rel = clamp(wrap(az - m.yaw), -2.4, 2.4);
    m.yaw += rel * body * w;
    m.look = mix(m.look ?? 0, clamp(-rel * (1 - body), -0.9, 0.9), w);
    m.nod = mix(m.nod ?? 0, -1.5, w);
    m.chat = Math.max(m.chat ?? 0, w);
    if (point) m.gesture = mix(m.gesture ?? 0, 1.75, w);
    else if (m.gesture) m.gesture *= 1 - w;
  }

  /** 近くで光った: 何人かは、身をすくめる。 */
  startle(m, i, s, marks) {
    if (m.hidden) return;
    const w = this.who(i);
    if (w.horse || chance(i, 33) > (w.kid ? 0.85 : w.rank ? 0.12 : 0.5)) return;
    let e = 0;
    for (const at of marks.bolts) {
      const t = s - at - 0.12 - 0.25 * chance(i, 34);
      if (t > 0 && t < 2) e = Math.max(e, smooth(t / 0.14) * smooth((1.5 - t) / 0.8));
    }
    if (!e) return;
    m.stoop = (m.stoop ?? 0) + 0.2 * e;
    m.nod = mix(m.nod ?? 0, 1.5, e);
    if (!m.stance && !m.play) m.dip = Math.max(m.dip ?? 0, 0.05 * e);
    m.startled = e;
    // 軒下の人の半分は、耳をふさぐ
    if (m.sheltered && m.act == null && !m.motsu && w.free && chance(i, 35) < 0.5) {
      m.act = 'mimi';
      m.ears = e;
    }
  }

  /** 傘: 降り出しに、手を上げて開く。上がったら、すぼめて提げる。戸口では、出入りの前後ですぼめる。 */
  umbrella(m, p, s, marks) {
    const { r0, r3, quick } = marks,
      on = r0 + (quick ? 0.1 : 0.4) + (quick ? 1.2 : 2.6) * chance(p.i, 15),
      off = r3 - 1 + 7 * chance(p.i, 16);
    const near = m.edge == null || m.edge > 5 ? 1 : smooth((m.edge - 0.75) / 0.9);
    const up = smooth((s - on) / 0.55) * (1 - smooth((s - off - 0.75) / 0.6)),
      open = smooth((s - on - 0.35) / 0.85) * (1 - smooth((s - off) / 0.8));
    m.kasa = { up: up * near, open: open * smooth((near - 0.35) / 0.65), lift: smooth((s - on - 0.25) / 0.3) * (1 - smooth((s - on - 1.25) / 0.4)) };
  }

  /** 水たまりを跳ねる子: 走りながら、両足で跳んで、しぶきを上げる。 */
  splash(m, p, s, marks) {
    const wet = smooth((s - marks.r1 - 1) / 2) * (1 - smooth((s - marks.r3 - 22) / 4));
    if (!wet) return;
    const period = 1.55 + 0.5 * chance(p.i, 17),
      u = (((s + 9 * chance(p.i, 18)) % period) + period) % period,
      air = 0.42;
    m.hop = wet * (u < air ? 0.2 * 4 * (u / air) * (1 - u / air) : 0);
    m.splash = { k: clamp((u - air) / 0.5), w: wet };
    m.wet = false;
  }

  // ---- 装い ----
  /**
   * いま着けていてほしい雨の装い { act, rain, now } か null（ふだんの姿）。now は、見えていても替えてよい（手が頭にある間の手拭い）。
   * 蓑・笠・合羽・裾からげ・足駄は、見えていない間（画面の外・家の中）にだけ替える（People.draw）。
   */
  wear(i, m) {
    const w = this.who(i);
    if (!w || !this.on) return null;
    const { s, marks, plans } = this.now,
      p = plans?.get(i);
    const wet = s > marks.g1 && s < marks.r3 + 12;
    if (p?.open) return wet ? w.kasa : null;
    if (p?.lend <= s) return wet ? w.kasa : null;
    if (p?.kind === 'change') return s > p.off.sE && (wet || s < p.off.sB + 60) ? w.outfit : null;
    if (w.post) return wet && s < marks.r3 + 8 ? w.outfit : null; // 担ぎ手・引く人・夜回り
    // 手拭いは、手が頭にある間にかぶり、軒下で水を払う前に取る
    if (p?.off || p?.kind === 'dash') if (!w.pole) return w.bare && w.rain.head && s > p.sD && (p.off ? s < p.off.sE + 0.9 : s < marks.r3) ? w.towel : null;
    return wet && w.gear ? w.outfit : null;
  }
}

// 傘を持つ右の手（形の座標。身長比）: すぼめて提げる所と、差す所。pair は相合傘（右へ 12 cm 出して、隣の人にもかかるように）
const HANG = [-0.28, 0.8, 0.05],
  HOLD = [-0.14, 1.22, 0.27],
  SHARE = [-0.26, 1.21, 0.26];
/**
 * 傘を持つ人の腕と、傘の軸の向き。q は { up: 手を上げた割合, open: 開きぐあい, lift: ろくろを押し上げる左の手 }。k は背丈の比。
 * 返すのは { arms（gait.js の motion.arms）, dir（傘の軸。人の局所の単位の向き） }。
 */
export function holdKasa(q, k, pair) {
  const { up = 0, open = 0, lift = 0 } = q,
    to = pair ? SHARE : HOLD;
  const hand = [0, 1, 2].map((n) => mix(HANG[n], to[n], up));
  hand[2] += 0.12 * Math.sin(Math.PI * up) + 0.36 * up * open * (1 - open); // 開く間は、紙が顔に当たらないように、手も前へ出す
  // 軸の向き（0 = 前へ水平）。提げている間は、傘の頭を下へ向ける。開く間は前へ倒しておき、開ききる間際に、頭の上へ起こす
  // （立てたまま開くと、紙の縁が自分の頭を通る）
  const a = mix(-1.2, 0.87, up) + 0.6 * up * smooth((open - 0.72) / 0.28),
    dir = [0, Math.sin(a), Math.cos(a)];
  const slide = (0.15 + 0.31 * open) / k,
    left = [hand[0] + 0.045, hand[1] + dir[1] * slide, hand[2] + dir[2] * slide];
  const at = (p) => p.map((v) => v * k);
  return { arms: { [-1]: { p: at(hand) }, ...(lift > 0.01 ? { 1: { p: at(left), w: lift } } : null) }, dir };
}

/**
 * 軒下へ走る人・戻る人は、近くの人の横を通る（重ならない）。相手のいる側の反対へ、足りない分だけ寄る。
 * 道を歩く人も、雨で時計がずれて、同じ向きの人に重なったときは、並ぶ幅まで寄る（道の端は越えない）。
 * どちらの側を通るかは、近づいたときに決めて変えない。寄る速さは毎秒 SLIP m まで。
 * memo は 人の番号 → { x, y（いまの寄り。東・北）, side: 相手 → 側 } と、並んで進む 2 人 '1~2' → { side }（People が持ち、時刻が飛んだら捨てる）。
 */
const SLIP = 1.5;
/** 進む向き [東, 北]。道を歩く人の tx・ty は道の軸の向きなので、体の向きと同じ側にそろえる。軒へ走る人の tx・ty は、進む線の向きそのもの。 */
function headingOf(c) {
  const m = c.motion,
    sin = Math.sin(c.yaw),
    cos = Math.cos(c.yaw);
  if (m?.tx == null) return [sin, cos, 1];
  const s = m.off || m.tx * sin + m.ty * cos >= 0 ? 1 : -1;
  return [s * m.tx, s * m.ty, s];
}
export function sidestep(list, memo, dt, waits = null) {
  const speedOf = (c) => (c.motion?.speed ?? 0) * (waits?.get(c.path?.retsu ?? c.i)?.ease ?? 1); // 道をゆずって待っている人は、止まっている
  const moved = [],
    cells = new Map(),
    key = (x, y) => Math.floor(x / 5) * 65536 + Math.floor(y / 5);
  for (const a of list) {
    const k = key(a.x, a.y);
    (cells.get(k) || cells.set(k, []).get(k)).push(a);
  }
  memo.turn = (memo.turn ?? 0) + 1;
  for (const a of list) {
    const off = !!a.motion?.off || a.path?.tomo != null, // 行列の供も、立ち止まった人の横を通る
      v = a.motion?.speed ?? 0,
      moving = (off || (a.motion?.tx != null && !a.fixed && !a.horse && !a.groom && !a.post)) && v > 0.15,
      old = memo.get(a.i);
    if (!moving && !old) continue;
    const pace = off ? v : speedOf(a); // 待っている間も、当たらない側へ寄っておく（空いたら、そのまますれ違う）
    // 向きは、体の向きではなく、進む線の向き（向き直る間に、左右が入れ替わらないように）
    const [fx, fy, sign] = headingOf(a),
      side = {};
    let push = 0,
      facing = 0;
    const parts = []; // 相手ごとの、寄りたい分
    if (moving)
      for (let ix = -5; ix <= 5; ix += 5)
        for (let iy = -5; iy <= 5; iy += 5)
          for (const b of cells.get(key(a.x + ix, a.y + iy)) || []) {
            if (b === a || Math.abs(b.x - a.x) > 4.5 || Math.abs(b.y - a.y) > 4.5 || b.path?.tsure === a.i) continue;
            const rest = b.motion?.off ? Math.max(0, b.motion.rest ?? 9) : 9,
              stop = rest < 1.2 && (b.motion.edge ?? 9) >= 9, // もうすぐ着く人は、着く所に立っている人と見る（並んで走っていた間の、側の決め事は使わない）。戸口へ入る人は除く
              name = stop ? b.i + 0.5 : b.i,
              u = b.motion?.tx != null && !stop ? speedOf(b) : 0,
              [bx, by] = headingOf(b),
              ahead = u * (fx * bx + fy * by), // 相手の速さの、前と左の成分
              aside = u * (fx * by - fy * bx),
              both = !stop && (b.motion?.speed ?? 0) > 0.15 && b.motion.tx != null,
              same = both && fx * bx + fy * by > 0.5;
            if (!off && !same && (b.horse || b.groom || b.post)) continue;
            // すれ違う相手は、寄ったあとの所で見る（2 人が、同じ側へ寄らないように）。同じ向きの 2 人は、もとの線どうしで分け合う
            const slid = same || stop ? null : memo.get(b.i),
              dx = b.x + (stop ? bx * rest : (slid?.x ?? 0)) - a.x,
              dy = b.y + (stop ? by * rest : (slid?.y ?? 0)) - a.y;
            let along = dx * fx + dy * fy,
              left = dy * fx - dx * fy; // 相手が左なら正
            // いちばん近づくとき（0.95 秒先まで）の、相手の所で見る
            const tau = along > 0 && pace - ahead > 0.3 ? Math.min(0.95, along / (pace - ahead)) : 0;
            const now = along;
            along -= (pace - ahead) * tau;
            left += aside * tau;
            const near = smooth((1.5 - Math.abs(along)) / 0.9) * smooth((0.97 - tau) / 0.4) * (same ? 1 : smooth((0.9 + now) / 0.5)); // 横を通り過ぎた人のことは、早めに忘れる
            // 道を歩く人の、すれ違いと横切りは、いつもの決まり（settle）で。寄り切れずに、このままでは当たるときだけ、もう少し寄る
            if (!near || (!off && !same && Math.abs(left) > 0.5)) continue;
            // 近づいたときに相手のいた側で決める。同じ向きに並んで進む 2 人は、2 人で 1 つの決め事にする（同じ側へ寄らないように）
            const low = a.i < b.i ? 1 : -1,
              fresh = Math.abs(left) > 0.05 ? Math.sign(left) : same ? low : 1; // 真正面の 2 人は、互いに右へ寄る
            if (same) {
              const two = low > 0 ? a.i + '~' + b.i : b.i + '~' + a.i;
              let pair = memo.get(two);
              if (!pair || pair.at < memo.turn - 1 || pair.side * low * left < -0.3) memo.set(two, (pair = { side: fresh * low, at: memo.turn, x: 0, y: 0 }));
              pair.at = memo.turn;
              side[name] = pair.side * low;
            } else side[name] = old?.side[name] && (tau < 0.3 || old.side[name] * left > -0.25) ? old.side[name] : fresh; // すれ違う間際には、側を変えない
            const want = 0.58 - side[name] * left;
            // 道を歩く人は、向かって来る人を先に見る（後ろの人に押されて、前の人に当たらない）
            const most = side[name] * Math.min(want, 0.75) * near;
            if (want > 0 && !off && !same) facing = Math.abs(most) > Math.abs(facing) ? most : facing;
            else if (want > 0) parts.push({ v: -side[name] * Math.min(want, 0.75) * near * (same && (b.motion.off || !b.fixed) ? 0.55 : 1), tau, near, now });
          }
    // 右の人と左の人の間を抜けるときは、先に横を通る人を先に見る（打ち消し合って、先の人に当たらないように）。ほとんど並んでいる 2 人なら、まん中を通る
    for (const p of parts) push += parts.reduce((w, q) => (q.v * p.v < 0 && q.tau < p.tau ? w * (1 - q.near * smooth((p.tau - q.tau) / 0.25) * smooth((q.now + 0.35) / 0.35)) : w), p.v);
    if (facing) push = -0.85 * facing; // 道の端で寄れない相手もいるので、半分より多めに寄る
    // 走り出し・着く所・戸口の手前では、もとの線に戻る。道を歩く人は、道の端まで
    let d = clamp(push, -0.65, 0.65) * (moving && off ? smooth(clamp(Math.min(a.motion.run ?? 9, a.motion.rest ?? 9) / 0.7)) : 1);
    if (!off && a.room) d = sign * (clamp((a.shift || 0) + sign * d, Math.min(a.shift || 0, a.room[0] - 0.1), Math.max(a.shift || 0, a.room[1] + 0.1)) - (a.shift || 0)); // 寄り（shift）と幅（room）は、道の軸から見た左が正
    const to = [-fy * d, fx * d];
    if (!old && !d) continue;
    const now = old || { x: 0, y: 0, side };
    const gap = Math.hypot(to[0] - now.x, to[1] - now.y),
      step = dt > 0 && gap > 0 ? Math.min(1, ((off ? SLIP : 0.55 * SLIP) * dt) / gap) : 0;
    now.x += (to[0] - now.x) * step;
    now.y += (to[1] - now.y) * step;
    now.side = side;
    if (!d && Math.hypot(now.x, now.y) < 1e-3) {
      memo.delete(a.i);
      continue;
    }
    memo.set(a.i, now);
    moved.push([a, now]);
  }
  for (const [a, q] of moved) {
    a.x += q.x;
    a.y += q.y;
  }
}

/** 2 人連れの連れの場所。先を行く人の真横（side m）に付き、向き直るときは、毎秒 TURN ラジアンまでで回り込む。memo は 連れの番号 → 向き。 */
const TURN = 2.2;
export function accompany(c, lead, memo, dt) {
  const was = memo.get(c.i),
    gap = was == null ? 0 : wrap(lead.yaw - was),
    yaw = was == null ? lead.yaw : was + clamp(gap, -TURN * dt, TURN * dt);
  memo.set(c.i, yaw);
  c.x = lead.x + c.path.side * Math.cos(yaw);
  c.y = lead.y - c.path.side * Math.sin(yaw);
}

// 雪の日も、屋根の下でそのまま続けるしぐさ（雨具を着けない）
const ROOFED = new Set(['sit', 'call', 'vend', 'forge', 'sledge', 'plane', 'saw', 'carve', 'file', 'wrap', 'tap', 'polish', 'dye', 'hang', 'serve', 'tea', 'clerk', 'guard', 'urite']);
/**
 * 雪の日の装い { act, rain, light } か null（屋根の下の人）。歩く人は、傘か、蓑・笠・合羽と藁沓。その場の人と遊ぶ子は、藁沓と、頭の手拭いか笠だけ
 * （手の仕事の邪魔にならない。light。晴れ着の上にも重ねられる）。w は rainWho の返り値。
 */
export function snowWear(i, body, w, path, act) {
  if ((act && ROOFED.has(act)) || path?.on) return null; // on は、縁・座敷・式台の上の人（屋根の下）
  if (KEIKO.has(act) || KASANASHI.includes(act) || SHIGOTO_KASANASHI.includes(act)) return { rain: { foot: 'waragutsu', snow: 0.4 }, light: true }; // 寒稽古。木刀や槍が当たるので、笠はかぶらない
  // 肩を並べて歩く家族（初参りの参道。先頭がまん中、次の 2 人が右と左）は、傘どうし・隣の人に当たるので、右の大人だけが差す
  const abreast = path?.retsu != null && path.tomo == null;
  if (abreast && i - path.retsu === 1 && !w.kid) return { act: 'kasa', rain: { foot: 'ashida', snow: 0.75 }, light: true };
  if (abreast) return { rain: { foot: 'waragutsu', snow: 0.6, ...(w.kid || w.woman ? { head: 'tenugui' } : { hat: 'suge' }) }, light: true };
  if (w.horse || w.post || (path?.points && !path.gear) || path?.tsure != null) {
    const r = rainOf(w.role, body, i, { snow: 0.75 }),
      kasa = path?.pair || (!!r.hand && w.free && !w.post && path?.tsure == null);
    if (kasa) delete r.rain.tuck; // 泥のはねない雪の日は、裾をからげない
    return kasa ? { act: 'kasa', rain: r.rain } : { rain: r.rain };
  }
  const head = chance(i, 51) < (w.kid ? 0.45 : 0.6);
  return { rain: { foot: 'waragutsu', snow: 0.6, ...(head && (w.kid || w.woman ? { head: 'tenugui' } : { hat: 'suge' })) }, light: true };
}
/** 雪の日の傘: 外ではずっと差し、戸口の前後ですぼめる。 */
export function snowKasa(m) {
  const near = Math.min(m.since ?? 99, m.until ?? 99) * (m.speed || 0.8),
    k = smooth((near - 0.75) / 0.9);
  return { up: k, open: smooth((k - 0.35) / 0.65), lift: 0 };
}

/** その人の、雨に関わる持ち前（役柄・体・雨具）。look は lookFor の姿。 */
export function rainWho(i, role, body, look, post) {
  const r = rainOf(role, body, i),
    load = !!(look.toolbox || look.pole),
    held = !!(look.staff || look.cane || look.horse);
  const gear = !!(r.rain.wear || (r.rain.hat && !look.baby));
  return {
    role,
    post,
    rain: r.rain,
    hand: r.hand,
    gear,
    bare: !gear && !load && !held,
    load,
    pole: !!look.pole,
    free: !load && !held,
    kid: role === 'kodomo',
    elder: !!look.elderly,
    woman: ['onna', 'musume', 'roba', 'onnanoko'].includes(body) || ['onna', 'musume', 'komori'].includes(role),
    horse: !!look.horse,
    rank: look.rank ?? 0,
    // 右の手が空いているか（杖・天秤棒・道具箱は、左の手で持つ）・縁のある笠をかぶっているか
    right: !look.cane && !look.horse && !look.hands?.[-1] && !look.basket && !look.hanten && role !== 'kodomo' && (look.rank ?? 0) === 0,
    brim: !!look.kasa,
    // 雨の日の姿: 傘の人・蓑や合羽の人（手の形は、ふだんのまま）・手拭いだけの人（now = 見えている間に替えてよい）
    kasa: { act: 'kasa', rain: r.rain },
    outfit: { rain: r.rain },
    towel: { rain: { head: 'tenugui' }, now: true },
  };
}
