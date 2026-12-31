// 狂言「佐渡狐」の、判定の所（昼の 1 曲め）。奏者 = 石川直幹・佐渡の百姓 = 権之進・越後の百姓 = 友人の藩士。
//
// 佐渡に狐がいるか、いないか。賭けた脇差 2 本を正先に置き、三人が正面を向いて横に並ぶ。越後が佐渡へ問うたびに、佐渡から袖の下をもらった奏者が、
// 越後の背中ごしに、手まねで教える。佐渡は盗み見て、袖で半分だけまねる。越後が振り返ると、奏者は、よそを向いてとぼける。
// 稽古するのは、ここだけ（「それならば狐は、どのようなものじゃ」から「あるに極まった」まで）。前後の礼と支度は people_yukari_ma.js。
//
// 並び・手まね・「教える → 振り返る → とぼける」の間は、監修の狂言師が示した公演の記録を見て合わせた（docs/research/yukari.md の 5 節）。
// 舞台の座標は people_yukari_kata.js と同じ（左 = 見る人から右が +x、庭の側が +z）。
import { clamp } from './people_yukari_hone.js';
import { EASE, gripAlong, mirror } from './people_yukari_kata.js';
import { kataru } from './people_yukari_koe.js';

const TAU = Math.PI * 2;
/** 三人の並び（見る人から、左が佐渡・まん中が越後・右のワキ座が奏者）。 */
export const SADO = [-1.2, 0.96],
  ECHIGO = [-0.05, 0.98],
  SOSHA = [1.13, 0.95],
  /** 正先に置く、賭けた脇差（越後の・佐渡の。柄は、置く人の右）と、置く人の座る所。 */
  KAKE = [1.67, 1.56].map((z) => ({ on: 'yuka', p: [0.265, 0.02, z], y: [-1, 0, 0.02], z: [0, 1, 0] })),
  SAKI = [0.36, 1.04];

/** 閉じた扇を、右の腿の上に立てて持つ（座った体）。 */
export const TATE_ZA = { free: true, p: [-0.19, 0.355, 0.225], ...gripAlong([0.04, 1, 0.12], [0.86, -0.02, 0.4]), pole: [-1, 0.05, -0.3] };
/** 下に居る体: 閉じた扇を右の手に持って腿に置き、左の手は腿の上。 */
export const HIZA_OGI = { free: true, p: [-0.17, 0.345, 0.2], ...gripAlong([0.42, 0.06, 0.9], [0.25, -0.95, -0.05]), pole: [-1, 0.05, -0.3] };
/** 構えて、右の手に閉じた扇を持つ。 */
export const KAMAE_OGI = { p: [-0.225, 0.87, 0.185], ...gripAlong([0.2, -0.52, 0.83], [0.8, -0.15, -0.4]), pole: [-1, -0.05, -0.12] };
/**
 * 奏者の手まね（右の手には、閉じた扇を握ったまま。胸の座標）。R が右・L が左。
 * hana 顔はとがる: 扇を額のわきに立て、左のこぶしを口の前へ ／ mimi 耳は立つ: 両のこぶしを、こめかみから上へ ／
 * me 目は縦に切れる: 両の目じりをつまんで、つり上げる ／ kuchi 口は耳まで: 口のまん中から、両の耳へ引く
 */
