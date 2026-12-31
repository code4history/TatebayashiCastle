// 武芸の稽古と馬場の、手の形と持ち物の表（people_acts.js の MORE_ACTS に入る）。書き方は people_acts.js と同じ。three.js に頼らない。
import { bare, fists, palms } from './people_hands.js';

const reins = fists([0.1, 1.05, 0.33], [0.236, 0.985, 0.1]),
  work = fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]),
  open = palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1]);
/** 稽古着: 襷・鉢巻・袴の股立ち（figure_buke.js）。刀は差さない。 */
const keiko = { buke: 'keiko', swords: false };
const right = (h) => ({ [-1]: h[-1] }),
  left = (h) => ({ 1: h[1] });
export const ACTS = {
  // ---- 馬場（動きは people_bugei_baba.js）----
  tazuna: { spec: { ...bare, tazuna: true, hands: reins } }, // 手綱を両手で持つ乗り手
  tazuna0: { spec: { ...bare, tazuna: true, swords: false, hands: reins } }, // 刀を差さない少年
  kuchinawa: { spec: { ...bare, hands: left(work) } }, // 口取り。左の手で縄を短く持つ
  shihanmuchi: { spec: { hands: right(work) } }, // 鞭を持って歩く師範
  shogikake: { spec: { hands: { [-1]: work[-1], 1: open[1] } } }, // 床几に掛けた師範
  bugeimiru: { spec: { hands: right(open) } }, // 立って見る侍
  nozoku: { spec: { hands: open } }, // 埒につかまってのぞく子
  umaya: { spec: { ...bare, hachimaki: true, hands: work } }, // 御厩の下働き
  // ---- 剣（動きは people_bugei_ken.js）----
  suburi: { spec: { ...bare, ...keiko, hands: work } }, // 木刀の素振り
  uchi: { spec: { ...bare, ...keiko, hands: work } }, // 打ち込む子
  uke: { spec: { ...bare, swords: false, hands: { [-1]: work[-1], 1: work[1] } } }, // 受ける親・兄
  mimamoru: {}, // 見ている母
  gekiken: { spec: { ...bare, buke: 'bogu', swords: false, hands: work } }, // 面・籠手・胴を着けて打ち合う人
  gekimi: { spec: { ...bare, buke: 'bogu-menashi', swords: false, hands: open } }, // 面を前に置いて座る人
  gekimi_tatsu: { spec: { hands: right(open) } }, // 立って見る師範
  bugeiyari: { spec: { ...bare, ...keiko, hands: work } }, // 槍をしごいて突く人
  naginata: { spec: { ...bare, ...keiko, hands: work } }, // 薙刀の娘・奥方（襷と鉢巻）
  iai: { spec: { ...bare, swords: false, hands: work } }, // 居合。刀・鞘・脇差は、道具の側が描く
  yumihiku: { spec: { ...bare, ...keiko, hands: work } }, // 巻藁に向かう人
  wana: { spec: { ...bare, ...keiko, hands: work } }, // 犬狩の箱わなを担ぐ若侍（動きは people_bugei_wana.js）
};
/** 木刀・竹刀・槍などを振る人。雪の日も、笠をかぶらない（道具が笠に当たる）。 */
export const KEIKO = new Set(['suburi', 'uchi', 'uke', 'gekiken', 'gekimi', 'bugeiyari', 'naginata', 'iai', 'yumihiku']);
