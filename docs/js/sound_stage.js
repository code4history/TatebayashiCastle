// 伝説の景の音を鳴らす側。景 1 回ぶんの音を、1 つの束（Stage）にまとめる。始まりと終わりの薄れは、束の音量で。
// 閉じる・もう一度見る・別の景へ移る・景の途中で「音」を入れる、のどれでも、束ごと止めて作り直すので、残らない・二重に鳴らない。
// いつ・どこで・何が鳴るかは legend_sounds.js の表（Score）か、それを書き出した物（Reel。見本の頁）が決める。ここは、景の形にも three.js にも頼らない。
import { db, dull, fade, layers, smooth, spot, tally, wavesIn } from './sound_kit.js';
import { AIR, WATER, makeRain, makeWater } from './sound_air.js';
import { WORK, playBell, playClap, playKanabo, playOga, playStep } from './sound_work.js';
import { KOE, makeKoe, playSeki } from './sound_koe.js';
import { LIFE, kaeruGassho, playHibari, playKamo, playKarasu, playNiwatori, playSuzume, playTobi, playUguisu } from './sound_life.js';
import {
  TALE, makeAwa, makeFuta, makeFusui, makeGata, makeHikari, makeHikokiOto, makeHono, makeJinari, makeRyu, makeSara, makeUzu, makeYu, playChawan, playFude, playFukihi, playFunazoko, playFunegishi, playFusegane, playFuta, playGobo, playGusoku, playHyu, playIbuki, playIshi, playJuzu, playJyuu,
  playKachin, playKakeru, playKame, playKameoku, playKami, playKassha, playKatana, playKigoto, playKinu, playKitsune, playKoban, playKodaiko, playKonoha, playKoto, playKuwa, playKuzure, playMizuashi, playMokugyo, playOkeochi, playPochan, playPon, playPotori, playRin, playSao, playSosogu, playSumi, playZabun,
} from './sound_tales.js';
import {
  MATSURI, makeAshi, makeMaku, makeYatai, playAtaru, playDoko, playDoro, playFue, playFumu, playHa, playHabataki, playHayashi, playHoki, playKaku, playMikoshi, playNawa, playSashiage, playSueru, playTaiko, playTaoru, playYoro,
} from './sound_matsuri.js';

/** 景の中の風。町の風（makeWind）と同じ波形で、節を少なくした物: 低いうなりと、葉か枯れ枝。強い時だけ、すき間が鳴る。 */
const [UNARI, EDA, HA, SUKIMA] = AIR.wind, some = (v) => (v < 0.012 ? 0 : v);
const makeKaze = (ctx, { seed = 1, level = 0.2, leaf = 0.5, at = null }) => layers(ctx, [
  { w: UNARI, gain: (p) => some(1.05 * p.level ** 1.7), rate: (p) => 0.85 + 0.35 * p.level }, { w: HA, gain: (p) => some(1.4 * p.leaf * p.level ** 1.35), rate: (p) => 0.8 + 0.3 * p.level },
  { w: EDA, gain: (p) => some((1 - p.leaf) * 1.15 * Math.max(0, p.level - 0.06) ** 1.8), rate: (p) => 0.74 + 0.5 * p.level }, { w: SUKIMA, gain: (p) => some(0.75 * smooth(0.52, 0.98, p.level) ** 1.3), rate: (p) => 0.78 + 0.42 * p.level },
], { level, leaf }, { seed, soft: 0.25, at });

