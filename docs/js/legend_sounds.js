// 伝説の景の音の表: いつ・どこで・何が鳴るか。鳴らすのは sound_stage.js（この表は、音の機械にも three.js にも頼らない）。
//
// 時刻は、景の state（同じ時刻なら同じ値）を 1/60 秒ごとに読み、動きの値から見つける: 撞木の振れの谷・足の位相・太鼓の拍・獅子の口の閉じる所。
// 景（legends/*.js）を直せば、音の時刻も付いて動く。state に無い値（update の中だけの式）は、同じ式をここに書き、tests/viewer/legend_sounds.test.mjs が景と突き合わせる。
//
// 人の声は、計算では作らない（せりふ・念仏・掛け声・歓声・驚く声）。素材のある物だけを鳴らす: 雑踏と、子どもの咳。人出が要る景は、crowd（人出の多さ 0〜1。数か、(s, t) => 数）を書く。
// その多さで、用意した雑踏の声（sound_koe.js の nigiwai）だけが鳴る。
//
// 1 つの景 = { uses: 使う音の名（sound_stage.js の TOOLS と BEDS。先に要る物から）, hush: 景の間、まわりの町の音を下げる倍率,
//             （足音・水・激突のように種類のある物は「ashi:tsuchi.zori」のように書く。使う種類だけを、先に作る）
//             hits: [[見つけ方, (e, s, state) => 鳴らす物（いくつでも）], …], beds: (s, t, state) => { 名: 鳴り続ける音の値 }, crowd: 人出の多さ（無くてよい） }
// 鳴らす物 = { id: 音の名, at: [右, 前, 高さ]（舞台の局所。m。無ければ、まわり全体）, k: 大きさ（1 = 表のまま）, v: 鳴らし方の値, dt: 少しあとに鳴らす秒, till: ここで消す時刻, soft: 消える秒 }
// 鳴り続ける音の値 = { level: 0〜1, at, … }
import { lookFor } from './people_acts.js';
import { clamp, smooth } from './sound_kit.js';
import { FEET, shoeOf, stepPhase } from './sound_sync.js';

const TAU = Math.PI * 2, STEP = 1 / 60;

// ---------------------------------------------------------------- 時刻の見つけ方。(m: 前のこまの覚え書き, t, s: 景の値) → [{ t, … }, …]

/** 位相が整数を通る時（足・拍・往復）。of(s, t) = 位相（null なら休み）・shifts = ずれの並び。n = 何回め・i = 何番めのずれか。 */
export const lap = (of, shifts = [0]) => (m, t, s) => {
  const v = of(s, t), was = m.v, t0 = m.t, go = v - was, out = [];
  m.v = v;
  m.t = t;
  if (v == null || was == null || !(go > 0) || go > 1) return out;
  shifts.forEach((q, i) => { const n = Math.ceil(was + q - 1e-9); if (n <= v + q && n > was + q) out.push({ t: t0 + ((n - was - q) / go) * (t - t0), n, i }); });
  return out;
};
/** 値が level を、上へ越える時。1 こまで far より大きく飛んだとき（場面の替わり目）は、数えない。 */
export const over = (of, level, far = Infinity) => (m, t, s) => {
  const v = of(s, t), was = m.v, t0 = m.t;
  m.v = v;
  m.t = t;
  return v != null && was != null && was < level && v >= level && v - was < far ? [{ t: t0 + ((level - was) / (v - was)) * (t - t0) }] : [];
};
export const under = (of, level, far) => over((s, t) => { const v = of(s, t); return v == null ? null : -v; }, -level, far);
/** 振り下ろした物が、着く時。高く（0.4 より上へ）振り上げてから、level より下へ、1 こまで 0.04 より大きく落ちたときだけ（構え直すときや、ゆっくり下ろしたときは、数えない）。 */
export const lands = (of, level) => (m, t, s) => {
  const v = of(s, t), was = m.v, t0 = m.t, top = m.top ?? 0;
  m.v = v;
  m.t = t;
  m.top = Math.max(top, v ?? 0);
  if (v == null || was == null || !(was > level && v <= level && was - v > 0.04)) return [];
  m.top = 0;
  return top > 0.4 ? [{ t: t0 + ((was - level) / (was - v)) * (t - t0) }] : [];
};
/** 「当たってから何秒」の値が、新しく始まる時。 */
export const since = (of) => (m, t, s) => { const v = of(s, t), was = m.v; m.v = v; return v != null && v < 0.1 && (was == null ? m.seen : v < was) ? [{ t: t - v }] : ((m.seen = true), []); };
/** 値の谷（往復して閉じる口・当たって止まる撞木）。max より低い谷だけ。 */
export const dip = (of, max) => (m, t, s) => {
  const v = of(s, t), { a, b } = m, t0 = m.t;
  m.a = b;
  m.b = v;
  m.t = t;
  if (v == null || a == null || b == null || !(b < a && b <= v && b < max)) return [];
  const bend = a - 2 * b + v;
  return [{ t: t0 + (bend > 0 ? clamp((0.5 * (a - v)) / bend, -0.5, 0.5) : 0) * STEP, v: b }];
};
/** 何かが始まる時。of(s, t) = 始まった時刻（秒）か、無ければ null。場面の切り替わりと同時に始まる物も拾う（途中から読み始めたときは、拾わない）。 */
export const begins = (of) => (m, t, s) => { const v = of(s, t), was = m.v; m.v = v; return v != null && (was === null || (was === undefined && m.cut)) ? [{ t: v }] : []; };
/** 何人ぶん・何台ぶん。make(i) = i 番めの見つけ方。who = 番号。 */
export const each = (n, make) => { const all = Array.from({ length: n }, (_, i) => make(i)); return (m, t, s) => all.flatMap((f, i) => f((m[i] ||= { cut: m.cut }), t, s).map((e) => ({ ...e, who: i }))); };
/** 秒を書く物。景の値から求められない所だけ。 */
export const times = (...list) => (m, t) => { const was = m.t ?? t; m.t = t; return list.flatMap((q, n) => (q > was && q <= t ? [{ t: q, n }] : [])); };

// ---------------------------------------------------------------- よく使う組

/** 人の足音。role・id = 景が rigFigure に渡した役柄と番号・of(s) = その人の動きの値 { x, y, travel, stride, run }（出ていなければ null）。 */
const steps = (role, id, of, { ground = 'tsuchi', k = 0.8, height = lookFor(role, null, null).h, shoe = shoeOf(role, id) } = {}) => {
  const spec = { ...lookFor(role, null, null), h: height };
  return [
    lap((s) => { const m = of(s); return m && m.stride > 0.25 ? stepPhase({ travel: m.travel, play: m.run }, spec, id) : null; }, FEET),
    (e, s) => { const m = of(s); return m && { id: 'ashi', at: [m.x, m.y, 0], k: k * clamp(0.35 + 0.65 * m.stride), v: { ground, shoe, side: e.i, weight: (height < 0.8 ? 0.6 : 1) * (m.run ? 1.25 : 1), ...(m.run || height < 0.8 ? { dur: 0.2 } : null) } }; },
  ];
};
/** 手拍子。ph(t, i) = 手の動きの位相（ラジアン）。clap = その位相が、どこで合わさるか（−1 のとき合う sin なら 0.25、|sin| が 0 で合うなら half）。 */
const mean = (list, of) => list.reduce((a, q) => a + of(q), 0) / (list.length || 1);
const hand = (at, k = 0.6) => ({ id: 'te', at: [at[0], at[1], 1.2], k, v: { dur: 0.14 } });

// ---------------------------------------------------------------- 応声寺の鐘

const BELL = [0, 0, 5.3]; // 撞座の高さ（kane.js の STRIKE）
const kane = {
  uses: ['kane', 'nawa', 'kaze', 'hoki', 'ashi:tsuchi.zori', 'ashi:tsuchi.geta', 'niwatori', 'habataki', 'suzume', 'karasu'],
  hush: 0.1,
  hits: [
    // 撞木が当たる: 振れが、いちばん鐘の側へ来た所。朝の鐘の余韻は、夕へ替わる前に薄れる
    [dip((s) => s.swing, -0.012), (e, s) => [
      { id: 'kane', at: BELL, k: 1, till: s.eve ? null : 17.2, soft: 1.4 },
      !s.eve && { id: 'habataki', at: [0, 0, 7.5], dt: 0.14 }, // 鐘楼の屋根の鳥が飛び立つ
    ]],
    // 撞木を引くたびに、綱と梁がきしむ
    [over((s) => (s.since < 0 ? s.swing : null), 0.03), (e, s) => ({ id: 'nawa', at: [0.8, 0, 6.2], k: s.since > -1.9 ? 1 : 0.55 })],
    // 小僧が掃く（ほうきの往復は、景の update の sin(2.5 t)。穂先が地面をこするのは、片道だけ）
    [lap((s, t) => (s.kozo.sweep ? (2.5 * t - Math.PI) / TAU : null)), () => ({ id: 'hoki', at: [-2.5, -9.3, 0], k: 0.8 })],
    steps('chonin', 12, (s) => s.jii.s), steps('kodomo', 7, (s) => s.ko.s, { k: 0.7 }),
    // 夜が白むと、遠くの鶏。明けきると、近くで
    [over((s) => s.sky.dawn ?? null, 0.03), () => ({ id: 'niwatori', at: [-120, 70, 0], k: 0.8 })], [over((s) => (s.eve ? null : s.day), 0.3), () => ({ id: 'niwatori', at: [46, -34, 0], k: 0.8 })],
    [times(11.7, 15.6, 16.7), (e) => ({ id: 'suzume', at: [[-6, -4, 5], [18, -10, 5], [9, 6, 5]][e.n], k: 0.8, v: { times: 3 }, till: 17.5 })],
    // 夕空を渡る烏（11 羽の列のまん中の所で鳴く）
    [each(4, (i) => over((s) => (s.eve ? s.crows : null), [0.1, 0.33, 0.56, 0.8][i], 0.1)), (e, s) => ({ id: 'karasu', at: [-19, -37 + 78 * s.crows, 14.5], k: [0.75, 0.9, 0.85, 0.6][e.who], v: { kind: e.who % 2 ? 'hoso' : 'futo', times: [2, 3, 2, 3][e.who] } })],
  ],
  beds: (s) => ({ kaze: { level: 0.15 + 0.05 * (s.day || 0), leaf: 0.35 } }),
};

