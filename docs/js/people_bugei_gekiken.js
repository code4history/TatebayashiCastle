// 撃剣（防具を着けた 2 人の打ち合い）の動き（演出）。three.js に頼らない。部品は people_bugei_kata.js、置き場所は model3d/people_bugei.py。
//
// 1 本の試合（BOUT 秒）: 礼 → 間に入って構える → 攻防を EVENTS 回 → 離れて礼。攻防の中身（どちらが・どこを打つか・受けられるか）は、回ごとに hash で変わる。
// 打つ瞬間の形は、当たる所（相手の面・籠手・胴・竹刀）から逆算する。だから竹刀は、そこで止まり、体に刺さらない。足は、踏み込みの列（moves）で決め、着いている足は地面に留まる。
// 館林の剣術の流派や試合の決まりは、資料で見つかっていない。現代の剣道の作法（蹲踞・一本の旗など）は入れない。
import { DOWN, TAU, aimed, at, beat, blend, clamp, edge, hash, held, mix, mod, ring, since, smooth, span, strike, unit, up } from './people_bugei_kata.js';
import { arcTo } from './people_bugei_ken.js';

export const SHINAI = 0.16; // 竹刀の、右の手から左の手まで（m。buke_props.js の makeShinai）
const FAR = 1.9, // 礼をする所（2 人のまん中からの離れ）
  MA = 1.2, // 構えて向き合う所。切先が 10 cm ほど交わる
  EVENTS = 4,
  SLOT = 5.9, // 1 つの攻防の秒
  INTRO = 7.4,
  OUTRO = 6.6,
  H = 1.95; // 攻防の中の、打つ時刻
export const BOUT = INTRO + EVENTS * SLOT + OUTRO;
const LUNGE = 0.56, // 踏み込みの秒。前の足は、その 62 % で着き（打つ瞬間）、後ろの足は 80 % で引き付ける
  LAND = 0.62 * LUNGE,
  TRAIL = [0.22, 0.58];
/** 打つ瞬間に、体が進んでいる割合（前の足は着き、後ろの足は、あと少し）。 */
const HALF = (1 + smooth((0.62 - TRAIL[0]) / TRAIL[1])) / 2;

// ---- 打つ形（打つ人の局所。相手は、前 D m に向き合って立つ）----
const REACH = [0, 1.22, 0.47]; // 腕を伸ばした右の手
const KINDS = {
  // 面: 相手の面の、前の上の縁
  men: { D: 1.23, hand: REACH, hit: (D) => [0, 1.65, D - 0.08], top: [0, 1.46, 0.275, 1.92] },
  // 籠手: 相手の右の手首（打つ人から見て左）
  kote: { D: 1.6, hand: [0.015, 1.13, 0.45], hit: (D) => [0.035, 1.075, D - 0.325], top: [0, 1.28, 0.3, 1.4] },
  // 胴: 相手の右の脇腹。右へ開きながら、斜めに切り下ろす
  dou: { D: 1.12, aside: -0.36, hand: [0.13, 1.0, 0.42], hit: (D, x) => [0.225 - x, 1.03, D - 0.05], top: [-0.03, 1.46, 0.27, 1.88] },
};
/** 踏み込みの長さ: 打つ瞬間に、相手との間が D になるように。near は、その前に詰めてある分。 */
const leap = (D, near) => (2 * MA - near - D) / HALF;
const NEAR = 0.3; // 打つ前に、じりじり詰める分