const tool = (play, waves, gain, near, kind = null, small = false) => ({ play, waves, gain, near, kind, small }), bed = (make, waves, gain, near, kind = null) => ({ make, waves, gain, near, kind });
/** 1 度ずつ鳴る音: 鳴らし方・要る波形・大きさ（dB）・その大きさで聞こえる遠さ near（m）・種類（画面のつまみの名。無ければ、いつも鳴る）・small = 節が足りないとき、先にあきらめる物。 */
export const TOOLS = {
  // 寺と町
  kane: tool(playBell, WORK.bell, -1, 14, 'kane'), nawa: tool(playNawa, MATSURI.nawa, 0, 5), hoki: tool(playHoki, MATSURI.hoki, 3, 6, null, true), habataki: tool(playHabataki, MATSURI.habataki, -3, 9),
  ashi: tool(playStep, WORK.steps, 0, 4, 'ashi', true), te: tool(playClap, WORK.teuchi, 3, 6, null, true), kanabo: tool(playKanabo, WORK.kanabo, 3, 6),
  // 鳥
  niwatori: tool(playNiwatori, LIFE.niwatori, -3, 45, 'ikimono'), karasu: tool(playKarasu, LIFE.karasu, -4, 26, 'ikimono'), suzume: tool(playSuzume, LIFE.suzume, -1, 9, 'ikimono', true),
  uguisu: tool(playUguisu, LIFE.uguisu, -10, 20, 'ikimono'), hibari: tool(playHibari, LIFE.hibari, -5, 40, 'ikimono'), tobi: tool(playTobi, LIFE.tobi, -5, 50, 'ikimono'), kamo: tool(playKamo, LIFE.kamo, 2, 18, 'ikimono'),
  // 火と水
  oga: tool(playOga, WORK.oga, -3, 6), fukihi: tool(playFukihi, TALE.fukihi, 4, 18), kuzure: tool(playKuzure, TALE.kuzure, 6, 12), jyuu: tool(playJyuu, TALE.jyuu, 0, 10), kakeru: tool(playKakeru, TALE.kakeru, -2, 8), okeochi: tool(playOkeochi, TALE.okeochi, 0, 7), kigoto: tool(playKigoto, TALE.kigoto, 6, 8),
  kassha: tool(playKassha, TALE.kassha, 0, 6), kuwa: tool(playKuwa, TALE.kuwa, 3, 8), zabun: tool(playZabun, TALE.zabun, 1, 10), mizuashi: tool(playMizuashi, TALE.mizuashi, -9, 7, 'ashi', true), pochan: tool(playPochan, TALE.pochan, 6, 7), gobo: tool(playGobo, TALE.gobo, -4, 8), sao: tool(playSao, TALE.sao, 3, 7),
  // 刀・舟・琴
  seki: tool(playSeki, KOE.seki, 6, 6, 'hito'), katana: tool(playKatana, TALE.katana, 4, 9), gusoku: tool(playGusoku, TALE.gusoku, 4, 7, null, true), funazoko: tool(playFunazoko, TALE.funazoko, 2, 8), funegishi: tool(playFunegishi, TALE.funegishi, 0, 7, null, true), koto: tool(playKoto, TALE.koto, 4, 8), kodaiko: tool(playKodaiko, TALE.kodaiko, 8, 8),
  // 光・竜・寺・書き物・焼き物
  rin: tool(playRin, TALE.rin, 0, 10), kinu: tool(playKinu, TALE.kinu, 1, 6), ibuki: tool(playIbuki, TALE.ibuki, -1, 12), juzu: tool(playJuzu, TALE.juzu, 3, 5), futa: tool(playFuta, TALE.futa, 1, 7), kame: tool(playKame, TALE.kame, -1, 4), kitsune: tool(playKitsune, TALE.kitsune, 0, 5),
  mokugyo: tool(playMokugyo, TALE.mokugyo, 6, 9), fusegane: tool(playFusegane, TALE.fusegane, 7, 9), konoha: tool(playKonoha, TALE.konoha, 3, 7), pon: tool(playPon, TALE.pon, 0, 7), fude: tool(playFude, TALE.fude, 5, 4), sumi: tool(playSumi, TALE.sumi, 4, 4), kami: tool(playKami, TALE.kami, 2, 5),
  kachin: tool(playKachin, TALE.kachin, 5, 8), kameoku: tool(playKameoku, TALE.kameoku, 1, 6), koban: tool(playKoban, TALE.koban, 5, 5), ishi: tool(playIshi, TALE.ishi, 1, 8), hyu: tool(playHyu, TALE.hyu, 0, 6), potori: tool(playPotori, TALE.potori, 6, 6), chawan: tool(playChawan, TALE.chawan, 6, 5), sosogu: tool(playSosogu, TALE.sosogu, 3, 5),
  // 祭
  hayashi: tool(playHayashi, MATSURI.hayashi, 3, 13), taiko: tool(playTaiko, MATSURI.taiko, 2, 12), doro: tool(playDoro, MATSURI.doro, 0, 12), doko: tool(playDoko, MATSURI.doko, -1, 12), fue: tool(playFue, MATSURI.fue, 0.5, 13), yoro: tool(playYoro, MATSURI.yoro, 2, 12),
  mikoshi: tool(playMikoshi, MATSURI.momu, 1, 8), sashiage: tool(playSashiage, MATSURI.sashiage, -6, 10), sueru: tool(playSueru, MATSURI.sueru, 3, 9), fumu: tool(playFumu, MATSURI.fumu, 6, 9),
  ha: tool(playHa, MATSURI.ha, -0.5, 9), kaku: tool(playKaku, MATSURI.kaku, -2, 8), ataru: tool(playAtaru, MATSURI.ataru, 3.5, 12), taoru: tool(playTaoru, MATSURI.taoru, 1, 8),
};
/** 鳴り続ける音。make(ctx, 値) が作り、値の level（0〜1）で大きさが変わる。 */
export const BEDS = {
  kaze: bed(makeKaze, [UNARI, HA, EDA, SUKIMA], 0, 6, 'kaze'), ame: bed(makeRain, AIR.rain, -5, 6, 'ame'), mizu: bed(makeWater, WATER, -5, 6, 'mizu'),
  hono: bed(makeHono, TALE.hono, -3, 12), jinari: bed(makeJinari, TALE.jinari, 1, 10), gata: bed(makeGata, TALE.gata, -6, 6), fusui: bed(makeFusui, TALE.fusui, -1, 10), hikoki: bed(makeHikokiOto, TALE.hikoki, -4, 30), hikari: bed(makeHikari, TALE.hikari, -5, 8), awa: bed(makeAwa, TALE.awa, -5, 7), sara: bed(makeSara, TALE.sara, -11, 7), uzu: bed(makeUzu, TALE.uzu, -2, 9),
  ryu: bed(makeRyu, TALE.ryu, -2, 12), futaosu: bed(makeFuta, TALE.futaosu, -3, 6), yu: bed(makeYu, TALE.yu, -4, 5), kaeru: bed((ctx, { level = 0.2, seed = 1, at = null }) => layers(ctx, [{ w: kaeruGassho, gain: (p) => p.level }], { level }, { seed, soft: 0.6, open: 2, at }), [kaeruGassho], -4, 10, 'ikimono'),
  yatai: bed(makeYatai, MATSURI.yatai, -7, 7), ashi: bed(makeAshi, MATSURI.ashi, -6, 7, 'ashi'), maku: bed(makeMaku, MATSURI.maku, -10, 7),
  nigiwai: bed((ctx, v) => makeKoe(ctx, 'nigiwai', v), KOE.nigiwai, -7, 10, 'hito'), // 祭や市の人出。人の声は、この素材だけ。囃子より 6〜9 dB 小さく
};
/** 景の音だけに使う波形（町の音では使わない。景が替わったら、手放してよい）。 */
export const OWN = wavesIn([MATSURI, TALE]);
/** 種類のある音の、その種類の波形: ashi:oku（大勢の足音）・ashi:tsuchi.zori（1 歩ずつの、地面と履物）・mizu:numa・ataru:kabe など。 */
const partOf = (name, kind) => {
  if (name === 'mizu') return WATER[kind];
  if (name === 'ashi') { const [ground, shoe] = kind.split('.'); return shoe ? WORK.steps[ground][shoe] : MATSURI.ashi[kind]; }
  return (TOOLS[name] || BEDS[name]).waves[kind];
};
/** 使う音の名（「名:種類」も）の並び → 要る波形（先に書いた物から）。 */
export const wavesOf = (uses) => [...new Set(uses.flatMap((id) => { const [name, kind] = id.split(':'); return wavesIn(kind ? partOf(name, kind) : (TOOLS[name] || BEDS[name]).waves); }))];
/** 音の名（「yatai.2」のように . のあとに番号を付けると、同じ音を 2 か所で鳴らせる）→ 表の行。 */
export const bedOf = (id) => BEDS[id.split('.')[0]];