// ---------------------------------------------------------------- 城下町三町の天王祭

/** 囃子の小節の頭。撥の動き（右と左が、半拍の 1/2 ずつずれて当たる）と、大太鼓の拍（beat の小数が 0.5 の所）に合う。 */
const down = (s) => s.beat - 0.5;
/** 囃子の鳴る屋台（1 台め。2 場面めだけ、奥から来る 2 台め）。 */
const band = (s) => { const y = s.yatai[s.k === 1 ? 1 : 0]; return s.k <= 3 || s.dusk ? [y.x, y.y, 2.6] : null; };
const bandK = (s) => (s.k === 1 ? 0.8 : 1);
const tenno = {
  uses: ['hayashi:don', 'yatai', 'kanabo', 'fue', 'ashi:oku', 'te', 'taiko', 'hayashi:shime', 'mikoshi', 'sashiage', 'kaze', 'ashi:hashi', 'mizu:hashi', 'sueru', 'ashi:jari.zori', 'nigiwai'],
  hush: 0.12,
  crowd: (s) => [0.75, 0.6, 0.3, 0, 0, 0, 0.9][s.k] * (1 - (s.veil || 0)), // 片町の見物人・門前・夕暮れの輪踊り。城の中は、人出なし
  hits: [
    // 囃子（締太鼓と鉦）は、半小節ずつ。場面が替わっても、拍は続く
    [lap((s) => down(s) / 2), (e, s) => band(s) && { id: 'hayashi', at: band(s), k: bandK(s), v: { kind: s.flags ? 'shime' : 'don', bar: Math.floor(e.n / 2), half: e.n % 2 } }],
    [lap((s) => down(s) / 8), (e, s) => band(s) && { id: 'fue', at: band(s), k: bandK(s), v: { n: [0, 1, 2, 0, 3, 1, 2, 0, 3, 1, 0, 2][e.n % 12] }, till: s.k === 5 ? 35 : null }],
    // 大太鼓: 行列の吊り太鼓が、撥の皮に当たる時（1 拍ごと）。屋台だけの場面では、後ろの楽屋で打つ（囃子の波形の中）
    [lap(down), (e, s) => s.flags && s.taiko.hit > 0.5 && { id: 'taiko', at: [s.taiko.c.x, s.taiko.c.y, 0.9], k: e.n % 4 ? 0.82 : 1 }],
    // 神輿: 半拍ごとに、いちばん低く沈む（景の揺れの式 |sin(2π beat + 番号)|。先頭の 1 つに合わせる。後ろの 2 つの鈴は、波形に入っている）
    [lap((s) => (s.march ? s.beat : null)), (e, s) => { const u = s.units[0], k = u.shake / 1.4; return k > 0.05 && { id: 'mikoshi', at: [u.c.x, u.c.y, 1.6], k: 0.95 * k }; }],
    [each(3, (i) => over((s) => (s.march ? s.units[i].lift : null), 0.12, 0.5)), (e, s) => ({ id: 'sashiage', at: [s.units[e.who].c.x, s.units[e.who].c.y, 1.8] })],
    [each(3, (i) => over((s) => (s.k === 5 ? s.units[i].down : null), 0.95)), (e, s) => ({ id: 'sueru', at: [s.units[e.who].c.x, s.units[e.who].c.y, 0.2], k: [1, 0.8, 0.7][e.who], dt: 0.05 * e.who })],
    // 手古舞の鉄棒: 上げては、突く
    [each(2, (i) => lap((s) => (s.teko[i].on ? (s.teko[i].moving ? s.teko[i].travel / 1.5 : (s.beat + i / Math.PI) / 2) + 0.5 : null))), (e, s) => ({ id: 'kanabo', at: [s.teko[e.who].x, s.teko[e.who].y, 0.3], v: { dur: 0.5 } })],
    // 見物人の手拍子（景の手の開きは sin(4.4 t + 1.7 番号)。いちばん閉じる所）
    [each(11, (i) => lap((s, t) => (s.crowd.on && s.crowd.spots[i]?.does === 'clap' ? (4.4 * t + 1.7 * i) / TAU + 0.25 : null))), (e, s) => hand(s.crowd.spots[e.who].at)],
    [each(10, (i) => lap((s, t) => (s.yatai[0].crew[i].on && s.yatai[0].crew[i].does === 'clap' ? (4.4 * t + 1.7 * i) / TAU + 0.25 : null))), (e, s) => hand([s.yatai[0].crew[e.who].x, s.yatai[0].crew[e.who].y])],
    steps('bushi', 291, (s) => (s.lords.on ? s.lords.s : null), { ground: 'jari', k: 0.9 }), // 進み出る城代
  ],
  beds: (s, t) => {
    const y = s.yatai, u = s.units[1].c;
    return {
      yatai: y[0].on && y[0].s != null ? { at: [y[0].x, y[0].y, 0.4], level: 1, speed: 1.3 } : null, // 2 台めは遠い（33 m）ので、車輪は鳴らさない
      ashi: s.k === 0 ? { kind: 'oku', level: 0.35 } : s.k <= 5 && s.moving ? { kind: s.k === 4 ? 'hashi' : 'oku', level: s.k === 4 ? 0.6 : 0.4 } : null,
      mizu: s.k === 4 ? { level: 0.3, kind: 'hashi', at: [u.x, u.y - 4, -2] } : null,
      kaze: s.k === 4 || s.k === 5 ? { level: s.k === 5 ? 0.17 : 0.1, leaf: 0.7 } : null, // 囃子の間は、風は聞こえない
    };
  },
};

// ---------------------------------------------------------------- 獅子頭の渡御（2 景）

/** 獅子の口が閉じる所。開いてから閉じたときだけ、歯が鳴る。 */
const jaw = (max, k) => [dip((s, t) => (t > 0.8 && s.fade > 0.1 ? s.lion.jaw : null), max), (e, s) => ({ id: 'ha', at: [s.poses[0].x, s.poses[0].y, 1.4], k: k(s, e) })];
const lead = (s, i = 0, z = 1.2) => [s.poses[i].x, s.poses[i].y, z];
/** 先頭の速さ（m/s）。 */
const speed = (s, t, state) => { const a = state(t - 0.05).poses[0], b = state(t + 0.05).poses[0]; return Math.hypot(b.x - a.x, b.y - a.y) / 0.1; };
const marching = (s) => s.poses[0].stride > 0.3;
/** 笛と太鼓の人たちは、列の後ろに付いて来る（絵の外）。 */
const behind = (s) => { const a = s.poses[7], b = s.poses[5], d = Math.hypot(a.x - b.x, a.y - b.y) || 1; return [a.x + (3 * (a.x - b.x)) / d, a.y + (3 * (a.y - b.y)) / d, 1.2]; };
const shishi = {
  uses: ['doro', 'ha', 'maku', 'taiko', 'fumu', 'hayashi:don', 'fue', 'ashi:oku', 'kaze', 'ashi:tsuchi.geta', 'te', 'nigiwai'],
  hush: 0.15,
  crowd: (s, t) => 0.4 * smooth(8, 12, t), // 鳥居の外で待つ見物の人
  hits: [
    // 立ち上がるまで、太鼓がだんだん詰まる
    [times(0.65), (e, s) => ({ id: 'doro', at: behind(s), v: { dur: 2.25 } })],
    jaw(0.3, (s) => (marching(s) ? 0.6 : 1)),
    // 拍子踏み: 8 人の足が、いっせいに下りる（右・左）。太鼓が、同じ所で鳴る
    [each(2, (i) => under((s) => (s.poses[0].feet ? s.poses[0].feet[i][1] : null), 0.006)), (e, s) => [{ id: 'fumu', at: lead(s, 3, 0) }, { id: 'taiko', at: behind(s), k: 1 }]],
    // 練り歩き: 囃子の拍は、拍子踏みと同じ（1 秒に 2.2 拍）
    [lap((s, t) => (marching(s) ? 1.1 * t : null)), (e, s) => ({ id: 'hayashi', at: behind(s), v: { kind: 'don', bar: Math.floor(e.n / 2), half: e.n % 2 } })],
    [lap((s, t) => (marching(s) ? 0.275 * t - 0.36 : null)), (e, s) => ({ id: 'fue', at: behind(s), k: 0.95, v: { n: [1, 0, 3, 2][e.n % 4] }, till: e.t < 14 ? 13.9 : null, soft: 0.25 })],
    steps('kodomo', 201, (s) => s.folk[0].s, { k: 0.6 }),
    [each(2, (i) => lap((s, t) => (s.folk[i + 1].clap > 0.4 ? (9.5 * t + i + 1) / Math.PI : null))), (e, s) => hand([s.folk[e.who + 1].s.x, s.folk[e.who + 1].s.y], 0.45)],
  ],
  beds: (s, t, state) => {
    const v = speed(s, t, state), stomp = s.poses[0].drop > 0.02 ? 1 : 0;
    return {
      maku: { level: clamp(0.12 + 0.22 * v + 0.4 * stomp) }, ashi: v > 0.3 ? { kind: 'oku', level: 0.32 * Math.min(1, v / 1.8), pace: v / 1.6 } : null,
      kaze: { level: 0.12, leaf: 0.8 },
    };
  },
};

