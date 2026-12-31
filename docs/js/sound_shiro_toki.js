// 御殿と登城の人の音の時刻を、動きの帳面から求める（算盤・太鼓・雑巾・釣瓶・薪割り・草履・足音・引き馬の蹄 …）。Web Audio にも three.js にも頼らない（試験から読める）。
//
// 御殿の人は、場の時計 u（ひと巡りの中の秒）で動く（people_shiro_goten.js の run が、姿の butai に { C: 場, u, A: 雨宿り, name: 名, y: その人の帳面 } を入れる）。
// 音の時刻は、次の 3 つから取る。どれも動きの側の値なので、段取りを直しても、音はずれない:
//   1. その人の帳面の、音の欄 y.oto.名 = [場の時計の時刻, …]（下の OTO が、名を音に結ぶ）
//   2. 場の marks（下の MARKED。太鼓の UTSU・頁をめくる mekuru など、動きの側が前から出している物）
//   3. その人の持ち物の姿（下の MONO。ほうきの穂先・刈込鋏の開き・大幣の振れ・引き馬の脚の位相）
// 足音は、帳面の足の欄（y.ashi。1 歩ごとの、着く時刻）から取る。
import { landings } from './sound_sync.js';

/** 音の欄の名 → [sound.js の STRIKE の名, 高さ m, ほかの値]。 */
export const OTO = {
  tama: ['tama', 0.45], gohasan: ['gohasan', 0.45], soroe: ['kamisoroe', 0.45], toji: ['kamitoji', 0.45], hiraku: ['kami', 0.9],
  susugu: ['zokinsusugi', 0.2], fuku: ['zokinfuki', 0.05], oke: ['oke', 0.2], hataku: ['zorihataki', 0.9], kiseru: ['kiseru', 0.35],
  koi: ['koi', 0.3], hifuki: ['hifuki', 0.4], utsu: ['maki', 0.4, { dur: 0.16, gain: 0.8 }], wari: ['maki', 0.4],
  ochi: ['tsurube', 0], taguru: ['taguru', 0.8], akeru: ['hishaku', 0.4, { from: 0.35 }], arau: ['arai', 0.25], pata: ['pata', 1.2], suru: ['warasuri', 0.3],
  hitai: ['hitai', 1.5], jo: ['jomae', 1.0], ishizuki: ['bou', 0, { gain: 0.8 }], hyoshi: ['hyoshi', 0.5], ogi: ['ogi', 1],
};
/** 場の marks → { 人の名: { 音の名（STRIKE の名）: [時刻, …] } }。 */
export const MARKED = {
  gt_taiko: (m) => ({ uchite: { odaiko: m.UTSU } }),
  gt_tono: (m) => ({ tono: { kami: m.mekuru, susuru: m.susuru } }),
  gt_hachiman: (m) => ({ samurai: { te: m.UTSU } }),
};
/** marks から取る音の、高さ m と、ほかの値。捨て太鼓（はじめの 3 つ）は、軽く打つ。 */
const UP = { odaiko: [1.2, (n) => ({ gain: n < 3 ? 0.62 : 1 })], kami: [0.8], susuru: [1.1], te: [1.2] };

const sorted = new WeakMap();
/** 1 人の、ひと巡りの音の並び [{ t, kind, up, … }, …]（早い順。1 度作って控える。帳面は、作り終えたあとは変わらない）。 */
export function otoOf(y, C, kind, name) {
  const has = sorted.get(y);
  let n = 0;
  for (const key in y.oto) n += y.oto[key].length;
  if (has && has.n === n) return has.list; // 登城の列の帳面は、あとから書き足される
  const list = [];
  for (const [key, times] of Object.entries(y.oto || {})) {
    const q = OTO[key];
    if (q) for (const t of times) list.push({ t, kind: q[0], up: q[1], ...q[2] });
  }
  for (const [what, times] of Object.entries(MARKED[kind]?.(C.marks || {})?.[name] || {})) (times || []).forEach((t, i) => list.push({ t, kind: what, up: UP[what][0], ...UP[what][1]?.(i) }));
  list.sort((a, b) => a.t - b.t);
  sorted.set(y, { n, list });
  return list;
}
/** 並びの中の、a より後・b までの物。 */
function between(list, a, b) {
  let lo = 0, hi = list.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].t <= a) lo = m + 1; else hi = m; }
  const out = [];
  for (let i = lo; i < list.length && list[i].t <= b; i++) out.push(list[i]);
  return out;
}

// ---------------------------------------------------------------- 持ち物の姿から

/** 馬の常歩の、4 本の脚のずれ（右後ろ・左後ろ・右前・左前。gait.js の umaHoof の walk と同じ）。 */
const NAMI = [0, 0.5, 0.25, 0.75];
/**
 * 持ち物の種類 → (物 m, u, 前のこまの控え, 持ち主の帳面) → { memo, hits }。前のこまの値と比べて、音の出る瞬間を見つける。
 * takeboki: 穂先が、浮かせて戻したあと、地面に着いて払い始める・karikomi: 開いた刃が閉じる・onusa: 振れが、まん中を速く通る・hikiuma: 脚の位相が整数を通る（歩いている間）と、首をぶるっと振る
 */