const OSHIE = {
  hana: (k) => ({ R: { p: [-0.145, 1.45 + 0.03 * k, 0.085], ...gripAlong([-0.08, 1, 0.06], [0.75, 0.05, -0.6]), pole: [-1, -0.35, 0] }, L: { p: [0.015, 1.39, 0.205 + 0.05 * k], f: [-0.75, 0.1, -0.35], n: [-0.35, -0.2, -0.9], pole: [0.8, -0.8, 0.1] } }),
  mimi: (k) => ({ R: { p: [-0.135, 1.47 + 0.13 * k, 0.04], ...gripAlong([-0.06, 1, 0.04], [0.8, 0.05, -0.5]), pole: [-1, -0.3, 0.05] }, L: { p: [0.135, 1.47 + 0.13 * k, 0.04], f: [-0.2, 0.9, -0.1], n: [-0.8, 0, -0.5], pole: [1, -0.3, 0.05] } }),
  me: (k) => ({ R: { p: [-0.098 - 0.03 * k, 1.462 + 0.055 * k, 0.098 - 0.045 * k], ...gripAlong([-0.12, 1, 0.12], [0.55, 0, -0.8]), pole: [-1, -0.4, 0.05] }, L: { p: [0.098 + 0.03 * k, 1.462 + 0.055 * k, 0.098 - 0.045 * k], f: [-0.25, 0.75, -0.5], n: [-0.55, 0, -0.8], hold: 'tsumami', pole: [1, -0.4, 0.05] } }),
  kuchi: (k) => ({ R: { p: [-0.03 - 0.1 * k, 1.395 + 0.055 * k, 0.168 - 0.105 * k], ...gripAlong([-0.1, 1, 0.1], [0.4 + 0.4 * k, 0, -0.8]), pole: [-1, -0.55, 0.05] }, L: { p: [0.03 + 0.1 * k, 1.395 + 0.055 * k, 0.168 - 0.105 * k], f: [-0.45, 0.7, -0.35], n: [-0.4 - 0.4 * k, 0, -0.8], hold: 'tsumami', pole: [1, -0.55, 0.05] } }),
};
/** 尾の手まね: 両の腕を、尾のように、左右へ大きく振る。w = -1（右へ）〜1（左へ）。 */
const O = (w) => {
  const u = 0.5 + 0.5 * w;
  return {
    R: { p: [-0.5 + 0.68 * u, 1.27 + 0.05 * Math.cos(w * 1.5), 0.27 + 0.1 * (1 - w * w)], ...gripAlong([-0.8 + 1.72 * u, 0.32, 0.42 - 0.35 * u], [0.35 + 0.3 * u, -0.7, -0.4]), pole: [-0.8, -0.35, 0.1] },
    L: { p: [-0.05 + 0.5 * u, 1.0 - 0.12 * u, 0.4 - 0.3 * u], f: [-0.75 + 1.5 * u, -0.12, 0.6 - 0.45 * u], n: [0.1, 0.95 - 0.4 * u, -0.1 - 0.6 * u], hold: 'hira', pole: [0.9, -0.7, -0.1] },
  };
};
/** 佐渡のまね（袖ごと。右手で書く）: 両袖を頭のわきへ立てる・横へ広げる・顔をおおう・頬へ引く・尾の大袖。 */
const MANE = {
  mimi: { p: [-0.185, 1.55, 0.1], f: [0.05, 1, 0.05], n: [0.85, 0, -0.4], pole: [-0.8, -0.35, 0.55], sode: 1 },
  hirogeru: { p: [-0.5, 1.37, 0.12], f: [-0.45, 0.85, 0.1], n: [0.5, 0.2, 0.7], pole: [-0.8, -0.5, 0.1], sode: 1 },
  me: (k) => ({ p: [-0.1 - 0.035 * k, 1.47 + 0.06 * k, 0.115 - 0.04 * k], f: [0.1, 0.95, -0.15], n: [0.8, 0, -0.55], pole: [-1, -0.25, 0.1], sode: 1 }),
  /** 鼻先を、細長く前へ引く（k = 0 顔の前・1 引いた所）。 */
  hana: (k) => ({ p: [-0.045, 1.42 - 0.05 * k, 0.17 + 0.3 * k], f: [0.35, 0.6 - 0.5 * k, 0.2 + 0.7 * k], n: [0.85, 0, -0.35], pole: [-0.95, -0.45, 0.15], sode: 0.6 }),
  oou: { p: [-0.07, 1.42, 0.24], f: [0.6, 0.75, -0.05], n: [0.3, 0, -0.95], pole: [-0.95, -0.35, 0.25], sode: 1 },
  hippari: { p: [-0.165, 1.43, 0.09], f: [-0.05, 0.95, -0.15], n: [0.8, 0, -0.55], pole: [-1, -0.35, 0.1], sode: 1 },
  /** 袖を高く、外へ振り出す・前へ巻き込む。 */
  soto: { p: [-0.62, 1.38, 0.02], f: [-0.85, 0.5, 0.05], n: [0.25, 0.1, 0.95], pole: [-0.4, -0.6, -0.6], sode: 1 },
  uchi: { p: [0.03, 1.05, 0.34], f: [0.9, -0.1, 0.25], n: [0.05, -0.3, -0.95], pole: [-0.8, -0.5, 0.3], sode: 1 },
};