/** 突進・土を掻く構えの間だけ、その始まりの時刻から、終わりまで先を読む。 */
const lasts = (state, t, on, far = 6) => { let u = t; while (u < t + far && on(state(u + 0.05))) u += 0.05; return u - t; };
const pawing = (s) => !!s.poses[0].feet, charging = (s) => !pawing(s) && s.poses[0].stoop > 0.385 && s.poses[0].stoop < 0.45 && s.poses[0].depth < 0.02;
const shishi2 = {
  uses: ['doro', 'ha', 'kaku', 'kaze', 'maku', 'ashi:kakeru', 'doko', 'ataru', 'taiko', 'yoro', 'ashi:tsuchi.zori', 'taoru', 'te'],
  hush: 0.15,
  hits: [
    // 土を掻く（足を後ろへ引くたびに、土が飛ぶ）。太鼓が、突進に向けて詰まる
    [over((s) => s.pawDust.a, 0.12), (e, s) => ({ id: 'kaku', at: lead(s, 0, 0) })],
    [begins((s, t) => (pawing(s) ? t : null)), (e, s, state) => { const long = lasts(state, e.t, pawing), dur = Math.min(2.2, long); return { id: 'doro', at: lead(s, 5), k: 0.9, dt: long - dur, v: { dur } }; }],
    [over((s, t) => (t < 3 && s.fade > 0.05 ? 1 : 0), 0.5), (e, s, state) => { const long = lasts(state, e.t, pawing), dur = Math.min(2.2, long); return { id: 'doro', at: lead(s, 5), k: 0.9, dt: long - dur, v: { dur } }; }], // 始めの構え（0 秒から、もう掻いている）
    // 突進: 太鼓が、続けざまに
    [begins((s, t) => (charging(s) ? t : null)), (e, s, state) => { const long = lasts(state, e.t, charging); return long < 0.5 ? null : Array.from({ length: Math.ceil(long / 0.909) }, (_, i) => ({ id: 'doko', at: lead(state(e.t + 0.909 * i), 4), k: 0.85, dt: 0.909 * i, v: { dur: Math.min(0.909, long - 0.909 * i) } })); }],
    jaw(0.36, (s) => (s.poses[0].stoop > 0.6 ? 0 : 0.85)),
    // 激突（本殿・土手・塀・鳥居の柱）
    [begins((s, t) => (s.hits.length ? t - s.hits[s.hits.length - 1].u * 1.45 : null)), (e, s, state) => {
      const h = state(e.t + 0.02).hits.at(-1), at = [h.at[0], h.at[1], 1];
      return [{ id: 'ataru', at, v: { kind: { wall: 'kabe', bank: 'dote', pillar: 'hashira' }[h.kind], power: h.power } }, { id: 'taiko', at: lead(s, 5), k: 1 }];
    }],
    [begins((s, t) => (Math.abs(s.poses[0].roll) > 1e-9 ? t : null)), (e, s) => ({ id: 'yoro', at: lead(s, 0, 1.4), k: 0.8 })], // 目を回して、ふらつく
    [each(8, (i) => over((s, t) => (t > 32 ? s.poses[i].depth : null), 0.55)), (e, s) => ({ id: 'taoru', at: lead(s, e.who, 0.2), k: e.who ? 0.8 : 1 })], // 先頭から順に、へたりこむ
    [each(4, (i) => lap((s, t) => (i % 2 === 0 && s.folk[i].peekRelief > 0.4 ? (8 * t + i) / Math.PI : null))), (e, s) => hand([s.folk[e.who].s.x, s.folk[e.who].s.y], 0.6)],
    steps('chonin', 241, (s) => s.folk[0].s, { k: 0.8 }), steps('onna', 242, (s) => s.folk[1].s, { k: 0.8 }),
  ],
  beds: (s, t, state) => {
    const v = speed(s, t, state);
    return {
      maku: { level: clamp(0.08 + 0.13 * v) }, ashi: v > 0.8 ? { at: lead(s, 2, 0), kind: 'kakeru', level: clamp(0.13 * v, 0, 0.85), pace: clamp(v / 4.5, 0.6, 2) } : null, kaze: { level: 0.12, leaf: 0.8 },
    };
  },
};

// ---------------------------------------------------------------- 愛宕の御神木

const FIRE_AT = [0.5, 0, 14], HOUSE_AT = [12.5, 4.5, 2.5], LADDER_AT = [2.6, -0.3];
const climb = (k) => k.mode === 'climb', ground = (q) => (q.s && !climb(q) ? q.s : null);
const atago = {
  uses: ['kaze', 'ashi:tsuchi.zori', 'ashi:tsuchi.geta', 'oga', 'konoha', 'fukihi', 'hono', 'ashi:tsuchi.waraji', 'taoru', 'ashi:kakeru', 'kigoto', 'kakeru', 'jyuu', 'kuzure', 'sao', 'ashi:ita.waraji', 'okeochi', 'nawa', 'niwatori', 'suzume', 'karasu'],
  hush: 0.12,
  hits: [
    // 大鋸: 2 人が、引き合う。片道ごとに、歯が木をかく（刃の振れの、両端から）
    [each(2, (i) => dip((s) => (s.saw.sawing > 0.5 ? (i ? 1 : -1) * s.saw.x : null), -0.1)), (e) => ({ id: 'oga', at: [0, -1.2, 0.9], k: e.who ? 0.8 : 0.7, v: { cut: true, dur: 0.62 } })],
    steps('shokunin', 21, (s) => ground(s.kob[0]), { k: 0.5 }), steps('shokunin', 30, (s) => ground(s.kob[1]), { k: 0.5 }), steps('shonin', 44, (s) => (s.merchant.on ? s.merchant.s : null), { k: 0.5 }), // 神主・桶の人・梯子を運ぶ人は、まとめた足音で
    [over((s) => s.wind, 0.25), () => ({ id: 'konoha', at: [-2, -1, 5] })], // 風が出て、葉が飛ぶ
    [over((s) => s.spit, 0.3), (e, s) => ({ id: 'fukihi', at: [2.5, 0, 14.5], k: s.hfire > 0.2 ? 0.6 : 0.8 })], // 梢が、火を吐く
    [each(2, (i) => over((s) => (s.kob[i].mode === 'fall' ? s.kob[i].sit : 0), 0.7, 0.5)), (e, s) => ({ id: 'taoru', at: [s.kob[e.who].s.x, s.kob[e.who].s.y, 0] })], // 尻もち
    // 梯子: 足を据える・幹にもたせる・段を登る
    [under((s) => (s.ladder.on ? s.ladder.z : null), 0.04), () => ({ id: 'kigoto', at: [...LADDER_AT, 0] })], [over((s) => (s.ladder.on ? s.ladder.th : null), 101.6), () => ({ id: 'kigoto', at: [0.8, -0.3, 7], k: 0.9 })],
    [each(2, (i) => lap((s) => { const q = i ? s.bucket1 : s.kob[1]; return climb(q) && q.moving ? q.h / 0.36 : null; })), (e, s) => ({ id: 'ashi', at: [...LADDER_AT, (e.who ? s.bucket1 : s.kob[1]).h], k: 0.75, v: { ground: 'ita', shoe: 'waraji', side: e.n % 2, weight: 1 } })],
    // 水: 家へ・天水桶で汲む・梢へ 2 度。火に掛かると、じゅうっと鳴る
    [over((s) => (s.bucket1.mode === 'ground' ? s.bucket1.swing : null), 0.58), () => [{ id: 'kakeru', at: [11.6, 3.2, 2.6] }, { id: 'jyuu', at: HOUSE_AT, dt: 0.3, k: 0.7 }]],
    [over((s) => s.bucket1.dip ?? null, 0.5), () => ({ id: 'sao', at: [7.6, 2.5, 0.8] })],
    [each(2, (i) => over((s) => s.kob[1][i ? 'throw2' : 'throw1'] ?? null, 0.6)), (e) => [{ id: 'kakeru', at: [1.6, -0.3, 9] }, { id: 'jyuu', at: [0.5, 0, 12.5], dt: 0.35, k: e.who ? 1.15 : 1 }]],
    [over((s) => s.kob[1].drop ?? null, 1.17), () => ({ id: 'okeochi', at: [1.9, -1.75, 0] })], // 空の桶が、下へ落ちる
    [over((s) => (s.dawn ? null : s.fallen), 0.01), () => ({ id: 'kuzure', at: HOUSE_AT, k: 0.85 })], // 家が焼け落ちる
    [over((s) => (s.dawn ? s.rope.tie : null), 0.1), () => ({ id: 'nawa', at: [0, -1.3, 1.2] })], // 注連縄を結ぶ
    [begins((s, t) => (s.dawn ? t : null)), () => [{ id: 'niwatori', at: [-90, -60, 0], dt: 0.9 }, { id: 'suzume', at: [-7, 6, 5], dt: 3.6 }, { id: 'karasu', at: [-30, 30, 12], dt: 5.2, k: 0.7, v: { kind: 'futo', times: 2 } }, { id: 'suzume', at: [6, -8, 4], dt: 6.6 }]],
  ],
  beds: (s) => ({
    kaze: { level: 0.12 + 0.32 * s.wind, leaf: 0.45 - 0.3 * clamp(s.wind) }, hono: s.crown > 0.015 ? { at: FIRE_AT, level: 0.7 * s.crown + 0.15 * Math.min(1, s.spit) } : null, 'hono.2': s.hfire > 0.015 ? { at: HOUSE_AT, level: 0.66 * s.hfire } : null,
    ashi: s.ladder.on && s.men[1].s.run && s.men[1].s.stride > 0.3 ? { at: [s.men[1].s.x, s.men[1].s.y, 0], kind: 'kakeru', level: 0.5, pace: 0.8 } : null,
  }),
};

// ---------------------------------------------------------------- 清竜様の井戸

