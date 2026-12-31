// 城の仕事の、手の形と持ち物の表（people_acts.js の MORE_ACTS に入る）。書き方は people_acts.js と同じ。three.js に頼らない。
import { bare, fists, palms } from './people_hands.js';

const work = fists([0.08, 1.12, 0.36], [0.243, 0.985, 0.1]),
  open = palms([0.12, 0.94, 0.36], [0.245, 0.98, 0.1]);
/** 座敷に上がった役人: 大小は脇に置く（描かない）。 */
const seated = { ...bare, swords: false };
export const ACTS = {
  // ---- 扶持米の渡し（動きは people_shiro_shigoto_kome.js）----
  chotsuke: { spec: { ...seated, hands: { [-1]: work[-1], 1: open[1] } } }, // 帳面に付ける蔵役人（右の手に筆）
  fudauke: { spec: { ...seated, hands: open } }, // 札を受けて読み上げる蔵役人
  masutori: { spec: { ...bare, hands: work } }, // 一斗枡ですくう升取り
  tokaki: { spec: { ...bare, hands: { [-1]: work[-1], 1: open[1] } } }, // 斗掻きで掻く升取り
  katsugu: { spec: { ...bare, hands: work } }, // 俵かつぎ
  uketori: { spec: { ...bare, kasa: false, hands: work } }, // 受け取りの足軽と中間（背負子を負う）
  kurumaban: { spec: { ...bare, hands: open } }, // 大八車のそばで順を待つ中間
  // ---- 堀ざらい（動きは people_shiro_shigoto_hori.js）----
  sao: { spec: { ...bare, hands: work } }, // 棹で舟を止める人
  joren: { spec: { ...bare, hands: work } }, // 鋤簾で底の泥を掻く人
  doroage: { spec: { ...bare, hands: work } }, // 舟から畚へ、鍬で泥を移す人
  mokko: { spec: { ...bare, hands: work } }, // 畚をかつぐ 2 人組
  narasu: { spec: { ...bare, hands: work } }, // 鍬で均す人
  mihari: { spec: { hands: open } }, // 見張りの役人（羽織。大小は差したまま）
  ippuku: { spec: { ...bare, hands: open } }, // 腰を下ろして休む人
  // ---- 弓の稽古（動きは people_shiro_shigoto_yumi.js）。侍は、武芸の稽古着（yumihiku）----
  ashiyumi: { spec: { ...bare, tasuki: true, hands: work } }, // 足軽の射手（襷）
  yumishihan: { spec: { hands: open } }, // 立って見る師範
  yumimiru: { spec: { ...seated, hands: open } }, // 弓見所に座って見る師範
  yatori: { spec: { ...bare, hands: work } }, // 矢取り
  // ---- 鉄炮の稽古（動きは people_shiro_shigoto_teppo.js）----
  teppo: { spec: { ...bare, tasuki: true, hands: work } }, // 火縄銃を扱う足軽
  kashira: { spec: { hands: { [-1]: work[-1], 1: open[1] } } }, // 采配を持つ組頭
  matomi: { spec: { ...bare, hands: { [-1]: work[-1], 1: open[1] } } }, // 扇で当たりを知らせる人
  shitaku: { spec: { ...bare, hands: work } }, // 台で玉薬の支度をする人
  // ---- 塩硝の調合・武具の手入れ・籾蔵の積みかえ（動きは people_shiro_shigoto_te.js）----
  usutsuki: { spec: { ...bare, hachimaki: true, hands: work } }, // 石臼を搗く人
  furui: { spec: { ...bare, towel: true, hands: work } }, // ふるいにかける人
  enshoban: { spec: { ...bare, hands: { [-1]: work[-1], 1: open[1] } } }, // 六尺棒の番人（棒は、道具の側が描く）
  yarifuki: { spec: { ...bare, hands: { [-1]: open[-1], 1: work[1] } } }, // 槍の穂を拭う人
  tsuruhari: { spec: { ...bare, hands: work } }, // 弓の弦を張り替える人
  gusoku: { spec: { ...bare, hands: work } }, // 具足の紐を直す人
  hitsu: { spec: { ...bare, hands: open } }, // 具足櫃を運ぶ人
  aratame: { spec: { hands: { [-1]: work[-1], 1: open[1] } } }, // 帳面で改める役人（羽織。大小は差したまま）
  mushiboshi: { spec: { ...bare, hands: open } }, // 虫干しの人
  tawarazumi: { spec: { ...bare, hands: open } }, // 俵を積む人
  sashi: { spec: { ...bare, hands: { [-1]: work[-1], 1: open[1] } } }, // 刺しで籾を見る人
  // ---- 松と竹・草刈り・塀・水門の舟（動きは people_shiro_shigoto_soto.js）----
  edakiri: { spec: { ...bare, hands: work } }, // 梯子の上で枝を切る人
  osae: { spec: { ...bare, hands: work } }, // 梯子を押さえる人
  atsume: { spec: { ...bare, hands: open } }, // 枝を集めて束ねる人
  takekiri: { spec: { ...bare, hands: work } }, // 竹を挽く人
  takeharai: { spec: { ...bare, hands: work } }, // 竹の枝を払う人
  kusakari: { spec: { ...bare, hands: work } }, // 鎌で刈る人
  tabane: { spec: { ...bare, hands: work } }, // 束ねて運ぶ人
  sakan: { spec: { ...bare, hands: { [-1]: work[-1], 1: open[1] } } }, // 左官
  kawara: { spec: { ...bare, hands: open } }, // 瓦をのせる大工
  koneru: { spec: { ...bare, hands: work } }, // 漆喰をこねる人
  kawarahakobi: { spec: { ...bare, hands: open } }, // 瓦を運ぶ人
  funasao: { spec: { ...bare, hands: work } }, // 棹の船頭
  noriai: { spec: { ...bare, hands: open } }, // 舟に乗る足軽
  nawauke: { spec: { ...bare, hands: work } }, // 縄を受ける人
};
/** 雪の日も、笠をかぶらない人（屋根の下の人・肩や背の荷が笠に当たる人）。 */
export const KASANASHI = ['chotsuke', 'fudauke', 'masutori', 'tokaki', 'katsugu', 'uketori', 'usutsuki', 'furui', 'tawarazumi', 'sashi', 'aratame', 'funasao', 'noriai', 'nawauke'];