/** 1 本の試合の筋書き（組の番号と回で決まる）。events = [{ who: 打つ人, kind }]、moves = 人ごとの [始まり, 秒, [左, 前]（その人の向きで）, 回る角（2 人のまん中のまわり）]。 */
const scripts = new Map();
export function scriptOf(id, n) {
  const key = id + '/' + n;
  let s = scripts.get(key);
  if (s) return s;
  const h = (k) => hash(id * 13.7 + n * 5.31 + k),
    events = [],
    moves = [[], []],
    both = (t, d, r) => moves.forEach((m) => m.push([t, d, [0, 0], r]));
  // 礼のあと、2 足で間に入る
  for (const m of moves) m.push([3.0, 0.5, [0, 0.36], 0], [3.6, 0.5, [0, FAR - MA - 0.36], 0]);
  let turned = 0;
  for (let e = 0; e < EVENTS; e++) {
    const t = INTRO + e * SLOT,
      who = h(10 + e) < 0.5 ? 0 : 1,
      x = h(20 + e),
      last = e === EVENTS - 1,
      kind = last ? (x < 0.5 ? 'men' : x < 0.8 ? 'kote' : 'dou') : x < 0.18 ? 'men' : x < 0.36 ? 'kote' : x < 0.68 ? 'uke' : x < 0.8 ? 'dou' : 'kaeshi';
    events.push({ t, who, kind });
    // 間合いを取りながら、まわりへ回る
    const turn = (turned > 0.35 ? -1 : turned < -0.35 ? 1 : h(30 + e) < 0.5 ? -1 : 1) * (0.2 + 0.16 * h(40 + e));
    turned += 2 * turn;
    both(t + 0.02, 0.42, turn);
    both(t + 0.5, 0.42, turn);
    const a = moves[who],
      b = moves[1 - who],
      hit = t + H,
      put = (m, dt, d, z, x0 = 0) => m.push([hit + dt, d, [x0, z], 0, d === LUNGE ? 1 : 0]);
    put(a, -1.0, 0.34, NEAR / 2);
    put(a, -0.64, 0.26, NEAR / 2);
    if (kind === 'men' || kind === 'uke') {
      const f = leap(KINDS.men.D, NEAR);
      put(a, -LAND, LUNGE, f);
      if (kind === 'men') {
        put(a, 0.8, 0.5, -0.75);
        put(a, 1.42, 0.55, -(f + NEAR - 0.75));
        put(b, 0.2, 0.42, -0.2);
        put(b, 2.5, 0.5, 0.2);
      } else {
        // 受けられて、鍔で押し合い、離れる
        const close = 2 * MA - NEAR - f - 0.72;
        put(a, 0.36, 0.34, close * 0.6);
        put(b, 0.4, 0.32, close * 0.4);
        put(a, 2.45, 0.42, -0.8);
        put(b, 2.42, 0.44, -0.5);
        put(a, 3.0, 0.46, -(f + NEAR + close * 0.6 - 0.8));
        put(b, 3.15, 0.5, 0.5 - close * 0.4);
      }
    } else if (kind === 'dou') {
      const { D, aside } = KINDS.dou,
        f = leap(D, NEAR);
      put(a, -LAND, LUNGE, f, aside);
      put(a, 0.55, 0.5, -0.45 * (f + NEAR), -0.5 * aside);
      put(a, 1.15, 0.55, -0.55 * (f + NEAR), -0.5 * aside);
    } else {
      const f = leap(KINDS.kote.D, NEAR);
      put(a, -LAND, LUNGE, f);
      if (kind === 'kote') {
        put(a, 0.72, 0.48, -0.5);
        put(a, 1.28, 0.5, -(f + NEAR - 0.5));
        put(b, 0.2, 0.4, -0.16);
        put(b, 2.4, 0.45, 0.16);
      } else {
        // 籠手を払って、面を打ち返す
        const g = (2 * MA - NEAR - f - KINDS.men.D) / HALF;
        put(b, BACK - LAND, LUNGE, g);
        put(a, BACK + 0.35, 0.42, -0.55);
        put(a, BACK + 1.0, 0.5, -(f + NEAR - 0.55));
        put(b, BACK + 0.85, 0.5, -g);
      }
    }
  }
  const end = INTRO + EVENTS * SLOT;
  for (const m of moves) m.push([end + 0.9, 0.55, [0, -0.38], 0], [end + 1.6, 0.55, [0, -(FAR - MA - 0.38)], 0]);
  const home = -turned / 2; // もとの向きへ回って戻る
  both(end + 0.05, 0.4, home);
  both(end + 0.5, 0.4, home);
  s = { events, moves };
  if (scripts.size > 200) scripts.clear();
  scripts.set(key, s);
  return s;
}
const BACK = 0.72; // 籠手を払ってから、面を打ち返すまでの秒