const WELL = [0, 0, 1];
const seiryu = {
  uses: ['kassha', 'kaze', 'jinari', 'gata', 'sao', 'fusui', 'mizu:seki', 'ashi:kakeru', 'mizu:nagare', 'kuwa:nure', 'kakeru', 'hikari', 'rin', 'kinu', 'suzume'],
  hush: 0.12,
  hits: [
    [times(0.6), () => ({ id: 'suzume', at: [9, 8, 5], k: 0.8 })],
    [lap((s, t) => (s.part === 'day' && t < 2 ? s.pail.z / 0.32 : null)), () => ({ id: 'kassha', at: [0, 0, 2] })], // 釣瓶を引く
    [over((s) => (s.part === 'day' ? s.water.k : null), 0.04, 0.2), () => ({ id: 'sao', at: WELL, k: 1.2 })], // しぶきを吐く
    // 鍬: 振り下ろして、水を含んだ土に当たる
    [each(3, (i) => lands((s) => (s.part === 'dusk' ? s.dig[i].up : null), 0.05)), (e, s) => ({ id: 'kuwa', at: [s.dig[e.who].s.x, s.dig[e.who].s.y, 0], k: e.who ? 0.8 : 1, v: { kind: 'nure' } })],
    [over((s) => (s.part === 'dusk' ? s.canal.head : null), 0.05), () => ({ id: 'kakeru', at: [-3, 0.8, 0] })], // 最後の土を切ると、水が走り出す
    // 光の玉 → 姿になる → 顔を見せる → 袖を広げる → 光に戻る
    [over((s) => s.ball.a, 0.3), (e) => ({ id: 'rin', at: [0, 0, 1.4], k: 0.7 })], [over((s) => s.deity.a, 0.12), () => [{ id: 'rin', at: [2.35, 0, 1.6] }, { id: 'kinu', at: [2.35, 0, 1.6], dt: 0.3 }]],
    [under((s) => (s.deity.a > 0.5 ? s.deity.fan : null), 0.95), () => ({ id: 'kinu', at: [2.35, 0, 1.9] })], [over((s) => s.deity.bless, 0.05), () => [{ id: 'kinu', at: [2.35, 0, 1.6], k: 1.3 }, { id: 'rin', at: [2.35, 0, 1.6], dt: 0.9, k: 0.8 }]],
    [under((s) => (s.n ? s.deity.a : null), 0.97), () => ({ id: 'rin', at: [2.35, 0, 1.8], k: 0.9 })],
  ],
  beds: (s, t) => {
    const k = s.water.k, run = s.part === 'dusk' ? smooth(0, 6, s.canal.head) : 0;
    return {
      kaze: { level: 0.1, leaf: 0.5 }, jinari: { at: WELL, level: clamp(0.85 * s.rumble + 0.35 * k * (s.part === 'day' ? 1 : 0.4)) }, gata: s.pail.gone ? null : { at: [0, 0, 1.2], level: s.pail.shake },
      fusui: { at: [0, 0, 2.2], level: s.part === 'night' ? 0 : t < 5.2 ? 0 : 0.95 * k }, mizu: s.part === 'day' ? { kind: 'nagare', level: 0.55 * smooth(0, 10, s.flood.d) } : run > 0 ? { kind: 'seki', level: 0.3 + 0.45 * smooth(30, 68, s.canal.head) } : null,
      ashi: { at: [5, 4, 0], kind: 'kakeru', level: 0.8 * smooth(4.7, 5.3, t) * (1 - smooth(8.5, 11, t)) }, // 逃げる人たち（道筋は景の中だけにあるので、まとめた音で）
      hikari: { at: [1.6, 0, 1.4], level: clamp(0.45 * s.glow + 0.35 * s.ball.a + 0.8 * s.deity.a + 0.3 * (s.holy || 0)), pace: 1 + 0.12 * s.deity.bless },
    };
  },
};

// ---------------------------------------------------------------- 片葉の葦

const wet = (m) => m.x > -6.9 && m.x < 5.5;
/** 堀を歩く人: 水の中では、ざぶざぶと。岸では、土の足音。 */
const wade = (id, of, k) => { const [find, make] = steps('chugen', id, of, { k, shoe: 'waraji' }); return [find, (e, s) => { const h = make(e, s); return h && (wet(of(s)) ? { id: 'mizuashi', at: h.at, k } : h); }]; };
const katahaashi = {
  uses: ['mizu:numa', 'kaze', 'mizuashi', 'ashi:tsuchi.waraji', 'ashi:kakeru', 'gusoku', 'zabun', 'katana', 'awa', 'kaeru', 'sara', 'suzume', 'hibari', 'karasu'],
  hush: 0.12,
  hits: [
    wade(51, (s) => (s.A[0].away ? null : s.A[0].s), 0.9), wade(54, (s) => (s.A[1].away || s.A[1].duel ? null : s.A[1].s), 0.7),
    // 土居を駆け下りて、堀へ飛び込む
    [each(5, (i) => over((s) => s.D[i].leap, 0.02)), (e, s) => ({ id: 'gusoku', at: [s.D[e.who].s.x, s.D[e.who].s.y, 2] })], [each(5, (i) => over((s) => (s.D[i].duel ? 1 : 0), 0.5)), (e, s) => ({ id: 'zabun', at: [4.6, s.D[e.who].s.y, 0], k: e.who ? 0.75 : 1 })],
    // 斬り合い: 刀が当たる時（火花の時）。手前の 1 組は全部、ほかの組は、奥で、間引いて
    [each(5, (i) => since((s) => (s.clash[i].hit !== 99 && s.clash[i].s < 90 ? s.clash[i].s : null))), (e, s) => { const q = s.clash[e.who]; const at = [q.x, q.y, 1.3]; return e.who ? q.hit % 3 === 0 && { id: 'katana', at, k: 0.45 } : [{ id: 'katana', at, k: 1 }, { id: 'gusoku', at, k: 0.45, dt: 0.015 }, { id: 'mizuashi', at: [q.x, q.y, 0], k: 0.7 }]; }], // 手前の組は、踏み込む水と具足の揺れも、一太刀ごとに
    [each(5, (i) => over((s) => (s.clash[i].hit !== 99 && s.clash[i].hit % 5 === 2 ? s.clash[i].s : null), 1.43)), (e, s) => ({ id: 'mizuashi', at: [s.clash[e.who].x, s.clash[e.who].y, 0], k: e.who ? 0.7 : 1.3 })], // 飛び離れる
    [each(5, (i) => over((s) => (s.clash[i].on ? 1 : 0), 0.5)), (e, s) => ({ id: 'zabun', at: [s.clash[e.who].x, s.clash[e.who].y, 0], k: e.who ? 0.35 : 0.55, dt: 0.05 })], // 膝をつく
    // 夜明け
    [over((s) => s.sky.dawn, 0.3), () => [{ id: 'suzume', at: [-14, -12, 3], dt: 0.6 }, { id: 'hibari', at: [-60, 40, 45], dt: 2.4, k: 0.8 }, { id: 'karasu', at: [40, 60, 14], dt: 6.5, k: 0.7, v: { kind: 'hoso', times: 2 } }]],
  ],
  beds: (s, t) => ({
    mizu: { kind: 'numa', level: 0.42, wind: 0.25 }, kaze: { level: 0.12 + 0.1 * smooth(28, 32, t), leaf: 0.6 }, ashi: { at: [9.5, -3, 4.5], kind: 'kakeru', level: 0.55 * smooth(6.2, 6.7, t) * (1 - smooth(7.4, 8, t)) },
    awa: { at: [s.D[0].s.x, s.D[0].s.y, 0], level: 0.7 * smooth(0.1, 0.8, s.D[0].sink) * (1 - smooth(2, 2.1, s.D[0].sink)) }, kaeru: { level: 0.16 * smooth(0.5, 0.8, s.sky.night) },
    sara: s.reeds ? { level: 0.75 * smooth(28.6, 31.5, t) * (1 - 0.45 * smooth(33, 37, t)), pace: 1 } : null, // 葦が伸びて、堀いっぱいに広がる
  }),
};

// ---------------------------------------------------------------- つつじが岡の起源

