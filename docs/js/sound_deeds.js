// 町の人のしぐさの音の時刻を、画面の動きから求める（遊び・年の暮れと正月の行事・雪の日の仕事・洗い物・手仕事）。Web Audio にも three.js にも頼らない（試験から読める）。
// 打つ・当たる音は、動かす側（people_games.js・people_koyomi.js・people_snow.js）の式と数から、その時刻を求める。ほうきのように往復でこする音は、向きが変わるたびに、次のひと掃きを鳴らす。
// 動かす側を変えたら、tests/viewer/sound_deeds.test.mjs が落ちて知らせる。
import { haneHits, squirting } from './people_games.js';
import { BEAT, MOCHI, START, STROKES, out } from './people_koyomi.js';
import { FLIGHT, HEAP, HITS, SCOOP, THROW, TOSS, netsukiAt, pitch } from './people_snow.js';
import { span } from './sound_sync.js';

const mod = (x, n) => ((x % n) + n) % n;
/** 周期 period の中の at 秒の所が、a より後・b までに来る時刻（0 か 1 つ。間は、周期より短いこと）。 */
const when = (a, b, period, at = 0) => { const t = Math.floor((b - at) / period) * period + at; return t > a ? [t] : []; };

/**
 * しぐさ → 音の出る時。(g: 組・a・b: 前のこまとこのこまの時刻（その人の時計）・m: いまの姿) → [{ t, kind: sound.js の STRIKE の名, at: 場所 [東, 北, 高さ]（無ければ、その人の所）, gain, … }, …]
 * 組の遊びは、2 人で 1 つの音（羽根つきなど）なら、1 人めだけが答える。
 */
