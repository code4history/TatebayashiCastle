// 音の番号と名前の表。見本の頁（tools/sound_samples.html）と、測る道具（tools/sound_measure.mjs）が、同じ表を使う。
// 番号は、「12 番の…」と、音を指して話すための物。一度付けた番号は、変えない・使い回さない（足す音は、空いている番号か、最後の番号の次）。
//
// 1 つの行:
//   no・id・group・name・say（どんな音か）
//   once(ctx, out, when, v)  1 度だけ鳴る音     または  start(ctx, out, v) → { set(v), stop(), fill(until) }  鳴り続ける音
//   trim: 見本として聞きくらべやすい大きさ（0.4 秒のならしで −20 LUFS のあたり）へそろえる dB
//   knobs: [[値の名, つまみの名, 小さい端, 大きい端, はじめ], …]     sec: 書き出して測る長さ（秒）
import { windAt } from './wind.js';
import { stormAt, boltsOf } from './storm.js';
import { db, dice, layers, pick, spot, stream } from './sound_kit.js';
import { LEAF, boltDistance, earWind, makeRain, makeUmbrella, makeWater, makeWind, playThunder } from './sound_air.js';
import {
  GAITS, makeCart, makeKite, playBell, playClap, playForge, playFuigo, playHane, playHata, playHishaku, playHoof, playHyoshigi, playKago, playKanabo, playKanazuchi, playKanna,
  playMochi, playNeigh, playNomi, playOga, playSnort, playStep, playTack, playTo, strokes,
} from './sound_work.js';
import {
  aburazemi, kaeruGassho, playFrog, playHibari, playHigurashi, playHototogisu, playInu, playKamo, playKarasu, playKari, playKoorogi, playMatsumushi, playMozu, playNiwatori,
  playSuzume, playSuzumushi, playTobi, playTsubame, playUguisu, tsuzure,
} from './sound_life.js';
import { ashiOku } from './sound_crowd.js';
import { makeKoe, playSeki } from './sound_koe.js';
import { playShigusa } from './sound_shigusa.js';
import { playBuke } from './sound_buke.js';
import { makeMatsukaze, makeTakeyabu, playShiro } from './sound_shiro.js';
import { playFusegane, playKoto, playKuwa, playMokugyo, playSao } from './sound_tales.js';
import { okyoOf, sanpaiOf, umayaOf } from './sound_sync.js';

const FAR = (hi, at) => ['far', '遠さ（m）', 0, hi, at];
/** 人の声の 1 行。 */
const koe = (no, name, title, say, trim) => ({ no, id: `koe-${name}`, trim, group: '人の声', name: title, say, start: steady((ctx, v) => makeKoe(ctx, name, { level: v.level })), knobs: [['level', '大きさ', 0, 1, 0.7]], sec: 14 });
/** 1 度の音を、遠さと左右を付けて鳴らす。 */
const at = (play, near = 3) => (ctx, out, when, v) => {
  const s = spot(ctx, out, { far: v.far ?? 0, pan: v.pan ?? 0, near }), h = play(ctx, s.node, when, v), all = [h].flat(), end = Math.max(...all.map((q) => q.end));
  setTimeout(() => s.free(), Math.max(0, end - ctx.currentTime + 0.5) * 1000);
  return { end, stop(...a) { all.forEach((q) => q.stop(...a)); setTimeout(() => s.free(), 700); } };
};
/** 鳴り続ける音（layers の物）を、そのままつなぐ。 */
const steady = (make) => (ctx, out, v) => { const h = make(ctx, v); h.node.connect(out); return h; };
/** 間を置いてくり返す音を、遠さと左右を付けてつなぐ。 */
const again = (next, { near = 3, seed = 1 } = {}) => (ctx, out, v) => {
  const now = { ...v }, s = spot(ctx, out, { far: now.far ?? 0, pan: now.pan ?? 0, near }), h = stream(ctx, seed, (r, n) => next(r, n, now));
  h.node.connect(s.node);
  return {
    set(x) { Object.assign(now, x); s.set({ far: now.far, pan: now.pan }); },
    fill: h.fill,
    stop() { h.stop(); setTimeout(() => s.free(), 1500); },
  };
};
/** 季節の風。windAt の強さを、0.1 秒ごとに先の時刻へ並べる。 */
const seasonWind = (season) => (ctx, out, v) => {
  const wind = makeWind(ctx, { level: windAt(26, 0, 0, season), leaf: LEAF[season] }), t0 = ctx.currentTime;
  let t = t0, k = v.level ?? 1;
  wind.node.connect(out);
  return {
    set(x) { k = x.level ?? k; },
    fill(until) { for (; t < until; t += 0.1) wind.set({ level: windAt(26 + t - t0, 0, 0, season) * k }, t); },
    stop: () => wind.stop(),
  };
};

/** 1 つの波形を、鳴らし続ける。 */
const bed = (w, gain = 0.9) => steady((ctx) => layers(ctx, [{ w, gain: () => gain }], {}));
/** 歩く音。step = 1 歩の間（秒）。 */
const walk = (ground, shoe, step = 0.53) => again((r, n, v) => ({
  play: (ctx, out, t) => playStep(ctx, out, t + 0.012 * (r() - 0.5), { ground, shoe, side: n % 2, seed: r() * 1e6, gain: 1.1 }),
  wait: step / (v.pace ?? 1),
}));
/** しぐさの音の 1 行。parts = [[音の名, 何秒あとか, 大きさ, ほかの値], …]（n 度めの分）・wait = 次までの秒・play = 音の名から、鳴らす物を選ぶ。 */
const deed = (no, id, name, say, wait, parts, far = 2, sec = 8, trim = 0, play = playShigusa, group = 'しぐさ') => ({
  no, id, trim, group, name, say, knobs: [FAR(60, far)], sec,
  start: again((r, n) => ({ play: (ctx, out, t) => parts(n).map(([kind, later = 0, gain = 1, more]) => play(kind)(ctx, out, t + later, { seed: r() * 1e6, gain, ...more })), wait: typeof wait === 'function' ? wait(n) : wait })),
});
/** 武家の屋敷の音の 1 行。 */
const buke = (no, id, name, say, wait, parts, far = 2, sec = 8, trim = 0) => deed(no, id, name, say, wait, parts, far, sec, trim, (kind) => ({ koto: playKoto, kuwa: playKuwa })[kind] || playBuke(kind), '武家の屋敷');
/** 城内の音の 1 行。音の名は、城内の音（sound_shiro.js）のほか、前からある部品も使う。 */
const OTHER = { te: (ctx, out, t, v) => playClap(ctx, out, t, v)[0], bou: playShigusa('kui'), sao: playSao, mokugyo: playMokugyo, fusegane: playFusegane, hanaiki: playSnort };
const PLAY = (kind) => OTHER[kind] || playShiro(kind);
const shiro = (no, id, name, say, wait, parts, far = 2, sec = 8, trim = 0, group = '城の仕事') => deed(no, id, name, say, wait, parts, far, sec, trim, PLAY, group);
/** 時の太鼓を打つ時刻（はじめの 1 打ちからの秒。people_shiro_goten_taiko.js の UTSU と同じ。違えば、試験が知らせる）。 */
export const TOKI = [0, 1.3, 2.6, 7.2, 11.4, 15.4, 19.2];
/** 琴の節（弦の番号）。この仕事で並べた物で、決まった曲の節ではない。 */
const SARAI = [1, 4, 6, 5, 4, null, 3, 1, 2, null, 4, 3, 1, null, 0, null];
/** 馬の歩み。 */
const horse = (gait, ground = 'tsuchi', noise = 0.5) => again((r, n, v) => {
  const g = GAITS[gait], i = n % g.beats.length, [u, hind] = g.beats[i], next = i + 1 < g.beats.length ? g.beats[i + 1][0] : 1;
  return {
    play: (ctx, out, t) => {
      const list = [playHoof(ctx, out, t + 0.01 * (r() - 0.5), { ground, hind, push: g.push, seed: r() * 1e6 })];
      if (r() < noise * 0.5) list.push(playTack(ctx, out, t + pick(r, 0.02, 0.12), { seed: r() * 1e6, gain: 0.5 }));
      return list;
    },
    wait: (next - u) * g.stride / (v.pace ?? 1),
  };
});