/** 琴の節（弦の番号。− は休み）。手の往復の半分（0.533 秒）ごと。この仕事で並べた物で、決まった曲の節ではない。 */
const KOTO_LINE = [4, null, 6, 5, 4, null, 2, null, 1, 2, 4, null, 3, 2, 1, null];
/** 船の上の点（船の局所の [左舷, 前]）→ 舞台。tsutsuji.js の offBoat と同じ式。 */
const aboard = (s, x, z, h) => { const a = (s.boat.yaw * Math.PI) / 180; return [s.boat.x - Math.cos(a) * x + Math.sin(a) * z, s.boat.y + Math.sin(a) * x + Math.cos(a) * z, h]; };
const tsutsuji = {
  uses: ['mizu:numa', 'koto', 'kodaiko', 'te', 'sao', 'uguisu', 'funegishi', 'funazoko', 'kaze', 'ryu', 'pochan', 'uzu', 'gobo', 'kinu', 'zabun', 'hikari', 'ashi:tsuchi.zori', 'potori', 'hibari'],
  hush: 0.12,
  hits: [
    // 琴（右手の往復 sin(5.89 t) が、まん中を通る時）と、小太鼓・手拍子（sin(3.162 t) が 0 の時）
    [lap((s, t) => (s.play > 0.6 ? (3.1 * 1.9 * t) / Math.PI : null)), (e, s) => { const n = KOTO_LINE[e.n % 16]; return n != null && { id: 'koto', at: aboard(s, 0.3, -0.3, 0.7), k: e.n % 4 ? 0.8 : 1, v: { n } }; }],
    [lap((s, t) => (s.play > 0.6 ? (3.1 * 1.02 * t) / Math.PI : null)), (e, s) => [{ id: 'kodaiko', at: aboard(s, 0.5, -1.4, 0.8), k: e.n % 2 ? 0.7 : 1 }, hand([...aboard(s, -0.45, 1, 1)], 0.35)]],
    [lap((s, t) => (s.play > 0.6 ? (t - 6.6) / 2.6 : null), [0, 0.4]), (e, s) => ({ id: 'sao', at: aboard(s, 1.75, 3.8, 0), k: e.i ? 0.6 : 0.9 })], // 棹を差す・抜く
    [lap((s, t) => (s.play > 0.6 ? t / 1.9 + 0.3 : null)), (e, s) => ({ id: 'funegishi', at: aboard(s, 0, 0, 0.3), k: 0.6 })],
    [times(1.7), () => ({ id: 'uguisu', at: [-60, 40, 6], k: 0.6 })],
    // 船が、がくりと止まる。棹で押しても、水をかき立てるだけ
    [under((s) => (s.far ? null : s.boat.v), 0.06), (e, s) => ({ id: 'funazoko', at: aboard(s, 0, 1, 0) })],
    [lap((s, t) => (s.stuck > 0.4 ? (t - 7.1425) / 1.55 : null)), (e, s) => [{ id: 'sao', at: aboard(s, 1.55, 3.55, 0), k: 1.2 }, { id: 'funegishi', at: aboard(s, 0, 1, 0.3), dt: 0.15 }]],
    // 品が、1 つずつ水に落ちる（投げる時刻は、景の build の中だけにある。13.9 + 0.86 i から、放つまで 0.69・飛ぶ 0.78）
    [times(15.37, 16.23, 17.09, 17.95, 18.81), (e, s) => ({ id: 'pochan', at: aboard(s, ...[[3, 3.1], [3.8, 2.5], [2.8, 1.8], [3.8, 1.2], [2.9, 0.6]][e.n], 0) })], [times(20.37), (e, s) => ({ id: 'pochan', at: aboard(s, 3, -2.8, 0), k: 1.2 })],
    [over((s) => s.whirl, 0.995), (e, s) => ({ id: 'gobo', at: aboard(s, 6.3, -0.3, 0), dt: 0.45 })], // 渦に呑まれる
    // 身を投じる。水しぶきのあとは、静か
    [over((s) => s.lady.leap, 0.03), (e, s) => ({ id: 'kinu', at: aboard(s, 0.9, -1.2, 1), k: 1.2 })], [over((s) => s.lady.leap, 0.995), (e, s) => ({ id: 'zabun', at: aboard(s, 2.75, -1.25, 0) })],
    [over((s) => (s.far ? null : s.boat.v), 0.3, 0.2), (e, s) => ({ id: 'funegishi', at: aboard(s, 0, 0, 0.3), k: 0.9 })],
    // 岸: 城主が苗を植える
    steps('bushi', 160, (s) => (s.far ? s.lord.s : null)), [over((s) => (s.far ? s.lord.low : null), 0.96), (e, s) => ({ id: 'potori', at: [102, -132, 2.6] })], [over((s) => (s.far ? s.lord.pat : null), 0.4), () => [0, 0.36, 0.74].map((dt) => ({ id: 'potori', at: [102, -132, 2.6], dt, k: 0.6 }))],
    [begins((s, t) => (s.far ? t : null)), () => [{ id: 'uguisu', at: [80, -160, 5], dt: 0.9 }, { id: 'hibari', at: [140, -90, 40], dt: 3.4, k: 0.8 }, { id: 'uguisu', at: [118, -150, 5], dt: 7.4, k: 0.9 }]],
  ],
  beds: (s, t) => {
    const hush = 1 - 0.85 * smooth(29.3, 29.9, t) * (1 - smooth(31.5, 33, t)); // 身を投じたあとの静けさ
    return {
      mizu: { kind: 'numa', level: (s.far ? 0.25 : 0.5) * hush, wind: 0.22 }, kaze: { level: s.far ? 0.2 + 0.1 * smooth(37.7, 40, t) : 0.1 * hush, leaf: 0.8 },
      ryu: { at: [0, 0, -3], level: 0.42 * s.under.k * hush }, uzu: { at: aboard(s, 6.3, -0.3, 0), level: 0.9 * s.whirl },
      hikari: s.far ? { level: 0.1 * smooth(37.6, 39.5, t) * (1 - smooth(42, 44, t)) } : { at: aboard(s, 2.75, -1.25, -1), level: 0.5 * smooth(0.1, 0.35, s.band) * (1 - smooth(0.7, 1, s.band)), pace: 0.9 },
    };
  },
};

// ---------------------------------------------------------------- 善導寺の竜の井

const WELL_AT = [6.1, -8, 0.7], RYU_AT = [2.4, 1, 2.2];
const lidding = (s, t) => (t > 38 ? s.lid : null);
const ryunoi = {
  uses: ['kaze', 'nigiwai', 'ashi:oku', 'kinu', 'hyu', 'ibuki', 'ryu', 'hikari', 'juzu', 'rin', 'ashi:tsuchi.zori', 'pochan', 'futaosu', 'futa', 'suzume', 'karasu'],
  hush: 0.12, crowd: (s, t) => 0.35 * (1 - smooth(5, 11, t)), // 説経を聞きに来た人々
  hits: [
    [times(0.95), () => ({ id: 'kinu', at: [3.6, 1, 0.8] })], [over((s) => (s.lady.at === 0 ? s.lady.bow : null), 0.1), () => ({ id: 'kinu', at: [2.6, 0.85, 0.8] })],
    [under((s) => s.lamp, 0.3), () => ({ id: 'hyu', at: [0.5, -2, 1.6], k: 0.7 })], // 灯が、風で消える
    // 竜: 地の光から躍り出る・口を開いて見下ろす（口の開くのは、build の中の表の 17.9 秒）
    [over((s) => s.dragon.out, 0.04), () => ({ id: 'ibuki', at: RYU_AT, k: 0.7 })], [times(17.25), () => ({ id: 'ibuki', at: [1.95, 1, 4.6], k: 0.5 })],
    [over((s) => s.dragon.ringK, 0.3), () => ({ id: 'rin', at: [0.3, 1, 1.6], k: 0.8 })], [each(2, (i) => dip((s) => (i ? 1 : -1) * s.priest.stroke, -0.6)), () => ({ id: 'juzu', at: [0.2, 1, 1.5] })], // 数珠で、額をなでる
    [under((s, t) => (t > 20 ? s.dragon.show : null), 0.9), () => ({ id: 'rin', at: [0.6, 1, 1.2], k: 0.9, v: { step: 4 } })],
    [over((s) => (s.lady.at === 1 ? s.lady.bow : null), 0.08), (e, s) => ({ id: 'kinu', at: [s.lady.s.x, s.lady.s.y, 0.9] })], [lap((s) => (s.lady.at === 1 && s.lady.s.stride > 0.3 ? s.lady.s.travel / 1.7 : null)), (e, s) => ({ id: 'kinu', at: [s.lady.s.x, s.lady.s.y, 0.6], k: 0.7 })],
    steps('bozu', 32, (s) => s.priest.s, { k: 0.6 }),
    [over((s) => s.well.glow, 0.12), () => [{ id: 'pochan', at: WELL_AT, k: 1.1 }, { id: 'rin', at: WELL_AT, dt: 0.9, v: { step: 7 }, k: 0.8 }]], // 光になって、井戸へ
    [over(lidding, 0.985), () => ({ id: 'futa', at: WELL_AT })], // 蓋が閉まる
    [over((s) => s.sky.dawn, 0.25), () => [{ id: 'suzume', at: [-6, 8, 6], dt: 0.4 }, { id: 'karasu', at: [40, 30, 14], dt: 1.8, k: 0.7, v: { times: 2 } }]],
  ],
  beds: (s, t, state) => {
    const walkers = s.crowd.filter((q) => q.s.stride > 0.3 && q.s.x < 18), push = t > 38 && t < 42 ? (state(t + 0.05).lid - state(t - 0.05).lid) / 0.1 : 0;
    return {
      kaze: { level: 0.1 + 0.26 * s.wind, leaf: 0.55 }, ashi: walkers.length ? { at: [mean(walkers, (q) => q.s.x), mean(walkers, (q) => q.s.y), 0], kind: 'oku', level: 0.12 * walkers.length } : null,
      ryu: { at: RYU_AT, level: 0.8 * s.dragon.out * s.dragon.show * (1 - 0.75 * s.dragon.calm) }, futaosu: push > 0.05 ? { at: WELL_AT, level: Math.min(1, push / 0.55), pace: 1 } : null,
      hikari: { at: t < 30 ? [2, 1, 1] : WELL_AT, level: clamp(0.3 * s.ground + 0.5 * s.burst + 0.75 * s.well.glow + (s.lady.at ? 0.25 * s.lady.shine * s.lady.show : 0)) },
    };
  },
};

// ---------------------------------------------------------------- 法泉寺の金の亀

const kame = {
  uses: ['ame', 'mizu:nagare', 'ashi:nure.geta', 'ashi:nure.zori', 'hikari', 'kame', 'zabun', 'awa', 'mizu:numa', 'kaze', 'suzume', 'nawa', 'ashi:tsuchi.zori', 'ashi:tsuchi.geta', 'rin', 'ishi', 'karasu'],
  hush: 0.1,
  hits: [
    ...[['chugen', 301], ['chonin', 302], ['chonin', 303]].map(([role, id], i) => steps(role, id, (s) => (s.guards[i].show ? s.guards[i].s : null), { ground: 'nure', k: 0.45 })), // 水防へ駆ける
    [lap((s) => (s.turtle.show && s.turtle.walking && s.turtle.y < 3.3 && !s.folk.show ? s.turtle.y / 0.17 : null)), (e, s) => ({ id: 'kame', at: [s.turtle.x, s.turtle.y, 0.1] })], // 這い出る（足の運びは、景の時刻から決まらないので、進んだ長さで）
    [times(16.5, 26.6), (e) => ({ id: 'zabun', at: [0, e.n ? 4.1 : 3.3, 0], k: e.n ? 0.4 : 0.3 })], // しぶき（state の splash の時刻）
    [over((s) => s.rope.a, 0.5), (e, s) => [0, 0.95, 1.8].map((dt) => ({ id: 'nawa', at: [0, 2.6, 0.9], dt, k: 0.8 }))],
    steps('chonin', 311, (s) => (s.folk.show ? s.folk.fisher.s : null), { k: 0.6 }), steps('chonin', 312, (s) => (s.folk.show ? s.folk.vill1.s : null), { k: 0.5 }),
    // 手の中で、金から石へ
    [over((s) => s.turtle.stone, 0.08), (e, s) => ({ id: 'rin', at: [0, 2.46, 1.1], k: 0.7 })], [under((s) => (s.turtle.stone > 0.9 ? s.turtle.z : null), 0.09), () => ({ id: 'ishi', at: [0, 2.72, 0.1], k: 0.35 })],
    [over((s) => s.sky.dawn, 0.35), () => [{ id: 'suzume', at: [-9, -5, 5], dt: 0.3 }, { id: 'karasu', at: [-40, 30, 14], dt: 4.8, k: 0.6, v: { times: 2 } }, { id: 'suzume', at: [8, -6, 5], dt: 11.5 }]],
  ],
  beds: (s, t) => ({
    ame: s.rain > 0.02 ? { level: 1, rain: 0.42 * s.rain, roof: 0.7, drip: 0.2 } : null, mizu: t < 21.6 ? { kind: 'nagare', level: 0.5 * smooth(0, 5, t) } : { kind: 'numa', level: 0.5, wind: 0.2 }, kaze: { level: 0.13 * smooth(20.5, 23, t), leaf: 0.5 },
    hikari: { at: [s.turtle.x, s.turtle.y, 0.5], level: clamp(0.35 * s.doorGlow + 0.4 * s.turtle.shine), pace: 1 - 0.25 * s.turtle.stone }, awa: s.turtle.waterGlow > 0.1 ? { at: [0, s.turtle.y, 0], level: 0.6 * s.turtle.waterGlow } : null,
  }),
};

