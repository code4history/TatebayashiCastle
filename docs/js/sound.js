// 町の音: 聞く人の位置と向き・音源の置き場所・全体と種類ごとの音量。閲覧画面（main.js）とつなぐ口（つなぎ方は docs/sound.md）。
//
//   const sound = new Sound();
//   sound.setObjects(objects);                     // objects.json（鐘楼・橋・沼の場所を拾う）
//   ボタン.onclick = () => sound.enable();          // 利用者が押したときに始まる。始めは鳴らない
//   sound.update(dt, viewOf({ controls, weather, people, sky, season, world, air, calm, quiet }));  // 描くこまごとに
//
// 音は、画面で動いている物に付ける: 人の足・馬の蹄・鍛冶と大工の手もと・駕籠と大八車・風と夕立と稲妻。鳥と虫は、季節と昼夜から、まわりの決めた所で鳴かせる。
// 伝説の景の間は、景の音（sound_stage.js・legend_sounds.js）を主にして、まわりの町の音は下げる。
// 同時に鳴らす節（音源・音量・濾波・左右）は LIMIT まで。近い数人の足音だけを鳴らし、残りの大勢は、まとめた 1 つの音にする。
import { windAt } from './wind.js';
import { STORM, boltsOf } from './storm.js';
import { Oven, aim, baked, clamp, db, dice, fade, forget, guard, layers, pick, place, smooth, spot, tally, wavesIn } from './sound_kit.js';
import { AIR, LEAF, boltDistance, earWind, makeRain, makeWind, playThunder } from './sound_air.js';
import {
  WORK, makeCart, makeKite, playBell, playClap, playForge, playFuigo, playHane, playHata, playHishaku, playHoof, playHyoshigi, playKago, playKanabo, playKanazuchi, playKanna, playMochi, playNeigh, playNomi, playOga, playSnort, playStep, playTack, playTo, strokes,
} from './sound_work.js';
import { LIFE, aburazemi, kaeruGassho, playFrog, playHibari, playHigurashi, playHototogisu, playInu, playKamo, playKarasu, playKari, playKoorogi, playMatsumushi, playMozu, playNiwatori, playSuzume, playSuzumushi, playTobi, playTsubame, playUguisu, tsuzure } from './sound_life.js';
import { CROWD, ashiOku } from './sound_crowd.js';
import { KOE, makeKoe } from './sound_koe.js';
import { SHIGUSA, playShigusa } from './sound_shigusa.js';
import { BUKE, playBuke } from './sound_buke.js';
import { SHIRO, makeMatsukaze, makeTakeyabu, playShiro } from './sound_shiro.js';
import { gotenHits } from './sound_shiro_toki.js';
import { TALE, playFusegane, playKami, playKigoto, playKoto, playKuwa, playMokugyo, playSao } from './sound_tales.js';
import { gameAt } from './people_games.js';
import { deedHits, hasDeed } from './sound_deeds.js';
import { BASHO, FEET, WORKS, bashoOf, cadence, choirs, hoofPhase, landings, okyoOf, sanpaiOf, scaleOf, shoeOf, singers, stepPhase, umayaOf, voicesOf, workHits } from './sound_sync.js';
import { AHEAD, OWN, Stage, between, wavesOf } from './sound_stage.js';
import { SOUNDS, Score } from './legend_sounds.js';
import { toWorld } from './legend_core.js';

/**
 * 同時に鳴らす節の数の目安。自分の足音・雷・鐘・目の前の仕事（槌・鉋・大鋸など）は、SPARE まで超えてよい。
 * 96 節で、1 秒の音を作るのに 35 ms（VM のブラウザで実測。40 節なら 19 ms）。40 だったときは、人の声と風だけで埋まり、鍛冶の槌が鳴らなくなった。
 */
export const LIMIT = 96, SPARE = 16;
/** 時の太鼓を、町じゅうへ届かせるときの遠さ（m）。 */
const TOWN = 1600;
/** 動きから音までの、決まった遅れ（秒）。こまとこまの間の時刻まで合わせて並べるために、少し先へ置く。 */
const LAG = 0.045;
/** 種類ごとの音量（画面のつまみ用の名）。 */
export const KINDS = { kaze: '風', ame: '雨と雷', mizu: '水', kane: '時の鐘', ashi: '足音', uma: '馬', shigoto: '職人と車', ikimono: '鳥・虫・蛙', hito: 'ざわめき' };