/** 足の運び: 体のまん中 [左, 前]（組の局所）・向き・両足の置き場所。me は 0（手前。前を向く）か 1（向こう）。body は、足はそのままで、体だけを前へ寄せる分。 */
function steps(moves, u, me, k, body = 0) {
  const sign = me ? -1 : 1, // 1 番の人は、組の局所では後ろ向き
    F = { [-1]: null, 1: null },
    lift = { [-1]: 0, 1: 0 },
    run = (v, want) => {
      for (const side of [-1, 1]) {
        let x = 0,
          z = -FAR,
          r = 0;
        for (const [t0, d, [mx, mz], turn, leapt] of moves) {
          if (v <= t0) continue;
          // 進むほうの足が先
          const right = mz ? mz > 0 : turn ? turn < 0 : mx < 0,
            first = (side < 0) === right,
            [late, long] = first ? [0, 0.62] : leapt ? TRAIL : [0.38, 0.62],
            p = (v - t0 - late * d) / (long * d),
            q = smooth(p);
          x += mx * q;
          z += mz * q;
          r += turn * q;
          if (want) lift[side] = Math.max(lift[side], (0.028 + 0.05 * Math.min(1, Math.hypot(mx, mz, turn * MA))) * Math.sin(Math.PI * clamp(p)));
        }
        F[side] = { x, z, r };
      }
      const c = [0, 0];
      let r = 0;
      for (const side of [-1, 1]) {
        const { x, z, r: a } = F[side],
          s = Math.sin(a),
          q = Math.cos(a);
        // 組の局所へ（まん中のまわりに回し、1 番の人は向かい合わせ）
        F[side].p = [sign * (x * q + z * s), sign * (z * q - x * s)];
        c[0] += F[side].p[0] / 2;
        c[1] += F[side].p[1] / 2;
        r += a / 2;
      }
      return [c, r];
    };
  const [p] = run(u + 0.02, false),
    [q] = run(u - 0.02, false),
    [c, r] = run(u, true),
    yaw = r + (me ? Math.PI : 0),
    cs = Math.cos(yaw),
    sn = Math.sin(yaw),
    speed = Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.04;
  c[0] += body * sn;
  c[1] += body * cs;
  const foot = (side) => {
    const dx = F[side].p[0] - c[0],
      dz = F[side].p[1] - c[1],
      fore = side < 0 ? 0.17 * k : -0.17 * k;
    return [(fore + dx * sn + dz * cs) / k, lift[side], (dx * cs - dz * sn) / k, side < 0 ? 0 : 0.14];
  };
  return { x: c[0], z: c[1], yaw, feet: [foot(-1), foot(1)], speed };
}

// ---- 竹刀の構え ----
const tool = (q) => ({ kind: 'shinai', scale: 1, ...q, grips: [0, -SHINAI], name: '竹刀' });
const kamae = ([x, y, z, rise, side = 0]) => tool(held([x, y, z], edge(rise, side), SHINAI));
const CHUDAN = [0, 0.93, 0.252, 0.36],
  OPEN = [0.03, 1.08, 0.31, 0.92, -0.62], // 受けようとして間に合わず、切先が右へ外れた形
  DROPPED = [0.03, 0.92, 0.27, 0.06, -0.62]; // 打たれて、切先を右の下へ外した形
const LOW = () => tool({ p: [-0.305, 0.82, 0.13], ...edge(-0.8, 0.14) }), // 右の手だけで提げる
  SIDE = () => tool({ p: [-0.3, 0.98, 0.31], ...edge(-0.08, 0.08) });
const GUARD = () => tool({ p: [0.1, 1.29, 0.35], d: unit([-0.35, 0.92, -0.08]), y: unit([0, 0.09, 1]) }), // 面を受ける
  GUARD_KOTE = () => kamae([0.02, 1.0, 0.25, 0.75, -0.12]), // 籠手を払う
  TSUBA = (me) => tool({ p: [0.02, 1.13 + 0.01 * me, 0.312], d: unit([-0.2, 0.97, 0.1]), y: unit([0, -0.1, 1]) }); // 鍔で押し合う
const shift = (a, k) => {
  if (!k) return a;
  const r = Math.atan2(a.d[1], a.d[2]) + k,
    s = Math.asin(clamp(a.d[0], -1, 1));
  return { ...a, d: [Math.sin(s), Math.sin(r) * Math.cos(s), Math.cos(r) * Math.cos(s)] };
};
/** 当たって、はね返る（始めが速い）。 */
const bounce = (x) => 1 - (1 - clamp(x)) ** 3;
/** 打った形: 右の手から、当たる所へ竹刀を向ける。 */
const landed = (kind, D, x = 0) => {
  const q = KINDS[kind];
  return tool(aimed(q.hand, q.hit(D, x)));
};
const path = (rows, s) => {
  // [[時刻, 構え, 緩急], …] を、切先が弧を描くようにたどる
  let n = 0;
  while (n < rows.length - 1 && s >= rows[n + 1][0]) n++;
  const b = rows[n + 1];
  if (!b) return rows[n][1];
  return arcTo(rows[n][1], b[1], (b[2] || smooth)((s - rows[n][0]) / (b[0] - rows[n][0] || 1)));
};