export const MONO = {
  takeboki(m, u, was) {
    // 穂先の高さ（柄の下の端から 0.8 m 先）。3.5 cm より大きく下りてきて、下り止んだ所が、払い始め。提げて歩くときの揺れ（2 cm ほど）では、鳴らない
    const f = m.frame(u);
    if (!f) return { memo: undefined, hits: [] };
    const h = f.p[1] - 0.8 * f.y[1], down = was ? h < was.h - 1e-4 : false, top = Math.max(was?.top ?? h, h), land = !!was?.down && !down && top - h > 0.035;
    return { memo: { h, down, top: land ? h : top }, hits: land ? [{ kind: 'houki', up: 0 }] : [] };
  },
  karikomi(m, u, was) {
    const open = m.shape(u).hiraki;
    return { memo: open, hits: was > 0.3 && open <= 0.3 ? [{ kind: 'hasami', up: 1.6 }] : [] };
  },
  onusa(m, u, was) {
    const v = m.shape(u).yure;
    return { memo: v, hits: was != null && was * v < 0 && Math.abs(v - was) > 0.04 ? [{ kind: 'onusa', up: 1.5 }] : [] };
  },
  hikiuma(m, u, was) {
    const q = m.shape(u), hits = [];
    if (was && q.go > 0.35) for (const { n } of landings(was.phase, q.phase, NAMI)) hits.push({ kind: 'fumi', up: 0, hind: n < 2, push: 0.7, uma: true });
    if (was && Math.abs(q.shake) > 0.02 && Math.abs(was.shake) <= 0.02) hits.push({ kind: 'hanaiki', up: 1.4 });
    return { memo: { phase: q.phase, shake: q.shake }, hits };
  },
};

// ---------------------------------------------------------------- 足音

/** 時刻の順に並んだ帳面の、いま効いている行（t0 <= t の、いちばん後ろ）。 */
const rowAt = (rows, t) => {
  let lo = 0, hi = rows.length - 1;
  if (hi < 0 || rows[0].t0 > t) return null;
  while (lo < hi) { const i = (lo + hi + 1) >> 1; if (rows[i].t0 <= t) lo = i; else hi = i - 1; }
  return rows[lo];
};
/**
 * 帳面 y の足が、a より後・b までに、地に着く所 [{ t, side: 0 = 右・1 = 左, shod: 履物を履いているか, stamp: 踏み鳴らしたか }, …]。
 * 向きを変えるだけの足・その場でそろえる足（8 cm も動かない）は、鳴らさない。
 */
export function ashiOf(y, a, b) {
  const out = [];
  if (!y.ashi || !(b > a)) return out;
  for (const [n, side] of ['R', 'L'].entries()) {
    let q = rowAt(y.ashi[side], b);
    if (q?.ayumi) q = q.ayumi(side, b); // 長い道の歩き（people_shiro_goten_michi.js）
    if (!q || !(q.t1 > a && q.t1 <= b) || !q.to) continue;
    const far = q.from ? Math.hypot(q.to.x - q.from.x, q.to.z - q.from.z) : 0;
    if (far > 0.08 || q.stamp) out.push({ t: q.t1, side: n, shod: y.soko(side, q.t1) > 0, stamp: !!q.stamp });
  }
  return out.sort((p, q) => p.t - q.t);
}

// ---------------------------------------------------------------- 1 人ぶん

const owned = new WeakMap(), NONE = [];
/** 持ち物の姿から拾う音の、届く遠さ（m。sound.js の STRIKE の hear に合わせる）。 */
export const REACH = { takeboki: 45, karikomi: 28, onusa: 16, hikiuma: 60 };
/** その人の持ち物のうち、姿から音を拾う物（場の道具の数が変わらない間は、控えを使う）。 */
function monoOf(y, C) {
  const has = owned.get(y);
  if (has && has.n === C.things.length) return has.list;
  const list = C.things.filter((m) => m.owner === y && MONO[m.kind]);
  owned.set(y, { n: C.things.length, list });
  return list;
}

/**
 * 御殿の 1 人の、前のこまからの間に鳴る音。c = 人（path.game・motion.butai）・was = 前のこまで返した memo（無ければ null）・near = 聞く人からの遠さ（m。遠い人は、持ち物の姿を見ず、帳面だけ）・feet = 足音も見るか。
 * 返り値 { memo, hits: [{ ago: いまから何秒前か（場の時計）, kind: STRIKE の名, up: 高さ m, … }, …], steps: [{ ago, side, shod, stamp }, …] }。
 * 始まりのこま・時計が飛んだこま・雨宿りの間は、鳴らさない。ひと巡りの終わりから始まりへ戻るこまは、またいで拾う。
 */
export function gotenHits(c, was, near = 0, feet = true) {
  const { C, u, A, name, y } = c.motion.butai, memo = { u, mono: {} }, none = { memo, hits: [], steps: [] };
  if (!y || A) return none; // 雨宿りの間は、台本の音を出さない
  const list = otoOf(y, C, c.path.game.kind, name), mine = near < 60 ? monoOf(y, C) : NONE;
  const wrapped = was && u < was.u && was.u - u > C.len - 1, ok = was && (wrapped || (u > was.u && u - was.u < 0.5));
  const hits = [];
  for (const m of mine) {
    if (near > REACH[m.kind]) continue; // その音の届かない遠さでは、姿を引かない
    const q = MONO[m.kind](m, u, ok && !wrapped ? was.mono[m.kind] : undefined, y);
    memo.mono[m.kind] = q.memo;
    for (const h of q.hits) hits.push({ ago: 0, ...h });
  }
  if (!ok) return { memo, hits: [], steps: [] };
  const span = wrapped ? [[was.u, C.len + 1, u + C.len], [-1, u, u]] : [[was.u, u, u]]; // [後・まで・いまの時刻（同じ並びの上で）]
  for (const [a, b, now] of span) for (const { t, ...h } of between(list, a, b)) hits.push({ ago: now - t, ...h });
  return { memo, hits, steps: wrapped || !feet ? [] : ashiOf(y, was.u, u).map(({ t, ...s }) => ({ ago: u - t, ...s })) };
}