/** 当たる時刻より前から鳴り始める物の、その秒（ほうきのひと掃きは、まん中が当たる時刻）。 */
export const LEAD = { hoki: 0.3 };
const FIRST = Math.max(...Object.values(LEAD));
/** 先に並べる秒（短いほど、同時にある節が少ない。こまの間より長くする）。 */
export const AHEAD = 0.12;
/** 景 1 回ぶんの音。 */
export class Stage {
  /**
   * source = { cuts: [場面の切り替わりの秒], seek(t), until(t) → [{ t, id, d, pan, k, seed, v, till }], now(t) → { fade, beds: { 名: { level, d, pan, … } } } }
   * room(n) = 節をあと n 個足してよいか・has(waves) = 要る波形がそろっているか・kind(名) = 種類ごとの音量（0〜1）。
   */
  constructor(ctx, out, source, { room = () => true, has = () => true, kind = () => 1 } = {}) {
    Object.assign(this, { ctx, source, room, has, kind, going: [], beds: new Map(), t: 0, off: null, bedT: -Infinity, k: 0, live: true, wait: [], lost: [] });
    this.bus = ctx.createGain();
    this.bus.gain.value = 0;
    this.bus.connect(out);
    tally(ctx, 1);
  }

  /** 景の t 秒まで進める（こまごとに呼ぶ）。at = いまの、音の時計での秒・ahead = 何秒先の音まで並べるか（AHEAD より短くしない）。 */
  step(t, at = this.ctx.currentTime, ahead = AHEAD) {
    if (!this.live) return;
    const off = at - t, jump = this.off == null || Math.abs(off - this.off) > 0.12 || t < this.t - 0.03; // 始まり・時刻が飛んだ（画面が隠れていた・止めて見た）
    if (jump) {
      if (this.off != null) this._clear(at, 0.12);
      this.source.seek(t);
      this.wait = [];
      this.off = off;
    } else this.off += (off - this.off) * 0.04; // 画面の時計と、音の時計の、わずかなずれを追う
    const was = this.bedT, cut = jump || this.source.cuts.some((c) => c > was && c <= t);
    this.t = t;
    this.wait.push(...this.source.until(t + ahead + FIRST)); // 表は少し先まで読んでおき、節は、鳴る直前に作る
    const go = (h) => h.t - (LEAD[h.id] || 0) <= t + ahead;
    for (const h of this.wait) if (go(h) && h.t > t - 0.08) this._hit(h, at);
    this.wait = this.wait.filter((h) => !go(h));
    if (cut || t - was >= 0.1) { this.bedT = t; this._beds(t, at, cut); }
    while (this.going.length && this.going[0].end < this.ctx.currentTime) this.going.shift();
  }

