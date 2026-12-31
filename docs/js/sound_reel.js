// 見本の頁（tools/sound_samples.html）で、伝説の景の音を、始まりから終わりまで通しで聞くための部品。閲覧画面では使わない。
// 頁に、景の形や three.js を入れずに済むよう、台本のカメラの所で聞いたときの時刻・遠さ・左右を、前もって書き出した表（sound_reels.js）から鳴らす。
// 書き出し: node tools/sound_measure.mjs reels。景か legend_sounds.js を直したら、書き出し直す（tests/viewer/legend_sounds.test.mjs が、食い違いを知らせる）。
import { Stage, wavesOf } from './sound_stage.js';
import { REELS } from './sound_reels.js';

/** 書き出した表を、時刻の順に引く（Score と同じ形）。 */
export class Reel {
  constructor(q) { Object.assign(this, { q, dur: q.dur, cuts: q.cuts, n: 0 }); }
  seek(t) { this.n = this.q.hits.findIndex((h) => h[0] / 1000 > t); if (this.n < 0) this.n = this.q.hits.length; }
  until(t) {
    const out = [], { hits, ids, opts } = this.q;
    for (; this.n < hits.length && hits[this.n][0] / 1000 <= t; this.n++) { const [ms, id, d, pan, k, seed, v, till, soft] = hits[this.n]; out.push({ t: ms / 1000, id: ids[id], d: d / 10, pan: pan / 100, k: k / 100, seed, v: opts[v], till: till ? till / 1000 : null, soft: soft ? soft / 100 : undefined }); }
    return out;
  }
  now(t) {
    const beds = {}, last = t >= this.dur;
    for (const [id, rows] of Object.entries(this.q.beds)) { const p = along(rows, t); beds[id] = p && !last ? { level: p[0] / 100, ...(p[1] == null ? null : { d: p[1] / 10, pan: p[2] / 100 }), ...p[3] } : null; }
    return { fade: last ? 0 : along(this.q.fade, t)[0] / 100, beds };
  }
}
/** 折れ線の表 [[1/20 秒, 値…], …] を引く。行が [時刻] だけの所からは、休み。数でない値は、前の行のまま。 */
function along(rows, t) {
  const x = t * 20;
  let i = 0;
  while (i + 1 < rows.length && rows[i + 1][0] <= x) i++;
  const [t0, ...a] = rows[i], [t1, ...b] = rows[i + 1] || rows[i];
  if (!a.length || x < t0) return i || !a.length ? null : a;
  const k = b.length && t1 > t0 ? Math.min(1, (x - t0) / (t1 - t0)) : 0;
  return a.map((v, n) => (typeof v === 'number' && typeof b[n] === 'number' ? v + (b[n] - v) * k : v));
}

/** 番号は、一度付けたら変えない・使い回さない（101 から）。 */
const tale = (no, act, name, say) => ({ no, id: `kei-${act}`, act, group: '伝説の景', name, say, dur: REELS[act]?.dur });
export const TALES = [
  tale(101, 'kane', '応声寺の鐘', '夜明け前の静けさ、明け六つ、暮れ六つ'),
  tale(102, 'tenno', '城下町三町の天王祭', '屋台の囃子、神輿、城内の礼、夕暮れの町'),
  tale(103, 'shishi', '獅子頭の渡御・外加法師', '立ち上がり、拍子踏み、練り歩き'),
  tale(104, 'shishi2', '獅子頭の渡御・外伴木', '土を掻き、駆けて、5 度ぶつかる'),
  tale(105, 'atago', '愛宕の火を吐く御神木', '大鋸、風、梢の火、焼け落ちる家、明け方'),
  tale(106, 'seiryu', '清竜様の井戸', '地鳴り、噴き上がる水、鍬、権現の現れ'),
  tale(107, 'katahaashi', '片葉の葦', '飛び込む城兵、斬り合い、沈んだあとの葦、朝'),
  tale(108, 'tsutsuji', 'つつじが岡の起源', '船遊びの琴、止まる船、身を投じたあとの静けさ、春の岸'),
  tale(109, 'ryunoi', '善導寺の竜の井', '風、竜の低い唸り、数珠、井戸の蓋'),
  tale(110, 'kame', '法泉寺の金の亀', '大水の夜の雨、這う亀、夜明けの沼、金から石へ'),
  tale(111, 'yoi', '狐の尾曳き・宵稲荷', '狐の足と松明、光の線、城の縄張り'),
  tale(112, 'obiki', '狐の尾曳き・夜明稲荷', '橋を渡る狐、光の粒、夜明けの鳥'),
  tale(113, 'mujina', 'ムジナの書いた名号', '木魚と鉦、舞う葉、筆の音'),
  tale(114, 'kumano', '熊野神社の甕', '夢の光、三人の鍬、甕'),
  tale(115, 'aoume', '青梅天神の梅投げ', '京の庭、空を渡る風、梅の実、館林の春'),
  tale(116, 'ichigami', '連雀町の市神と子育て観音', '三方の金、裂かれる証文、石に据える厨子'),
  tale(117, 'ocha', 'お茶のおばあさん・咳の願掛け', '風の夕暮れ、沸く湯、朝の鳥、茶碗'),
  tale(133, 'tobu', '空を飛ぼうとした医者', '秤の雀、羽を結ぶ音、大きな翼、落ちる音、後の世の飛行機'),
  tale(134, 'shuto', '長澤理玄の種痘', '逃げる足音、箒の風、種痘所の列、田の蛙'),
].filter((q) => REELS[q.act]);

/** 景の音に要る波形。 */
export const tapeOf = (q) => wavesOf(REELS[q.act].uses);
/** 景を、始めから鳴らす。返り値 { end, fill(until), stop(), at() 経過秒 }。波形は、先に作っておく（無ければ、その場で作るので、少し止まる）。 */
export function beginTale(q, ctx, out, when = ctx.currentTime + 0.08) {
  const stage = new Stage(ctx, out, new Reel(REELS[q.act]));
  let t = 0;
  return {
    end: when + q.dur + 0.4,
    set() {},
    fill(until) { for (; t < until - when && t < q.dur + 0.3; t += 0.05) stage.step(t, when + t); },
    stop: () => stage.stop(0.3),
    at: () => Math.min(q.dur, Math.max(0, ctx.currentTime - when)),
  };
}