/** 攻防の中の、竹刀と体。att = 打つ人か、s = 打つ瞬間からの秒。返すのは { tool, stoop, nod, twist, body, drop, bow }。 */
function duel(kind, att, s, me, u) {
  const rest = kamae(CHUDAN),
    o = { tool: rest, stoop: 0.03, nod: 0, twist: 0, body: 0, drop: 0, bow: 0 },
    blow = (name, D, x) => {
      // 振りかぶって打ち、少し止めて、構えへ戻す
      const top = kamae(KINDS[name].top),
        end = landed(name, D, x),
        // 打った竹刀は、当たった所から、すぐ上へはね返る（体は、まだ少し前へ出る）
        off = name === 'dou' ? tool({ p: [0.2, 1.03, 0.385], ...edge(0.06, 0.74) }) : kamae([0, 1.2, 0.29, 1.08]); // 胴は、脇腹に沿って外へ抜く
      o.tool = path([[-0.62, rest], [-0.24, top], [-0.19, top], [0, end, strike], [0.2, off, bounce], [0.85, off], [name === 'dou' ? 2.0 : 1.7, rest]], s);
      o.stoop = 0.03 + 0.1 * span(s, -0.35, 0.7, 0.3);
      o.drop = 0.03 * span(s, -0.45, 0.4, 0.2);
    },
    struck = (deep = 1) => {
      // 打たれた: 首と肩が、がくりと沈み、剣先を下げて、うなずく
      const j = s > 0 ? Math.exp(-5 * s) : 0;
      o.nod += deep * (0.75 * j * Math.min(1, s / 0.05) + 0.6 * beat(s, 1.5, 0.45));
      o.drop += 0.035 * deep * j;
      o.tool = arcTo(o.tool, kamae(DROPPED), span(s, deep > 0.7 ? 0.28 : 0.1, 2.5, 0.42));
    };
  if (kind === 'men') {
    if (att) blow('men', KINDS.men.D);
    else {
      // 受けようとして、間に合わない
      o.tool = arcTo(rest, kamae(OPEN), smooth((s + 0.36) / 0.3));
      if (s > 1.6) o.tool = arcTo(kamae(OPEN), rest, smooth((s - 1.9) / 0.6));
      struck();
    }
  } else if (kind === 'kote') {
    if (att) blow('kote', KINDS.kote.D);
    else {
      o.tool = shift(rest, s > 0 ? -0.3 * Math.exp(-6 * s) * Math.min(1, s / 0.04) : 0);
      struck(0.45);
    }
  } else if (kind === 'dou') {
    if (att) {
      blow('dou', KINDS.dou.D, KINDS.dou.aside * HALF);
      o.twist = 0.3 * span(s, -0.22, 0.75, 0.22);
    } else {
      // 面を受けようと手を上げた所を、胴に打たれる
      o.tool = path([[-0.5, rest], [-0.2, GUARD()], [0.5, GUARD()], [1.7, rest]], s);
      struck(0.5);
      o.roll = s > 0 ? 0.05 * Math.exp(-4 * s) * Math.min(1, s / 0.05) : 0;
    }
  } else if (kind === 'uke') {
    // 面を受けられて、鍔で押し合う
    const TZ = TSUBA(me),
      push = span(s, 0.55, 2.35, 0.3),
      wave = Math.sin(TAU * 0.62 * s + 1) + 0.5 * Math.sin(TAU * 1.13 * s);
    if (att) {
      const top = kamae(KINDS.men.top),
        g = GUARD(),
        X = [-(g.p[0] + 0.36 * g.d[0]), g.p[1] + 0.36 * g.d[1], KINDS.men.D - g.p[2] - 0.36 * g.d[2] - 0.034], // 相手の竹刀の上の、当たる所
        end = tool(aimed(REACH, X));
      o.tool = shift(path([[-0.62, rest], [-0.24, top], [-0.19, top], [0, end, strike], [0.1, end], [0.44, TZ], [2.4, TZ], [2.75, kamae([0, 1.14, 0.3, 1.0])], [3.5, rest]], s), ring(s, 0.06, 7, 14));
    } else o.tool = shift(path([[-0.36, rest], [-0.1, GUARD(), strike], [0.24, GUARD()], [0.62, TZ], [2.4, TZ], [2.75, kamae([0, 1.14, 0.3, 1.0])], [3.5, rest]], s), -ring(s, 0.04, 7, 12));
    o.stoop = 0.03 + 0.09 * push + (att ? 0.08 * span(s, -0.35, 0.4, 0.3) : 0) - 0.07 * span(s, 2.4, 2.8, 0.15);
    o.body = push * 0.045 * wave * (att ? 1 : -1); // 押したり、押されたり（2 人の間は変えない）
    o.drop = 0.035 * push;
    o.roll = 0.02 * push * Math.sin(TAU * 0.5 * s) * (att ? 1 : -1);
    o.nod = 0.1 * push;
  } else {
    // 籠手を打つ → 払われて、面を打ち返される
    const v = s - BACK;
    if (att) {
      const g = GUARD_KOTE(),
        X = [-(g.p[0] + 0.12 * g.d[0]), g.p[1] + 0.12 * g.d[1] + 0.03, KINDS.kote.D - g.p[2] - 0.12 * g.d[2] - 0.02],
        end = tool(aimed(KINDS.kote.hand, X));
      o.tool = shift(path([[-0.62, rest], [-0.24, kamae(KINDS.kote.top)], [-0.19, kamae(KINDS.kote.top)], [0, end, strike], [0.22, kamae(OPEN), bounce], [0.75, kamae(OPEN)], [1.2, kamae(DROPPED)], [2.2, kamae(DROPPED)], [2.9, rest]], s), 0);
      const j = v > 0 ? Math.exp(-5 * v) : 0;
      o.nod = 0.8 * j * Math.min(1, v / 0.05) + 0.6 * beat(v, 1.6, 0.45);
      o.drop = 0.035 * j;
      o.stoop = 0.03 + 0.08 * span(s, -0.35, 0.3, 0.3);
    } else {
      const top = kamae(KINDS.men.top),
        end = landed('men', KINDS.men.D);
      o.tool = shift(path([[-0.24, rest], [-0.02, GUARD_KOTE(), strike], [0.1, GUARD_KOTE()], [BACK - 0.26, top], [BACK - 0.19, top], [BACK, end, strike], [BACK + 0.2, kamae([0, 1.2, 0.29, 1.08]), bounce], [BACK + 0.8, kamae([0, 1.2, 0.29, 1.08])], [BACK + 1.7, rest]], s), v > 0 ? 0 : -ring(s, 0.05, 7, 10));
      o.stoop = 0.03 + 0.1 * span(v, -0.35, 0.6, 0.3);
    }
  }
  return o;
}