/** 物ごとの、大きさ（dB）・その大きさで聞こえる遠さ near（m）・鳴らす遠さ hear（m）・鳴らし方・要る波形。 */
const GEAR = {
  kozuchi: { gain: 2, near: 8, hear: 170, play: playForge, waves: WORK.forge }, mukozuchi: { gain: 2, near: 8, hear: 170, play: playForge, waves: WORK.forge },
  kanazuchi: { gain: 2, near: 6, hear: 120, play: playKanazuchi, waves: WORK.kanazuchi }, kanna: { gain: -12, near: 3, hear: 26, play: playKanna, waves: WORK.kanna },
  oga: { gain: -8, near: 4, hear: 60, play: playOga, waves: WORK.oga }, fuigo: { gain: -10, near: 3, hear: 26, play: playFuigo, waves: WORK.fuigo },
};
/** しぐさの音の 1 行。 */
const deed = (name, gain, near, hear, kind = 'shigoto') => [playShigusa(name), SHIGUSA[name], gain, near, hear, kind];
const buke = (name, gain, near, hear, kind = 'shigoto') => [playBuke(name), BUKE[name], gain, near, hear, kind];
const shiro = (name, gain, near, hear, kind = 'shigoto') => [playShiro(name), SHIRO[name], gain, near, hear, kind];
/** 1 度ずつ鳴らす音（しぐさ・戸など。strike で鳴らす）: [鳴らし方, 要る波形, 大きさ dB, near m, hear m, 種類]。 */
export const STRIKE = {
  houki: deed('houki', -5, 3, 45), sasa: deed('sasa', -6, 3, 22), yukikaki: deed('yukikaki', -4, 3, 45), yukidosa: deed('yukidosa', -3, 3.5, 40), yukidama: deed('yukidama', -4, 3, 34, 'hito'),
  kui: deed('kui', -3, 3.5, 42, 'hito'), kachi: deed('kachi', -6, 3.5, 42, 'hito'), take: deed('take', -9, 2.5, 16, 'hito'), temari: deed('temari', -4, 3, 28, 'hito'), mizudeppo: deed('mizudeppo', -7, 2.5, 20, 'hito'),
  arai: deed('arai', -6, 3, 30), togi: deed('togi', -8, 2.5, 18), yasuri: deed('yasuri', -7, 2.5, 22), kogatana: deed('kogatana', -10, 2.5, 12), ai: deed('ai', -7, 2.5, 18), shakujo: deed('shakujo', -2, 5, 80),
  bou: [playShigusa('kui'), SHIGUSA.kui, -10, 3, 26, 'shigoto'], fumi: [(ctx, to, t, q) => playHoof(ctx, to, t, { push: 0.6, ...q }), WORK.hoof, -3, 5, 60, 'uma'],
  mochi: [playMochi, WORK.mochi, 2, 5, 90, 'shigoto'], hane: [playHane, WORK.hane, 3, 4, 60, 'hito'], te: [playClap, WORK.teuchi, 2, 5, 60, 'hito'], to: [playTo, WORK.to, -4, 3.5, 40, 'shigoto'], hata: [playHata, WORK.hata, -4, 3, 40, 'shigoto'],
  hishaku: [playHishaku, WORK.hishaku, -5, 3, 32, 'shigoto'], nomi: [playNomi, WORK.nomi, -1, 5, 80, 'shigoto'], kanazuchi: [playKanazuchi, WORK.kanazuchi, 2, 6, 120, 'shigoto'], hyoshigi: [playHyoshigi, WORK.hyoshigi, 4, 14, 260, 'shigoto'],
  kanabo: [playKanabo, WORK.kanabo, 0, 5, 70, 'shigoto'], inanaki: [playNeigh, WORK.inanaki, -2, 9, 140, 'uma'],
  // 武家の屋敷。竹刀と薪割りは塀の外まで響き、碁石や糸車は、縁のそばまで寄らないと聞こえない
  shinai: buke('shinai', 1, 5, 110), bokuto: buke('bokuto', 0, 5, 100), suburi: buke('suburi', -12, 2.5, 14), tsuru: buke('tsuru', -2, 4, 60), ya: buke('ya', -3, 3.5, 45), mato: buke('mato', 0, 5, 90),
  maki: buke('maki', 2, 5, 110), ito: buke('ito', -11, 2.5, 18), tsurube: buke('tsurube', -5, 3, 34), taguru: buke('taguru', -9, 2.5, 20), go: buke('go', -9, 2.5, 18), tsuba: buke('tsuba', -8, 2.5, 20),
  hyoshi: buke('hyoshi', -2, 4, 48), ogi: buke('ogi', -7, 2.5, 18), tsue: buke('tsue', -9, 2.5, 20), // 狂言の稽古・字突き棒
  pata: buke('pata', -4, 3.5, 45), hake: buke('hake', -12, 2, 10), tsumi: buke('tsumi', -11, 2, 9), // 物干し・刷毛・菜摘み
  koto: [playKoto, TALE.koto, -2, 5, 90, 'shigoto'], kuwa: [playKuwa, TALE.kuwa, -5, 3.5, 45, 'shigoto'],
  oke: [playKigoto, TALE.kigoto, -12, 2.5, 18, 'shigoto'], kami: [playKami, TALE.kami.sawaru, -6, 2, 9, 'shigoto'],
  fumikomi: [(ctx, to, t, q) => playStep(ctx, to, t, { ground: 'tsuchi', shoe: 'zori', weight: 1.5, ...q }), WORK.steps.tsuchi.zori, -7, 3, 26, 'ashi'],
  // 城の仕事。鉄炮は、そばでも驚かない大きさにおさえ（薪割りより小さい。16 m より近くは、同じ大きさ）、300 m 離れても、こもった音がかすかに届く（そばの 25 dB 下）
  teppo: shiro('teppo', -3, 16, 520), karuka: shiro('karuka', -7, 3, 24), masu: shiro('masu', -4, 3, 30), tokaki: shiro('tokaki', -7, 3, 24), masukotsu: shiro('masukotsu', -5, 3, 28), komesara: shiro('komesara', -9, 2.5, 18),
  tawara: shiro('tawara', 0, 4, 50), nawashime: shiro('nawashime', -8, 2.5, 20), jorenzabu: shiro('jorenzabu', -3, 4, 45), dorobota: shiro('dorobota', -4, 3.5, 35), usu: shiro('usu', -3, 5, 70), furui: shiro('furui', -11, 2.5, 14),
  hasami: shiro('hasami', -7, 3, 28), edaochi: shiro('edaochi', -5, 3, 30), takebiki: shiro('takebiki', -6, 3.5, 40), taketaore: shiro('taketaore', 0, 6, 80), kama: shiro('kama', -8, 2.5, 20), kawara: shiro('kawara', -3, 4, 50),
  sao: [playSao, TALE.sao, -6, 3, 30, 'mizu'],
  // 御殿と登城。時の太鼓は、鐘の前に打つ巡りだけ、町まで届かせる（strike の reach）。座敷の中の音は、縁のそばまで寄らないと聞こえない
  odaiko: shiro('odaiko', -1, 40, 260, 'kane'), tama: shiro('tama', -9, 2.5, 22), gohasan: shiro('gohasan', -7, 2.5, 24), kamisoroe: shiro('kamisoroe', -10, 2.5, 14), kamitoji: shiro('kamitoji', -14, 2, 8), susuru: shiro('susuru', -13, 2, 9),
  zokinsusugi: shiro('zokinsusugi', -7, 2.5, 18), zokinfuki: shiro('zokinfuki', -12, 2.5, 14), kiseru: shiro('kiseru', -8, 2.5, 20), zorihataki: shiro('zorihataki', -5, 3, 26), koi: shiro('koi', -4, 3, 28), hifuki: shiro('hifuki', -8, 2.5, 18),
  hitai: shiro('hitai', -8, 2.5, 18, 'hito'), warauchi: shiro('warauchi', -3, 3.5, 40), warasuri: shiro('warasuri', -12, 2, 10), jomae: shiro('jomae', -3, 4, 45), yashirosuzu: shiro('yashirosuzu', -6, 6, 90, 'hito'), onusa: shiro('onusa', -9, 2.5, 16, 'hito'),
  hashikishimi: shiro('hashikishimi', -9, 2.5, 18, 'ashi'),
  // 場所の音: 竹やぶ・御厩・寺社・水門と舟着き
  takekon: shiro('takekon', -8, 8, 90, 'kaze'), takekii: shiro('takekii', -12, 5, 50, 'kaze'), yukaita: shiro('yukaita', -2, 4, 45, 'uma'), warahami: shiro('warahami', -13, 2.5, 14, 'uma'), ibae: shiro('ibae', -6, 5, 60, 'uma'),
  hanaiki: [playSnort, WORK.hanaiki, -3, 4, 40, 'uma'], waniguchi: shiro('waniguchi', -1, 6, 100, 'hito'), saisen: shiro('saisen', -7, 3, 26, 'hito'),
  mokugyo: [playMokugyo, TALE.mokugyo, -4, 5, 70, 'hito'], fusegane: [playFusegane, TALE.fusegane, -6, 6, 90, 'hito'],
  kishinami: shiro('kishinami', -8, 3, 30, 'mizu'), moyai: shiro('moyai', -9, 3, 26, 'mizu'), funeatari: shiro('funeatari', -5, 4, 45, 'mizu'),
};
/** 同じ名の値を、いくつもの組が出すとき、組の種類（path.game.kind）で、音を分ける。 */
const kumi = (c) => c.path?.game?.kind;
/**
 * 姿の値（motion）に出る「それからの秒」→ その瞬間に、1 度だけ鳴らす音: [STRIKE の名（人によって違うときは関数。null なら鳴らさない）, 高さ m, ほかの値（人と、この部品から）]。
 * 動かす側は、突く・当たる・離れる・落ちる瞬間からの秒を出しておく（無い間は null か無し）。値が始まりへ戻るたびに鳴る。
 */
export const SINCE = {
  tsuku: [(c, role) => (kumi(c) === 'horizarai' ? 'sao' : role === 'yamabushi' ? 'shakujo' : 'bou'), 0.6], // 杖や棒を突く・堀ざらいの舟の棹を、底へ突き直す
  fumi: [(c) => (c.motion.hizume === undefined ? 'fumi' : null), 0, (c, s) => ({ ground: s._ground(c.x, c.y) })], // 立っている馬が、足を踏み替える
  hizume: ['fumi', 0, (c, s) => ({ ground: s._ground(c.x, c.y), push: c.motion.gallop ? 1.15 : 0.75 + 0.25 * (c.motion.trot || 0), gain: 1.2 })], // 馬場の馬の蹄
  utsu: [(c) => (c.motion.tools?.some((q) => q.kind === 'shinai') ? 'shinai' : 'bokuto'), 1.3], // 竹刀・木刀が当たる
  furu: ['suburi', 1.4], fumikomu: ['fumikomi', 0], hanare: ['tsuru', 1.4], atari: [(c) => (c.motion.hanare === undefined ? null : 'ya'), 1], // 矢が刺さる（馬場の師範が、鞭で背を直す atari は、鳴らさない）
  mato: ['mato', 0.6],
  zaku: [(c) => ({ fuchimai: 'masu', kusa: 'kama' })[kumi(c)] ?? 'kuwa', 0, (c) => (kumi(c) === 'horizarai' ? { kind: 'nure' } : {})], // 鍬・枡を米に差す・鎌で刈る
  ochi: ['tsurube', 0], taguru: ['taguru', 0.8], sosogu: ['hishaku', 0.5], wari: ['maki', 0.4], mawaru: ['ito', 0.5], hajiku: ['koto', 0.6, (c) => ({ n: c.motion.gen ?? 4 })], pachi: ['go', 0.6], tsuba: ['tsuba', 1],
  oku: ['oke', 0], mekuru: ['kami', 0.8], // 手桶を置く・本の丁をめくる
  hyoshi: ['hyoshi', 0.5], ogi: ['ogi', 1], // 狂言の稽古: 足拍子・扇を閉じる
  // 城の仕事: 斗掻き・箱の縁・米をあける（塩硝の組では、ふるい）・俵・縄・鋤簾・泥・鉄炮・槊杖・石臼（塀の組では、瓦）・鋏・落ちる枝・鋸・倒れる竹
  kaku: ['tokaki', 0.9], kotsu: ['masukotsu', 0.8], sara: [(c) => (kumi(c) === 'ensho' ? 'furui' : 'komesara'), 0.9], don: ['tawara', 0.3], gyu: ['nawashime', 0.6], zabu: ['jorenzabu', 0], bota: ['dorobota', 0.2],
  dan: ['teppo', 1.4], katsu: ['karuka', 1], ton: [(c) => (kumi(c) === 'hei' ? 'kawara' : 'usu'), 0.6], chokin: ['hasami', 1.4], basa: ['edaochi', 0], giko: ['takebiki', 0.3], zaza: ['taketaore', 1.5],
  // 御厩: 飼葉を食む・藁の束で体をこする・脚をすすぐ
  taberu: ['warahami', 1.2], kosuru: ['warasuri', 1.2, () => ({ gain: 0.8 })], mizu: [(c) => (kumi(c) === 'umaya' ? 'arai' : null), 0.3],
  pata: ['pata', 1.2], haku: ['hake', 0.9], naderu: ['hake', 0.8, () => ({ gain: 0.6 })], tsumi: ['tsumi', 0.3], tsutsuku: ['tsue', 0.6, () => ({ gain: 0.45 })], // 濡れた布をさばく・刷毛と手のひら・菜を折る・字突き棒
};
const SINCES = Object.keys(SINCE), NOKEYS = [], IDLE = Object.freeze({});
const VOICE = {
  uguisu: [playUguisu, LIFE.uguisu], hibari: [playHibari, LIFE.hibari], tsubame: [playTsubame, LIFE.tsubame], suzume: [playSuzume, LIFE.suzume], tobi: [playTobi, LIFE.tobi], karasu: [playKarasu, LIFE.karasu],
  niwatori: [playNiwatori, LIFE.niwatori], mozu: [playMozu, LIFE.mozu], kari: [playKari, LIFE.kari], kamo: [playKamo, LIFE.kamo], higurashi: [playHigurashi, LIFE.higurashi], hototogisu: [playHototogisu, LIFE.hototogisu],
  amagaeru: [playFrog, LIFE.amagaeru], aogaeru: [(c, o, t, v) => playFrog(c, o, t, { ...v, kind: 'ao' }), LIFE.aogaeru], suzumushi: [playSuzumushi, LIFE.suzumushi], koorogi: [playKoorogi, LIFE.koorogi],
  matsumushi: [playMatsumushi, LIFE.matsumushi], inu: [playInu, LIFE.inu], hyoshigi: [playHyoshigi, WORK.hyoshigi],
};
/** 声の波形どうしの、大きさの差をならす（dB。見本の頁で測った値から）。 */
const EVEN = { uguisu: -7, hibari: -1, tsubame: 1, suzume: 1, tobi: -1, karasu: 1, niwatori: 0, mozu: 2, kari: 11, kamo: 8, higurashi: 3, hototogisu: 7, amagaeru: 3, aogaeru: -1, suzumushi: -2, koorogi: -4, matsumushi: 0, inu: 13, hyoshigi: 13 };