  _hit(h, now) {
    const q = TOOLS[h.id], k = db(q.gain) * (h.k ?? 1) * fade(h.d, q.near) * this.kind(q.kind);
    if (k < 0.003 || (h.till != null && this.off + h.till <= now)) return;
    if (!this.room(q.small ? 8 : 4) || !this.has(this._waves(q, h))) { if (this.lost.length < 99) this.lost.push([h.id, h.t]); return; } // 節がいっぱい・波形がまだ無い。小さな音（手拍子・足音）から先に、あきらめる
    // 絵と合わせるため、遠さによる遅れは付けない
    for (const v of [q.play(this.ctx, { to: this.bus, gain: k, pan: Math.abs(h.pan) < 0.16 ? 0 : h.pan, cut: dull(h.d), late: 0 }, this.off + h.t, { ...h.v, seed: h.seed })].flat()) {
      if (h.till != null) v.stop(this.off + h.till, h.soft ?? 0.3);
      this.going.push(v);
    }
  }
  /** 種類のある音は、選んだ種類の波形だけがあればよい。 */
  _waves(q, h) { return h.id === 'ashi' ? q.waves[h.v.ground][h.v.shoe] : h.v.kind && q.waves[h.v.kind] ? q.waves[h.v.kind] : q.waves; }