// ---------------------------------------------------------------- 狐の尾曳き（2 景）

/** 狐の足（kitsune.js・legend_beasts.js の脚の振れ sin(2π 進み ÷ 1.85 ＋ 脚ごとのずれ)。負が前。前へ振りきって、着く時）。跳ねている間は、着かない。 */
const PAW = [0, 0.45, 0.8, 1.25].map((q) => q / 2 + 0.25);
const paws = [lap((s) => (s.fox.running && s.fox.hop < 0.1 && s.fox.a > 0.25 ? s.fox.travel / 1.85 : null), PAW), (e, s) => ({ id: 'kitsune', at: [s.fox.x, s.fox.y, 0], k: (e.i < 2 ? 0.9 : 0.7) * Math.min(1, s.fox.a * 1.5) })];
const hopped = [under((s) => s.fox.hop, 0.05), (e, s) => ({ id: 'kitsune', at: [s.fox.x, s.fox.y, 0], k: 1.3 })];
const torch = (s) => (s.torch.a > 0.02 ? { at: [s.torch.x, s.torch.y, s.torch.z], level: 0.32 * s.torch.a } : null);
const yoi = {
  uses: ['kaze', 'fukihi', 'hono', 'kitsune', 'hikari', 'rin'],
  hush: 0.1,
  hits: [
    paws, hopped, [over((s) => s.torch.a, 0.08), (e, s) => ({ id: 'fukihi', at: [s.torch.x, s.torch.y, 1], k: 0.22 })], // 松明が灯る
    // 光の線が、夜明稲荷に着く。城のまわりの土居と堀が、順に浮かび上がる
    [over((s) => s.macro[0].endGlow, 0.25), () => ({ id: 'rin', k: 1 })], [each(8, (i) => over((s) => s.ramparts.alphas[i], 0.25)), (e) => ({ id: 'rin', k: 0.6, v: { step: [0, 2, 4, 7, 9, 12, 14, 16][e.who] } })],
  ],
  beds: (s, t) => ({ kaze: { level: 0.2 + 0.12 * smooth(22, 30, t), leaf: 0.05 }, hono: torch(s), hikari: { level: clamp(0.15 * s.trail.a + 0.24 * s.macro[0].a * smooth(21, 26, t) + 0.35 * s.ramparts.alphas[7]), pace: 1 + 0.12 * smooth(31, 35, t) } }),
};
const obiki = {
  uses: ['kaze', 'kitsune', 'hono', 'hikari', 'niwatori', 'rin', 'suzume', 'karasu'],
  hush: 0.1,
  hits: [
    paws, hopped, [over((s) => s.motes.a, 0.2), () => ({ id: 'rin', at: [4.2, -0.35, 0.6], k: 0.9 })], [over((s) => s.motes.pull, 0.75), () => ({ id: 'rin', at: [1.1, -0.35, 1.3], k: 0.8, v: { step: 7 } })], // 光の粒になって、社へ
    [over((s) => s.sky.dawn, 0.4), () => [{ id: 'niwatori', at: [-70, -90, 0], k: 0.9 }, { id: 'suzume', at: [6, 9, 5], dt: 3.4 }, { id: 'karasu', at: [-50, 40, 14], dt: 7.4, k: 0.7, v: { times: 3 } }, { id: 'suzume', at: [-8, 5, 5], dt: 9.4 }]],
  ],
  beds: (s) => ({ kaze: { level: 0.2 - 0.03 * s.sky.dawn, leaf: 0.05 }, hono: torch(s), hikari: { at: [2.5, -0.35, 1], level: clamp(0.16 * s.trail.a + 0.55 * s.motes.a) } }),
};

// ---------------------------------------------------------------- ムジナの書いた名号

const mujina = {
  uses: ['mokugyo', 'fusegane', 'kaze', 'ashi:tsuchi.geta', 'kigoto', 'kinu', 'niwatori', 'uguisu', 'konoha', 'pon', 'sumi', 'fude', 'kami:sawaru', 'rin', 'hikari'],
  hush: 0.12,
  hits: [
    // 十日念仏: 堂の中の木魚と、伏せ鉦（人々のうなずき sin(2.1 t) 1 回に、木魚を 4 つ）
    [lap((s, t) => (s.night && s.door > 0.3 ? (2.1 * t * 4) / TAU : null)), (e) => [{ id: 'mokugyo', at: [0.8, 7.5, 1.1], k: e.n % 4 ? 0.8 : 1 }, e.n % 8 === 0 && { id: 'fusegane', at: [-0.8, 7.5, 1], k: 0.9 }]],
    steps('bozu', 31, (s) => (s.night ? s.come.s : null)), [over((s) => s.come.rest, 0.5), () => ({ id: 'kigoto', at: [0.95, -4.35, 0.9], k: 0.4 })], [over((s) => s.come.sit, 0.15), () => ({ id: 'kinu', at: [2.3, -2.6, 0.6] })],
    [over((s) => s.sky.dawn, 0.3), () => [{ id: 'niwatori', at: [70, -40, 0] }, { id: 'uguisu', at: [30, -20, 5], dt: 3.1 }]],
    [over((s) => s.guest.bow, 0.1), () => ({ id: 'kinu', at: [0, 0.6, 0.5] })], [over((s) => s.leaves, 0.005), () => ({ id: 'konoha', at: [0, 0.6, 0.8] })], [over((s) => s.puff, 0.5), () => ({ id: 'pon', at: [0, 0.6, 0.8] })], // 木の葉が舞って、姿が変わる
    [over((s) => s.guest.ink, 0.3), () => [0, 0.62].map((dt) => ({ id: 'sumi', at: [0.25, 1, 0.3], dt }))], [under((s) => (s.guest.write > 0.4 ? s.pen.up : null), 0.02), () => ({ id: 'fude', at: [0, 1.1, 0.32] })], // 墨をすり、6 字を書く
    [begins((s, t) => (s.lift ? t : null)), () => [{ id: 'kami', at: [0, 1.4, 0.4], v: { kind: 'sawaru' } }, { id: 'kami', at: [0, 1.8, 1], dt: 1.3, k: 0.7, v: { kind: 'sawaru' } }]], [over((s) => s.shine, 0.15), () => ({ id: 'rin', at: [0, 1.98, 1.2] })],
  ],
  beds: (s, t) => ({ kaze: { level: 0.12, leaf: 0.4 }, hikari: { at: [0, 1.9, 1.1], level: 0.6 * s.shine * (1 - 0.3 * smooth(42, 45, t)) } }),
};

// ---------------------------------------------------------------- 熊野神社の甕

const PIT = [0, 0, 0];
const JARS = [[-1.42, 3.4], [-1.6, 4.35], [-1.6, 2.45]]; // 甕を並べる所（legends/kumano.js の JAR）
const kumano = {
  uses: ['hikari', 'kaze', 'ashi:tsuchi.zori', 'ashi:tsuchi.waraji', 'niwatori', 'suzume', 'uguisu', 'kuwa:kawaki', 'kachin', 'kameoku', 'rin'],
  hush: 0.12,
  hits: [
    steps('bozu', 2, (s) => s.monk.s, { k: 0.6 }), steps('chonin', 6, (s) => s.dig[0].s, { k: 0.6 }), steps('shokunin', 9, (s) => s.dig[1].s, { k: 0.6 }), steps('chugen', 14, (s) => s.dig[2].s, { k: 0.6 }),
    [over((s) => s.sky.dawn, 0.25), () => [{ id: 'niwatori', at: [70, 50, 0] }, { id: 'suzume', at: [-7, 6, 5], dt: 3.6 }]], [times(8.6, 32.6), (e) => ({ id: 'uguisu', at: [-24, 16, 5], k: 0.8 })],
    [each(3, (i) => lands((s, t) => (t < 19.5 ? s.dig[i].up : null), 0.05)), (e, s) => ({ id: 'kuwa', at: PIT, k: 0.9, v: { kind: 'kawaki' } })], [over((s) => s.clink, 0.95), () => ({ id: 'kachin', at: PIT })], // 鍬の先が、甕に当たる
    [each(3, (i) => over((s) => (s.jars[i].carried ? 1 : 0), 0.5)), () => ({ id: 'kameoku', at: PIT, k: 0.35 })], [each(3, (i) => over((s) => s.jars[i].lower, 0.97)), (e) => ({ id: 'kameoku', at: JARS[e.who].concat(0) })],
    [over((s) => s.bless, 0.1), () => ({ id: 'rin', at: JARS[0].concat(0.5), k: 0.8 })],
  ],
  beds: (s) => ({ kaze: { level: 0.12, leaf: 0.5 }, hikari: { at: s.bless > 0 ? [7, 3.9, 1.2] : [0, 0, 1.2], level: clamp(0.6 * s.dream + 0.3 * s.bless) } }), // 夢の光は掘る所、終わりの光は社の口
};

// ---------------------------------------------------------------- 青梅天神の梅投げ