/** 人の声の大きさ（素材ごと）。 */
const LOUD = { onna: 0.38, otoko: 0.42, toshiyori: 0.36, kodomo: 0.3, nigiwai: 0.55 };

const none = { cloud: 0, rain: 0, wet: 0, flash: 0, bolt: null };

export class Sound {
  /** make = 音の機械を作る関数（試験が、まねの機械に差し替える）・load(名) = 人の声のファイルの取り寄せ方（無ければ、人の声は鳴らない）。 */
  constructor({ limit = LIMIT, seed = 1848, make = () => new AudioContext({ latencyHint: 'interactive' }), load = null } = {}) {
    Object.assign(this, { limit, make, load, on: false, ctx: null, volume: 0.8, muted: false, kinds: Object.fromEntries(Object.keys(KINDS).map((k) => [k, 1])), bellEvery: 480 });
    this.r = dice(seed);
    this.spots = { kane: null, numa: new Set(), bridge: new Set(), taiko: null, take: [], matsu: [], umaya: [], yashiro: [], tera: [], hondo: [], fune: [] };
    this.cost = 0; // update の計算の時間（ms。ならした値）
    this._forget();
  }

  /** いまの場面の覚え書きを、まっさらにする。 */
  _forget() {
    Object.assign(this, { loops: {}, phases: new Map(), hands: new Map(), deeds: new Map(), queue: [], birds: new Map(), bells: [], goten: new Map(), due: {}, far: null, hold: null, rite: null, rited: false, turn: 0, slow: 0, seen: null, stepAt: 0, side: 0, since: null, now: null, night: null, many: 0, voices: {}, bellAt: null, ready: new Map(), cells: new Map(), tiles: null, look: null, water: null, tale: null, hush: 1 });
  }

  // ---- 始める・止める・音量

