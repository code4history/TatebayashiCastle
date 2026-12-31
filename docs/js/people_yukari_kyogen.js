// 石川直幹の家の、狂言「狐づくし」の稽古: 昼は「佐渡狐」と「狐塚」、夜は「釣狐」。人の配役・道具・ひと巡りの時計をまとめる。
//
// もとにした記録は docs/research/yukari.md の 5 節（直幹が能狂言を嗜み、鷺流を極めたと伝わる）。何を・いつ・誰と稽古したかは、この模型で決めた。
// 稽古するのは、曲の全部ではなく、1 つの所だけ。どの曲も「座って礼 → 今日はどこを → 支度 → そこだけ演じる → 座って礼」の形でつなぐ。
// 座敷の座標と、動きの書き方は people_yukari_kata.js、演じる所は people_yukari_{sado,kozuka,tsuri}.js、その前後は people_yukari_ma.js。
import { at as spot } from './people_bugei_kata.js';
import { mood } from './people_still.js';
import { TE, Yaku, mirror, toward } from './people_yukari_kata.js';
import { OKI, hodoku, kitsunezuka, nawaShape, shitaku } from './people_yukari_kozuka.js';
import { BON, WAN, ZA, cha, hajime, naoshi, narabu, owari, shimai } from './people_yukari_ma.js';
import { Mono, Nawa } from './people_yukari_mono.js';
import { sadogitsune } from './people_yukari_sado.js';
import { ANDON, WANA, YORU, niwaKitsune, NIWA, tsurigitsune, wanaNawa } from './people_yukari_tsuri.js';

/** 人の見かけ（people_yukari_yakusha.js の makeYakusha）。 */
export const LOOK = {
  naomoto: { seed: 4, gray: 0.12, cloth: 0x211f27, lower: 0x776d5e, stripe: 0x4c463c, sune: true },
  gonnoshin: { seed: 1, cloth: 0x34507c, lower: 0x66696e, wide: 0.97, tall: 1.02 },
  tomo: { seed: 2, cloth: 0x6e4a30, lower: 0x48574c, wide: 1.05, tall: 0.98, fat: 1.07 },
  juichiro: { seed: 3, cloth: 0x4a6a8a, mon: false, lower: 0x4b4a50, h: 0.8, young: true, hair: 'wakashu', tabi: 0xe6e0d0 },
};
const KO = [1.82, -1.6];
/** 道具。who = { S, D, E, ko }。 */
function props({ S, D, E, ko }) {
  const ogi = { S: new Mono('ogi', { on: 'obi', who: S }), D: new Mono('ogi', { on: 'obi', who: D }, { seed: 1 }), E: new Mono('ogi', { on: 'obi', who: E }, { seed: 2 }) },
    m = {
      ogi, kogatana: { E: new Mono('kogatana', { on: 'obi', who: E }, { seed: 1 }), D: new Mono('kogatana', { on: 'obi', who: D }) },
      hon: new Mono('hirakibon', { on: 'hiza', who: ko, p: [0, 0.315, 0.27], y: [0, 1, -0.3], z: [0, 0.3, 1] }),
      daihon: new Mono('daihon', { on: 'yuka', p: [1.13, 0, -1.98], z: [0.15, 0, 1] }), // 子のうしろの、壁ぎわ（立ち座りで、裾が触れない所）
      naruko: OKI.naruko.map((at) => new Mono('naruko', at)),
      matsuba: OKI.matsuba.map((at, seed) => new Mono('matsuba', at, { seed })),
      nawa: OKI.nawa.map((p) => new Nawa({ kind: 'oku', p }, nawaShape)),
      bon: new Mono('bon', { on: 'yuka', p: BON.p, z: [Math.sin(BON.a), 0, Math.cos(BON.a)] }),
      wan: WAN.map(([x, z], seed) => new Mono('yunomi', { on: 'yuka', p: [BON.p[0] + x * Math.cos(BON.a) + z * Math.sin(BON.a), 0.013, BON.p[2] + z * Math.cos(BON.a) - x * Math.sin(BON.a)], z: [Math.sin(BON.a), 0, Math.cos(BON.a)] }, { seed })),
    };
  m.all = [...Object.values(ogi), ...Object.values(m.kogatana), m.hon, m.daihon, ...m.naruko, ...m.matsuba, ...m.nawa, m.bon, ...m.wan];
  return m;
}
const child = () => new Yaku({ x: KO[0], z: KO[1], a: toward(KO, [0.1, 0.2]), shisei: 'seiza', h: LOOK.juichiro.h, R: TE.hon, L: mirror(TE.hon), kao: [0.02, 0.62, 0] });
const MAKERS = {
  /** 昼のひと巡り: 佐渡狐（判定の所）と、師の直し → 狐塚（いぶす所）→ 茶。 */
  hiru() {
    const P = { S: new Yaku({ ...ZA.S, shisei: 'seiza' }), D: new Yaku({ ...ZA.D, shisei: 'seiza' }), E: new Yaku({ ...ZA.E, shisei: 'seiza' }), ko: child() },
      m = props(P),
      serifu = [],
      mono = { ...m, ogi: m.ogi.S },
      yaku = { taro: P.S, jiro: P.E, aruji: P.D, ko: P.ko },
      t1 = narabu(hajime(0, P, serifu, '礼1'), P, mono),
      { end: t2, marks: sado } = sadogitsune(t1, { sosha: P.S, sado: P.D, echigo: P.E, ko: P.ko }, serifu),
      t3 = owari(t2, P, serifu, mono),
      { end: t4, hakobi } = naoshi(t3, P, serifu, mono),
      t5 = shitaku(hajime(t4, P, serifu, '礼5'), yaku, mono),
      { end: t6, marks: kozuka } = kitsunezuka(t5, yaku, { ...mono, ogi: { taro: m.ogi.S } }, serifu),
      t7 = shimai(hodoku(t6, yaku, { ...mono, ogi: { taro: m.ogi.S } }, ZA), P, serifu),
      len = cha(t7, P, serifu, mono) + 0.3;
    serifu.sort((p, q) => p.t0 - q.t0);
    return { who: { naomoto: P.S, gonnoshin: P.D, tomo: P.E, juichiro: P.ko }, things: m.all, len, serifu, marks: { sado: { ...sado, t0: t1, t1: t2 }, naoshi: t3, hakobi, kozuka: { ...kozuka, t0: t5, t1: t6 }, shitaku: t4, cha: t7 } };
  },
  /** 夜のひと巡り（釣狐の、罠に掛かる所）。 */
  yoru() {
    const S = new Yaku({ ...YORU.S, shisei: 'seiza' }),
      D = new Yaku({ ...YORU.D, shisei: 'seiza' }),
      serifu = [],
      wana = new Mono('wana', WANA),
      m = {
        wana,
        nawa: new Nawa({ kind: 'suteta' }, wanaNawa({ S, D }, wana)),
        andon: Object.assign(new Mono('andon', { on: 'yuka', p: [ANDON[0], 0, ANDON[1]], z: [0.4, 0, 0.9] }), { shape: () => ({ glow: 1 }) }),
      },
      { len, marks } = tsurigitsune({ S, D }, m, serifu);
    serifu.sort((p, q) => p.t0 - q.t0);
    return { who: { naomoto: S, gonnoshin: D }, things: [new Mono('ogi', { on: 'obi', who: D }, { seed: 1 }), new Mono('kogatana', { on: 'obi', who: D }), m.wana, m.nawa, m.andon, new Mono('daihon', { on: 'yuka', p: [2.02, 0, -1.62], z: [0.3, 0, 1] })], len, serifu, marks: { ...marks, ...NIWA } };
  },
};
const made = {};
/** 配役と道具。kyoku は 'hiru'（昼）か 'yoru'（夜）。返り値 { who: { 名前: Yaku }, things: [Mono …], len, serifu: せりふの一覧, marks }。 */
export const cast = (kyoku = 'hiru') => (made[kyoku] ||= MAKERS[kyoku]());

