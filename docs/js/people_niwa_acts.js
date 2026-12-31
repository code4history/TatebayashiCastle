// 庭・玄関・長屋・夜の狐の、手の形と持ち物の表（people_acts.js の MORE_ACTS に入る）。書き方は people_acts.js と同じ。three.js に頼らない。
import { bare, fists, palms } from './people_hands.js';

const work = fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]),
  open = palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1]);
/** 雪の日も、笠をかぶらない人（振り上げる斧が当たる）。 */
export const KASANASHI = ['makiwari'];
export const ACTS = {
  genkan: {}, // 登城する主人（動きは people_niwa_genkan.js）
  okuru: { spec: { ...bare, hands: open } }, // 式台に手をついて送る妻・下女
  niwatomo: { spec: { ...bare, hands: work } }, // 挟箱の供
  niwaaruki: { spec: { ...bare, hands: open } }, // 手を後ろで組んで歩く隠居
  makiwari: { spec: { ...bare, hachimaki: true, hands: work } }, // 薪を割る下男（動きは people_niwa_maki.js）
};