/** 打った（当たった）時刻の並び。音の部品へ渡す秒は、打った人の側だけに出す。 */
export function hitsOf(id, n, me) {
  return scriptOf(id, n).events.flatMap(({ t, who, kind }) => [...(who === me ? [t + H] : []), ...(kind === 'kaeshi' && who !== me ? [t + H + BACK] : [])]);
}

export function gekiken(p, t) {
  const g = p.game,
    k = p.k,
    n = Math.floor(t / BOUT),
    u = t - n * BOUT,
    me = g.order,
    { events, moves } = scriptOf(g.id, n),
    ev = events.findLast((e) => u >= e.t),
    fight = ev && u < ev.t + SLOT,
    s = fight ? u - ev.t - H : 0,
    att = fight && ev.who === me,
    o = fight ? duel(ev.kind, att, s, me, u) : { tool: kamae(CHUDAN), stoop: 0.03, nod: 0, twist: 0, body: 0, drop: 0 };
  const f = steps(moves[me], u, me, k, o.body),
    m = Object.assign(at(g, f.x, f.z, f.yaw), { feet: f.feet, speed: f.speed });
  // 構えている間の、切先の探り合い
  const quiet = fight ? (1 - smooth((s + 0.75) / 0.2)) + smooth((s - 3.5) / 0.4) : span(u, 5.3, INTRO, 0.5),
    seme = 0.035 * Math.sin(u * 5.1 + 2 * me) + 0.025 * Math.sin(u * 3.3 + me);
  let q = shift(o.tool, quiet * seme);
  q = { ...q, p: q.p.map((v, i) => v + quiet * [0.008 * Math.sin(u * 2.7 + me), 0.008 * Math.sin(u * 4.3), 0.012 * Math.sin(u * 3.9 + 1)][i]) };
  // 礼と、構えの上げ下ろし
  const end = INTRO + EVENTS * SLOT,
    ready = smooth((u - 4.1) / 1.0) * (1 - smooth((u - end - 2.3) / 1.0));
  if (ready < 1) q = { ...(ready < 0.5 ? arcTo(LOW(), SIDE(), smooth(ready / 0.5)) : arcTo(SIDE(), q, smooth((ready - 0.5) / 0.5))), grips: [0, ready > 0.98 ? -SHINAI : null] };
  m.tools = [q];
  const lh = q.p.map((v, i) => v - SHINAI * q.d[i]);
  m.arms = { [-1]: { to: q.p }, 1: { p: up([0.235, 0.8, 0.09], k), to: lh, k: smooth((ready - 0.6) / 0.36) } };
  const rei = span(u, 0.5, 2.5, 0.75) + span(u, BOUT - 3.4, BOUT - 1.3, 0.75);
  m.bow = 1.5 * rei;
  m.stoop = o.stoop * ready + 0.02;
  m.nod = (o.nod ?? 0) - 0.2 * (o.stoop / 0.29) * ready;
  m.drop = 0.034 * ready + o.drop;
  m.twist = o.twist;
  if (o.roll) m.roll = o.roll;
  // 息: 打ち合ったあとは、肩で息をする
  if (u > end) m.stoop += 0.02 * Math.sin(u * 5.4) * smooth((u - end) / 1);
  m.utsu = since(u, hitsOf(g.id, n, me), 1);
  m.fumikomu = since(u, events.filter((e) => e.who === me).map((e) => e.t + H), 0.8);
  return m;
}
/** 面を前に置いて座り、見ている人（順番を待つ）・立って見る師範。打つたびに、目で追い、うなずく。 */
export function gekimi(p, t, seconds) {
  const g = p.game,
    [x, y, yaw] = p.home,
    k = p.k,
    m = { x, y, yaw, travel: 0, speed: 0, stride: 0, chat: 1, look: 0, nod: 0.05, bow: 0, gesture: 0 },
    // 見る組を、何秒かごとに替える（g.see は、組のまん中 [左, 前] の並び）
    T = 11 + 2 * hash(g.id + 0.37 * g.order),
    j = seconds / T + hash(g.order * 1.7 + g.id),
    i = Math.floor(j),
    a = (q) => {
      const c = g.see[Math.floor(hash(q * 3.3 + g.order) * g.see.length)],
        dx = c[0] - x,
        dy = c[1] - y;
      return clamp(-(mod(Math.atan2(dx, dy) - yaw + Math.PI, TAU) - Math.PI), -1.5, 1.5);
    },
    turn = mix(a(i - 1), a(i), smooth(((j - i) * T) / 1.1));
  m.look = clamp(turn, -1, 1) + 0.05 * Math.sin(seconds * 0.9 + g.order);
  const seat = p.gear !== 'gekimi_tatsu';
  if (seat) {
    Object.assign(m, { stance: 'seiza', depth: 1 });
    m.arms = { [-1]: { p: up([-0.115, 0.95, 0.24], k) }, 1: { p: up([0.115, 0.95, 0.24], k) } };
    m.stoop = 0.02 + 0.02 * Math.sin(seconds * 0.5 + g.order * 2);
  } else {
    m.sway = clamp(turn - clamp(turn, -1, 1), -0.4, 0.4);
    m.arms = { [-1]: { p: up(blend(DOWN[-1], [-0.13, 1.1, 0.34], span(mod(seconds + 5 * g.order, 19), 12, 16, 0.7)), k) } };
  }
  m.nod += 0.5 * (beat(mod(seconds + 3 * g.order, 7.3), 4, 0.4) + 0.6 * beat(mod(seconds + 3 * g.order, 7.3), 4.9, 0.35));
  m.free = 0;
  return m;
}
export const GEKI = { gekiken, gekimi };