/** 組の中の順番（people_yukari.py と同じ）。夜は、直幹と権之進と、庭の狐。 */
export const ORDER = ['naomoto', 'gonnoshin', 'tomo', 'juichiro', 'kitsune'];
/** 時刻 t の舞台: 出ている人の姿と、道具の置き方。 */
export function stageAt(t, night = false) {
  const C = cast(night ? 'yoru' : 'hiru');
  return {
    men: Object.fromEntries(Object.entries(C.who).map(([k, y]) => [k, y.at(t)])),
    things: C.things.map((m) => ({ kind: m.kind, opt: m.opt, f: m.frame(t), value: m.shape ? m.shape(t) : m.value(t) })),
  };
}
/** 時刻 t（ひと巡りの中）に言っているせりふ [{ id, role, text }]。字を読む間（ま）に、言い終わってから少し残す。 */
export const serifuAt = (t, night = false) => cast(night ? 'yoru' : 'hiru').serifu.filter((q, i, l) => t >= q.t0 && t < Math.min(q.t0 + q.long + 0.9, Math.max(q.t0 + q.long, l.find((v) => v.t0 >= q.t0 + q.long - 0.02)?.t0 ?? 1e9)));
const since = (t, marks) => {
  let best = null;
  for (const at of marks) if (t >= at && t - at < 1 && (best == null || t - at < best)) best = t - at;
  return best;
};
const sound = (y, t) => Object.fromEntries(Object.entries(y.oto).map(([k, marks]) => [k, since(t, marks)]));
/** 稽古の 1 人の姿。組ごとにずらした時刻（t）ではなく、もとの時計（seconds）で動く（場面を選ぶと、始めの礼から見られるように）。 */
function kyogen(path, t, seconds = t) {
  const g = path.game,
    { night } = mood,
    C = cast(night ? 'yoru' : 'hiru'),
    u = ((seconds % C.len) + C.len) % C.len,
    who = ORDER[g.order],
    still = { ghost: true, act: null }; // 人の形は people_yukari_props.js が描く。夜の提灯も持たせない
  if (who === 'kitsune') {
    if (!night) return { ...spot(g, ...NIWA.at, 0), ...still, hidden: true };
    const q = niwaKitsune(u, C.len, C.who.naomoto, g.way);
    return { ...spot(g, q.x, q.z, q.a), ...still, speed: q.v, kitsune: q.kitsune };
  }
  const y = C.who[who];
  if (!y) return { ...spot(g, 0, 0, 0), ...still, hidden: true };
  const w = y.whereAt(u),
    o = y.whereAt(u - 0.034);
  return { ...spot(g, w.x, w.z, w.a), ...still, speed: Math.min(4, Math.hypot(w.x - o.x, w.z - o.z) / 0.034), butai: { t: u, night }, ...sound(y, u) };
}
export const KYOGEN_KINDS = { kyogen };