  /** 鳴らし始める（利用者がボタンを押したときに呼ぶ）。 */
  enable() {
    if (this.on) return this.ctx.resume();
    this.on = true;
    if (!this.ctx) {
      this.ctx = this.make();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(guard(this.ctx).node);
      this.town = this.ctx.createGain(); // 町の音（景の音のほか）は、ここを通す。伝説の景の間、まとめて下げる
      this.town.connect(this.master);
      tally(this.ctx, 2).limit = this.limit;
      this.oven = new Oven(this.ctx, 3, this.load);
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) this.ctx.suspend(); else if (this.on) this.ctx.resume(); });
      if (typeof navigator !== 'undefined' && navigator.audioSession) navigator.audioSession.type = 'ambient'; // ほかの音を止めない。iPhone の消音にも従う
    }
    this._level(0.5);
    return this.ctx.resume();
  }

  /** なめらかに止めて、音の機械を休ませる。 */
  disable() {
    if (!this.on) return;
    this.on = false;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    for (const k of Object.keys(this.loops)) this._drop(k);
    this.tale?.stage?.stop();
    this.town.gain.setTargetAtTime(1, this.ctx.currentTime + 0.5, 0.05);
    this.oven.clear();
    this._forget();
    setTimeout(() => { if (!this.on) this.ctx.suspend(); }, 1300); // 薄れ終わって、節が片付いてから
  }

  /** 全体の音量（0〜1）。 */
  setVolume(v) { this.volume = clamp(v); this._level(); }
  mute(yes = true) { this.muted = !!yes; this._level(); }
  /** 種類ごとの音量（0〜1）。kind は KINDS の名。 */
  setKind(kind, v) { if (kind in this.kinds) this.kinds[kind] = clamp(v); }
  _level(soft = 0.08) { if (this.ctx && this.on) this.master.gain.setTargetAtTime(this.muted ? 0 : 1.4 * this.volume ** 1.6, this.ctx.currentTime, soft); }

  /** 物の一覧（objects.json）から、時の鐘の鐘楼・木の橋・沼と池の番号を拾う。 */
  setObjects(rows) {
    for (const o of rows) {
      if (o.anchor && /鐘楼（館林城鐘）/.test(o.name || '')) this.spots.kane = [o.anchor[0], o.anchor[1], 5];
      if (o.type === 'bridge.wooden') this.spots.bridge.add(o.n);
      if (String(o.type).startsWith('water') && /沼|池/.test(o.name || '')) this.spots.numa.add(o.n);
      const basho = o.anchor && bashoOf(o); // 太鼓櫓・竹やぶ・松・御厩・社・堂・水門と舟着き
      if (basho === 'taiko') this.spots.taiko = [o.anchor[0], o.anchor[1], 7];
      else if (basho) this.spots[basho].push([o.anchor[0], o.anchor[1]]);
    }
  }

  // ---- 毎こま

  /** 描くこまごとに呼ぶ。dt = 前のこまからの秒・v = viewOf が作る、いまの場面。 */
  update(dt, v) {
    if (!this.on || !v?.ear) return;
    if (this.ctx.state !== 'running') return this._wake();
    this._tale(v.quiet ? null : v.legend);
    if (v.quiet) { for (const k of Object.keys(this.loops)) this._drop(k); this.birds.clear(); this.queue = []; return; } // 演出の無い見せ方（根拠の色分けなど）では、鳴らさない
    const t0 = performance.now();
    if (this.v && this.v.season !== v.season) this._tidy(v.season);
    this.v = v;
    this._own(dt, v);
    if (v.shown && !this.tale) this._people(v); // 景の間は、舞台の外の人の足音や槌は、鳴らさない
    this._storm(v);
    if (this.queue.length) { // 続けて鳴く鳥の、次の声。時刻が来た物だけ、節を作る
      const soon = this.ctx.currentTime + 0.12, go = this.queue.filter((q) => q[0] < soon);
      this.queue = this.queue.filter((q) => q[0] >= soon);
      for (const [, play] of go) if (this._room(4)) play();
    }
    this.slow += dt;
    // 急がない物は、順番に、0.03 秒に 1 つずつ（ひとまわり 0.25 秒ほど）。描くのが遅い端末では、1 こまに 3 つまで
    for (let n = 0; n < 3 && this.slow > 0.03; n++, this.slow -= 0.03) {
      const job = JOBS[this.turn++ % JOBS.length];
      if (!this.tale || job !== this._crowd) job.call(this, v); // 景の間は、町の人の声と大勢の足音は休む（祭や市の人出は、景の束の nigiwai が鳴らす）
    }
    this.slow = Math.min(this.slow, 0.03);
    this.cost += (performance.now() - t0 - this.cost) * 0.05;
  }

  /** 電話などで止められた音の機械を、画面が見えている間、2 秒ごとに起こし直す。 */
  _wake() {
    const t = performance.now();
    if ((typeof document !== 'undefined' && document.hidden) || t - (this.woke ?? -1e9) < 2000) return;
    this.woke = t;
    this.ctx.resume()?.catch?.(() => {});
  }
  /** 音の置き場所。雪の日は、こもって、少し静か。 */
  _at(at, opt) {
    const snow = this.v.season === 'yuki';
    return place(this.v.ear, at, { to: this.town, ...opt, gain: (opt.gain ?? 1) * (snow ? 0.75 : 1), muffle: (opt.muffle ?? 1) * (snow ? 0.45 : 1) });
  }

  /** 要る波形がそろっているか。まだなら、合間に作るよう頼む。 */
  _has(list) {
    if (this.ready.get(list)) return true;
    const all = wavesIn(list), ok = all.every((w) => baked(this.ctx, w));
    if (ok) this.ready.set(list, true);
    else this.oven.want(all);
    return ok;
  }
  /** 季節が替わったら、もう使わない声・雨・雷の波形を手放す（また要るときは、作り直す）。 */
  _tidy(season) {
    const keep = { ...singers(season, false), ...singers(season, true), ...(season === 'natsu' ? { higurashi: 1, amagaeru: 1 } : null) };
    const old = Object.entries(VOICE).filter(([name]) => !keep[name]).map(([, [, list]]) => list).concat(season === 'natsu' ? [tsuzure] : [AIR.rain, AIR.thunder, aburazemi, ...(season === 'haru' ? [] : [kaeruGassho]), ...(season === 'aki' ? [] : [tsuzure])]);
    for (const list of old) { forget(this.ctx, wavesIn(list)); this.ready.delete(list); }
  }
  /** あと n 個の節を足してよいか。first = 先に鳴らす物（自分の足音・雷・鐘・目の前の仕事・伝説の景の音）。景の間、町の音は、すいているときだけ。 */
  _room(n = 4, first = false) { return tally(this.ctx).live + n <= (first ? this.limit + SPARE : this.tale ? this.limit / 2 : this.limit); }
  _seed() { return Math.floor(this.r() * 1e6); }
  /** 鳴らし続ける音を、名前で 1 つ持つ。make(ctx) が作り、置き場所（遠さと左右）が要る物は far を付ける。 */
  _loop(name, waves, make, where = null) {
    const has = this.loops[name];
    if (has) { if (where) has.s.set(where, undefined, 0.25); return has.h; }
    if (!this._has(waves) || !this._room(5)) return null;
    const h = make(this.ctx), s = where ? spot(this.ctx, this.town, where) : null;
    h.node.connect(s ? s.node : this.town);
    this.loops[name] = { h, s };
    return h;
  }
  _drop(name) {
    const q = this.loops[name];
    if (!q) return;
    delete this.loops[name];
    q.h.stop();
    if (q.s) setTimeout(() => q.s.free(), 1500);
  }

  /**
   * 伝説の景の音。q = { act: 景の名, t: 始まりからの秒（始まる前は負）, stage: [東, 北, 向き], scene: SCENES[act], ear: 舞台の地面から測った、聞く人 }。景が出ていなければ null。
   * 閉じた・別の景へ移った・もう一度見た・終わったら、束ごと止める。途中で「音」を入れたら、そこから鳴る。
   */
  _tale(q) {
    const { ctx } = this, now = ctx.currentTime, live = q && SOUNDS[q.act] && q.t < q.scene.info.dur + 0.3 ? q : null, was = this.tale;
    if (was && (!live || live.act !== was.act || live.t < was.q.t - 0.5)) { was.stage?.stop(live ? 0.2 : 0.4); this.tale = null; }
    if (live && !this.tale) {
      const uses = wavesOf(SOUNDS[live.act].uses), tale = (this.tale = { act: live.act, q: live, stage: null, at: now, gap: 0.03 });
      tale.score = new Score(live.act, live.scene, (at) => aim(tale.q.ear, [...toWorld(tale.q.stage, at[0], at[1]), at[2]]));
      forget(ctx, OWN.filter((w) => !uses.includes(w))); // 前の景の波形を手放す
      this.ready.clear();
      this.oven.want(uses, true);
      this.oven.budget = 9; // 景が始まるまでの間に、景の波形を作り終える
      tale.wind = SOUNDS[live.act].uses.includes('kaze');
      for (const k of Object.keys(this.loops)) if (k.startsWith('koe-') || ['ashi', 'kuruma', 'tako', 'kaeru', 'mushi', 'semi'].includes(k) || (tale.wind && k === 'kaze')) this._drop(k); // 節を、景の音に空ける（風は、景の側で鳴らす）
    }
    const hush = live ? SOUNDS[live.act].hush : 1;
    if (this.oven.idle || !live) this.oven.budget = 3;
    if (hush !== this.hush) { this.hush = hush; this.town.gain.setTargetAtTime(hush, now, live ? 0.4 : 0.9); }
    if (!live) return;
    const { tale } = this;
    tale.q = live;
    tale.gap += (Math.min(1, now - tale.at) - tale.gap) * 0.3; // 描くこまの間（ならした値）。遅い端末ほど、先まで並べる
    tale.at = now;
    if (live.t < 0) return;
    tale.stage ||= new Stage(ctx, this.master, tale.score, { room: (n) => this._room(n, true), has: (list) => this._has(list), kind: (k) => (k ? this.kinds[k] : 1) });
    tale.stage.step(live.t, now, clamp(2 * tale.gap + 0.08, AHEAD, 1.3));
  }

  /** 自分の足音と、耳元の風。 */
  _own(dt, { ear, walk }) {
    const was = this.seen;
    this.seen = { x: ear.x, y: ear.y };
    const far = was ? Math.hypot(ear.x - was.x, ear.y - was.y) : 0, speed = dt > 0 && far < 6 ? far / dt : 0;
    this.speed = (this.speed || 0) + (speed - (this.speed || 0)) * Math.min(1, dt * 6);
    if (!walk || !(dt > 0) || speed < 0.25) { this.stepAt = Math.min(this.stepAt, 0.72); return; } // 歩き出しの 1 歩は、早めに
    this.stepAt += cadence(speed) * dt;
    if (this.stepAt < 1) return;
    this.stepAt %= 1;
    this.side ^= 1;
    if (!this._room(3, true) || !this._has(this._steps(this._ground(ear.x, ear.y), 'zori'))) return;
    const to = { to: this.town, gain: db(-6) * this.kinds.ashi, pan: this.side ? -0.16 : 0.16, cut: 19000, late: 0 };
    playStep(this.ctx, to, this.ctx.currentTime + 0.01, { ground: this._ground(ear.x, ear.y), shoe: 'zori', side: this.side, seed: this._seed(), weight: clamp(0.8 + 0.09 * speed, 0.8, 1.35) });
  }
  _steps(ground, shoe) { return WORK.steps[ground][shoe]; }

  /** 足もとの地面。木の橋の上・雪・濡れた道・土。v.ground(x, y) があれば、その答えが先。 */
  _ground(x, y) {
    const { v } = this, told = v.ground?.(x, y);
    if (told) return told;
    if (this.cells.get(`${Math.floor(x)},${Math.floor(y)}`) === 'hashi') return 'hashi';
    return v.season === 'yuki' ? 'yuki' : (v.storm?.wet || 0) > 0.35 ? 'nure' : 'tsuchi';
  }

  /** まわりの人・馬・乗り物・職人。 */
  _people(v) {
    const { ear, shown, now } = v, { ctx } = this, from = this.now, at = ctx.currentTime + LAG, span = from == null ? 0 : now - from;
    this.now = now;
    this.tick = (this.tick || 0) + 1;
    if (from != null && span === 0) return; // 人の時計が進まないこま（画面のほうが細かく描いている・止めている）
    const near = [], horses = [], works = [], deeds = [], goten = [];
    for (const c of shown) {
      if (c.motion?.hidden) continue;
      const d = Math.hypot(c.x - ear.x, c.y - ear.y, ear.up - 1.5);
      if (c.motion?.butai) { goten.push([d, c]); continue; } // 御殿と登城の人は、場の帳面から（下）
      if (d < 95 && c.motion && hasDeed(c.path)) deeds.push(c);
      if (c.horse) { if (d < 110 && c.motion?.hizume === undefined) horses.push([d, c]); } else if (WORKS[c.path?.idle]) { if (d < 170) works.push([d, c]); } else if (d < 20 && c.motion && (c.motion.stride ?? 1) > 0.25 && c.motion.speed > 0.1) near.push([d, c]);
    }
    near.sort((a, b) => a[0] - b[0]);
    horses.sort((a, b) => a[0] - b[0]);
    this.many = Math.max(0, near.length - 4);
    if (!(span > 0) || span > 0.5) { this.phases.clear(); this.hands.clear(); this.deeds.clear(); this.goten.clear(); return; } // 始まり・時刻が飛んだ
    const keep = new Set();
    for (const [, c] of near.slice(0, 4)) {
      keep.add(c.i);
      const [spec, exact] = v.specOf(c), phase = stepPhase(c.motion, spec, c.i, scaleOf(c.i, exact)), was = this.phases.get(c.i), role = v.roleOf(c), shoe = c.path?.lift ? 'geta' : shoeOf(role, c.i); // 竹馬と赤貝馬は、木と貝が土をたたく
      this.phases.set(c.i, phase);
      if (was == null) continue;
      for (const q of landings(was, phase, FEET)) {
        const ground = this._ground(c.x, c.y);
        if (!this._room(4) || !this._has(this._steps(ground, shoe))) continue;
        const kid = role === 'kodomo', kago = c.post?.crew === 0 && v.rigs?.[c.post.rig]?.kind === 'kago', to = this._at([c.x, c.y, 0], { near: 2.2, gain: db(-6) * this.kinds.ashi });
        playStep(ctx, to, at + (q.u - 1) * span, { ground, shoe, side: q.n, seed: this._seed(), gain: clamp(0.4 + 0.6 * (c.motion.stride ?? 1)), weight: kid ? 0.6 : c.motion.speed > 1.5 ? 1.15 : 1 });
        if (kago && this._room(4) && this._has(WORK.kago)) playKago(ctx, this._at([c.x, c.y, 1], { near: 3, gain: db(-6) * this.kinds.shigoto }), at + (q.u - 1) * span, { side: q.n, seed: this._seed() });
      }
    }
    for (const [d, c] of horses.slice(0, 2)) {
      keep.add(`u${c.i}`);
      if (!c.motion || (c.motion.stride ?? 1) < 0.2) continue;
      const { phase, shifts } = hoofPhase(c.motion, c.i, scaleOf(c.i)), was = this.phases.get(`u${c.i}`), ground = this._ground(c.x, c.y);
      this.phases.set(`u${c.i}`, phase);
      if (was == null || !this._has(WORK.hoof[ground])) continue;
      const push = c.motion.gallop ? 1.12 : 0.7 + 0.25 * (c.motion.trot || 0), hoof = this._at([c.x, c.y, 0], { near: 5, gain: db(-1) * this.kinds.uma });
      for (const q of landings(was, phase, shifts)) {
        if (!this._room(4)) continue;
        const t = at + (q.u - 1) * span;
        playHoof(ctx, hoof, t, { ground, hind: q.n < 2, push, seed: this._seed() });
        const dice1 = this.r();
        if (d < 22 && dice1 < 0.22 && this._room(4) && this._has(WORK.tack)) playTack(ctx, hoof, t + 0.05, { seed: this._seed() });
        else if (d < 18 && dice1 > 0.995 && this._room(4) && this._has(WORK.hanaiki)) playSnort(ctx, hoof, t + 0.1, { seed: this._seed() });
      }
    }
    for (const [d, c] of works) {
      for (const path of c.path.idle === 'forge' ? [c.path, { idle: 'fuigo', phase: c.path.phase }] : [c.path]) {
        for (const q of workHits(path, from, now)) {
          const g = GEAR[q.kind];
          if (d > g.hear || !this._room(4, d < 40) || !this._has(g.waves)) continue;
          g.play(ctx, this._at([c.x, c.y, 0.8], { near: g.near, gain: db(g.gain) * this.kinds.shigoto }), at + q.t - now, { ...q, gain: q.k, seed: this._seed() });
        }
      }
    }
    this.deeds = new Map(deeds.map((c) => {
      const { memo, hits } = deedHits(c, this.deeds.get(c.i), now);
      for (const { ago, kind, at: spot = null, ...opt } of hits) this.strike(kind, spot || [c.x, c.y, 0.8], { soon: LAG - ago, ...opt });
      return [c.i, memo];
    }));
    for (const k of this.phases.keys()) if (!keep.has(k)) this.phases.delete(k);
    // 御殿と登城の人: 帳面の音の欄・場の marks・持ち物の姿から（sound_shiro_toki.js）。足音は、近い 4 人だけ
    goten.sort((a, b) => a[0] - b[0]);
    this.goten = new Map(goten.map(([d, c], n) => {
      const { memo, hits, steps } = gotenHits(c, this.goten.get(c.i), d, n < 4 && d < 20);
      for (const { ago, kind, up, uma, ...opt } of hits) this.strike(kind, [c.x, c.y, up], { soon: LAG - ago, ...(uma && { ground: this._ground(c.x, c.y) }), ...(kind === 'odaiko' && this.hold?.far && { reach: TOWN }), ...opt });
      for (const s of steps) this._ashi(c, s, v.roleOf(c));
      return [c.i, memo];
    }));
    let kite = null;
    for (const c of shown) {
      if (c.motion && !c.motion.hidden && (c.path?.game || c.motion.clap != null || c.motion.pour != null || c.motion.tsuku != null || c.motion.fumi != null || c.motion.post === 'lantern')) this._hands(c, v.roleOf(c));
      if (c.motion?.kite) { const { x, y, z, w } = c.motion.kite, p = place(ear, [x, y, z], { near: 14 }); if (p.d < 90 && (!kite || p.d < kite.p.d)) kite = { p, w }; }
    }
    this.kite = kite;
  }

  /**
   * 決まった所で、1 度だけ鳴らす（しぐさ・戸など。名は STRIKE の表）。at = [東, 北, 高さ]。聞こえない遠さ・数の上限なら、何もしない。
   * soon = いまから何秒あとか（動きの、当たる時刻に合わせる）。
   */
  strike(name, at, { soon = LAG, reach = null, ...opt } = {}) {
    const q = STRIKE[name];
    if (!q || !this.on || this.ctx.state !== 'running' || !this.v) return false;
    const [play, waves, gain, near, hear, kind] = q, to = this._at(at, { near, gain: db(gain) * this.kinds[kind] });
    if (to.d > (reach ?? hear) || !this._room(4, to.d < 40 || reach != null) || !this._has(waves)) return false; // 目の前のしぐさと、町じゅうへ届かせる音（reach）は、先に鳴らす
    play(this.ctx, to, this.ctx.currentTime + soon, { seed: this._seed(), ...opt });
    return true;
  }

  /**
   * 御殿と登城の人の 1 歩（帳面の足が、地に着いた時）。外では、履物と地面の音。橋の板の上では、ときどき板がきしむ。
   * 座敷と縁の中は、足袋のすり足なので鳴らさない（雑巾がけで縁を駈ける足と、踏み鳴らす足だけ、板の間の音）。
   */
  _ashi(c, { ago, side, shod, stamp }, role) {
    const fast = c.motion.speed > 1.2;
    if (!shod && !fast && !stamp) return;
    const ground = shod ? this._ground(c.x, c.y) : 'ita', shoe = shoeOf(role, c.i);
    if (!this._room(4) || !this._has(this._steps(ground, shoe))) return;
    const to = this._at([c.x, c.y, 0], { near: 2.2, gain: db(-6) * this.kinds.ashi }), at = this.ctx.currentTime + Math.max(0, LAG - ago);
    playStep(this.ctx, to, at, { ground, shoe, side, seed: this._seed(), gain: shod ? 0.9 : 0.5, weight: shod ? 1 : 0.8 });
    if (ground === 'hashi' && this.r() < 0.28) this.strike('hashikishimi', [c.x, c.y, 0], { soon: Math.max(0, LAG - ago) + 0.03 });
  }

  /** 人と馬の姿の値（motion）に出る、ほかの音: 夜回りの拍子木（clap = 2 本の間 m）と金棒・水まき（pour = 水が離れてからの秒）・「それからの秒」の表 SINCE の物。 */
  _hands(c, role) {
    const m = c.motion, was = this.hands.get(c.i), now = { clap: m.clap, pour: m.pour, rod: m.post === 'lantern' ? (m.travel / 1.22 + 0.5) % 1 : null };
    // この人の姿に出る値の名を覚えておく。表の名を全部見るのは、初めてのこまと、8 こまに 1 度だけ（城内では、値を出す人が 100 人近く並ぶ。毎こま全部見ると、1 こま 2 ms かかった）。
    // 働いていない間は値の欄そのものが無い人でも、初めての 1 度が、0.3 秒より遅れることは無い
    let keys = was?.keys;
    if (!was || ((this.tick + c.i) & 7) === 0) for (const k of SINCES) if (m[k] !== undefined && !keys?.includes(k)) keys = keys ? [...keys, k] : [k];
    if (!keys && now.clap == null && now.pour == null && now.rod == null) { if (!was) this.hands.set(c.i, IDLE); return; } // 音の値を出さない人（帳場の役人・見ている人）
    now.keys = keys || NOKEYS;
    for (const k of now.keys) if (m[k] != null) now[k] = m[k];
    this.hands.set(c.i, now);
    if (!was) return;
    if (now.clap < 0.02 && was.clap >= 0.02) this.strike('hyoshigi', [c.x, c.y, 1.1], { times: 1 });
    if (now.pour > 0 && !(was.pour > 0)) this.strike('hishaku', [c.x, c.y, 0.3], { from: 0.35 });
    if (now.rod != null && was.rod != null && now.rod < was.rod - 0.5 && (m.stride ?? 0) > 0.4) this.strike('kanabo', [c.x, c.y, 0.2]);
    for (const k of now.keys) {
      if (now[k] == null || now[k] >= 0.3 || now[k] >= was[k]) continue;
      const [what, up, more] = SINCE[k], name = typeof what === 'function' ? what(c, role) : what;
      if (name) this.strike(name, [c.x, c.y, up], { soon: Math.max(0, LAG - now[k]), ...more?.(c, this) });
    }
  }

  /** 稲光に、遠さの分だけ遅れて、雷鳴を付ける。 */
  _storm({ ear, since, storm }) {
    const was = this.since;
    this.since = storm && storm.cloud > 0 ? since : null;
    if (was == null || this.since == null || since <= was || since - was > 1) return;
    const round = Math.floor(since / STORM.cycle), s = since - round * STORM.cycle, s0 = was - round * STORM.cycle;
    for (const b of boltsOf(round)) {
      if (b.at <= s0 || b.at > s || !this._room(4, true) || !this._has(AIR.thunder)) continue;
      const a = ((b.az - ear.heading) * Math.PI) / 180;
      playThunder(this.ctx, { to: this.town, gain: 1.15 * this.kinds.ame, pan: 0.55 * Math.sin(a), cut: 19000, late: 0 }, this.ctx.currentTime - (s - b.at), { dist: boltDistance(b), seed: Math.floor(b.seed * 100) });
    }
  }

  // ---- 順番に回る、急がない物

  _wind(v) {
    if (this.tale?.wind) return;
    const { season } = v, storm = v.storm || none, level = v.windT == null ? 0 : clamp(windAt(v.windT, v.ear.x, v.ear.y, season) + 0.22 * storm.rain), k = 0.5 * this.kinds.kaze;
    const h = this._loop('kaze', AIR.wind, (ctx) => makeWind(ctx, { level, leaf: LEAF[season] ?? 0.5, seed: this._seed() }));
    h?.set({ level: level * k ** 0.55, leaf: LEAF[season] ?? 0.5, ear: k * earWind(v.walk ? this.speed : 0, level) });
  }

  _rain(v) {
    const { rain, wet } = v.storm || none, k = 0.24 * this.kinds.ame;
    if (rain < 0.01 && wet < 0.03) return this._drop('ame');
    // 雷を埋もれさせないように、本降りでも、少しおさえる
    return this._loop('ame', AIR.rain, (ctx) => makeRain(ctx, { rain, seed: this._seed() }))?.set({ rain: rain * k ** 0.6, roof: v.roof ?? 0.6, drip: wet * (1 - rain) * Math.min(1, 3 * k) });
  }

  /** 人の声。女・男・年寄り・子どもの声は、話している人のいる向きから。人の多い所では、その下に、大勢のざわめきを敷く。 */
  _crowd(v) {
    const { ear } = v, up = fade(Math.max(0, ear.up - 1.5), 14), quiet = up * this.kinds.hito * (v.night ? 0.35 : 1) * (v.season === 'yuki' ? 0.6 : 1), now = v.shown ? voicesOf(v.shown, v.roleOf, v.bodyOf) : {};
    for (const [name, loud] of Object.entries(LOUD)) {
      const q = now[name], was = (this.voices[name] ||= { level: 0, x: ear.x, y: ear.y }), key = `koe-${name}`;
      was.level += ((q?.level ?? q ?? 0) * quiet - was.level) * 0.3;
      if (q?.level) { was.x = q.x; was.y = q.y; } // いなくなった人の声は、いた所で消える
      if (was.level < 0.03) { this._drop(key); continue; }
      const p = name === 'nigiwai' ? null : place(ear, [was.x, was.y, 0.3]), now1 = { level: loud * was.level, ...(p && { far: p.d, pan: p.pan }) }; // 遠さで小さくなる分は level に入っている。far は、こもり方だけ
      this._loop(key, KOE[name], (ctx) => makeKoe(ctx, name, { ...now1, seed: this._seed() }))?.set(now1);
    }
    // 近い 4 人より後ろの、大勢の足音は、まとめた 1 つの音で
    const steps = 0.5 * this.kinds.ashi * up * Math.min(1, this.many / 14);
    if (steps < 0.015 || v.season === 'yuki') this._drop('ashi');
    else this._loop('ashi', CROWD.ashi, (ctx) => layers(ctx, [{ w: ashiOku, gain: (p) => p.level }], { level: steps }))?.set({ level: steps });
  }

  /** 読み込んだタイルから、水面（6 m の升目）と、木の橋（1 m の升目）を拾う。近いタイルから、1 度に 0.4 ms ほどずつ。 */
  _look(world) {
    if (!world?.tiles) return;
    this.tiles ||= new Map();
    for (const name of this.tiles.keys()) if (!world.tiles.has(name)) this.tiles.delete(name);
    if (this.look && !world.tiles.has(this.look.name)) this.look = null;
    if (!this.look) {
      const { x, y } = this.v.ear, far = ([, { row }]) => (row?.bounds ? Math.hypot((row.bounds[0] + row.bounds[2]) / 2 - x, (row.bounds[1] + row.bounds[3]) / 2 - y) : 0);
      const next = [...world.tiles].filter(([name]) => !this.tiles.has(name)).sort((a, b) => far(a) - far(b))[0];
      if (!next) return;
      this.look = { name: next[0], meshes: next[1].model.meshes.filter((m) => m.userData.layer === 'water' || m.userData.layer === 'castle'), water: new Map(), deck: [] };
    }
    const q = this.look, until = performance.now() + 0.4;
    do { const m = q.meshes.pop(); if (m) this._scan(m, q); } while (q.meshes.length && performance.now() < until);
    if (q.meshes.length) return;
    this.tiles.set(q.name, { water: [...q.water.values()], deck: q.deck });
    this.cells = new Map([...this.tiles.values()].flatMap((t) => t.deck.map((k) => [k, 'hashi'])));
    this.look = null;
  }
  _scan(m, { water, deck }) {
    const wet = m.userData.layer === 'water', oid = m.geometry.getAttribute('tbOid'), pos = m.geometry.attributes.position, e = m.matrixWorld.elements;
    if (!oid) return;
    const bridge = (i) => this.spots.bridge.has(Math.round(oid.getX(i)));
    if (!wet) { let any = false; for (let i = 0; i < oid.count && !any; i += 12) any = bridge(i); if (!any) return; } // 橋の入っていない形は、とばす
    const idx = m.geometry.index?.array, n = idx ? idx.length : pos.count, at = (i) => [pos.getX(i) + e[12], -(pos.getZ(i) + e[14])], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (let i = 0; i + 2 < n; i += 3) {
      const [a, b, c] = idx ? [idx[i], idx[i + 1], idx[i + 2]] : [i, i + 1, i + 2];
      if (!wet && !bridge(a)) continue;
      const A = at(a), B = at(b), C = at(c), cut = Math.min(24, Math.ceil(Math.max(far(A, B), far(B, C), far(C, A)) / (wet ? 5 : 0.8))), numa = wet && this.spots.numa.has(Math.round(oid.getX(a)));
      for (let p = 0; p <= cut; p++) for (let q = 0; q <= cut - p; q++) { // 大きな三角形は、細かく割って置く
        const u = p / (cut || 1), v = q / (cut || 1), w = 1 - u - v, x = u * A[0] + v * B[0] + w * C[0], y = u * A[1] + v * B[1] + w * C[1];
        if (wet) water.set(`${Math.round(x / 6)},${Math.round(y / 6)}`, [x, y, numa]);
        else deck.push(`${Math.floor(x)},${Math.floor(y)}`);
      }
    }
  }
  /** 聞く人から見た、いちばん近い水（reach m まで）。 */
  _nearWater(ear, reach = 60) {
    let best = null;
    for (const { water } of this.tiles?.values() || []) for (const q of water) { const d = Math.hypot(q[0] - ear.x, q[1] - ear.y); if (d < reach && (!best || d < best.d)) best = { d, x: q[0], y: q[1], numa: q[2] }; }
    return best;
  }

  _water(v) {
    this._look(v.world);
    const w = (this.water = v.water ? v.water(v.ear) : this._nearWater(v.ear)), k = this.kinds.mizu;
    if (!w || w.d > 48 || v.season === 'yuki' && !w.numa) return this._drop('mizu');
    const p = place(v.ear, [w.x, w.y, 0], { near: 3.2 }), wind = v.windT == null ? 0.2 : windAt(v.windT, v.ear.x, v.ear.y, v.season), under = !w.numa && w.d < 9 && this._bridgeNear(w.x, w.y) ? 1 : 0;
    const want = { level: 0.42 * k * smooth(48, 20, p.d), numa: w.numa ? 1 : 0, under, seki: w.seki ? 1 : 0, wind };
    return this._loop('mizu', AIR.water, (ctx) => layers(ctx, [
      { w: AIR.water[0], gain: (q) => q.level * (1 - q.numa) * (1 - 0.7 * q.under) * (1 - q.seki) }, { w: AIR.water[1], gain: (q) => 1.3 * q.level * q.seki },
      { w: AIR.water[2], gain: (q) => 0.9 * q.level * q.under }, { w: AIR.water[3], gain: (q) => q.level * q.numa * (0.55 + 1.7 * q.wind), rate: (q) => 0.9 + 0.35 * q.wind },
    ], want), { far: p.d, pan: p.pan, near: 3.2 })?.set(want);
  }
  _bridgeNear(x, y) {
    for (let i = -6; i <= 6; i += 2) for (let j = -6; j <= 6; j += 2) if (this.cells.has(`${Math.floor(x) + i},${Math.floor(y) + j}`)) return true;
    return false;
  }

  /** 田の蛙・草むらの虫・油蝉（途切れずに鳴く、まとめた音）と、近くの大八車。 */
  _choir(v) {
    if (this.tale) return;
    const wet = this.water ? smooth(60, 8, this.water.d) : 0, now = choirs(v.season, v.night, v.calm ? null : v.storm, wet), up = fade(Math.max(0, v.ear.up - 1.5), 20) * this.kinds.ikimono;
    for (const [name, w, k] of [['kaeru', kaeruGassho, 0.3], ['mushi', tsuzure, 0.1], ['semi', aburazemi, 0.2]]) {
      const level = now[name] * k * up;
      if (level < 0.008) this._drop(name);
      else this._loop(name, w, (ctx) => layers(ctx, [{ w, gain: (p) => p.level }], { level }, { open: 2.5, soft: 0.8 }))?.set({ level });
    }
    const kite = v.shown && !v.night ? this.kite : null;
    if (!kite) this._drop('tako');
    else this._loop('tako', WORK.kite, (ctx) => makeKite(ctx, { level: kite.w, seed: this._seed() }), { far: kite.p.d, pan: kite.p.pan, near: 14, gain: db(-9) * this.kinds.hito })?.set({ level: 0.35 + 0.6 * kite.w });
    let cart = null;
    for (const s of v.rigs || []) if (s?.near && s.kind === 'daihachi' && s.speed > 0.08) { const d = Math.hypot(s.x - v.ear.x, s.y - v.ear.y); if (d < 42 && (!cart || d < cart.d)) cart = { d, s }; }
    if (!cart) return this._drop('kuruma');
    const p = place(v.ear, [cart.s.x, cart.s.y, 0.6]), state = { speed: cart.s.speed, load: cart.s.load === 'none' ? 0.25 : 0.85 };
    return this._loop('kuruma', WORK.kuruma, (ctx) => makeCart(ctx, { ...state, seed: this._seed() }), { far: p.d, pan: p.pan, near: 3.5, gain: db(-11) * this.kinds.shigoto })?.set(state);
  }

  /** 1 羽・1 匹ずつ。間を置いて鳴き、何度か鳴いたら、場所を変える。 */
  _sing(v) {
    const { ear } = v, table = singers(v.season, v.night, v.calm ? null : v.storm), t = this.ctx.currentTime;
    for (const name of this.birds.keys()) if (!table[name]) this.birds.delete(name);
    const patrol = v.rigs?.some((s) => s?.kind === 'yomawari'); // 画面に夜回りの組がいれば、拍子木は、その組の手もとで鳴る
    for (const [name, q] of Object.entries(table)) {
      if (patrol && name === 'hyoshigi') continue;
      let b = this.birds.get(name);
      if (!b) { this.birds.set(name, (b = { next: t + pick(this.r, 0.15, 1) * q.wait[0], left: 0, at: null })); this._has(VOICE[name][1]); }
      if (t < b.next) continue;
      b.next = t + pick(this.r, ...q.wait);
      if (b.left <= 0 || Math.hypot(b.at[0] - ear.x, b.at[1] - ear.y) > q.far[1] * 1.6) {
        b.at = this._perch(ear, q);
        b.left = Math.round(pick(this.r, ...q.stay));
        b.kind = this.r() < 0.6 ? 'futo' : 'hoso';
      }
      if (!b.at || !this._room(5) || !this._has(VOICE[name][1])) { b.left = 0; continue; }
      b.left--;
      const to = this._at(b.at, { near: q.near, gain: db(q.gain + EVEN[name]) * this.kinds.ikimono }), song = name === 'karasu' ? { kind: b.kind } : name === 'uguisu' && this.r() < 0.16 ? { kind: 'tani' } : {};
      VOICE[name][0](this.ctx, to, t + 0.03, { seed: this._seed(), later: (at, go) => this.queue.push([at, go]), ...song });
      return; // 1 度に 1 つ
    }
  }
  /** 鳴く所を決める。水辺の物は、近くの水のそば。 */
  _perch(ear, { far, up, water }) {
    if (water) {
      const all = [...(this.tiles?.values() || [])].flatMap((q) => q.water).filter((q) => { const d = Math.hypot(q[0] - ear.x, q[1] - ear.y); return d > far[0] && d < far[1]; });
      if (!all.length) return null;
      const q = all[Math.floor(this.r() * all.length)];
      return [q[0], q[1], up];
    }
    const a = this.r() * Math.PI * 2, d = pick(this.r, ...far);
    return [ear.x + d * Math.sin(a), ear.y + d * Math.cos(a), up];
  }

  // ---- 場所の音（城内・寺社・御厩・水門）と、遠くまで届く音（時の太鼓・鉄炮）

  /** 名 name の間が明けたか。明けたら、次の間（lo〜hi 秒）を取り直す。はじめての時は、間の途中から始める。 */
  _due(name, t, lo, hi) {
    const at = this.due[name];
    if (at == null) { this.due[name] = t + pick(this.r, 0.15, 1) * lo; return false; }
    if (t < at) return false;
    this.due[name] = t + pick(this.r, lo, hi);
    return true;
  }
  /** いちばん近い所 [東, 北]（reach m まで。無ければ null）→ { d, at }。 */
  _nearest(list, ear, reach) {
    let best = null;
    for (const at of list) { const d = Math.hypot(at[0] - ear.x, at[1] - ear.y); if (d < reach && (!best || d < best.d)) best = { d, at }; }
    return best;
  }
  /** 音の並び rows = [[音の名, 何秒あとか, 大きさ], …] を、at（[東, 北, 高さ]）で鳴らす。先の音は、時刻が来てから節を作る。 */
  _row(rows, at, opt = {}) {
    const t0 = this.ctx.currentTime;
    for (const [name, after, gain] of rows) {
      if (after < 0.1) this.strike(name, at, { soon: LAG + after, gain, ...opt });
      else this.queue.push([t0 + after, () => this.strike(name, at, { soon: Math.max(0, t0 + after - this.ctx.currentTime), gain, ...opt })]);
    }
  }
  /**
   * 近くにいるとき、間をおいて鳴る音。竹やぶの葉と、幹の当たる音・松風・馬房の馬・寺社に参る人と、朝夕のお勤め・水門と舟着き。
   * 間と遠さは sound_sync.js の BASHO。雪の日は、葉が雪を負って静か。雨の間と夜は、参る人がいない。
   */
  _basho(v) {
    const { ear, season, night } = v, { spots } = this, t = this.ctx.currentTime, storm = v.storm || none, snow = season === 'yuki';
    const wind = v.windT == null ? 0.12 : clamp(windAt(v.windT, ear.x, ear.y, season) + 0.22 * storm.rain), up = fade(Math.max(0, ear.up - 1.5), 16), hush = this.tale || v.calm; // 伝説の景の間は、休む
    // 竹やぶ: 葉は鳴り続け、幹は、風のある時だけ、ときどき当たる
    const take = hush ? null : this._nearest(spots.take, ear, BASHO.take.reach);
    if (!take) this._drop('take');
    else {
      const p = place(ear, [take.at[0], take.at[1], 4], { near: 9 }), level = wind * (snow ? 0.55 : 1), far = Math.max(0, p.d - 8); // やぶの広がり（8 m）の内は、まん中にいるのと同じ
      this._loop('take', SHIRO.takeha, (ctx) => makeTakeyabu(ctx, { level, seed: this._seed() }), { far, pan: p.pan * Math.min(1, p.d / 12), near: 9, gain: 0.2 * this.kinds.kaze * up })?.set({ level }); // 冬の西風の中でも、まわりの音（−22 LUFS のあたり）を超えない大きさ
      if (level > 0.2 && this._due('take', t, ...BASHO.take.wait.map((s) => s / (0.4 + 1.6 * level)))) {
        const a = this.r() * Math.PI * 2, far1 = pick(this.r, 0, 7);
        this.strike(this.r() < 0.74 ? 'takekon' : 'takekii', [take.at[0] + far1 * Math.sin(a), take.at[1] + far1 * Math.cos(a), pick(this.r, 2, 5)], { gain: pick(this.r, 0.5, 1) * clamp(0.4 + level) });
      }
    }
    // 松風
    const matsu = hush ? null : this._nearest(spots.matsu, ear, BASHO.matsu.reach);
    if (!matsu || wind < 0.08) this._drop('matsu');
    else {
      const p = place(ear, [matsu.at[0], matsu.at[1], 6], { near: 7 });
      this._loop('matsu', SHIRO.matsukaze, (ctx) => makeMatsukaze(ctx, { level: wind, seed: this._seed() }), { far: p.d, pan: p.pan, near: 7, gain: 0.25 * this.kinds.kaze * up })?.set({ level: wind });
    }
    if (hush) return;
    // 馬房の馬
    const umaya = this._nearest(spots.umaya, ear, BASHO.umaya.reach);
    if (umaya && this._due('umaya', t, ...BASHO.umaya.wait[night ? 'night' : 'day'])) this._row(umayaOf(night, this.r(), this.r()), [umaya.at[0] + pick(this.r, -5, 5), umaya.at[1] + pick(this.r, -5, 5), 0.6]);
    // 参る人（昼。雨と雪の日は、まばら）。堂の前では、賽銭と鰐口。社では、賽銭と鈴と、柏手 2 つ
    const quiet = night || storm.rain > 0.15, sparse = snow || storm.wet > 0.3 ? 2.5 : 1;
    for (const [key, list] of [['yashiro', spots.yashiro], ['tera', spots.tera.concat(spots.hondo)]]) {
      const q = quiet ? null : this._nearest(list, ear, BASHO[key].reach);
      // 拝む人が、そこに出ているとき（八幡宮の侍・町の初詣の人）は、その人の動きから鳴る。場所の音は重ねない
      const busy = q && v.shown?.some((c) => (c.motion?.butai || c.path?.game?.kind === 'omairi') && Math.abs(c.x - q.at[0]) < 30 && Math.abs(c.y - q.at[1]) < 30);
      if (q && !busy && this._due(key, t, ...BASHO[key].wait.map((s) => s * sparse))) this._row(sanpaiOf(key === 'tera'), [q.at[0], q.at[1], 1.2]);
    }
    // 朝と夕方のお勤め（昼夜を切り替えてから 5 分の間に、近くの本堂で 1 度）
    const hondo = this.rite != null && t - this.rite < 300 && !this.rited ? this._nearest(spots.hondo, ear, BASHO.tera.reach) : null;
    if (hondo && t - this.rite > 20) { this.rited = true; this._row(okyoOf(pick(this.r, 38, 55), this.r()), [hondo.at[0], hondo.at[1], 1]); }
    // 水門と舟着き: 岸の波・舫い縄・舟どうし
    const fune = this._nearest(spots.fune, ear, BASHO.fune.reach);
    if (fune) {
      const at = () => [fune.at[0] + pick(this.r, -4, 4), fune.at[1] + pick(this.r, -4, 4), 0], calm = 1.5 - wind;
      if (this._due('nami', t, ...BASHO.fune.nami.map((s) => s * calm))) this.strike('kishinami', at(), { gain: pick(this.r, 0.5, 1) * (0.6 + 0.8 * wind) });
      if (this._due('moyai', t, ...BASHO.fune.moyai.map((s) => s * calm))) this.strike('moyai', at(), { gain: pick(this.r, 0.6, 1) });
      if (this._due('atari', t, ...BASHO.fune.atari.map((s) => s * calm))) this.strike('funeatari', at(), { gain: pick(this.r, 0.5, 1) });
    }
  }

  /**
   * 画面に出ていない遠さの、時の太鼓と鉄炮。人の並び（shown）には、聞く人から 95 m ほどの人しかいないので、太鼓を打つ者と鉄炮を放つ足軽は、同じ動きの式（gameAt）を、ここで引く。
   * v.crowd = 人の部品（people.js。paths・data・inSeason）。近くにいて、姿の値から鳴らした人は、ここでは鳴らさない。
   */
  _far(v) {
    const crowd = v.crowd, { ear } = v;
    if (!crowd?.paths || this.tale || v.calm) { this.far = null; return; }
    if (this.far?.data !== crowd.data) {
      const who = [];
      for (const [i, path] of crowd.paths) if (path.game?.kind === 'gt_taiko' || (path.game?.kind === 'teppo' && path.yaku === 'ite')) who.push({ i, path, taiko: path.game.kind === 'gt_taiko', was: null });
      this.far = { data: crowd.data, who, at: null };
    }
    const from = this.far.at, now = v.now, jump = from == null || !(now > from) || now - from > 1.5;
    this.far.at = now;
    for (const q of this.far.who) {
      const here = !(v.night && !crowd.data.people[q.i][4]) && crowd.inSeason(q.path), near = this.goten.has(q.i) || this.hands.has(q.i);
      if (!here || (!q.taiko && (v.storm?.cloud || 0) > 0.25)) { q.was = null; if (q.taiko) this.far.taiko = false; continue; } // 夕立の間、鉄炮の組は軒へ入る
      const m = gameAt(q.path, now);
      if (q.taiko) {
        const { memo, hits } = gotenHits({ path: q.path, motion: m }, jump ? null : q.was, Infinity, false);
        q.was = memo;
        this.far.taiko = true;
        for (const { ago, kind, up, ...opt } of hits) {
          if (kind !== 'odaiko') continue;
          const { UTSU } = m.butai.C.marks, n = UTSU.findIndex((u) => Math.abs(m.butai.u - ago - u) < 1e-6);
          if (this.hold && n === 0) this.hold.far = true; // 鐘の前の巡り: 捨て太鼓の 1 つめから、町へ届かせる
          if (!near) this.strike(kind, [m.x, m.y, up], { soon: LAG - ago, ...(this.hold?.far && { reach: TOWN }), ...opt });
          if (this.hold?.far && n === UTSU.length - 1) { this.bell(this.hold.n, { after: 4.5 }); this.hold = null; } // 打ち終わって、余韻のあとに、鐘
        }
      } else {
        const was = q.was, dan = m.dan ?? null;
        q.was = dan;
        if (!jump && !near && dan != null && (was == null || dan < was)) this.strike('teppo', [m.x, m.y, 1.4], { soon: LAG - dan, gain: pick(this.r, 0.45, 1) }); // 遠くの 1 発ごとに、風で、届き方が変わる
      }
    }
  }

  /** 時の鐘を打つ（捨て鐘 3 つ → 時の数 n）。after = 何秒あとから打つか。 */
  bell(n = 6, { after = 1.5, ...opt } = {}) {
    if (!this.on) return;
    this._has(WORK.bell);
    this.bells = strokes(n, opt).map((q) => ({ ...q, at: this.ctx.currentTime + after + q.at }));
  }
  /** 並べた鐘を、時が来たら打つ。昼夜を切り替えたときは、暮れ六つか明け六つ。ほかは、bellEvery 秒ごとに。 */
  _bell(v) {
    const t = this.ctx.currentTime;
    if (this.night != null && this.night !== v.night && !v.calm) { this.bell(6); this.bellAt = t + this.bellEvery; this.hold = null; this.rite = t; this.rited = false; } // 明け六つ・暮れ六つ。寺の堂は、このあと、お勤め
    this.night = v.night;
    this.bellAt ??= t + 40;
    if (this.hold && (v.calm || !this.far?.taiko || t > this.hold.until)) { if (!v.calm) this.bell(this.hold.n); this.hold = null; } // 太鼓を打つ者がいなくなった・待ちすぎた
    if (this.bellEvery && t > this.bellAt && !v.calm) {
      this.bellAt = t + this.bellEvery;
      const n = v.toki ?? (v.night ? 5 : 8);
      // 太鼓櫓に打つ者がいる間は、時の太鼓が先、鐘があと: 次に太鼓を打ち終わるまで、鐘を待たせる（_far が、打ち終わりに鐘を呼ぶ）
      if (this.far?.taiko) this.hold = { n, far: false, until: t + 200 };
      else this.bell(n);
    }
    while (this.bells.length && this.bells[0].at < t + 0.4) {
      const q = this.bells.shift(), from = this.spots.kane || [v.ear.x + 300, v.ear.y, 5];
      if (this._has(WORK.bell) && this._room(4, true)) playBell(this.ctx, this._at(from, { near: 90, gain: 1.15 * q.gain * this.kinds.kane, muffle: 2.2 }), q.at, { seed: this._seed() });
    }
  }

  /** いまの様子（試験と確かめ用）。 */
  stats() { return { on: this.on, state: this.ctx?.state, nodes: this.ctx ? { ...tally(this.ctx), rang: { ...tally(this.ctx).rang } } : null, loops: Object.keys(this.loops), tale: this.tale && { act: this.tale.act, t: this.tale.q.t, beds: this.tale.stage ? [...this.tale.stage.beds.keys()] : [], going: this.tale.stage?.going.length ?? 0, lost: this.tale.stage?.lost ?? [] }, birds: [...this.birds.keys()], waiting: this.oven ? this.oven.queue.length + (this.oven.job ? 1 : 0) : 0, cost: this.cost }; }
}