/**
 * 時刻 T0 から始まる台本を、3 人の帳面に書く。始めも終わりも、三人は並びの所に座っている。返り値は { end: 終わりの時刻, marks }。serifu に、せりふの一覧をためる。
 *
 * **せりふの長さが、動きを決める。** iu() は、せりふを言わせて、始まり・終わり・句ごとの時刻を返すので、しぐさは「何番の、何句めの始まり」に結ぶ。
 */
export function sadogitsune(T0, { sosha: S, sado: D, echigo: E, ko }, serifu) {
  const T = (t) => T0 + t,
    marks = { oshie: [], furimuku: [], modoru: [], mane: [] },
    iu = kataru(T0, { sosha: S, sado: D, echigo: E }, serifu),
    H = 0.4; // ひとつめの問いの始まり

  // ---- 動きの部品 ----
  const TO_SADO = -0.92, // 越後・奏者が、佐渡のほうへ体を向ける角
    TO_SOSHA = 0.8;
  /** 越後が、佐渡のほうへ体ごと向き、右の手を床について、身を乗り出して尋ねる。せりふは、向き直り始めの少しあとから。 */
  const tou = (id, t, act, k = 1) => {
    const q = iu(id, t + 0.3 * k, act);
    E.turn(T(t), TO_SADO, 0.55 * k);
    E.pose(T(t), 0.45 * k, 'seiza');
    E.trunk(T(t + 0.05), 0.5 * k, { lean: 0.6, curl: 0.12, twist: -0.1 });
    E.hand('R', T(t + 0.05), 0.5 * k, { free: true, p: [-0.21, 0.05, 0.5], f: [0.1, -0.35, 0.95], n: [0.1, -1, -0.2], hold: 'hira', pole: [-1, 0.25, -0.3] });
    E.hand('L', T(t + 0.1), 0.45 * k, 'hiza');
    E.look(T(t + 0.05), 0.4 * k, { to: [SADO[0], SADO[1], 0.95] });
    return q;
  };
  /** 越後が気配に気づいて、ぱっと振り返る（目が先、体があと）。tatsu は、膝で伸び上がる。 */
  const furimuku = (t, { long = 0.45, tatsu = false } = {}) => {
    marks.furimuku.push(T(t));
    E.look(T(t), 0.26, { to: [SOSHA[0], SOSHA[1], 1.0], max: 1.5 });
    E.turn(T(t + 0.05), TO_SOSHA, long);
    E.trunk(T(t + 0.02), long, { lean: 0.2, curl: 0.03, twist: 0.2 });
    E.hand('R', T(t + 0.05), long, 'hiza');
    if (tatsu) E.pose(T(t + 0.05), long, 'hizadachi');
  };
  /** 越後が、いぶかしみながら、佐渡へ向き直る。 */
  const modoru = (t) => {
    marks.modoru.push(T(t));
    E.look(T(t), 0.3, [0, 0.05, 0]);
  };
  /** 佐渡が、越後の頭ごしに奏者を盗み見る・前へ戻る。 */
  const nozoku = (t, long = 0.55) => {
    D.trunk(T(t), 0.3, { lean: 0.06, curl: 0, roll: -0.05, twist: 0.35, low: -0.02 });
    D.look(T(t), 0.26, { to: [SOSHA[0], SOSHA[1], 1.1], max: 1.4 });
    D.look(T(t + long), 0.24, [0.05, -0.02, 0]);
    D.trunk(T(t + long), 0.3, 'suwaru');
  };
  /** 奏者が、膝で伸び上がって、佐渡のほうへ手まねをする。shape(k) の k は 0〜1。 */
  const oshieru = (t, shape, { long = 1.4, pulse = 1, agaru = 0.35, up = 0 } = {}) => {
    marks.oshie.push(T(t + agaru));
    S.pose(T(t), agaru, up ? { hip: [0, 0.41 + up, 0.1], pelvis: 0.06, feet: HIZA_ASHI } : 'hizadachi');
    S.turn(T(t), TO_SADO + 0.1, agaru + 0.05);
    S.trunk(T(t), agaru, { lean: 0.12, curl: 0.02 });
    S.look(T(t), agaru, { to: [SADO[0], SADO[1], 1.0], max: 1.3 });
    const k = (s) => { const u = clamp((s - T(t + agaru)) / long); return 0.5 - 0.5 * Math.cos(TAU * pulse * u * (pulse % 1 ? 1 : 1)); };
    S.hand('R', T(t + 0.05), agaru, (s) => shape(k(s)).R);
    S.hand('L', T(t + 0.05), agaru, (s) => shape(k(s)).L);
    S.brow(T(t + 0.1), 0.3, 1);
  };
  /** 奏者が、とっさにとぼける。how: 'yuka' 左の手を床について、よそを向く・'sumasu' 扇を立てて目を閉じる・'yoko' 体ごと向こうを向く・'rei' 床に手をついて、かしこまる。 */
  const tobokeru = (t, how) => {
    const h = { ease: EASE.te }, long = 0.34;
    S.brow(T(t), 0.15, 0);
    S.pose(T(t), long, 'seiza', h);
    if (how === 'yuka') {
      S.turn(T(t), 0.3, 0.45);
      S.hand('L', T(t), long + 0.05, { free: true, p: [0.4, 0.05, 0.12], f: [0.35, -0.35, 0.85], n: [-0.1, -1, -0.2], hold: 'hira', pole: [1, 0.25, -0.4] }, h);
      S.hand('R', T(t), long + 0.05, TATE_ZA, h);
      S.trunk(T(t), long, { lean: 0.02, curl: 0.03, roll: 0.24 }, h);
      S.look(T(t), long, [0.85, -0.16, 0.05], h);
    } else if (how === 'sumasu') {
      S.turn(T(t), 0, 0.45);
      S.hand('R', T(t), long + 0.05, TATE_ZA, h);
      S.hand('L', T(t), long + 0.05, 'hiza', h);
      S.trunk(T(t), long, { lean: -0.03, curl: 0 }, h);
      S.look(T(t), long, [0.12, -0.28, 0], h);
      S.lids(T(t + 0.12), 0.2, 1);
    } else if (how === 'yoko') {
      S.turn(T(t), 0.75, 0.5);
      S.hand('RL', T(t), long + 0.05, 'hiza', h);
      S.trunk(T(t), long, { lean: 0.02, curl: 0.02 }, h);
      S.look(T(t), long, [0.75, -0.2, 0], h);
      S.aku(T(t + 0.4), T(t + 1.6), 0.22); // 口笛を吹く口
    } else {
      S.turn(T(t), 0, 0.45);
      S.trunk(T(t), long + 0.1, { lean: 0.72, curl: 0.2 }, h);
      S.hand('RL', T(t), long + 0.1, { free: true, p: [-0.12, 0.055, 0.5], f: [0.3, -0.1, 1], n: [0, -1, 0], hold: 'kobushi', pole: [-1, 0.4, -0.2] }, h);
      S.look(T(t), long, [0, 0.55, 0], h);
    }
  };
  /** 奏者が、息をついて、前を向いて座り直す。 */
  const naoru = (t) => {
    S.turn(T(t), -0.06, 0.45);
    S.trunk(T(t), 0.45, 'suwaru');
    S.hand('R', T(t), 0.45, TATE_ZA);
    S.hand('L', T(t), 0.45, 'hiza');
    S.look(T(t), 0.4, { to: [ECHIGO[0], ECHIGO[1], 0.95], max: 1.2 });
    S.lids(T(t), 0.2, 0);
  };
  /** 佐渡が、まねる。並びは [秒, 移る秒, 右の手, 左の手（右手で書く）]。 */
  const maneru = (t, list, o = {}) => {
    marks.mane.push(T(t));
    for (const [a, long, r, l = r] of list) {
      D.hand('R', T(t + a), long, r);
      D.hand('L', T(t + a), long, typeof l === 'string' ? l : mirror(l));
    }
    if (o.trunk) D.trunk(T(t), 0.4, o.trunk);
  };
  /** 佐渡が、詰まる（天井を見て、首をかしげる）。 */
  const tsumaru = (t) => {
    D.look(T(t), 0.35, [0.1, -0.34, 0.18]);
    D.brow(T(t), 0.25, 1);
  };

  // ---- 1 度め: 顔は細長う、耳は立つ（ゆっくり）----
  const a16 = tou('佐16', H, '佐渡へ身を乗り出して問う'), P1 = a16.t1;
  tsumaru(P1 + 0.15);
  oshieru(P1 + 0.5, OSHIE.hana, { long: 1.9, pulse: 2 });
  nozoku(P1 + 1.2, 1.0);
  D.brow(T(P1 + 2.4), 0.3, 0);
  const a17 = iu('佐17', P1 + 2.6, '奏者の手まねを盗み見て、「顔が細長うて」と袖を前へ引き、「耳は立ってある」と両の袖を頭の脇へ立てる'), [k0, k1, k2, k3] = a17.ku;
  maneru(k1[0] + 0.6, [[0, 0.6, MANE.hana(0)], [0.75, 0.8, MANE.hana(1)], [2.7, 0.5, 'hiza']], { trunk: 'suwaru' }); // 顔の前から、鼻先を細長く引く
  D.look(T(k0[0]), 0.35, [0, -0.02, 0]);
  {
    // 「耳は」で、奏者は両のこぶしをこめかみから上へ立てる
    const t = k1[1] - 1.5;
    S.hand('R', T(t), 0.35, OSHIE.mimi(0).R);
    S.hand('L', T(t), 0.35, OSHIE.mimi(0).L);
    S.hand('R', T(t + 0.4), 0.45, OSHIE.mimi(1).R);
    S.hand('L', T(t + 0.4), 0.45, OSHIE.mimi(1).L);
    nozoku(t + 0.55, 0.55);
  }
  maneru(k2[0] - 0.15, [[0, 0.45, MANE.mimi], [1.9, 0.6, 'hiza']], { trunk: { lean: -0.02, curl: 0 } });
  D.look(T(k2[0] + 0.05), 0.3, [0, -0.12, 0]);
  furimuku(k3[1] + 0.1);
  tobokeru(k3[1] + 0.22, 'yuka');
  D.trunk(T(k3[1] + 1.5), 0.4, 'suwaru');
  E.look(T(k3[1] + 1.35), 0.4, { to: [SOSHA[0], SOSHA[1], 0.7], max: 1.5, tilt: 0.16 }); // 上から下まで、ながめる
  modoru(k3[1] + 2.5);
  // ---- 2 度め: 目は、縦に切れる ----
  const H2 = a17.t1 + 2.75, a18 = tou('佐18', H2, 'いぶかしみながら、また問う', 0.9), P2 = a18.t1;
  naoru(H2 + 0.6);
  tsumaru(P2);
  oshieru(P2 + 0.3, OSHIE.me, { long: 1.9, pulse: 1.5 });
  nozoku(P2 + 0.95, 0.85);
  D.brow(T(P2 + 1.9), 0.3, 0);
  const a19 = iu('佐19', P2 + 2.1, '両の袖で目じりをつまみ、縦につり上げる');
  maneru(a19.t0 - 0.1, [[0, 0.4, MANE.me(0)], [0.55, 0.5, MANE.me(1)], [2.3, 0.5, 'hiza']]);
  D.look(T(a19.t0), 0.3, [0, -0.05, 0]);
  furimuku(a19.t1 - 0.35, { long: 0.42 });
  tobokeru(a19.t1 - 0.25, 'sumasu');
  E.look(T(a19.t1 + 0.75), 0.4, { to: [SOSHA[0], SOSHA[1], 1.1], max: 1.5, tilt: -0.16 });
  modoru(a19.t1 + 1.9);
  // ---- 3 度め: 口は、耳まで。越後は、膝で立って、奏者へ詰め寄る ----
  const H3 = a19.t1 + 2.15, a20 = tou('佐20', H3, '問いが短く、速くなる', 0.8), P3 = a20.t1;
  naoru(H3 + 0.45);
  tsumaru(P3);
  oshieru(P3 + 0.25, OSHIE.kuchi, { long: 1.9, pulse: 1.5, agaru: 0.32 });
  S.aku(T(P3 + 0.6), T(P3 + 2.9), 1);
  nozoku(P3 + 0.9, 0.85);
  D.brow(T(P3 + 1.8), 0.3, 0);
  const a21 = iu('佐21', P3 + 2.05, '袖で口をおおい、耳まで引いて見せる');
  maneru(a21.t0 - 0.1, [[0, 0.45, MANE.oou], [0.95, 0.75, MANE.hippari], [2.75, 0.55, 'hiza']], { trunk: { lean: 0.0, curl: 0 } });
  D.look(T(a21.t0), 0.3, [0, 0.0, 0]);
  furimuku(a21.t1 - 0.3, { long: 0.45, tatsu: true });
  tobokeru(a21.t1 - 0.18, 'yoko');
  E.shift(T(a21.t1 + 0.55), 0.45, [ECHIGO[0] + 0.14, ECHIGO[1] - 0.02], { feet: true }); // 膝で、にじり寄る
  E.look(T(a21.t1 + 0.65), 0.4, { to: [SOSHA[0], SOSHA[1], 1.0], max: 1.5, tilt: 0.14 });
  modoru(a21.t1 + 2.2);
  E.shift(T(a21.t1 + 2.2), 0.35, ECHIGO, { feet: true });
  // ---- 4 度め: 尾は、ふっさりと太い。一度めは通じず、二度めは、伸び上がって大きく ----
  const H4 = a21.t1 + 2.6,
    furu = (t, long, per, up) => {
      marks.oshie.push(T(t + 0.4));
      const w = (s) => { const u = s - T(t + 0.35); return Math.sin((TAU * u) / per) * clamp((u + 0.1) / 0.3) * clamp((T(t + long) - s) / 0.25); };
      S.pose(T(t), 0.4, { hip: [0, 0.41 + up, 0.1], pelvis: 0.06, feet: HIZA_ASHI });
      S.turn(T(t), TO_SADO + 0.25, 0.45);
      S.look(T(t), 0.35, { to: [SADO[0], SADO[1], 1.0], max: 1.3 });
      S.trunk(T(t), 0.4, (s) => ({ lean: 0.06, curl: 0, twist: 0.42 * w(s), roll: 0.1 * w(s), low: -0.015 * Math.abs(w(s)) }));
      S.hand('R', T(t), 0.4, (s) => O(w(s)).R);
      S.hand('L', T(t), 0.4, (s) => O(w(s)).L);
      S.brow(T(t + 0.1), 0.3, 1);
    };
  const a22 = tou('佐22', H4, '畳みかけて問う', 0.8), P4 = a22.t1;
  naoru(H4 + 0.45);
  tsumaru(P4);
  furu(P4 + 0.2, 2.9, 1.36, 0);
  nozoku(P4 + 0.95, 0.95);
  // のみこめずに、袖で顔をおおってしまう
  const a23 = iu('佐23', P4 + 2.05, '手まねがのみこめず、袖で顔をおおってしまう');
  maneru(a23.t0 + 0.1, [[0, 0.5, MANE.oou, MANE.uchi], [a23.t1 - a23.t0 + 0.4, 0.5, 'hiza']]);
  D.look(T(a23.t0 + 0.15), 0.35, [0.1, 0.12, 0.2]);
  const a24 = iu('佐24', a23.t1 + 0.7, '手のひらを出して、いぶかしむ');
  E.hand('R', T(a24.t0 - 0.15), 0.32, { p: [-0.2, 1.05, 0.42], f: [0, 0.3, 1], n: [0.5, -0.7, 0], hold: 'hira', pole: [-1, -0.4, 0] });
  E.trunk(T(a24.t0 - 0.2), 0.35, { lean: 0.3, curl: 0.05 });
  S.hand('R', T(P4 + 3.1), 0.4, OSHIE.hana(0).R);
  S.hand('L', T(P4 + 3.1), 0.4, 'hiza');
  S.look(T(a24.t0 - 0.35), 0.3, { to: [SADO[0] - 0.6, SADO[1], 1.0], max: 1.4 }); // ちがう、と首を振る
  S.look(T(a24.t0 - 0.05), 0.28, { to: [SADO[0] + 0.8, SADO[1], 1.0], max: 1.4 });
  const a25 = tou('佐25', a24.t1 + 0.3, '「早う言え」と、床をたたいて急かす', 0.8), H5 = a25.t0 + 1.0;
  for (const [i, t] of [a25.t1 - 1.75, a25.t1 - 0.85].entries()) {
    E.hand('R', T(t - 0.22), 0.2, { free: true, p: [-0.21, 0.2, 0.5], f: [0.1, -0.35, 0.95], n: [0.1, -1, -0.2], hold: 'hira', pole: [-1, 0.25, -0.3] });
    E.hand('R', T(t), 0.1, { free: true, p: [-0.21, 0.05, 0.5], f: [0.1, -0.35, 0.95], n: [0.1, -1, -0.2], hold: 'hira', pole: [-1, 0.25, -0.3] }, { ease: EASE.hayai });
    E.oto.hyoshi.push(T(t + 0.1));
    void i;
  }
  furu(H5, a25.t1 - H5 + 6.2, 1.2, 0.075);
  nozoku(a25.t1 + 0.1, 0.95);
  D.brow(T(a25.t1 + 1.0), 0.2, 1);
  const a26 = iu('佐26', a25.t1 + 1.25, 'のみこんで、大袖を、右へ左へ、尾のように振る'), F0 = a26.ku.at(-1)[0] - 0.2; // 「尾は、ふっさりと」
  // 大袖を、右へ左へ、尾のように振る
  D.pose(T(a26.t0 + 0.6), 0.4, 'hizadachi');
  maneru(F0, [[0, 0.5, MANE.soto, MANE.uchi], [0.82, 0.55, MANE.uchi, MANE.soto], [1.64, 0.55, MANE.soto, MANE.uchi], [2.46, 0.55, MANE.uchi, MANE.soto], [3.4, 0.55, 'hiza']]);
  D.trunk(T(F0), 0.4, (s) => { const v = Math.cos((TAU * (s - T(F0 + 0.5))) / 1.64) * clamp((T(F0 + 3.4) - s) / 0.4); return { lean: 0.02, curl: 0, twist: -0.32 * v, roll: -0.1 * v }; });
  D.look(T(F0), 0.3, [0, -0.1, 0]);
  D.brow(T(F0 + 3.3), 0.3, 0);
  E.trunk(T(F0 + 0.3), 0.5, { lean: 0.25, curl: 0.05 }); // 感じ入って、身を起こす
  E.hand('R', T(F0 + 0.3), 0.5, 'hiza');
  furimuku(a26.t1 - 0.2, { long: 0.42 });
  tobokeru(a26.t1 - 0.1, 'rei');
  D.pose(T(a26.t1 + 0.4), 0.45, 'seiza');
  D.trunk(T(a26.t1 + 0.4), 0.45, 'suwaru');
  modoru(a26.t1 + 1.5);
  // ---- 「佐渡に、狐はあるに極まった」。越後の負け ----
  const V = a26.t1 + 1.7;
  E.turn(T(V), 0, 0.6);
  E.trunk(T(V), 0.6, { lean: 0.22, curl: 0.3 });
  E.look(T(V + 0.1), 0.5, [0, 0.5, 0.05]);
  E.hand('R', T(V), 0.5, 'hiza');
  naoru(V + 0.1);
  const a27 = iu('佐27', V + 1.0, '扇で佐渡を指して、勝ちを言い渡す。佐渡は胸を張る');
  S.hand('R', T(a27.ku[1][0] - 0.25), 0.45, { p: [-0.13, 1.12, 0.42], ...gripAlong([-0.55, 0.08, 0.83], [0.6, -0.8, 0.1]), pole: [-1, -0.45, 0] }); // 扇で佐渡を指す
  S.look(T(a27.t0 - 0.1), 0.4, { to: [SADO[0], SADO[1], 0.95], max: 1.3 });
  D.trunk(T(a27.ku[1][0] + 0.6), 0.5, { lean: -0.05, curl: 0 }); // 胸を張る
  D.look(T(a27.ku[1][0] + 0.6), 0.5, [0, -0.16, 0]);
  S.hand('R', T(a27.t1 + 0.1), 0.45, TATE_ZA);
  const end = a27.t1 + 1.0;
  // ================================================================ 隅で見ている子（膝に台本を開いて、読みながら見る）
  if (ko) {
    const YOMU = [0.02, 0.62, 0], see = (t, y, long = 0.5) => ko.look(T(t), long, (s) => ({ to: [y.whereAt(s).x, y.whereAt(s).z, 1.3] }));
    see(a16.t0, E);
    see(P1 + 0.7, S);
    see(a17.t0, D, 0.4);
    ko.laugh(T(k2[0]), T(k3[1] + 0.8), 0.6);
    ko.look(T(H2 - 0.4), 0.5, YOMU);
    see(P2 + 0.4, S);
    ko.laugh(T(a19.t0 + 0.6), T(a19.t1 + 0.6), 0.6);
    see(P3 + 0.4, S);
    ko.laugh(T(a21.t0 + 1), T(a21.t1 + 0.7), 0.8);
    see(P4 + 0.4, S);
    see(a26.t0, D);
    ko.laugh(T(F0 + 0.4), T(F0 + 3.4), 0.8);
    ko.look(T(V), 0.5, YOMU);
    see(a27.t0 + 0.4, S);
  }
  return { end: T(end), marks: { ...marks, H: T(H), V: T(V) } };
}
/** 膝で立つ足（people_yukari_kata.js の hizadachi と同じ）。 */
const HIZA_ASHI = { R: { a: [-0.08, 0.05, -0.2], yaw: 0, pitch: -2.98, knee: [-0.14, -0.2, 1] }, L: { a: [0.08, 0.05, -0.2], yaw: 0, pitch: -2.98, knee: [0.14, -0.2, 1] } };
/** 膝の本を 1 枚めくる（右とじの本なので、左の頁を持ち上げて、右へ倒す）。 */
export function mekuru(y, t) {
  y.hand('L', t, 0.35, { free: true, p: [0.06, 0.375, 0.3], f: [-0.3, -0.25, 1], n: [-0.3, -0.9, -0.1], hold: 'tsumami', pole: [1, -0.1, -0.3] });
  y.hand('L', t + 0.4, 0.55, { free: true, p: [-0.075, 0.385, 0.3], f: [-0.6, -0.25, 0.85], n: [-0.5, -0.8, -0.1], hold: 'tsumami', pole: [1, -0.1, -0.3] }, { arc: [0, 0.07, 0] });
  y.hand('L', t + 1.0, 0.45, 'hon');
  return t + 1.45;
}