export const LIST = [
  // ---- 風
  { no: 1, id: 'kaze-fuyu', trim: -3, group: '風', name: '冬の西風', say: '低いうなりに、枯れ枝の鳴り。突風で、すき間が細く鳴る', start: seasonWind('fuyu'), knobs: [['level', '強さ', 0.3, 1.2, 1]], sec: 36 },
  { no: 2, id: 'kaze-haru', group: '風', name: '春のそよ風', say: '若葉がそよぐ', start: seasonWind('haru'), knobs: [['level', '強さ', 0.5, 3, 1.6]], sec: 20 },
  { no: 3, id: 'kaze', trim: -3.5, group: '風', name: '風の強さ', say: 'つまみで、凪から突風まで', start: steady((ctx, v) => makeWind(ctx, { level: v.level, leaf: v.leaf })), knobs: [['level', '強さ', 0, 1, 0.6], ['leaf', '葉の量', 0, 1, 0]], sec: 10 },
  { no: 4, id: 'kaze-mimi', trim: -6, group: '風', name: '耳元の風切り', say: '歩く人の耳のふちで巻く風', start: (ctx, out, v) => { const h = makeWind(ctx, { level: 0.12, ear: earWind(v.speed, 0.2) }); h.node.connect(out); return { ...h, set: (x) => h.set({ ear: earWind(x.speed, 0.2) }) }; }, knobs: [['speed', '進む速さ（m/秒）', 0, 12, 7]], sec: 10 },
  // ---- 雨
  { no: 5, id: 'ame', trim: -4, group: '雨', name: '夕立の雨', say: 'まばらな大粒から、本降りまで', start: steady((ctx, v) => makeRain(ctx, { rain: v.rain, roof: v.roof })), knobs: [['rain', '強さ', 0, 1, 0.9], ['roof', '屋根の近さ', 0, 1, 0.6]], sec: 10 },
  { no: 6, id: 'ame-mabara', trim: 2, group: '雨', name: '降り始めの大粒', say: 'ぼつ、ぼつと、土と屋根に当たる', start: steady((ctx, v) => makeRain(ctx, { rain: v.rain, roof: 0.4 })), knobs: [['rain', '強さ', 0.03, 0.35, 0.14]], sec: 10 },
  { no: 7, id: 'ame-noki', group: '雨', name: '軒の雨だれ', say: '雨が上がったあと、軒から落ち続ける', start: steady((ctx, v) => makeRain(ctx, { rain: 0, roof: 1, drip: v.drip })), knobs: [['drip', '多さ', 0.2, 1, 0.9]], sec: 12 },
  // ---- 雷
  { no: 8, id: 'kaminari-near', trim: -3, group: '雷', name: '近い雷', say: '裂けて、低く長く転がる', once: (ctx, out, t, v) => playThunder(ctx, out, t - v.far / 340, { dist: v.far, seed: v.seed ?? 1 }), knobs: [FAR(1500, 500)], sec: 16 },
  { no: 9, id: 'kaminari-far', trim: -2, group: '雷', name: '遠い雷', say: 'こもった唸りだけ', once: (ctx, out, t, v) => playThunder(ctx, out, t - v.far / 340, { dist: v.far, seed: v.seed ?? 1 }), knobs: [['far', '遠さ（m）', 1700, 6000, 3500]], sec: 17 },
  // ---- 水
  { no: 10, id: 'mizu-nagare', trim: -6.5, group: '水', name: '堀のゆるい流れ', say: '堀や用水のふち', start: steady((ctx) => makeWater(ctx, { kind: 'nagare' })), knobs: [], sec: 11 },
  { no: 11, id: 'mizu-seki', trim: -5, group: '水', name: '堰の落ち口', say: '水が落ちて、泡立つ', start: steady((ctx) => makeWater(ctx, { kind: 'seki' })), knobs: [], sec: 8 },
  { no: 12, id: 'mizu-hashi', trim: -8, group: '水', name: '橋の下の水', say: '流れの音が、橋の下で響く', start: steady((ctx) => makeWater(ctx, { kind: 'hashi' })), knobs: [], sec: 9 },
  { no: 13, id: 'mizu-numa', trim: -8, group: '水', name: '沼のさざ波', say: '岸に寄せては返る', start: steady((ctx, v) => makeWater(ctx, { kind: 'numa', wind: v.wind })), knobs: [['wind', '風', 0, 1, 0.35]], sec: 14 },
  // ---- 時の鐘
  { no: 14, id: 'kane', trim: 2.5, group: '時の鐘', name: '鐘の一打', say: '撞く音、うなり、長い余韻', once: at(playBell, 12), knobs: [FAR(600, 30)], sec: 33.5 },
  { no: 15, id: 'kane-mutsu', trim: 8.5, group: '時の鐘', name: '暮れ六つ', say: '捨て鐘を 3 つ、そのあと時の数を 6 つ', once: at((ctx, out, t) => strokes(6).map((q) => playBell(ctx, out, t + q.at, { gain: 0.8 * q.gain })), 12), knobs: [FAR(600, 60)], sec: 100 },
  // ---- 足音
  { no: 16, id: 'ashi-tsuchi-zori', trim: 7, group: '足音', name: '土の道を、草履で', say: '', start: walk('tsuchi', 'zori'), knobs: [['pace', '速さ', 0.7, 1.8, 1]], sec: 8 },
  { no: 17, id: 'ashi-tsuchi-waraji', trim: 8, group: '足音', name: '土の道を、草鞋で', say: '', start: walk('tsuchi', 'waraji', 0.5), knobs: [['pace', '速さ', 0.7, 1.8, 1]], sec: 8 },
  { no: 18, id: 'ashi-tsuchi-geta', trim: 4.5, group: '足音', name: '土の道を、下駄で', say: '', start: walk('tsuchi', 'geta', 0.55), knobs: [['pace', '速さ', 0.7, 1.8, 1]], sec: 8 },
  { no: 19, id: 'ashi-jari-zori', trim: -3, group: '足音', name: '砂利を、草履で', say: '', start: walk('jari', 'zori', 0.55), knobs: [['pace', '速さ', 0.7, 1.8, 1]], sec: 8 },
  { no: 20, id: 'ashi-hashi-geta', group: '足音', name: '板橋を、下駄で', say: '', start: walk('hashi', 'geta', 0.55), knobs: [['pace', '速さ', 0.7, 1.8, 1]], sec: 8 },
  { no: 21, id: 'ashi-hashi-zori', trim: 4, group: '足音', name: '板橋を、草履で', say: '', start: walk('hashi', 'zori', 0.53), knobs: [['pace', '速さ', 0.7, 1.8, 1]], sec: 8 },
  { no: 22, id: 'ashi-ita-zori', trim: 7, group: '足音', name: '板の間を、草履で', say: '', start: walk('ita', 'zori', 0.55), knobs: [['pace', '速さ', 0.7, 1.8, 1]], sec: 8 },
  { no: 23, id: 'ashi-yuki-waraji', trim: 1.5, group: '足音', name: '雪道を、草鞋で', say: '踏みしめるたびに、ぎゅっと鳴る', start: walk('yuki', 'waraji', 0.62), knobs: [['pace', '速さ', 0.7, 1.8, 1]], sec: 8 },
  { no: 24, id: 'ashi-nure-zori', trim: 1, group: '足音', name: '濡れた道を、草履で', say: '', start: walk('nure', 'zori', 0.55), knobs: [['pace', '速さ', 0.7, 1.8, 1]], sec: 8 },
  { no: 75, id: 'ashi-oku', trim: -6, group: '足音', name: '往来の大勢の足音', say: '離れた所の、何人もの足音をまとめた音', start: bed(ashiOku, 0.9), knobs: [], sec: 10 },
  // ---- 馬
  { no: 25, id: 'uma-nami', trim: 6, group: '馬', name: '馬の常歩', say: '等しい間の 4 拍。蹄鉄の無い、土をたたく音', start: horse('nami'), knobs: [FAR(120, 3)], sec: 8 },
  { no: 26, id: 'uma-haya', trim: 3, group: '馬', name: '馬の速歩', say: '2 拍', start: horse('haya'), knobs: [FAR(120, 3)], sec: 8 },
  { no: 27, id: 'uma-kake', group: '馬', name: '馬の駈歩', say: '3 拍と、浮く間', start: horse('kake'), knobs: [FAR(120, 3)], sec: 8 },
  { no: 28, id: 'uma-hashi', trim: 5, group: '馬', name: '板橋を渡る馬', say: '', start: horse('nami', 'hashi'), knobs: [FAR(120, 3)], sec: 8 },
  { no: 29, id: 'uma-bagu', trim: 5, group: '馬', name: '馬具の鳴り', say: '轡の環', start: again((r) => ({ play: (ctx, out, t) => playTack(ctx, out, t, { seed: r() * 1e6, gain: 1.6 }), wait: pick(r, 0.4, 1.1) })), knobs: [], sec: 6 },
  { no: 30, id: 'uma-hanaiki', trim: 3, group: '馬', name: '馬の鼻息', say: '唇を、ぶるると震わせる', once: at(playSnort), knobs: [FAR(60, 2)], sec: 1.6 },
  { no: 31, id: 'uma-inanaki', trim: 6, group: '馬', name: '馬のいななき', say: '', once: at(playNeigh, 6), knobs: [FAR(150, 12)], sec: 3 },
  // ---- 職人と町の道具
  { no: 32, id: 'kaji', trim: 5, group: '職人と町の道具', name: '鍛冶の槌', say: '横座の小槌と、向鎚の大槌が、交互に打つ', start: again((r, n) => ({ play: (ctx, out, t) => playForge(ctx, out, t, { kind: n % 2 ? 'mukozuchi' : 'kozuchi', seed: r() * 1e6 }), wait: 0.6 })), knobs: [FAR(150, 4)], sec: 8 },
  { no: 33, id: 'fuigo', trim: -1, group: '職人と町の道具', name: '箱ふいご', say: '押しても引いても、風が出る。弁が、ことりと鳴る', start: again((r, n) => ({ play: (ctx, out, t) => playFuigo(ctx, out, t, { back: n % 2 > 0, seed: r() * 1e6 }), wait: 1.32 })), knobs: [FAR(60, 2)], sec: 8 },
  { no: 34, id: 'kanna', trim: -5, group: '職人と町の道具', name: '鉋', say: '長く引いて、戻す', start: again((r) => ({ play: (ctx, out, t) => playKanna(ctx, out, t, { seed: r() * 1e6 }), wait: 1.9 })), knobs: [FAR(60, 2)], sec: 8 },
  { no: 35, id: 'oga', trim: -3, group: '職人と町の道具', name: '大鋸', say: '引くと太く鳴り、戻すと軽くこする', start: again((r, n) => ({ play: (ctx, out, t) => playOga(ctx, out, t, { cut: n % 2 < 1, seed: r() * 1e6 }), wait: 0.75 })), knobs: [FAR(100, 3)], sec: 8 },
  { no: 36, id: 'kanazuchi', trim: 9, group: '職人と町の道具', name: '金槌', say: '釘が入るほど、音が詰まっていく', start: again((r, n) => ({ play: (ctx, out, t) => playKanazuchi(ctx, out, t, { deep: (n % 6) / 5, seed: r() * 1e6 }), wait: n % 6 === 5 ? 1.7 : 0.46 })), knobs: [FAR(150, 4)], sec: 8 },
  { no: 37, id: 'nomi', trim: 6, group: '職人と町の道具', name: '鑿', say: '柄の頭をたたき、木が欠ける', start: again((r, n) => ({ play: (ctx, out, t) => playNomi(ctx, out, t, { seed: r() * 1e6 }), wait: n % 9 === 8 ? 1.3 : pick(r, 0.31, 0.37) })), knobs: [FAR(100, 3)], sec: 8 },
  { no: 38, id: 'hata', trim: 7, group: '職人と町の道具', name: '機織り', say: 'とん、とん、からり', start: again((r) => ({ play: (ctx, out, t) => playHata(ctx, out, t, { seed: r() * 1e6 }), wait: 1.92 })), knobs: [FAR(80, 3)], sec: 10 },
  { no: 39, id: 'hyoshigi', trim: 13, group: '職人と町の道具', name: '夜回りの拍子木', say: '続けて 2 つ。静かな町に響く', once: at(playHyoshigi, 6), knobs: [FAR(300, 20)], sec: 2.4 },
  { no: 40, id: 'daihachi', trim: -6, group: '職人と町の道具', name: '大八車', say: '車輪が転がり、車軸がきしむ', start: steady((ctx, v) => makeCart(ctx, { speed: v.speed, load: v.load })), knobs: [['speed', '速さ（m/秒）', 0, 1.6, 0.9], ['load', '荷の重さ', 0, 1, 0.8]], sec: 9 },
  { no: 41, id: 'kago', trim: 5, group: '職人と町の道具', name: '町駕籠', say: '棒のきしみと、2 人の足音', start: again((r, n) => ({ play: (ctx, out, t) => [playKago(ctx, out, t, { side: n % 2, seed: r() * 1e6 }), playStep(ctx, out, t + 0.012, { shoe: 'waraji', side: n % 2, gain: 0.9, seed: r() * 1e6 }), playStep(ctx, out, t + 0.03, { shoe: 'waraji', side: n % 2, gain: 0.7, seed: r() * 1e6 })], wait: 0.35 })), knobs: [FAR(100, 3)], sec: 8 },
  { no: 42, id: 'to', trim: 2, group: '職人と町の道具', name: '戸の開け閉て', say: '開けて、閉める', start: again((r, n) => ({ play: (ctx, out, t) => playTo(ctx, out, t, { shut: n % 2 > 0, seed: r() * 1e6 }), wait: n % 2 ? 2.6 : 1.5 })), knobs: [FAR(60, 3)], sec: 8 },
  { no: 43, id: 'hishaku', trim: 3, group: '職人と町の道具', name: '柄杓の水', say: '手桶からすくって、通りへまく', start: again((r) => ({ play: (ctx, out, t) => playHishaku(ctx, out, t, { seed: r() * 1e6 }), wait: pick(r, 2.1, 2.6) })), knobs: [FAR(60, 3)], sec: 8 },
  { no: 44, id: 'mochi', trim: 6.5, group: '職人と町の道具', name: '餅つき', say: '杵が沈み、手で返す', start: again((r, n) => ({ play: (ctx, out, t) => [playMochi(ctx, out, t, { seed: r() * 1e6 }), ...(n % 3 ? [playMochi(ctx, out, t + 0.62, { hand: true, seed: r() * 1e6 })] : [])], wait: 1.24 })), knobs: [FAR(100, 3)], sec: 8 },
  { no: 74, id: 'kanabo', trim: 11, group: '職人と町の道具', name: '夜回りの金棒', say: '2 歩に 1 度突いて、環が鳴る', start: again((r) => ({ play: (ctx, out, t) => playKanabo(ctx, out, t, { seed: r() * 1e6 }), wait: 1.5 })), knobs: [FAR(120, 4)], sec: 8 },
  // ---- 鳥・虫・蛙
  { no: 45, id: 'uguisu', trim: -7, group: '鳥・虫・蛙', name: '鶯', say: '押すたびに、節まわしが変わる', once: at(playUguisu, 12), knobs: [FAR(120, 12)], sec: 2.6 },
  { no: 46, id: 'uguisu-tani', trim: -6.5, group: '鳥・虫・蛙', name: '鶯の谷渡り', say: '', once: at((ctx, out, t, v) => playUguisu(ctx, out, t, { ...v, kind: 'tani' }), 12), knobs: [FAR(120, 12)], sec: 6 },
  { no: 47, id: 'hibari', trim: -1.5, group: '鳥・虫・蛙', name: '雲雀', say: '空の高い所で、さえずり続ける', once: at(playHibari, 15), knobs: [FAR(150, 25)], sec: 9.8 },
  { no: 48, id: 'tsubame', trim: 1, group: '鳥・虫・蛙', name: '燕', say: '早口のあと、じーっと締める', once: at(playTsubame, 8), knobs: [FAR(100, 6)], sec: 4.6 },
  { no: 49, id: 'hototogisu', trim: 7, group: '鳥・虫・蛙', name: '時鳥', say: '初夏の夜。2 つ切って、あとは早口', once: at(playHototogisu, 15), knobs: [FAR(300, 30)], sec: 7 },
  { no: 50, id: 'aburazemi', trim: -4, group: '鳥・虫・蛙', name: '油蝉', say: 'じりじりと、途切れない', start: bed(aburazemi, 0.75), knobs: [], sec: 9 },
  { no: 51, id: 'higurashi', trim: 2.5, group: '鳥・虫・蛙', name: '蜩', say: '夕方の林', once: at(playHigurashi, 12), knobs: [FAR(150, 15)], sec: 5.6 },
  { no: 52, id: 'amagaeru', trim: 3, group: '鳥・虫・蛙', name: '雨蛙', say: '1 匹', once: at((ctx, out, t, v) => playFrog(ctx, out, t, v), 5), knobs: [FAR(80, 4)], sec: 4.2 },
  { no: 53, id: 'aogaeru', trim: -1, group: '鳥・虫・蛙', name: '青蛙', say: '畔で、ころろ、ころろと鳴く', start: again((r) => ({ play: (ctx, out, t) => playFrog(ctx, out, t, { kind: 'ao', seed: r() * 1e6 }), wait: pick(r, 1.1, 1.7) }), { near: 5 }), knobs: [FAR(80, 4)], sec: 6 },
  { no: 54, id: 'kaeru-gassho', trim: -6, group: '鳥・虫・蛙', name: '田の蛙の合唱', say: '', start: steady((ctx) => layers(ctx, [{ w: kaeruGassho, gain: () => 0.9 }], {})), knobs: [], sec: 12 },
  { no: 55, id: 'koorogi', trim: -4, group: '鳥・虫・蛙', name: '蟋蟀', say: 'ころころころ、りー', start: again((r) => ({ play: (ctx, out, t) => playKoorogi(ctx, out, t, { seed: r() * 1e6 }), wait: pick(r, 2.9, 4) }), { near: 4 }), knobs: [FAR(40, 2)], sec: 10 },
  { no: 56, id: 'suzumushi', trim: -2, group: '鳥・虫・蛙', name: '鈴虫', say: 'りーん、りーんと続く', once: at(playSuzumushi, 4), knobs: [FAR(40, 2)], sec: 7.8 },
  { no: 57, id: 'matsumushi', group: '鳥・虫・蛙', name: '松虫', say: 'ちっ、ちろりっ', start: again((r) => ({ play: (ctx, out, t) => playMatsumushi(ctx, out, t, { seed: r() * 1e6 }), wait: pick(r, 0.8, 1.15) }), { near: 4 }), knobs: [FAR(40, 2)], sec: 8 },
  { no: 58, id: 'mozu', trim: 2, group: '鳥・虫・蛙', name: '百舌', say: '秋の高鳴き', once: at(playMozu, 10), knobs: [FAR(150, 15)], sec: 3.4 },
  { no: 59, id: 'kari', trim: 11, group: '鳥・虫・蛙', name: '雁の渡り', say: '列になって、鳴き交わす', once: at(playKari, 20), knobs: [FAR(400, 60)], sec: 7.5 },
  { no: 60, id: 'karasu-futo', trim: 1, group: '鳥・虫・蛙', name: '嘴太鴉', say: '澄んだ「かあ」', once: at((ctx, out, t, v) => playKarasu(ctx, out, t, v), 12), knobs: [FAR(200, 15)], sec: 4.5 },
  { no: 61, id: 'karasu-hoso', trim: 1, group: '鳥・虫・蛙', name: '嘴細鴉', say: '濁った「があ」', once: at((ctx, out, t, v) => playKarasu(ctx, out, t, { ...v, kind: 'hoso' }), 12), knobs: [FAR(200, 15)], sec: 4.5 },
  { no: 62, id: 'suzume', trim: 1, group: '鳥・虫・蛙', name: '雀', say: '軒先の、ちゅんちゅん', once: at(playSuzume, 6), knobs: [FAR(60, 5)], sec: 4 },
  { no: 63, id: 'tobi', trim: -1, group: '鳥・虫・蛙', name: '鳶', say: '高い空で、ぴーひょろろ', once: at(playTobi, 20), knobs: [FAR(300, 40)], sec: 3.4 },
  { no: 64, id: 'kamo', trim: 8, group: '鳥・虫・蛙', name: '鴨', say: '沼の、ぐわっ、ぐわっ', once: at(playKamo, 10), knobs: [FAR(200, 15)], sec: 2.8 },
  { no: 65, id: 'niwatori', group: '鳥・虫・蛙', name: '鶏', say: '朝を告げる雄鶏', once: at(playNiwatori, 12), knobs: [FAR(200, 15)], sec: 3 },
  { no: 66, id: 'inu', trim: 13, group: '鳥・虫・蛙', name: '犬の遠吠え', say: '夜の町外れ', once: at(playInu, 20), knobs: [FAR(500, 80)], sec: 5 },
  { no: 73, id: 'tsuzure', trim: -5, group: '鳥・虫・蛙', name: '綴刺蟋蟀', say: '草むらで、りりり、と休まず続く', start: bed(tsuzure, 0.6), knobs: [], sec: 9 },
  // ---- 人の声（67・68 は、計算で作った声。聞かせられない音だったので取り下げた。番号は使わない）
  koe(89, 'onna', '女の人たちの話し声', '早口の世間話', -6), koe(90, 'otoko', '男の人たちの話し声', '低い声と、張った声', -4.5), koe(91, 'toshiyori', '年寄りの話し声', '低く、ゆっくり', -7),
  koe(92, 'kodomo', '子どもの遊ぶ声', '高い声が、あちこちから', -4.5), koe(93, 'nigiwai', '市の人出', '大勢が、いちどに話す', -3),
  { no: 94, id: 'koe-seki', trim: 0, group: '人の声', name: '子どもの咳', say: '押すたびに、別の咳になる', once: at((ctx, out, t, v) => playSeki(ctx, out, t, v), 5), knobs: [FAR(40, 3)], sec: 1 },
  // ---- しぐさ（遊び・雪の日・掃除・手仕事）
  deed(76, 'houki', '竹ぼうき', '往復で、土と小石を掃く', 1.21, (n) => [['houki', 0, n % 2 ? 0.6 : 1]], 2, 8, -1),
  deed(77, 'yukikaki', '雪かき', '木の鋤で押し、すくって、脇へ投げる', 8.4, () => [['yukikaki'], ['yukidosa', 5.05]], 2, 14),
  deed(78, 'yukidama', '雪玉', '当たって砕ける。外れた玉は、軽い', 1.7, (n) => [['yukidama', 0, n % 3 === 2 ? 0.55 : 1]], 2, 8, 4),
  deed(79, 'netsuki', 'ネツキ', '棒が土に刺さる。3 度に 1 度、前の棒を倒す', 2.2, (n) => [['kui'], ...(n % 3 === 2 ? [['kachi', 0.01]] : [])], 2, 8, 2.5),
  deed(95, 'takenango', 'タケナンゴ', '竹べらを集め、放り上げて、手の甲で受け、莚に置く', 7, () => [['take', 0, 0.45], ['take', 2.6], ['take', 5.4, 0.5]], 1.5, 13, 3.5),
  deed(96, 'arai', 'たらいの洗い物', '押して引く。ときどき手を止める', (n) => (n % 13 === 12 ? 4.6 : 0.62), () => [['arai']]),
  deed(97, 'temari', '手鞠', '土の上で、つき続ける', 0.62, () => [['temari']], 2, 8, 7),
  deed(98, 'mizudeppo', '水鉄砲', '水が飛び出して、土に散る', 2.4, () => [['mizudeppo']], 2, 8, 1.5),
  deed(99, 'togi', '刀の研ぎ', '濡れた砥石の上を、刃が往復する', 0.85, (n) => [['togi', 0, n % 2 ? 0.7 : 1]], 1.5),
  deed(100, 'susuharai', '煤竹', '笹の葉が、軒の板をなでる', 1.37, (n) => [['sasa', 0, n % 2 ? 0.7 : 1]], 2, 8, 4),
  deed(118, 'yasuri', 'やすり', '目が、細かく当たる', 0.8, () => [['yasuri']], 1.5),
  deed(119, 'kogatana', '小刀', '木を、薄く削る', 1.15, () => [['kogatana']], 1, 8, 4.5),
  deed(120, 'ai', '藍がめ', '布を引き上げ、しずくが落ちる', 2.7, () => [['ai']], 1.5),
  deed(121, 'shakujo', '錫杖', '突くたびに、環が鳴る', 1.9, () => [['shakujo']], 3, 8, -1),
  buke(122, 'shinai', '竹刀', '面や胴を打つ。割った竹が、ぱしっと鳴る', (n) => [0.9, 1.6, 0.5, 2.1][n % 4], (n) => [['shinai', 0, n % 4 === 2 ? 0.7 : 1]], 4, 8, 4.5),
  buke(123, 'bokuto', '木刀の組太刀', '堅い樫の棒どうしが当たる', (n) => [1.4, 0.7, 2.4][n % 3], () => [['bokuto']], 4, 8, 5),
  buke(124, 'suburi', '素振り', '木刀が、風を切る', 1.6, () => [['suburi']], 1.5, 8, 7),
  buke(125, 'yumi', '弓', '弦が鳴り、矢が巻藁に刺さる。2 度に 1 度は、離れた的を射抜く', 5.2, (n) => (n % 2 ? [['tsuru'], ['mato', 0.55, 0.45]] : [['tsuru'], ['ya', 0.05]]), 3, 12),
  buke(126, 'makiwari', '薪割り', '斧が入り、割れて、倒れる', 3.8, () => [['maki']], 4, 12, 4.5),
  buke(127, 'itoguruma', '糸車', '輪が回り、つむが細くうなる', 1.24, () => [['ito']], 1.5, 8, 5.5),
  buke(128, 'tsurube', '釣瓶', '井戸の底で水をくみ、縄をたぐって上げる', 8.5, () => [['tsurube'], ...[1.7, 2.6, 3.5, 4.4, 5.3].map((t, i) => ['taguru', t, 1 - 0.08 * i])], 2, 17),
  buke(129, 'go', '碁石', '考えて、ぱちりと打つ', (n) => [3.4, 5.1, 2.6][n % 3], () => [['go']], 1.5, 12, 3),
  buke(130, 'koto-sarai', '琴のおさらい', '座敷から、もれてくる', 0.62, (n) => (SARAI[n % 16] == null ? [] : [['koto', 0, n % 4 ? 0.8 : 1, { n: SARAI[n % 16] }]]), 3, 12, 6),
  buke(131, 'kuwa', '鍬', '畑の土を起こす', 1.7, () => [['kuwa']], 3, 8, 3.5),
  buke(135, 'hyoshi', '狂言の足拍子', '座敷の床を、とんと踏む', (n) => [0.9, 0.9, 0.45, 2.4][n % 4], (n) => [['hyoshi', 0, n % 4 === 2 ? 1 : 0.8]], 3, 9, 3),
  buke(137, 'ogi', '扇を閉じる', '骨が重なって、ぱちんと止まる', 2.4, () => [['ogi']], 1.5, 8, 4),
  buke(138, 'tsue', '字突き棒', '竹の棒の先で、読む字を、とんと突く', 0.98, () => [['tsue']], 1.5, 8, 6),
  buke(139, 'monohoshi', '濡れた布を振りさばく', '竿に掛ける前に、ひと振り', 2.6, () => [['pata']], 2.5, 9, 3),
  buke(140, 'hake', '糊の刷毛', '張った反物の上を、ひと筋ずつ', 1.15, () => [['hake']], 1.5, 8, 6),
  buke(141, 'natsumi', '菜を摘む', '茎を指で折る', (n) => [1.3, 1.3, 1.3, 3.2][n % 4], () => [['tsumi']], 1, 9, 6),
  // ---- 城の仕事（鉄炮・扶持米の渡し・塩硝・堀ざらい・松と竹・草刈り・塀）
  { no: 142, id: 'teppo', trim: 4, group: '城の仕事', name: '鉄炮', say: '黒色火薬の、低く太い一発。土居と塀から、こだまが返る', start: again((r) => ({ play: (ctx, out, t) => playShiro('teppo')(ctx, out, t, { seed: r() * 1e6 }), wait: pick(r, 5.5, 7) }), { near: 30 }), knobs: [FAR(500, 40)], sec: 14 },
  shiro(143, 'karuka', '槊杖', '筒の中の玉薬を、3 度突き固める', (n) => (n % 3 === 2 ? 3 : 1.05), () => [['karuka']], 2, 9, 5),
  shiro(144, 'masu', '枡と斗掻き', '枡を米に差し、斗掻きで 2 度掻き、箱の縁に当てて、袋へあける', 12, () => [['masu'], ['tokaki', 2.9], ['tokaki', 4.3], ['masukotsu', 6.2], ['komesara', 9.1]], 2, 14, 0),
  shiro(145, 'tawara', '俵と縄', '四斗俵を下ろし、縄を締める', 6, () => [['tawara'], ['nawashime', 2.2], ['nawashime', 3.3, 0.8]], 3, 12, 2),
  shiro(146, 'usu', '石臼', '塩硝を、2 人が半拍ずれて搗く。12 打ちで、ひと息', (n) => (n % 24 === 23 ? 5 : 0.75), (n) => [['usu', 0, n % 2 ? 0.9 : 1]], 4, 12, 5),
  shiro(147, 'furui', 'ふるい', '搗いた粉を、ふるう', (n) => (n % 10 === 9 ? 2.4 : 0.417), () => [['furui']], 1.5, 8, 4),
  shiro(148, 'horizarai', '堀ざらい', '鋤簾を水に入れ、泥を舟へあける。棹を突き直す', 10, (n) => [['jorenzabu'], ['dorobota', 6.4], ...(n % 2 ? [['sao', 3.4]] : [])], 3, 14, 0),
  shiro(149, 'matsu-teire', '松の手入れ', '鋏で小枝を切り、枝が落ちる', 7, () => [...[0, 1, 2, 3, 4, 5].map((i) => ['hasami', 0.7 * i]), ['edaochi', 4.75]], 3, 14, 2),
  shiro(150, 'takekiri', '竹を挽いて倒す', '鋸で根もとを挽き、押すと、葉を鳴らして倒れる', 11.5, () => [...Array.from({ length: 10 }, (_, i) => ['takebiki', 0.588 * i]), ['taketaore', 6.5]], 4, 13, 3.5),
  shiro(151, 'kama', '鎌', '土居の草を、ひと握りずつ刈る', 2, () => [['kama']], 2, 8, 2.5),
  shiro(152, 'kawara', '瓦をたたく', '塀の屋根の瓦を、土になじませる', (n) => (n % 4 === 3 ? 3 : 0.63), () => [['kawara']], 3, 9, 4),
  // ---- 御殿と登城
  { no: 153, id: 'odaiko', trim: 3.5, group: '御殿と登城', name: '時の太鼓', say: '太鼓櫓で、捨て太鼓を 3 つ、そのあと時の数を 4 つ', once: at((ctx, out, t) => TOKI.map((u, i) => playShiro('odaiko')(ctx, out, t + u, { gain: i < 3 ? 0.62 : 1, seed: 7 + i })), 40), knobs: [FAR(900, 60)], sec: 23 },
  shiro(154, 'soroban', '算盤', '読み上げに合わせて、珠をはじく。終わりに、ご破算', (n) => (n % 37 === 36 ? 2.6 : 0.3625), (n) => (n % 37 === 36 ? [['gohasan', 1.2]] : [['tama']]), 1.5, 17, 0, '御殿と登城'),
  shiro(155, 'kami-toji', '紙をそろえて綴じる', '束を机でそろえ、こよりを通す', 7, () => [['kamisoroe'], ['kamisoroe', 1.24], ['kamitoji', 3.5], ['kamitoji', 5]], 1, 9, 5, '御殿と登城'),
  shiro(156, 'susuru', '茶をすする', '三口で飲む', (n) => (n % 3 === 2 ? 5 : 2.2), () => [['susuru']], 1, 10, 2.5, '御殿と登城'),
  shiro(157, 'zokin', '雑巾がけ', '手桶ですすいで絞り、縁の板を拭いて駈ける', 10, () => [['zokinsusugi'], ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ['zokinfuki', 3.6 + 0.56 * i])], 1.5, 12, 3, '御殿と登城'),
  shiro(158, 'kiseru', 'きせる', '雁首を、灰吹の縁に打つ', 4, () => [['kiseru'], ['kiseru', 0.35, 0.8]], 1.5, 9, 6, '御殿と登城'),
  shiro(159, 'zori-hataki', '草履の砂をはたく', '脱いだ草履を、2 度打ち合わせる', 4, () => [['zorihataki'], ['zorihataki', 0.45]], 2, 9, 4, '御殿と登城'),
  shiro(160, 'koi', '盤台の鯉', '台所へ納めに来た鯉が、跳ねる', 6, () => [['koi']], 2, 13, 0, '御殿と登城'),
  shiro(161, 'hifuki', '火吹き竹', '竈の火を吹く。炎が立って、薪がはぜる', (n) => (n % 3 === 2 ? 6 : 2.3), () => [['hifuki']], 1.5, 12, 0, '御殿と登城'),
  shiro(162, 'hitai', '額を打つ', '忘れ物に気づいて、ぴしゃり', 3, () => [['hitai']], 1.5, 8, 5, '御殿と登城'),
  shiro(163, 'wara', '藁仕事', '槌で打ってやわらげ、手のひらでなう', (n) => (n % 8 < 4 ? 0.9 : 1.3), (n) => [[n % 8 < 4 ? 'warauchi' : 'warasuri']], 1.5, 10, 4, '御殿と登城'),
  shiro(164, 'jomae', '蔵の錠', '見廻りが、棒を突いて止まり、錠を引いて確かめる', 7, () => [['bou'], ['jomae', 3.2]], 3, 9, 3.5, '御殿と登城'),
  shiro(165, 'hachiman', '柏手と大幣', '八幡宮で、手を 2 つ打つ。社人が、大幣を振る', 12, () => [['te'], ['te', 0.7], ...[0, 1, 2, 3, 4].map((i) => ['onusa', 4.9 + 0.9 * i])], 3, 13, 1.5, '御殿と登城'),
  { no: 166, id: 'hashi-kishimi', trim: 3, group: '御殿と登城', name: '橋板のきしみ', say: '登城の列が、板の橋を渡る', start: again((r, n) => ({ play: (ctx, out, t) => [playStep(ctx, out, t, { ground: 'hashi', shoe: n % 3 ? 'zori' : 'waraji', side: n % 2, seed: r() * 1e6 }), ...(r() < 0.3 ? [playShiro('hashikishimi')(ctx, out, t + 0.03, { seed: r() * 1e6 })] : [])], wait: 0.27 })), knobs: [FAR(60, 3)], sec: 9 },
  // ---- 場所の音（近くにいるとき、間をおいて鳴る）
  { no: 167, id: 'takeyabu', trim: -9.5, group: '場所の音', name: '竹やぶ', say: '葉がさらさら鳴り、風が渡ると、幹どうしが当たる', start: (ctx, out, v) => {
    const leaf = makeTakeyabu(ctx, { level: v.level }), now = { ...v }, knock = stream(ctx, 23, (r) => ({ play: now.level > 0.2 ? (c, o, t) => playShiro(r() < 0.74 ? 'takekon' : 'takekii')(c, o, t, { gain: pick(r, 0.5, 1), seed: r() * 1e6 }) : null, wait: pick(r, 5, 16) / (0.4 + 1.6 * now.level) }), { start: 1.5 });
    leaf.node.connect(out);
    knock.node.connect(out);
    return { set(x) { Object.assign(now, x); leaf.set({ level: now.level }); }, fill: knock.fill, stop() { leaf.stop(); knock.stop(); } };
  }, knobs: [['level', '風の強さ', 0, 1, 0.55]], sec: 16 },
  { no: 168, id: 'matsukaze', trim: -9, group: '場所の音', name: '松風', say: '針の葉が風を切る、高く細い音', start: steady((ctx, v) => makeMatsukaze(ctx, { level: v.level })), knobs: [['level', '風の強さ', 0, 1, 0.6]], sec: 14 },
  { no: 169, id: 'umaya', trim: 4, group: '場所の音', name: '御厩の馬', say: '鼻息・床板を踏み替える音・藁を食む音・ときどき、低いいななき', start: again((r, n, v) => { const rows = umayaOf(v.night > 0.5, r(), r()); return { play: (ctx, out, t) => rows.map(([name, after, gain]) => PLAY(name)(ctx, out, t + after, { gain, seed: r() * 1e6 })), wait: v.night > 0.5 ? pick(r, 5, 11) : pick(r, 2.6, 5.5) }; }), knobs: [FAR(60, 3), ['night', '夜', 0, 1, 0]], sec: 20 },
  shiro(170, 'saisen', '賽銭と鰐口', '寺の堂に参る人', 6, () => sanpaiOf(true), 3, 9, 2, '場所の音'),
  shiro(171, 'yashiro-suzu', '社の鈴と柏手', '賽銭を入れ、鈴を鳴らして、手を 2 つ打つ', 9, () => sanpaiOf(false), 3, 10, 2, '場所の音'),
  { no: 172, id: 'okyo', trim: 13, group: '場所の音', name: '木魚と鉦', say: '朝と夕方の、寺の堂のお勤め。声は入れない', once: at((ctx, out, t) => okyoOf(24, 0.5).map(([name, after, gain]) => PLAY(name)(ctx, out, t + after, { gain, seed: 3 })), 5), knobs: [FAR(120, 8)], sec: 30 },
  { no: 173, id: 'funatsuki', trim: 7, group: '場所の音', name: '水門と舟着き', say: '岸に当たる小さな波・舫い縄のきしみ・舟どうしが軽く当たる', start: again((r) => ({ play: (ctx, out, t) => { const u = r(); return PLAY(u < 0.62 ? 'kishinami' : u < 0.84 ? 'moyai' : 'funeatari')(ctx, out, t, { gain: pick(r, 0.6, 1), seed: r() * 1e6 }); }, wait: pick(r, 1.2, 3.4) })), knobs: [FAR(60, 4)], sec: 16 },
  // ---- 年の暮れと正月・夕立
  { no: 69, id: 'hanetsuki', trim: 9, group: '年の暮れと正月・夕立', name: '羽根つき', say: '板に、むくろじの実が当たる', start: again((r, n) => ({ play: (ctx, out, t) => playHane(ctx, out, t, { side: n % 2, seed: r() * 1e6 }), wait: pick(r, 0.86, 1.12) })), knobs: [FAR(80, 4)], sec: 8 },
  { no: 70, id: 'tako', trim: -2, group: '年の暮れと正月・夕立', name: '凧のうなり', say: '弓のひもが、風でぶーんと鳴る', start: steady((ctx, v) => makeKite(ctx, { level: v.level })), knobs: [['level', '風の強さ', 0, 1, 0.65]], sec: 10 },
  { no: 71, id: 'mochi-teuchi', trim: 8, group: '年の暮れと正月・夕立', name: '餅つきと、合いの手の手拍子', say: '', start: again((r) => ({ play: (ctx, out, t) => [playMochi(ctx, out, t, { seed: r() * 1e6 }), ...playClap(ctx, out, t + 0.62, { people: 4, seed: r() * 1e6 })], wait: 1.24 })), knobs: [FAR(80, 4)], sec: 8 },
  { no: 72, id: 'kasa', trim: -4, group: '年の暮れと正月・夕立', name: '傘に当たる雨', say: '油紙の傘の内で聞く', start: steady((ctx, v) => makeUmbrella(ctx, { rain: v.rain })), knobs: [['rain', '強さ', 0, 1, 0.7]], sec: 9 },
];