/** 順番に回る、急がない物。 */
const JOBS = [Sound.prototype._wind, Sound.prototype._rain, Sound.prototype._crowd, Sound.prototype._water, Sound.prototype._choir, Sound.prototype._sing, Sound.prototype._bell, Sound.prototype._basho, Sound.prototype._far];

/**
 * 閲覧画面の部品から、update に渡す物を作る。main.js の変数を、そのまま渡せばよい。
 * people は、gather の返り値を shown（出している人の並び）と states（乗り物）に控えておく（docs/sound.md）。air = 風・雨・雷を動かしているか。
 * crowd = 人の部品そのもの（遠くの時の太鼓と鉄炮を、動きの式から引く）。calm = 伝説の演出の間（夕立と時の鐘を出さない）。quiet = 演出の無い見せ方（何も鳴らさない）。legend = いま出ている伝説の景 { act, t, stage, scene }（無ければ null）。toki = 時の鐘の数（無ければ、昼 8・夜 5）。
 */
export function viewOf({ controls, weather, people, sky, season, world = null, air = true, calm = false, quiet = false, toki = null, ground = null, legend = null }) {
  const walk = controls.mode === 'walk', o = controls.cine || controls.orbit, rad = Math.PI / 180, k = 0.45; // 眺めるときは、見ている点とカメラの間（注視点の側から 45%）で聞く
  const ear = walk
    ? { x: controls.walk.x, y: controls.walk.y, up: 1.5, heading: controls.walk.heading }
    : { x: o.x + k * o.dist * Math.cos(o.el * rad) * Math.sin(o.az * rad), y: o.y + k * o.dist * Math.cos(o.el * rad) * Math.cos(o.az * rad), up: 1.5 + k * o.dist * Math.max(0, Math.sin(o.el * rad)), heading: (o.az + 180) % 360 };
  const data = people?.data, live = people && people.group.visible && data;
  // 伝説の景では、舞台の地面から高さを測る（鐘楼の上・梯子の上を見る台本では、耳も、そこへ上がる）
  const z0 = legend && !walk && o.z != null ? world?.groundZ?.(legend.stage[0], legend.stage[1]) ?? null : null;
  if (legend) legend = { ...legend, ear: z0 == null ? ear : between({ ...o, z: o.z - z0 }, k) };
  return {
    ear, walk, legend, season, night: !!sky?.night, storm: air ? weather?.storm : null, since: weather?.since, windT: air && weather && !weather.paused ? weather.clock : null, calm, quiet, toki, ground, world,
    now: people?.seconds ?? 0, shown: live ? people.shown : null, rigs: live ? people.states : null, roles: data?.roles || [], crowd: live ? people : null,
    roleOf: (c) => data.roles[c.r].key,
    bodyOf: (c) => data.bodies?.[data.people[c.i][5]]?.key,
    specOf: (c) => { const act = c.act ?? c.path?.idle ?? c.path?.gear; return [people.specOf(data.roles[c.r].key, data.bodies?.[data.people[c.i][5]]?.key, act)[1], c.path?.idle === 'saw' || c.path?.gear === 'takeuma' || c.path?.gear === 'kaiuma']; },
  };
}