  _beds(t, at, cut) {
    const now = this.source.now(t), within = cut ? 0.03 : 0.1;
    if (Math.abs(now.fade - this.k) > 0.002 || (now.fade === 0) !== (this.k === 0)) { this.k = now.fade; this.bus.gain.setTargetAtTime(this.k, at, 0.045); }
    for (const [id, p] of Object.entries(now.beds)) {
      const q = bedOf(id), k = this.kind(q.kind);
      let on = this.beds.get(id);
      if (!p || !(p.level * k > 0.008)) { if (on) this._drop(id, at, cut ? 0.35 : 0.5); continue; }
      const { d, pan, ...v } = p;
      if (on && on.of !== v.kind) { this._drop(id, at, cut ? 0.35 : 1); on = null; } // 種類が替わった（土の道から橋へ・大水の川から沼へ）。波形ごと入れ替える
      v.level *= k * (d == null ? db(q.gain) : 1); // 場所の無い音は、置き場所の節を作らずに、大きさだけを掛ける
      if (on) { on.h.set(v, at, within); if (on.s) on.s.set({ far: d, pan }, at, within); continue; }
      if (!this.room(6) || !this.has(this._parts(id.split('.')[0], q, v))) continue;
      const h = q.make(this.ctx, { ...v, seed: id.length * 31 + Math.floor(t), at }), s = d == null ? null : spot(this.ctx, this.bus, { far: d, pan, near: q.near, gain: db(q.gain) });
      h.node.connect(s ? s.node : this.bus);
      this.beds.set(id, { h, s, of: v.kind });
    }
    for (const id of this.beds.keys()) if (!now.beds[id]) this._drop(id, at, cut ? 0.35 : 0.5);
  }
  _parts(name, q, v) { return v.kind ? [partOf(name, v.kind)] : q.waves; }

  _drop(id, at, soft) {
    const { h, s } = this.beds.get(id);
    this.beds.delete(id);
    h.stop(at, soft);
    if (s) setTimeout(() => s.free(), (at - this.ctx.currentTime + soft * 2.2 + 0.3) * 1000);
  }
  /** いま鳴っている物と、先に並べた物を、全部止める。 */
  _clear(at, soft) {
    for (const v of this.going) v.stop(at, soft);
    this.going = [];
    this.wait = [];
    for (const id of [...this.beds.keys()]) this._drop(id, at, soft);
  }
  /** 束ごと、静かに止める。 */
  stop(soft = 0.25) {
    if (!this.live) return;
    this.live = false;
    const now = this.ctx.currentTime;
    this.bus.gain.cancelScheduledValues(now);
    this.bus.gain.setTargetAtTime(0, now, soft / 3);
    this._clear(now, soft);
    setTimeout(() => { this.bus.disconnect(); tally(this.ctx, -1); }, soft * 3000 + 600);
  }
}

/** 聞く人の場所: 見ている点とカメラの間、見ている点の側から 45% の所。o = { x, y, z: 見る点の高さ, dist, az, el }。返り値 { x, y, up, heading }。 */
export function between(o, k = 0.45) {
  const rad = Math.PI / 180, flat = k * o.dist * Math.cos(o.el * rad);
  return { x: o.x + flat * Math.sin(o.az * rad), y: o.y + flat * Math.cos(o.az * rad), up: (o.z ?? 1.5) + k * o.dist * Math.sin(o.el * rad), heading: (o.az + 180) % 360 };
}