// ---------------------------------------------------------------- 組（重ねて、場面にした物）

/** 部品をいくつか、大きさ・遠さ・左右を付けて重ねる。parts = [[id, 値, 大きさ, 左右], …]・extra(ctx, out, r) は、組だけの並び。 */
const scene = (parts, extra = null) => (ctx, out) => {
  const all = parts.map(([id, v = {}, gain = 1, pan = 0], i) => {
    const q = byId.get(id), g = ctx.createGain(), p = ctx.createStereoPanner(), values = { ...knobsOf(q), ...v };
    g.gain.value = gain;
    p.pan.value = pan;
    g.connect(p);
    p.connect(out);
    if (q.start) return { h: begin(q, ctx, g, values), g, p };
    // 1 度の音は、間を置いてくり返す（v.every = [短い間, 長い間]）。場所と鳴き方も、そのつど変える
    const s = stream(ctx, 11 + i * 7, (r, n) => (n || v.now ? { play: (c, o, t) => begin(q, c, o, { ...values, far: values.far * pick(r, 0.7, 1.5), pan: pick(r, -0.8, 0.8), seed: Math.floor(r() * 1e6) }, t), wait: pick(r, ...(v.every || [6, 14])) } : { wait: pick(r, 0.5, (v.every || [6, 14])[0]) }));
    s.node.connect(g);
    return { h: s, g, p };
  });
  const more = extra ? extra(ctx, out, dice(77)) : null;
  return {
    fill(until) { for (const { h } of all) h.fill?.(until); more?.fill?.(until); },
    stop() {
      for (const { h, g, p } of all) { h.stop(); setTimeout(() => { g.disconnect(); p.disconnect(); }, 1800); }
      more?.stop?.();
    },
  };
};
/** 夕立の一巡りを、雲の湧く前から縮めて鳴らす: まばらな大粒 → 本降りと雷 → 上がって、軒のしずく。 */
const shower = (ctx, out) => {
  const from = 44, to = 138, rain = makeRain(ctx, { rain: 0, roof: 0.7 }), wind = makeWind(ctx, { level: 0.12, leaf: 1 }), low = ctx.createGain(), t0 = ctx.currentTime, bolts = boltsOf(0).filter((b) => b.at > from), going = [];
  let t = t0;
  low.gain.value = 0.42; // 雨と風は、雷を埋もれさせない大きさに
  low.connect(out);
  for (const h of [rain, wind]) h.node.connect(low);
  return {
    fill(until) {
      for (; t < until; t += 0.25) {
        const s = Math.min(from + t - t0, to), now = stormAt(s);
        rain.set({ rain: now.rain, drip: now.wet * (1 - now.rain) }, t);
        wind.set({ level: windAt(s, 0, 0, 'natsu') + 0.3 * now.rain }, t);
        while (bolts.length && bolts[0].at < s + 0.25) { const b = bolts.shift(); going.push(playThunder(ctx, out, t, { dist: boltDistance(b), seed: b.seed, gain: 1.1 })); }
      }
    },
    stop() { rain.stop(); wind.stop(); for (const h of going) h.stop(ctx.currentTime, 0.4); setTimeout(() => low.disconnect(), 2000); },
  };
};
const kumi = (no, id, name, say, start, sec = 20, trim = 0) => ({ no, id, trim, group: '組', name, say, start, knobs: [], sec });
/** 往来の人。何人かの足音が、左右を通り過ぎる。 */
const street = (many, ground = 'tsuchi', shoes = ['zori', 'waraji', 'geta', 'zori']) => (ctx, out, r) => {
  const all = Array.from({ length: many }, (_, i) => {
    const far = pick(r, 3, 14), pan = pick(r, -0.8, 0.8), pace = pick(r, 0.46, 0.62), shoe = shoes[i % shoes.length], s = spot(ctx, out, { far, pan, near: 2 });
    let side = 0;
    const h = stream(ctx, 31 + i, (q) => ({ play: (c, o, t) => playStep(c, o, t, { ground, shoe, side: (side ^= 1), seed: q() * 1e6 }), wait: pace * pick(q, 0.97, 1.03) }), { start: r() });
    h.node.connect(s.node);
    return { h, s, far, pan, v: pick(r, 0.7, 1.2) * (r() < 0.5 ? -1 : 1), x: pan * far };
  });
  let t = ctx.currentTime;
  return {
    fill(until) {
      for (; t < until; t += 0.25) for (const q of all) { q.x += 0.25 * q.v; if (Math.abs(q.x) > 22) q.x = -q.x; const d = Math.hypot(q.x, 2.5); q.s.set({ far: d, pan: (0.85 * q.x) / d }, t, 0.2); }
      for (const q of all) q.h.fill(until);
    },
    stop() { for (const q of all) { q.h.stop(); setTimeout(() => q.s.free(), 1500); } },
  };
};
LIST.push(
  kumi(80, 'kumi-otsuji', '冬の大辻', '西風の中を、人と荷が行き交う', scene([
    ['kaze-fuyu', { level: 0.9 }, 0.75], ['koe-nigiwai', { level: 0.6 }, 0.5], ['koe-otoko', { level: 0.6 }, 0.4, -0.45], ['koe-kodomo', { level: 0.5 }, 0.35, 0.5], ['daihachi', { speed: 0.8 }, 0.32, -0.5], ['uma-nami', { far: 14 }, 0.9, 0.6],
    ['kanazuchi', { far: 40 }, 0.9, -0.7], ['tobi', { far: 90, every: [14, 26] }, 0.9], ['karasu-futo', { far: 70, every: [11, 22] }, 0.8],
  ], street(4))),
  kumi(81, 'kumi-yudachi', '夏の夕立', '大粒が落ち始め、雷が近づき、やがて上がる', shower, 94, -3),
  kumi(82, 'kumi-numa', '秋の夜の沼', '虫の音と、さざ波', scene([
    ['mizu-numa', { wind: 0.25 }, 0.6], ['suzumushi', { far: 5, every: [6.5, 9], now: 1 }, 1], ['koorogi', { far: 4 }, 0.9, -0.5], ['matsumushi', { far: 9 }, 0.9, 0.6], ['tsuzure', {}, 0.32],
    ['kari', { far: 180, every: [24, 40] }, 1], ['kane', { far: 520, every: [30, 45] }, 1], ['kaze', { level: 0.2, leaf: 0.4 }, 0.6],
  ])),
  kumi(83, 'kumi-yuki', '雪の朝', 'こもって静かな町。踏みしめる足音', (() => {
    const inner = scene([['kaze', { level: 0.22, leaf: 0 }, 0.5], ['suzume', { far: 16, every: [7, 15] }, 0.7], ['karasu-futo', { far: 120, every: [13, 26] }, 0.9], ['niwatori', { far: 150, every: [14, 24], now: 1 }, 0.9]], street(2, 'yuki', ['waraji', 'geta']));
    return (ctx, out, v) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3400; f.connect(out); const h = inner(ctx, f, v), g = ctx.createGain(), walker = byId.get('ashi-yuki-waraji').start(ctx, g, { pace: 0.85 }); g.gain.value = 0.42; g.connect(out); return { fill(u) { h.fill(u); walker.fill(u); }, stop() { h.stop(); walker.stop(); setTimeout(() => { f.disconnect(); g.disconnect(); }, 1800); } }; };
  })()),
  kumi(84, 'kumi-haru', '春の堀端', '流れのそばで、鶯と雲雀', scene([
    ['mizu-nagare', {}, 0.6, -0.3], ['kaze-haru', { level: 1.2 }, 0.7], ['uguisu', { far: 22, every: [6, 11], now: 1 }, 1], ['hibari', { far: 60, every: [9.5, 12], now: 1 }, 0.9], ['tsubame', { far: 14, every: [9, 17] }, 0.7], ['koe-onna', { level: 0.4 }, 0.35, 0.4],
  ])),
  kumi(85, 'kumi-higure', '夏の夕暮れの田', '蜩が鳴きやむころ、蛙が鳴き出す', scene([
    ['kaeru-gassho', {}, 0.5], ['higurashi', { far: 45, every: [5, 9], now: 1 }, 1], ['aogaeru', { far: 6 }, 0.8, -0.6], ['kaze', { level: 0.14, leaf: 1 }, 0.8], ['hototogisu', { far: 150, every: [14, 25] }, 1], ['karasu-hoso', { far: 110, every: [15, 28] }, 0.8],
  ])),
  kumi(86, 'kumi-kajicho', '鍛冶町の昼', '槌とふいご、大工の道具', scene([
    ['kaji', { far: 7 }, 1, -0.4], ['fuigo', { far: 6 }, 0.9, -0.3], ['kanna', { far: 9 }, 0.9, 0.5], ['oga', { far: 16 }, 0.9, 0.8], ['nomi', { far: 12 }, 0.8, 0.3], ['koe-otoko', { level: 0.5 }, 0.45, 0.2], ['suzume', { far: 10, every: [6, 13] }, 0.7],
  ], street(3))),
  kumi(87, 'kumi-kure', '年の暮れ', '餅つきと、市の人出', scene([
    ['mochi-teuchi', { far: 7 }, 1, -0.3], ['koe-nigiwai', { level: 0.8 }, 0.65], ['koe-onna', { level: 0.6 }, 0.4, -0.5], ['koe-kodomo', { level: 0.6 }, 0.4, 0.5], ['hanetsuki', { far: 12 }, 0.9, 0.6], ['kaze-fuyu', { level: 0.6 }, 0.6], ['tako', { level: 0.6 }, 0.1, 0.3],
  ], street(4))),
  kumi(132, 'kumi-buke', '武家の屋敷の昼', '竹刀と薪割り。座敷から、琴のおさらいがもれてくる', scene([
    ['kaze-haru', { level: 0.9 }, 0.5], ['shinai', { far: 22 }, 0.9, -0.5], ['makiwari', { far: 14 }, 0.8, 0.6], ['koto-sarai', { far: 16 }, 0.9, 0.2], ['tsurube', { far: 9 }, 0.8, -0.2], ['uguisu', { far: 30, every: [9, 14], now: 1 }, 0.9], ['suzume', { far: 14, every: [7, 12] }, 0.8],
  ]), 24, 3),
  kumi(174, 'kumi-shiro', '城内の昼', '勘定所の算盤と、塩硝の石臼。遠くの稽古場で、鉄炮が鳴る', scene([
    ['kaze-haru', { level: 0.8 }, 0.45], ['matsukaze', { level: 0.45 }, 0.5, 0.4], ['soroban', { far: 7 }, 0.9, -0.5], ['usu', { far: 26 }, 0.9, 0.6], ['teppo', { far: 190 }, 1, -0.3], ['umaya', { far: 30 }, 0.9, 0.7], ['uguisu', { far: 40, every: [10, 16], now: 1 }, 0.8], ['suzume', { far: 14, every: [7, 12] }, 0.7],
  ]), 24, 2.5),
  kumi(88, 'kumi-yoru', '冬の夜回り', '拍子木と、遠吠え', scene([
    ['kaze-fuyu', { level: 0.6 }, 0.6], ['hyoshigi', { far: 40, every: [7, 10], now: 1 }, 1], ['inu', { far: 220, every: [14, 26] }, 1], ['ashi-tsuchi-geta', { pace: 0.8 }, 0.35, 0.3], ['kane', { far: 420, every: [30, 45] }, 1],
  ]), 20, 3),
);
export const GROUPS = [...new Set(LIST.map((q) => q.group))];
export const byId = new Map(LIST.map((q) => [q.id, q]));
/** 表の 1 行を鳴らす。大きさをそろえる節を 1 つはさむ。返り値 { set, stop, fill, end }（end は、1 度の音の終わりの秒）。 */
export function begin(q, ctx, out, v = {}, when = ctx.currentTime + 0.05) {
  const g = ctx.createGain(), all = { ...knobsOf(q), ...v };
  g.gain.value = db(q.trim || 0);
  g.connect(out);
  const h = q.start ? q.start(ctx, g, all) : q.once(ctx, g, when, all), wait = h.end ? h.end - ctx.currentTime : 0;
  const free = (sec) => setTimeout(() => g.disconnect(), sec * 1000);
  if (h.end) free(wait + 1);
  return {
    end: h.end ?? null,
    set: (x) => h.set?.(x),
    fill: (until) => h.fill?.(until),
    stop() { h.stop(); if (!h.end) free(2.5); },
  };
}
/** つまみの、はじめの値。 */
export const knobsOf = (q) => Object.fromEntries((q.knobs || []).map(([key, , , , v]) => [key, v]));

