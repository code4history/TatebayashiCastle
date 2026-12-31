// 武家の屋敷の暮らしの、手の形と持ち物の表（people_acts.js の MORE_ACTS に入る）。書き方は people_acts.js と同じ。three.js に頼らない。
// 手は、どれも曲げられる腕（握りの形つき）にして、動きの側（people_kurashi.js）が、毎こま行き先を決める。h は背丈の比（山田家の子は、年に合わせる）。
import { bare, fists, palms } from './people_hands.js';

const FIST = fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]),
  PALM = palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1]);
/** 右は握り、左は手のひら（筆・針・柄杓を持つ右の手と、紙や布を押さえる左の手）。 */
const WRITE = { [-1]: FIST[-1], 1: PALM[1] };
const work = (hands, more = {}) => ({ spec: { ...bare, kasa: false, hands, ...more } });

export const ACTS = {
  // ---- 山田家（『山田音羽子とお国替絵巻』の人と年。嘉永元年の数え年）----
  otowa: work(WRITE, { h: 0.925 }), // 音羽子 54。文机で絵巻を描く
  chizu: work(PALM, { h: 0.77 }), // ちづ 10。紙雛の衣裳を手伝う
  hakkuro: work(PALM, { h: 0.57 }), // 八九郎 4。雛をいじって、縁を歩く
  juichiro: work(FIST, { h: 0.8 }), // 十一郎 11。素読と木刀
  shichiro: work(FIST, { h: 0.7 }), // 七郎 7
  // ---- 縁と座敷 ----
  nuu: work(FIST), // 針仕事
  nuuko: work(FIST, { h: 0.86 }), // 母のそばで縫う娘
  tsumugu: work(FIST), // 糸車: 右の手で輪の取っ手を回し、左の手で糸を引く
  kotohiki: work(PALM), // 琴: 右の手の爪で弾き、左の手を弦に添える
  oshieru: work(WRITE), // 素読の師（父か祖父）: 右の手に字突き棒
  yomu: work(PALM), // 素読の子: 両手は膝。丁をめくる
  utsu: work(PALM), // 碁: 右の手の指に石をはさんで、打つ
  narau: work(WRITE), // 手習いの子: 右の手に筆か墨、左の手は草紙を押さえる
  ueki: work(WRITE), // 盆栽の手入れ: 右の手に鋏、左の手は葉に添える
  suu: work(WRITE), // 一服: 右の手に煙管か湯呑み、左の手は膝
  shoken: work(PALM), // 夜の読書: 両手は膝。左の手で丁をめくる
  ataru: work(PALM), // 火鉢: 両手をかざす
  // ---- 井戸 ----
  kumite: work(FIST), // 釣瓶の縄をたぐり、手桶を提げて運ぶ
  araite: work(FIST), // 井戸端で、菜や大根を洗う・たらいで洗濯
  // ---- 洗い張りと物干し ----
  norihiki: work(FIST), // 伸子張りの反物に、刷毛で糊を引く
  itahari: work(PALM), // 張り板の布を、手のひらでなでる
  hosu: work(PALM), // 物干しに掛ける・取り込む
  // ---- 菜園 ----
  kuwa: work(FIST), // 鍬を振る日傭取
  tsumu: work({ [-1]: FIST[-1], 1: PALM[1] }), // しゃがんで菜を摘む家の人
  koyashi: work(FIST), // 桶から柄杓で、水や下肥を掛ける人
};
