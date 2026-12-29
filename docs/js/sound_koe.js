// 人の声。計算では作らない（作った声は、数字が合っていても人の声に聞こえなかった）。
// 用意した「日本語らしい、機械の音の入らない雑踏の声」21 本を、声の高さ・声の道の長さ・話す速さで、女・男・年寄り・子ども・大勢に分け、
// 5 つのくり返し（viewer/koe/*.mp3。モノラル・24 kHz・合わせて 1.4 MB）につないである。咳だけは、くり返しではなく、1 つずつ鳴らす（伝説のお茶のおばあさん）。作る道具は tools/koe_make.py、分けた数字は docs/sound.md。
// 言葉としては聞き取れない。画面で「音」を押し、その声の人が近くに来たときに、初めて取り寄せる。
import { clip, dice, pick, shot, solo } from './sound_kit.js';

export const KOE = {
  onna: clip('koe-onna', 'koe/onna.mp3', 30),
  otoko: clip('koe-otoko', 'koe/otoko.mp3', 28),
  toshiyori: clip('koe-toshiyori', 'koe/toshiyori.mp3', 18.5),
  kodomo: clip('koe-kodomo', 'koe/kodomo.mp3', 30),
  nigiwai: clip('koe-nigiwai', 'koe/nigiwai.mp3', 32),
  seki: clip('koe-seki', 'koe/seki.mp3', 2.4), // 子どもの咳 4 つ。0.6 秒おきの升に並ぶ（くり返しではない）
};
/** 声のくり返し 1 つ。set({ level, far, pan }): 大きさ（0〜1）・遠さ（こもり方）・左右。始めと終わりは、ゆっくり。 */
export const makeKoe = (ctx, name, v = {}) => solo(ctx, KOE[name], v);
/** 子どもの咳を 1 つ。n = どの咳か（0〜3。無ければ、種で選ぶ）。続けて咳き込むときは、n を替えて、同じ咳が並ばないようにする。 */
export const playSeki = (ctx, out, when, { gain = 1, seed = 1, n = null } = {}) => {
  const r = dice(seed), q = n ?? Math.floor(4 * r());
  return shot(ctx, out, KOE.seki, when, { gain: 0.9 * gain, from: 0.6 * (q % 4), dur: 0.56, rate: pick(r, 0.96, 1.05), tail: 0.03 });
};