const aoume = {
  uses: ['kaze', 'uguisu', 'kami:sawaru', 'hyu', 'hikari', 'potori', 'rin', 'sara', 'hibari', 'suzume'],
  hush: 0.12,
  hits: [
    [times(1.9, 6.6, 21.4, 30.6), (e) => ({ id: 'uguisu', at: [[-22, 14, 4], [16, 22, 4], [-20, -14, 5], [18, 12, 5]][e.n], k: [0.8, 0.6, 0.9, 0.9][e.n] })], [times(24.8), () => ({ id: 'hibari', at: [50, 60, 45], k: 0.8 })], [times(33.2), () => ({ id: 'suzume', at: [-9, 6, 4] })],
    [under((s) => s.kyoto.recite, 0.9), () => ({ id: 'kami', at: [-2, 2.2, 1.3], k: 0.7, v: { kind: 'sawaru' } })], // 短冊を下ろす
    [under((s) => s.kyoto.windup, 0.9), () => ({ id: 'hyu', at: [-1.4, 2.25, 1.6] })], // 梅の実を投げる
    [over((s) => s.flight.u, 0.999), () => [{ id: 'potori', at: PIT }, { id: 'rin', at: [0, 0, 0.3], dt: 0.25, k: 0.55, v: { step: 4 } }]], // 館林の地に落ちる
    [over((s) => s.bloom, 0.3), () => ({ id: 'rin', at: [0, 0, 2.6], k: 0.6, v: { step: 7 } })],
  ],
  beds: (s) => ({
    kaze: { level: 0.12 + (s.flight.show ? 0.3 * Math.min(1, s.flight.z / 24) : 0), leaf: 0.45 }, hikari: { level: clamp(0.35 * s.cloud.a + 0.22 * s.bloom) }, sara: { at: [0, 0, 2.2], level: clamp(0.3 * smooth(0, 0.4, s.grow) * (1 - smooth(0.85, 1, s.grow)) + 0.32 * s.petals) },
  }),
};

// ---------------------------------------------------------------- 連雀町の市神

const STAND = [-3.9, 3.3, 0.585]; // 堂の前の、石の台
const ichigami = {
  uses: ['kaze', 'nigiwai', 'ashi:tsuchi.geta', 'koban', 'karasu', 'kami:sawaru', 'kami:yaburu', 'ashi:oku', 'ishi', 'nawa', 'rin', 'hikari', 'suzume'],
  hush: 0.18, crowd: (s) => (1 - s.veil) * (s.two ? 0.3 + 0.35 * clamp(mean(s.folk, (q) => 1 - q.fold)) * (s.kashira.pray > 0.1 ? 0 : 1) : 0.3), // 町の 12 人
  hits: [
    steps('chonin', 131, (s) => s.yogo.s, { k: 0.7 }), steps('shonin', 152, (s) => s.kashira.s, { k: 0.5 }), steps('chonin', 143, (s) => s.azukari.s, { k: 0.5 }),
    [times(1.2), () => ({ id: 'suzume', at: [-6, 4, 5] })],
    [over((s) => s.yogo.trayIn, 0.9), (e, s) => ({ id: 'koban', at: s.tray.p })], [over((s) => (s.two ? s.kashira.shake : null), 0.5), (e, s) => ({ id: 'kami', at: [s.kashira.s.x, s.kashira.s.y, 1.2], v: { kind: 'sawaru' } })], // 三方の金・突きつける証文
    [begins((s, t) => (s.two ? t : null)), () => ({ id: 'karasu', at: [-40, 50, 14], dt: 1.9, k: 0.7, v: { times: 2 } })],
    [over((s) => s.kashira.show, 0.2), (e, s) => ({ id: 'kami', at: [s.kashira.s.x, s.kashira.s.y, 1.5], v: { kind: 'sawaru' } })], [over((s) => s.kashira.tear, 0.04), (e, s) => [0, 0.42].map((dt) => ({ id: 'kami', at: [s.kashira.s.x, s.kashira.s.y, 1.4], dt, k: dt ? 0.4 : 0.55, v: { kind: 'yaburu' } }))], // 証文を裂く
    [over((s) => s.kashira.shoFall, 0.85), (e, s) => ({ id: 'kami', at: [s.kashira.s.x, s.kashira.s.y, 0.1], k: 0.4, v: { kind: 'sawaru' } })],
    [under((s) => (s.two ? Math.hypot(s.zushi.p[0] - STAND[0], s.zushi.p[1] - STAND[1], s.zushi.p[2] - STAND[2]) : null), 0.012), () => ({ id: 'ishi', at: STAND, k: 0.9 })], // 石の台に据える
    [over((s) => s.zushi.open, 0.04), () => ({ id: 'nawa', at: STAND, k: 0.45 })], [over((s) => s.zushi.glow, 0.2), () => ({ id: 'rin', at: STAND, k: 0.9 })],
  ],
  beds: (s) => { const go = s.folk.filter((q) => q.s.stride > 0.3); return { kaze: { level: 0.12, leaf: 0.4 }, ashi: go.length > 1 ? { at: [mean(go, (q) => q.s.x), mean(go, (q) => q.s.y), 0], kind: 'oku', level: 0.06 * go.length } : null, hikari: { at: STAND, level: 0.45 * clamp(s.zushi.glow) } }; },
};

// ---------------------------------------------------------------- お茶のおばあさん

const HOKORA = [0, -1.3, 0.6];
const ocha = {
  uses: ['kaze', 'konoha', 'seki', 'mizu:numa', 'ashi:tsuchi.geta', 'ashi:tsuchi.zori', 'karasu', 'yu', 'hikari', 'rin', 'suzume', 'kamo', 'chawan', 'sosogu', 'tobi'],
  hush: 0.15,
  hits: [
    steps('kodomo', 7, (s) => s.ko.s, { k: 0.9 }), steps('onna', 64, (s) => s.haha.s, { k: 0.8 }), // 風邪の子と母
    [over((s) => (s.eve ? s.ko.cough : 0), 0.3), (e, s) => ({ id: 'seki', at: [s.ko.s.x, s.ko.s.y, 0.8], k: 0.55 + 0.6 * s.ko.cough, v: { n: Math.round(e.t / 0.48) % 4 } })], // 体が前へ折れ始めるとき
    [times(1.2, 8.8), (e) => ({ id: 'konoha', at: [3, 2.5, 0.4], k: 0.8 })], [times(4.4), () => ({ id: 'karasu', at: [50, -40, 14], k: 0.7, v: { kind: 'hoso', times: 2 } })],
    [over((s) => s.baba.a, 0.12), (e, s) => ({ id: 'rin', at: HOKORA, k: s.eve ? 0.8 : 0.6, v: { step: s.eve ? 0 : 4 } })], // 湯気の中から現れる
    [begins((s, t) => (s.eve ? null : t)), () => [{ id: 'suzume', at: [-8, 7, 4], dt: 0.5 }, { id: 'kamo', at: [18, 6, 0], dt: 6.6 }, { id: 'tobi', at: [60, 40, 50], dt: 14.6 }]],
    [begins((s, t) => (s.offered ? t : null)), () => [{ id: 'chawan', at: [-0.14, -0.83, 0.45] }, { id: 'sosogu', at: HOKORA, dt: 0.7, k: 0.6 }]], // 茶碗を供えると、湯気が立つ
    [under((s) => (s.eve ? null : s.baba.sip), 0.25), () => ({ id: 'chawan', at: [0.98, -0.5, 0.6], k: 0.6 })],
  ],
  beds: (s) => ({ kaze: { level: 0.12 + 0.22 * (s.wind - 0.25) / 0.75, leaf: s.eve ? 0.15 : 0.45 }, mizu: { kind: 'numa', level: s.eve ? 0.3 : 0.45, wind: 0.2 * s.wind + 0.1 }, yu: { at: HOKORA, level: 0.75 * s.steam }, hikari: { at: HOKORA, level: 0.55 * s.glow } }),
};

// ---------------------------------------------------------------- 空を飛ぼうとした医者

/** 翼の打ち下ろし（塀の上で広げてから、落ちるまで）。 */
const beat = (s) => ((s.R.mode === 'top' || s.R.mode === 'air') && s.R.wings.fold < 0.4 ? s.R.wings.flap : null);
const tobu = {
  uses: ['kaze', 'suzume', 'fude', 'habataki', 'kinu', 'kigoto', 'nigiwai', 'ashi:tsuchi.zori', 'ashi:tsuchi.geta', 'ashi:oku', 'hyu', 'taoru', 'konoha', 'hibari', 'hikoki'],
  hush: 0.12, crowd: (s) => (s.three ? (1 - s.veil) * clamp(0.1 + 0.3 * mean(s.folk, (q) => Math.max(0.5 * q.talk, 0.6 * q.awe, q.laugh))) * (s.later > 0 ? 0 : 1) : 0), // 塀の下に集まった人のざわめき（笑い声は、素材が無いので鳴らさない）
  hits: [
    [times(0.7, 2.7, 8.2), (e) => ({ id: 'suzume', at: [[-1.4, 3.9, 0.9], [-1.4, 3.9, 0.9], [-4.8, 0.4, 1.8]][e.n], k: [0.8, 0.6, 0.6][e.n], v: { times: [3, 2, 2][e.n] } })],
    [times(1.7, 2.6, 3.5), () => ({ id: 'fude', at: [-0.2, 5.1, 0.8], k: 0.7 })], // 弘が書き付ける
    [under((s) => (s.birds[0].inPan ? 1 : 0), 0.5), () => [{ id: 'habataki', at: [-1.4, 3.8, 1.1], k: 0.35 }, { id: 'suzume', at: [-1.2, 3.2, 1.7], dt: 0.5, k: 0.8, v: { times: 3 } }]],
    [dip((s) => (s.R.mode === 'bench' && s.R.spread > 0.5 ? s.R.beat : null), -0.4), (e, s) => ({ id: 'kinu', at: [s.R.s.x, s.R.s.y, 1.3], k: 0.5 })], // 袖で、雀をまねる
    [dip((s) => (s.two ? s.R.reach : null), 0.1), (e, s) => [{ id: 'kinu', at: [s.R.s.x, s.R.s.y - 0.6, 0.9], k: 0.32 }, s.R.n % 3 === 0 && { id: 'kigoto', at: [s.R.s.x, s.R.s.y - 0.7, 0.8], k: 0.18, dt: 0.12 }]], // 羽を結び、竹の骨を継ぐ
    [lap((s) => (s.R.mode === 'climb' && s.R.moving ? s.R.h / 0.3 : null)), () => ({ id: 'kigoto', at: [-4.0, -0.4, 0.8], k: 0.32 })], // 梯子の段
    [under((s) => (s.R.mode === 'top' ? s.R.wings.fold : null), 0.6), () => ({ id: 'habataki', at: [-4.8, -0.4, 2.6], k: 1 })], // 翼を広げる
    [dip(beat, 0), (e, s) => ({ id: 'habataki', at: [s.at[0], s.at[1], s.at[2] + 1.4], k: s.R.mode === 'air' ? 1 : 0.75 })],
    [begins((s, t) => (s.R.mode === 'air' ? t : null)), () => [{ id: 'kigoto', at: [-4.8, -0.4, 1.7], k: 0.6 }, { id: 'habataki', at: [-1.5, -2.6, 0.6], dt: 0.05, k: 0.7 }, { id: 'habataki', at: [-4.6, 2.2, 2.2], dt: 0.22, k: 0.5 }, { id: 'hyu', at: [-3, -0.3, 2.4], dt: 0.2, k: 0.8 }]], // 塀を蹴る。雀が、いっせいに飛び立つ
    [begins((s, t) => (s.R.mode === 'down' ? t : null)), (e, s) => [{ id: 'taoru', at: [s.at[0], s.at[1], 0] }, { id: 'konoha', at: [s.at[0], s.at[1], 0.3], dt: 0.18, k: 0.9 }, { id: 'suzume', at: [-2, 14, 9], dt: 1.5, k: 0.8, v: { times: 2 } }]],
    steps('wakato', 224, (s) => (s.three ? s.H.s : null), { k: 0.5 }), steps('okusama', 231, (s) => (s.three ? s.F.s : null), { k: 0.6 }), steps('aruji', 236, (s) => (s.three ? s.S.s : null), { k: 0.6 }),
    [over((s) => s.R.pluck ?? null, 0.4), (e, s) => ({ id: 'kinu', at: [s.at[0], s.at[1], 1.2], k: 0.4 })], [over((s) => s.R.let ?? null, 0.3), (e, s) => ({ id: 'hyu', at: [s.at[0], s.at[1], 1.6], k: 0.5 })],
    [times(39.4), () => ({ id: 'hibari', at: [20, 60, 40], k: 0.6, till: 47 })],
  ],
  beds: (s) => ({ kaze: { level: 0.14 + 0.2 * (s.hane === null ? 0 : clamp(s.hane / 2)) + (s.R.mode === 'air' ? 0.25 : 0), leaf: 0.45 }, ashi: s.folk[0].back > 0.2 && s.folk[0].back < 0.95 ? { at: [3, 0, 0], kind: 'oku', level: 0.3 } : null, hikoki: s.plane ? { at: s.plane, level: clamp(s.later / 1.6) } : null }),
};