const DEEDS = {
  hanetsuki: (g, a, b) => (g.order ? [] : haneHits(g, a, b).map(({ t, who, at }) => ({ t, kind: 'hane', at, side: who }))),
  kine(g, a, b) {
    const n = Math.floor(b / MOCHI);
    return mod(n + g.order, 2) ? [] : when(a, b, BEAT, n * MOCHI + START).filter((t) => t > n * MOCHI + START - 0.01 && t < n * MOCHI + START + BEAT * (STROKES - 0.5)).map((t) => ({ t, kind: 'mochi', at: [...g.c, 0.5] }));
  },
  kaeshi(g, a, b) { // 杵が上がっている間に、手を入れて返す
    const n = Math.floor(b / MOCHI);
    return when(a, b, BEAT, n * MOCHI + START + 0.36 * BEAT).filter((t) => t > n * MOCHI + START && t < n * MOCHI + START + BEAT * (STROKES - 1)).map((t) => ({ t, kind: 'mochi', at: [...g.c, 0.5], hand: true, gain: 0.8 }));
  },
  omairi: (g, a, b) => [6.02, 6.82].flatMap((at) => when(a, b, 26, at - 4.7 * g.id + 0.22 * g.order)).map((t) => ({ t, kind: 'te' })),
  kumu: (g, a, b) => when(a, b, 31, 14.6).map((t) => ({ t, kind: 'hishaku', from: 0.35 })),
  yukikaki: (g, a, b) => [...when(a, b, SCOOP, 0.1).map((t) => ({ t, kind: 'yukikaki' })), ...when(a, b, SCOOP, 5.15).map((t) => ({ t, kind: 'yukidosa', at: [...out(g, ...HEAP), 0.2] }))],
  yukigassen(g, a, b, m) {
    const at = pitch(g, g.order, 0).at + FLIGHT;
    return when(a, b, THROW, at).map((t) => {
      const [x, , z] = m.flying?.to || [0, 0, 0], ball = pitch(g, g.order, Math.round((t - at) / THROW));
      return { t, kind: 'yukidama', at: [...out(g, x, z), 0.6], gain: ball.hit ? 1 : 0.55 };
    });
  },
  yukidaruma: (g, a, b, m) => (m.snowman?.stage > 0 && m.snowman.stage < 1 ? when(a, b, Math.PI / 6.2, Math.PI / 12.4).map((t) => ({ t, kind: 'yukidama', at: [...g.c, 0.8], gain: 0.3 })) : []),
  netsuki(g, a, b) {
    const q = netsukiAt(g, b), t = b - (q.u - HITS);
    if (q.turn !== g.order || q.u < HITS || t <= a) return [];
    const at = [...out(g, ...q.spot(q.turn)), 0.1], fell = q.turn > 0 && netsukiAt(g, t + 0.4).sticks.some((s) => s.who === q.turn - 1 && s.down);
    return [{ t, kind: 'kui', at }, ...(fell ? [{ t: t + 0.01, kind: 'kachi', at }] : [])];
  },
  takenango: (g, a, b) => (mod(Math.floor(b / TOSS), 2) !== g.order ? [] : [[1, 0.45], [3.62, 1], [6.4, 0.5]].flatMap(([at, gain]) => when(a, b, TOSS, at).map((t) => ({ t, kind: 'take', gain })))),
  mizudeppo(g, a, b) { const u = squirting(b, g.order); return u >= 0 && u < b - a ? [{ t: b - u, kind: 'mizudeppo' }] : []; },
};
/** その場にいる人（path.idle）の手もと: [音の名, ひと動きの秒, 周期の中の時, 手を動かしている間 [周期, 始まり, 終わり, ならし], 姿のどの値が出ているときか]。people_motion.js の idle と同じ数。 */
const IDLES = {
  wash: ['arai', 0.62, 0, [13, 0.3, 8.4, 0.5], 'scrub'], temari: ['temari', 0.62, 0, [14, 0.4, 10.8, 0.5], 'ball'], polish: ['togi', 0.85, 0.425, [16, 0.5, 12, 0.6], 'work'],
  file: ['yasuri', 0.8, 0.6, [13, 0.3, 9.5, 0.5], 'work'], carve: ['kogatana', 1.15, 0.8625, [13, 0.3, 9.5, 0.5], 'work'], dye: ['ai', 2.7, 0.15, [12, 0.4, 9.2, 0.6], 'work'],
};
/** 往復でこする物: 姿の中の、向きの値。 */
const swayOf = (path, m) => (m.broom ? ['houki', m.broom.d[0]] : path.gear === 'susudake' && m.pole ? ['sasa', m.sway] : null);
/** この人のしぐさに、音があるか。 */
export const hasDeed = (path) => !!path && (path.gear in DEEDS || path.game?.kind in DEEDS || path.idle in IDLES || path.gear === 'haku' || path.gear === 'susudake');

/**
 * 1 人の、前のこまからの間に鳴る音。c = 人（path・motion）・was = 前のこまで返した memo（無ければ null）・now = 人の時計（people.seconds）。
 * 返り値 { memo, hits: [{ ago: いまから何秒前か, kind, at, gain, … }, …] }。始まりのこまと、時刻が飛んだこまは鳴らさない。
 */
export function deedHits({ path, motion: m }, was, now) {
  const idle = IDLES[path.idle], t = m.t ?? now + (path.phase || 0), rub = swayOf(path, m), memo = { t, v: rub?.[1], way: was?.way || 0, turned: was?.turned || 0 };
  if (!was || !(t > was.t) || t - was.t > 0.5) return { memo, hits: [] };
  let hits = [];
  if (rub) {
    const step = rub[1] - was.v, way = Math.abs(step) < 1e-5 ? memo.way : Math.sign(step);
    if (memo.way && way !== memo.way && t - memo.turned > 0.3) { hits.push({ t: t + 0.06, kind: rub[0], gain: way > 0 ? 1 : 0.6 }); memo.turned = t; }
    memo.way = way;
  } else if (idle) {
    const [kind, period, at, on, key] = idle;
    if (m[key] != null) hits = when(was.t, t, period, at).map((q) => ({ t: q, kind, gain: span(q, ...on) })).filter((q) => q.gain > 0.4);
  } else if (m.game) hits = (DEEDS[path.gear] || DEEDS[path.game.kind])?.(path.game, was.t, t, m) || [];
  return { memo, hits: hits.map(({ t: q, ...rest }) => ({ ago: t - q, ...rest })) };
}