// ---------------------------------------------------------------- 長澤理玄の種痘

const YARD5 = [-195.6, -338.5]; // 金山の種痘所の庭（shuto.js の SITE）
const far = (at) => [at[0] + YARD5[0], at[1] + YARD5[1], at[2]];
const shuto = {
  uses: ['kaze', 'nigiwai', 'ashi:tsuchi.zori', 'ashi:tsuchi.geta', 'suzume', 'uguisu', 'kami:sawaru', 'rin', 'hyu', 'hibari', 'kaeru', 'tobi'],
  hush: 0.12, crowd: (s) => (s.act3 ? 0.16 : s.act4 && !s.over ? 0.32 * (1 - s.veil) : 0), // 見に来た人と、種痘所の列
  hits: [
    steps('wakato', 215, (s) => (s.act4 ? null : s.R.s), { k: 0.7 }), steps('wakato', 224, (s) => (s.act4 ? null : s.H.s), { k: 0.5 }),
    ...[['okusama', 300], ['aruji', 311], ['inkyo', 322]].map(([role, id], i) => steps(role, id, (s) => (s.act1 ? s.pairs[i].parent.s : null), { k: 0.6 })), ...[305, 316, 327].map((id, i) => steps('kodomo', id, (s) => (s.act1 ? s.pairs[i].kid.s : null), { k: 0.45 })),
    steps('kodomo', 341, (s) => (s.A.on ? s.A.s : null), { k: 0.8 }), steps('aruji', 347, (s) => (s.D.on ? s.D.s : null), { k: 1 }), steps('wakato', 352, (s) => (s.O ? s.O.s : null), { k: 0.7 }),
    [times(0.8), () => ({ id: 'uguisu', at: [26, 30, 5], k: 0.7 })], [times(4.2, 24.0), (e) => ({ id: 'suzume', at: [-6, 6, 4], k: 0.6, v: { times: 3 } })],
    [over((s) => (s.act1 ? s.R.box : null), 0.4), (e, s) => ({ id: 'kami', at: [s.R.s.x, s.R.s.y, 1.2], k: 0.7, v: { kind: 'sawaru' } })], // 風車に目が留まる
    [over((s) => (s.act2 ? s.R.lure : null), 0.5), () => ({ id: 'kami', at: [-0.6, 5.2, 1.0], k: 0.7, v: { kind: 'sawaru' } })], [over((s) => (s.act2 ? s.R.give : null), 0.5), (e, s) => ({ id: 'kami', at: [s.R.s.x, s.R.s.y, 0.9], k: 0.6, v: { kind: 'sawaru' } })],
    [over((s) => s.glint, 0.6), (e, s) => ({ id: 'rin', at: s.act4 ? far([-0.3, 3, 1]) : [-0.2, 3.5, 0.9], k: s.act2 ? 0.45 : 0.28, v: { step: 6 } })], // 小刀が、ちょんと当たる
    [over((s) => (s.act2 ? s.A.cry : null), 0.5), (e, s) => ({ id: 'kami', at: [s.A.s.x + 0.3, s.A.s.y, 0.1], k: 0.8, v: { kind: 'sawaru' } })], // 風車を落とす
    [dip((s) => (s.D.on && s.D.rage > 0.3 ? -s.D.swing : null), -0.7), (e, s) => ({ id: 'hyu', at: [s.D.s.x, s.D.s.y, 1.6], k: 0.75 })], // 箒を振り下ろす
    [each(4, (i) => over((s) => (s.act4 && s.queue[i].wheel ? 1 : 0), 0.5)), () => ({ id: 'kami', at: far([0, 2.6, 0.9]), k: 0.5, v: { kind: 'sawaru' } })],
    steps('aruji', 560, (s) => (s.G && !s.over ? { ...s.G.s, x: s.G.s.x + YARD5[0], y: s.G.s.y + YARD5[1] } : null), { k: 0.8 }), steps('gejo', 566, (s) => (s.M && s.M.on && !s.over ? { ...s.M.s, x: s.M.s.x + YARD5[0], y: s.M.s.y + YARD5[1] } : null), { k: 0.6 }),
    [begins((s, t) => (s.over ? t : null)), () => [{ id: 'hibari', at: far([20, -110, 40]), dt: 0.4, k: 0.8 }, { id: 'tobi', at: far([90, -150, 60]), dt: 3.4, k: 0.6 }]],
  ],
  beds: (s) => ({ kaze: { level: s.over ? 0.3 : 0.12, leaf: 0.4 }, kaeru: s.over ? { at: far([25, -90, 0]), level: 0.35 } : null }),
};

/** 景の名 → 音の表。 */
export const SOUNDS = { kane, tenno, shishi, shishi2, atago, seiryu, katahaashi, tsutsuji, ryunoi, kame, yoi, obiki, mujina, kumano, aoume, ichigami, ocha, tobu, shuto };

// ---------------------------------------------------------------- 表を、時刻の順に読む

/**
 * 1 つの景の音を、時刻の順に引く。scene = legends/index.js の SCENES[act]。look(点, t) = 聞く人から見た { d: 遠さ, pan: 左右 }。
 * 景の state を読むのは、1/60 秒ごと。画面では、こまごとに少しずつ先を読むので、1 こまに 1〜2 回で済む。
 */
export class Score {
  constructor(act, scene, look = () => ({ d: 0, pan: 0 })) {
    Object.assign(this, { act, scene, look, q: SOUNDS[act], dur: scene.info.dur, cuts: scene.cam?.cuts || [] });
    this.state = (t) => scene.state(clamp(t, 0, this.dur));
    this.seek(0);
  }
  /** t 秒から読む（それより前の音は、鳴らさない）。 */
  seek(t) {
    this.n = Math.floor(Math.max(0, t) / STEP + 1e-6);
    this.mem = this.q.hits.map(() => ({}));
    this._read(this.n * STEP, []);
  }
  /** 前に読んだ所から t 秒までに鳴る物（早い順）。 */
  until(t) {
    const out = [];
    while ((this.n + 1) * STEP <= t && this.n * STEP < this.dur) {
      const u = ++this.n * STEP;
      if (this.cuts.some((c) => c > u - STEP && c <= u)) this.mem = this.q.hits.map(() => ({ cut: true })); // 場面が切り替わると、人も物も、別の所にいる
      this._read(u, out);
    }
    return out.sort((a, b) => a.t - b.t);
  }
  _read(u, out) {
    const s = this.state(u);
    this.q.hits.forEach(([find, make], i) => {
      for (const e of find(this.mem[i], u, s)) for (const h of [make(e, this.state(e.t), this.state)].flat()) {
        if (!h || h.k === 0) continue;
        const t = e.t + (h.dt || 0);
        out.push({ t, id: h.id, k: h.k ?? 1, v: h.v || {}, till: h.till ?? null, soft: h.soft, seed: Math.floor(e.t * 613 + i * 37 + (e.who || 0) * 11), at: h.at, ...(h.at ? this.look(h.at, t) : { d: 0, pan: 0 }) });
      }
    });
  }
  /** t 秒の、束の大きさと、鳴り続ける音の値（人出 crowd は、大勢のざわめき nigiwai にする）。 */
  now(t) {
    const s = this.state(t), beds = {}, { crowd } = this.q, all = this.q.beds(s, t, this.state);
    if (crowd != null) all.nigiwai = { level: typeof crowd === 'function' ? crowd(s, t) : crowd };
    for (const [id, b] of Object.entries(all)) { if (!b || !(b.level > 0)) { beds[id] = null; continue; } const { at, ...v } = b; beds[id] = at ? { ...v, ...this.look(at, t) } : v; }
    return { fade: t >= this.dur ? 0 : s.fade ?? 1, beds };
  }
}
