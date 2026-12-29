// 連雀町の市神と子育て観音（記録上の逸話。『館林市誌 歴史編』848 頁ほか。docs/research/tenno-matsuri.md 景 15）。
// 与五兵衛は、古くから持っていた市神を質に入れて、町の 12 人から 12 両を借りた。返せずに町を出る所まで追い込まれ、
// 「このまま町を出て、よそで受け取れば、市神は町の外へ出てしまう」と持ちかけて、借金を帳消しにさせ、市神を取り戻した。
//
// 舞台は、連雀子育て観音（元・市神跡）の庭。西に堂、南に板塀と木、東の路地の口にカメラ。原点 = 庭のまん中、y = 北（やや東）。
// 掛け合いは、横から見る: 右（北）に与五兵衛、左（南）に町の 12 人。厨子と金と証文は、いつも誰かの手にある。
//
// 筋（秒。目安）:
//   一幕 質入れ  0〜4 与五兵衛が、厨子を両手で抱えて来る ／ 5〜7 厨子を渡す。空いた手が、宙に残る ／ 7〜11 頭（かしら）が三方の 12 両を渡す ／ 11〜13 深く礼をして、金を持って去る
//   （暗転。歳月）
//   二幕 掛け合い 14〜16 夕暮れ。荷を背負った与五兵衛に、頭が証文を突きつける ／ 16〜19 与五兵衛が厨子を指し、向き直って、町の外を指す ／ 19〜21 歩き出す。町衆が色めき立ち、顔を見合わせる ／
//                22 頭が呼び止める ／ 23〜25 証文を掲げて、裂く ／ 27〜29 厨子が、与五兵衛の手に戻る
//   三幕 据える  31〜35 厨子を抱えて、堂の前の石の台へ。町衆が道をあけ、後に続く ／ 35〜37 ひざまずいて、据える ／ 37〜39 扉が開き、中の神が光る ／ 39〜 皆が手を合わせる
import * as THREE from 'three';

import { angDiff, face, hash, hold, lerp, lerpAng, pulse, rise, sm, walker } from '../legend_core.js';
import { shots } from '../legend_cam.js';
import { FigureMesh } from '../figure_mesh.js';
import { glowSprite } from '../legend_kit.js';
import { armorMount, makeIchigamiProps } from '../legend_props.js';
import { act, place, pray, rigFigure } from '../legend_rig.js';
import { makeIchigami, makeKoban, makeShomon } from '../legend_tools.js';

const RAD = Math.PI / 180;
const sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD);

// ---------------------------------------------------------------- 舞台の割り
const AX = 19; // 掛け合いの軸の向き（町衆 → 与五兵衛）。カメラは、これと直角の、東の路地の筋（AX + 90）から見る
const X0 = [-1.0, 1.0]; // 受け渡しの所
/** 軸にそって a（与五兵衛の側が正）・カメラのほうへ b の点。 */
const P = (a, b) => [X0[0] + a * sin(AX) + b * sin(AX + 90), X0[1] + a * cos(AX) + b * cos(AX + 90)];
const Y_POS = P(0.5, 0), FRONT = P(-0.5, 0); // 向かい合う 2 人（1 m 離れる）
const K_WAIT = P(-1.45, 0.75), K_CALL = P(-0.1, 0), K_SIDE = P(-0.25, 0.65), Z_BACK = P(-1.5, -0.95);
const AWAY = P(1.55, 0.2); // 与五兵衛が、去りかけて止まる所
const STONE = [-3.9, 3.3], STONE_TOP = 0.585, ZUSHI_YAW = 142; // 堂の前の石の台
const ring = (az, r) => [STONE[0] + r * sin(az), STONE[1] + r * cos(az)];
const KNEEL = ring(172, 0.59), STEP_BACK = ring(204, 1.25); // 据える所・据えたあと一歩下がって拝む所

// 町の 12 人: 頭（証文と金）・預かる人（厨子）・ほか 10 人。block = 掛け合いのときの所、slot = 拝むときの所（石の台からの向きと距離）
// 厨子の正面（az 120〜158 度）を広く開け、東寄りの組は東翼・西寄りの組は南翼へ交差せずに並ぶ。東翼の 3 人は、カメラが厨子へ寄ったあとで、その後ろを回って並ぶ（delay）
const CHORUS = [
  { block: P(-1.6, -0.05), slot: [84, 2.85], via: [[0.2, 0.4], [0.1, 2.4]], delay: 2.2 },
  { block: P(-1.55, -1.85), slot: [178, 3.15] },
  { block: P(-2.45, 0.35), slot: [98, 3.25], via: [[0.4, -0.5], [0.5, 1.4]], delay: 2.3 },
  { block: P(-2.45, -0.5), slot: [162, 3.15] },
  { block: P(-2.5, -1.4), slot: [194, 3.1] },
  { block: P(-2.4, -2.25), slot: [180, 4.05] },
  { block: P(-0.9, -1.7), slot: [164, 2.15], near: true },
  { block: P(-0.1, -2.2), slot: [188, 2.15], near: true },
  { block: P(-0.9, -2.6), slot: [208, 2.35], near: true },
  { block: P(-3.3, 0.1), slot: [116, 3.85], via: [[0.5, -1.6], [0.8, 0.4]], delay: 1.9 },
];
const K_SLOT = [96, 2.15], Z_SLOT = [108, 3.05];

// ---------------------------------------------------------------- 時刻
/** 人の局所（右手 −x・上 y・前 z）の点を、舞台の局所 [右, 前, 高さ] へ。 */
const fromBody = (s, bx, by, bz) => {
  const sn = sin(s.yaw), cs = cos(s.yaw);
  return [s.x + bz * sn - bx * cs, s.y + bz * cs + bx * sn, by];
};
const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const CARRY = [0.86, 0.33], OFFER = [0.99, 0.46]; // 抱える・差し出す（高さ, 前）
/** 人 s が、差し出しの度合い e で持つ物の所。 */
const heldAt = (s, e, dy = 0) => fromBody(s, 0, lerp(CARRY[0], OFFER[0], e) + dy, lerp(CARRY[1], OFFER[1], e));
/** 受け渡し（t0 から 2.7 秒）: 渡す人が差し出し、受ける人が手を伸ばして受け、物が移り、渡した人の手が、宙に残ってから下りる。 */
const handover = (t, t0) => ({
  extA: hold(t, t0, t0 + 0.7, t0 + 1.35, t0 + 1.9), extB: hold(t, t0 + 0.35, t0 + 0.9, t0 + 1.5, t0 + 2.25),
  wB: rise(t, t0 + 0.4, t0 + 0.9), k: rise(t, t0 + 0.95, t0 + 1.4), wA: 1 - rise(t, t0 + 1.35, t0 + 1.8),
  linger: hold(t, t0 + 1.3, t0 + 1.4, t0 + 2.0, t0 + 2.8),
});

// 一幕
const IN0 = [-0.3, 5.6]; // 物置のかげ
const yIn = [{ go: [[-0.8, 3.5], Y_POS], speed: 1.1 }, { face: AX + 180 }, { mark: 'arrive' }];
const ARR = walker({ at: IN0, t: 0 }, yIn).marks.arrive;
const G1 = ARR + 0.65; // 厨子を渡す
const ZGO = G1 + 2.3, KGO = G1 + 2.6; // 預かった人が下がり、頭が前へ
const G2 = KGO + 1.75; // 金を渡す
const BOW1 = G2 + 2.3, LEAVE1 = BOW1 + 1.3;
const CUT = LEAVE1 + 1.45; // 暗転のまん中
// 二幕
const P1 = CUT + 1.3, TURN = CUT + 2.6, P2 = CUT + 3.0, GO = CUT + 4.7;
const ALARM = CUT + 3.9, CALL = CUT + 6.7, SHOW = CUT + 7.9, TEAR = CUT + 8.9, DROP = CUT + 10.2, ZFWD = CUT + 9.7;
const yBack = [
  { until: TURN }, { face: 46, dur: 0.8 }, { until: GO }, { go: [AWAY], speed: 0.8 }, { until: CALL + 0.45 }, { face: K_CALL }, { until: TEAR + 0.7 },
  { go: [Y_POS], speed: 1.0 }, { face: AX + 180 }, { mark: 'home' },
];
const HOME = walker({ at: Y_POS, yaw: AX + 180, t: CUT }, yBack).marks.home;
const G3 = HOME + 0.3; // 厨子が戻る
const BOW3 = G3 + 2.25, TOSTONE = BOW3 + 1.15;
const yStone = [{ until: TOSTONE }, { go: [[-2.5, 1.95], KNEEL], speed: 1.0, r: 0.6 }, { face: STONE }, { mark: 'stone' }];
const yogo1 = walker({ at: IN0, t: 0 }, [...yIn, { until: LEAVE1 }, { go: [[-0.6, 3.3], IN0], speed: 0.95 }]);
const STONE_T = walker({ at: Y_POS, yaw: AX + 180, t: CUT }, [...yBack, ...yStone]).marks.stone;
// 三幕
const PUT = STONE_T + 0.15, OPEN = PUT + 2.1, PRAY = OPEN + 2.2;
const DUR = Math.ceil((PRAY + 4.2) * 2) / 2;
const yogo2 = walker({ at: Y_POS, yaw: AX + 180, t: CUT }, [...yBack, ...yStone, { until: PUT + 1.8 }, { go: [STEP_BACK], speed: 1.0, r: 0.15 }, { face: STONE }]);

const kashira1 = walker({ at: K_WAIT, yaw: face(X0[0] - K_WAIT[0], X0[1] - K_WAIT[1]), t: 0 }, [{ until: KGO }, { go: [FRONT], speed: 0.9 }, { face: AX }]);
const kashira2 = walker({ at: FRONT, yaw: AX, t: CUT }, [{ until: CALL }, { go: [K_CALL], speed: 1.3, r: 0.1 }, { face: AX + 18, dur: 0.5 }, { until: DROP + 0.2 }, { go: [K_SIDE], speed: 0.9, r: 0.2 }, { face: Y_POS }, { until: TOSTONE + 0.5 },
  { go: [ring(...K_SLOT)], speed: 0.95, r: 0.1 }, { face: STONE }]);
const azukari1 = walker({ at: FRONT, yaw: AX, t: 0 }, [{ until: ZGO }, { go: [Z_BACK], speed: 0.85 }, { face: X0 }]);
const azukari2 = walker({ at: Z_BACK, yaw: face(Y_POS[0] - Z_BACK[0], Y_POS[1] - Z_BACK[1]), t: CUT }, [{ until: ZFWD }, { go: [FRONT], speed: 0.85 }, { face: AX }, { until: TOSTONE + 2.1 },
  { go: [ring(...Z_SLOT)], speed: 0.95 }, { face: STONE }]);
const chorus = CHORUS.map((m, i) => {
  const yaw0 = face(X0[0] - m.block[0], X0[1] - m.block[1]);
  const start = TOSTONE + 1.3 + 0.5 * hash(i * 3 + 1) + (m.slot[1] > 3.5 ? 0.6 : 0) + (m.delay || 0);
  // 色めき立つとき、半歩、前へ出る人
  const edge = i % 3 === 0 ? [{ until: ALARM + 0.5 + 0.5 * hash(i) }, { go: [[lerp(m.block[0], X0[0], 0.16), lerp(m.block[1], X0[1], 0.16)]], speed: 1.3, r: 0.1 }] : [];
  return walker({ at: m.block, yaw: yaw0, t: CUT }, [...edge, { until: start }, { go: [...(m.via || []), ring(...m.slot)], speed: m.delay ? 1.2 : 0.95, r: 0.35 }, { face: STONE }]);
});
const still = (m) => ({ x: m.block[0], y: m.block[1], yaw: face(X0[0] - m.block[0], X0[1] - m.block[1]), travel: 0, stride: 0, v: 0, run: false, moving: false });

/** 色めき立つ（0〜1）: 与五兵衛が町の外を指してから、頭が呼び止めるまで。 */
const stir = (t, i = 0) => hold(t, ALARM + 0.45 * hash(i + 3), ALARM + 0.5 + 0.45 * hash(i + 3), CALL + 0.3, CALL + 1.3);
/** 人 s が、点 p を見るときの、首の向き（ラジアン。左が正）。 */
const gaze = (s, p, lim = 1.0) => Math.max(-lim, Math.min(lim, -angDiff(s.yaw, face(p[0] - s.x, p[1] - s.y)) * RAD));
/** 深い礼（1 で、腰から折る）。 */
const deepBow = (k) => ({ bow: 1.3 * k, stoop: 0.45 * k });
// 顔を見合わせる相手（いちばん近い仲間）
const PARTNER = CHORUS.map((m, i) => CHORUS.reduce((best, q, j) => (j !== i && Math.hypot(q.block[0] - m.block[0], q.block[1] - m.block[1]) < Math.hypot(CHORUS[best].block[0] - m.block[0], CHORUS[best].block[1] - m.block[1]) ? j : best), i ? 0 : 1));
const FAR = [Y_POS[0] + 6 * sin(40), Y_POS[1] + 6 * cos(40)]; // 与五兵衛が指す、町の外のほう

function state(t) {
  const two = t >= CUT;
  const y = two ? yogo2(t) : yogo1(t);
  const k = two ? kashira2(t) : kashira1(t);
  const z = two ? azukari2(t) : azukari1(t);
  const h1 = handover(t, G1), h2 = handover(t, G2), h3 = handover(t, G3);
  const crouch = hold(t, PUT, PUT + 0.8, PUT + 1.4, PUT + 1.9); // 据えるあいだ、ひざを折る
  const set = rise(t, PUT + 0.15, PUT + 1.15), free = rise(t, PUT + 1.25, PUT + 1.7); // 石に下ろす・手を放す
  const praying = rise(t, PRAY, PRAY + 0.9), deep = hold(t, PRAY + 1.3, PRAY + 2.3, DUR - 2.4, DUR - 1.6);
  const open = rise(t, OPEN, OPEN + 1.7);

  // 厨子: 一幕は 与五兵衛（扉が外）→ 預かる人。二幕は 預かる人（扉が外）→ 与五兵衛 → 石の台
  const clutch = two ? hold(t, ALARM + 0.5, ALARM + 1.0, ZFWD - 0.4, ZFWD + 0.2) : 0; // 預かる人が、厨子を抱き寄せる
  let zp, zyaw;
  if (!two) {
    zp = mix3(heldAt(y, h1.extA), heldAt(z, h1.extB), h1.k);
    zyaw = lerpAng(y.yaw, z.yaw + 180, h1.k);
  } else {
    const a = fromBody(z, 0, lerp(CARRY[0], OFFER[0], h3.extA) + 0.07 * clutch, lerp(CARRY[1], OFFER[1], h3.extA) - 0.07 * clutch);
    zp = mix3(a, heldAt(y, h3.extB), h3.k);
    zyaw = lerpAng(z.yaw, y.yaw + 180, h3.k);
    if (set > 0) { zp = mix3(zp, [STONE[0], STONE[1], STONE_TOP], set); zyaw = lerpAng(zyaw, ZUSHI_YAW, set); }
  }
  // 三方の金: 頭（一幕のはじめから持つ）→ 与五兵衛
  const tray = { p: mix3(heldAt(k, h2.extA), heldAt(y, h2.extB), h2.k), yaw: lerpAng(k.yaw, y.yaw + 180, h2.k) };
  const b1 = hold(t, BOW1, BOW1 + 0.55, BOW1 + 0.95, BOW1 + 1.4), b3 = hold(t, BOW3, BOW3 + 0.5, BOW3 + 0.85, BOW3 + 1.25);
  const back1 = hold(t, BOW1 + 0.2, BOW1 + 0.6, BOW1 + 0.9, BOW1 + 1.3), back3 = hold(t, BOW3 + 0.15, BOW3 + 0.6, BOW3 + 0.9, BOW3 + 1.3); // 礼を返す

  const yb = !two ? b1 : (1 - rise(t, CUT + 0.8, CUT + 1.5)) + b3 * 0.8 + 0.75 * deep;
  const yogo = {
    s: y, pack: two,
    zOut: !two ? h1.wA : 0, zLinger: !two ? h1.linger : 0, // 一幕: 扉を外にして持つ
    zIn: two ? h3.wB * (1 - free) : 0, zFree: two ? hold(t, PUT + 1.25, PUT + 1.3, PUT + 1.6, PUT + 2.2) : 0, // 二幕: 受けて、据えて、放す
    trayIn: !two ? h2.wB : 0,
    stoop: 0.14 * (h1.extA + h2.extB + h3.extB) + 0.5 * crouch + deepBow(yb).stoop,
    nod: !two
      ? 0.75 * hold(t, ARR - 0.6, ARR + 0.2, G1 + 0.2, G1 + 0.7) + 0.55 * hold(t, G1 + 1.5, G1 + 1.9, G1 + 2.7, G1 + 3.3) + 0.8 * hold(t, G2 + 1.4, G2 + 1.9, BOW1 + 0.1, BOW1 + 0.5)
      : 0.7 * hold(t, G3 + 1.4, G3 + 1.9, BOW3, BOW3 + 0.4) + 0.5 * crouch + 0.45 * praying,
    bow: deepBow(yb).bow,
    point1: hold(t, P1, P1 + 0.5, P1 + 1.15, P1 + 1.6), point2: hold(t, TURN + 0.15, TURN + 0.8, GO - 0.25, GO + 0.5),
    // 厨子を見やり、指すほうを見て、歩きながら、肩ごしに振り返る
    look: two ? gaze(y, zp) * hold(t, P1, P1 + 0.4, P1 + 1.2, P1 + 1.6) + 0.95 * hold(t, GO + 0.9, GO + 1.4, CALL, CALL + 0.4) : 0,
    crouch, pray: praying,
  };
  const kb = two ? 0.85 * deep : 0;
  const kashira = {
    s: k,
    trayOut: !two ? h2.wA : 0, trayLinger: !two ? h2.linger : 0,
    stoop: 0.14 * h2.extA - 0.07 * (two ? stir(t, 20) * (1 - rise(t, CALL - 0.3, CALL)) : 0) + deepBow(kb).stoop + 0.2 * (back1 + back3),
    nod: !two ? 0.5 * back1 : 0.55 * pulse(t, CALL - 0.55, 0.3) + 0.6 * back3 + 0.5 * praying,
    bow: deepBow(kb).bow + 0.6 * (back1 + back3),
    // 顔を見合わせる: 左の仲間・右の仲間・うなずく
    look: two ? 0.95 * (hold(t, ALARM + 1.0, ALARM + 1.35, ALARM + 1.8, ALARM + 2.1) - hold(t, ALARM + 2.05, ALARM + 2.4, ALARM + 2.8, CALL - 0.55)) : gaze(k, zp) * (1 - rise(t, KGO - 0.4, KGO)),
    thrust: two ? 1 - rise(t, ALARM + 0.3, ALARM + 1.0) : 0, shake: two ? hold(t, CUT + 0.2, CUT + 0.6, P1 + 0.2, P1 + 0.9) : 0, // 証文を突きつける
    halt: hold(t, CALL - 0.1, CALL + 0.3, CALL + 1.0, SHOW + 0.3), // 待った
    show: rise(t, SHOW, SHOW + 0.7), tear: rise(t, TEAR, TEAR + 0.45), apart: sm((t - TEAR - 0.1) / 0.55), drop: rise(t, DROP, DROP + 0.8),
    shoOn: two && t < DROP + 1.05, shoHold: two ? 1 - rise(t, DROP + 0.25, DROP + 0.68) : 0, shoFall: two ? rise(t, DROP + 0.3, DROP + 1.0) : 0,
    pray: two ? praying : 0,
  };
  const zb = two ? 0.6 * back3 + 0.9 * deep : 0.3 * back1;
  const azukari = {
    s: z,
    zIn: !two ? h1.wB : 0, zOut: two ? h3.wA : 0, zLinger: two ? h3.linger : 0,
    stoop: 0.14 * (h1.extB + h3.extA) + deepBow(zb).stoop,
    nod: 0.5 * hold(t, G1 + 1.5, G1 + 2.0, ZGO, ZGO + 0.4) + 0.8 * clutch * (1 - rise(t, ALARM + 2.2, ALARM + 2.7)) + 0.5 * praying,
    look: two ? gaze(z, [k.x, k.y]) * hold(t, ALARM + 2.3, ALARM + 2.7, SHOW, SHOW + 0.5) : 0,
    bow: deepBow(zb).bow,
    pray: praying * (two ? 1 : 0),
  };
  const folk = CHORUS.map((m, i) => {
    const s = two ? chorus[i](t) : still(m);
    const a = two ? stir(t, i) : 0, kind = i % 3;
    const wave = Math.sin((t - ALARM) * 4.6 + i * 1.9);
    // 見る先: 一幕は、厨子、ついで金。二幕は、与五兵衛 → 指された厨子 → 指す先 → 隣の仲間（顔を見合わせる）→ 頭と証文 → 厨子
    let target;
    if (!two) target = mix3(zp, tray.p, rise(t, KGO + 0.2, KGO + 1.0));
    else {
      target = mix3([y.x, y.y, 0], zp, 0.8 * hold(t, P1 + 0.2, P1 + 0.6, P1 + 1.2, P1 + 1.6));
      target = mix3(target, [FAR[0], FAR[1], 0], hold(t, P2 + 0.35 + 0.2 * hash(i), P2 + 0.8 + 0.2 * hash(i), ALARM + 0.4, ALARM + 0.9));
      target = mix3(target, [k.x, k.y, 0], rise(t, CALL, CALL + 0.5) * (1 - rise(t, DROP + 0.3, DROP + 1.0)));
      target = mix3(target, zp, rise(t, G3 + 0.2, G3 + 1.0));
    }
    const q = CHORUS[PARTNER[i]].block;
    const eb = two ? 0.55 * back3 + (0.75 + 0.3 * hash(i)) * deep : 0.3 * back1;
    return {
      s,
      look: lerp(gaze(s, target, 0.9), gaze(s, q, 1.1) * (0.7 + 0.3 * wave), a),
      nod: 0.55 * pulse(t, CALL - 0.6 + 0.12 * (i % 4), 0.28) + 0.5 * pulse(t, TEAR + 0.9 + 0.1 * (i % 3), 0.3) + (two ? 0.5 * praying : 0),
      stoop: -0.1 * a * pulse(t, ALARM + 0.7 + 0.45 * hash(i + 3), 0.5) + 0.07 * a * (0.5 + 0.5 * wave) + deepBow(eb).stoop,
      bow: deepBow(eb).bow,
      // 手: 一幕は、前で重ねるか、わきに下げる。二幕のはじめは、腕を組む。色めき立つと、手が出る
      fold: two ? 1 - rise(t, ALARM + 0.1 + 0.4 * hash(i + 3), ALARM + 0.6 + 0.4 * hash(i + 3)) : 0,
      clasp: two ? rise(t, TEAR + 1.0, TEAR + 1.8) * (1 - rise(t, PRAY - 0.4, PRAY + 0.3)) : 1,
      fuss: a, kind, beat: Math.sin((t - ALARM) * 7.5 + i * 2.3),
      pray: two ? rise(t, PRAY + 0.5 * hash(i + 7), PRAY + 0.9 + 0.5 * hash(i + 7)) : 0,
    };
  });
  return {
    fade: hold(t, 0, 1.1, DUR - 1.4, DUR), veil: hold(t, CUT - 0.75, CUT - 0.1, CUT + 0.1, CUT + 0.85), // 日が移る間の暗転
    // 一幕は昼。二幕は、町を出る日の、まだ暗い明け方。厨子が開くと、中の光が映え、拝むうちに、夜が明ける
    sky: two ? { dawn: 0.85 - 0.25 * rise(t, PRAY + 1.5, DUR - 1), night: 0.34 + 0.16 * rise(t, TOSTONE, OPEN) - 0.5 * rise(t, PRAY + 1.5, DUR - 1) } : null,
    two, yogo, kashira, azukari, folk,
    zushi: { p: zp, yaw: zyaw, open, glow: rise(t, OPEN + 0.25, OPEN + 2.3) },
    tray: { ...tray, on: !two, glint: !two ? pulse(t, G2 + 0.75, 0.5) + 0.8 * pulse(t, G2 + 2.0, 0.45) : 0 },
  };
}

// ---------------------------------------------------------------- カメラ
// 庭は狭い（東の建物まで 8 m）。板で画面が狭いと、カメラは 1.75 倍まで下がるので、距離は 4.8 m までにして、望遠は控える。
// 向きは、東の路地の口へ抜ける筋（AX + 90）: 下がっても、建物の軒に入らない
const CAM = AX + 90;
const X = (a, b, h) => [...P(a, b), h];
const cam = shots([
  // 一幕: 庭で待つ町衆。物置のかげから、厨子を抱えた与五兵衛が来る。向かい合って、横からの絵になる
  { t: 0, at: X(0.7, 0, 1.15), dist: 4.8, az: CAM, el: 5, lens: 1.1 },
  { t: ARR - 0.3, at: X(0.15, 0, 1.12), dist: 4.6, az: CAM, el: 5, lens: 1.3 },
  { t: G1 + 1.0, at: X(0, 0, 1.08), dist: 4.4, az: CAM, el: 5, lens: 1.6 }, // 厨子が渡る
  { t: G2 + 1.1, at: X(0, 0, 1.06), dist: 4.3, az: CAM, el: 6, lens: 1.7 }, // 金が渡る
  { t: CUT - 0.1, at: X(0.15, 0, 1.1), dist: 4.6, az: CAM, el: 6, lens: 1.3 },
  // 二幕: 同じ庭の、まだ暗い明け方（暗転のあいだも、カメラは同じ所にいる）。証文を突きつける頭と、荷を背負って頭を下げる与五兵衛
  { t: CUT, at: X(-0.2, 0, 1.1), dist: 4.6, az: CAM, el: 6, lens: 1.3 },
  { t: P1 + 0.4, at: X(0, 0, 1.12), dist: 4.5, az: CAM, el: 6, lens: 1.45 },
  { t: P2 + 0.9, at: X(0.55, 0, 1.2), dist: 4.6, az: CAM, el: 5, lens: 1.35 }, // 町の外を指す
  { t: ALARM + 2.2, at: X(0.15, -0.1, 1.15), dist: 4.8, az: CAM, el: 7, lens: 1.15 }, // 色めき立つ町衆と、去りかける与五兵衛（枠の右に収める）
  { t: CALL + 0.7, at: X(0.45, -0.05, 1.18), dist: 4.7, az: CAM - 4, el: 6, lens: 1.15 }, // 呼び止める頭と、振り返る与五兵衛
  { t: SHOW + 0.45, at: X(0.12, -0.02, 1.26), dist: 2.9, az: CAM - 26, el: 5, lens: 1.8 }, // 証文を両手で掲げる
  { t: TEAR + 0.95, at: X(0.12, -0.02, 1.26), dist: 2.7, az: CAM - 28, el: 5, lens: 1.9 }, // 証文が 2 つに裂ける寄り
  { t: G3 + 1.1, at: X(0, 0, 1.08), dist: 4.3, az: CAM, el: 5, lens: 1.6 }, // 厨子が戻る
  { t: TOSTONE + 0.5, at: X(0.1, 0, 1.1), dist: 4.6, az: CAM, el: 6, lens: 1.35 },
  // 三幕: 石の台へ。ひざを折って据え、与五兵衛が一歩下がるのと入れ替わりに扉が開いて中の市神へ寄る
  { t: PUT + 0.3, at: [STONE[0] + 0.15, STONE[1] - 0.15, 0.86], dist: 3.6, az: 132, el: 10, lens: 1.35 },
  { t: OPEN + 0.85, at: [STONE[0], STONE[1], STONE_TOP + 0.24], dist: 2.15, az: 140, el: 5, lens: 1.95 }, // 厨子の真正面へ寄る
  { t: OPEN + 2.7, at: [STONE[0], STONE[1], STONE_TOP + 0.25], dist: 2.1, az: 141, el: 5, lens: 2.0 }, // 開いた扉の奥の市神
  { t: PRAY + 2.6, at: [STONE[0] + 0.45, STONE[1] - 0.55, 0.92], dist: 4.5, az: 139, el: 10, lens: 1.15 }, // 皆が手を合わせる
  { t: DUR, at: [STONE[0] + 0.65, STONE[1] - 0.8, 1.0], dist: 4.9, az: 137, el: 12, lens: 1.05 },
]);

function hero(t) {
  if (t < G1 + 2 || (t > TOSTONE && t < PUT)) { const s = t >= CUT ? yogo2(t) : yogo1(t); return { at: [s.x, s.y, 1.2] }; }
  if (t >= SHOW && t <= DROP + 0.4) return { at: X(0.14, 0, 1.26) };
  if (t < TOSTONE) return { at: [X0[0], X0[1], 1.2] };
  return { at: [STONE[0], STONE[1], STONE_TOP + 0.25] };
}

// ---------------------------------------------------------------- 形
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** 下から支える握り（物の座標）。dir = 1 は、扉を外にして持つ人・−1 は、扉を自分に向けて持つ人。 */
const under = (x, y, z, dir) => ({
  R: { p: V(-dir * x, y, -dir * z), axis: V(0, 0, dir), n: V(0, -1, 0), hold: 'flat' },
  L: { p: V(dir * x, y, -dir * z), axis: V(0, 0, dir), n: V(0, -1, 0), hold: 'flat' },
});
const ZG = { out: under(0.134, 0, 0.06, 1), in: under(0.134, 0, 0.06, -1) };
const TG = { out: under(0.132, 0.106, 0.045, 1), in: under(0.132, 0.106, 0.045, -1) };
/** 差し出したまま、宙に残る手（人の局所）。 */
const EMPTY = { R: [-0.134, OFFER[0], OFFER[1] - 0.07], L: [0.134, OFFER[0], OFFER[1] - 0.07] };
const SHO = 1.5; // 証文の大きさ（遠くから見えるように）

/** 着物（色・柄）。fabric は布見本の段（people_roles.js の FABRICS）。 */
const dress = (cloth, fabric, obi = 0x26282c) => ({ key: `ichi${cloth}/${fabric}`, cloth, fabric, tint: null, gain: 1, obi });
const MUJI = 0, SHIMA = 1, KASURI = 2, KOSHI = 4, BOJIMA = 5, KOMON = 9;
// 町衆の着物: 藍・茶・鼠。与五兵衛（薄い草色の無地）と、まぎれない色
const FOLK_DRESS = [
  [0x39465c, SHIMA], [0x5e6a72, KOMON], [0x6b5a45, KOSHI], [0x2f3d55, KASURI], [0x70706a, BOJIMA],
  [0x5a4a3a, SHIMA], [0x4a566a, KOSHI], [0x7a6a4f, KOMON], [0x39465c, BOJIMA], [0x5e5448, KASURI],
];

/** 背負った風呂敷包み（町を出る荷）。町の人の荷（figure.js）より大きい。体の動きに付いて動く。 */
function wearPack(f) {
  const m = new FigureMesh(true), col = 0x3f5a3a;
  const c = Math.cos(0.55), s = Math.sin(0.55);
  m.oval(col, 0, 0, 0, 0.27, 0.165, 0.14, 12);
  m.oval(0x5b7850, 0.02, 0.02, -0.1, 0.2, 0.11, 0.06, 8);
  m.transform(0, (x, y, z) => [x * c - y * s, 1.06 + x * s + y * c, z - 0.215]);
  const knot = [0.03, 1.17, 0.14];
  m.line(col, [[0.2, 1.2, -0.2], [0.15, 1.31, -0.07], [0.1, 1.285, 0.06], knot], 0.02, 6);
  m.line(col, [[-0.2, 0.94, -0.2], [-0.21, 0.97, -0.04], [-0.14, 1.07, 0.1], knot], 0.02, 6);
  m.oval(col, 0.03, 1.17, 0.152, 0.04, 0.03, 0.026);
  for (const end of [0.085, -0.02]) m.rod(col, [0.03, 1.165, 0.158], [end, 1.11, 0.168], 0.016, 0.01);
  const mesh = new THREE.Mesh(m.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = true;
  mesh.scale.setScalar(f.spec.h);
  const mount = new THREE.Group();
  mount.add(mesh);
  const follow = armorMount(f.mesh.geometry, 'body', 0, mount);
  const set = f.set;
  f.set = (motion) => { set(motion); follow?.(); };
  f.group.add(mount);
  return mount;
}

const v0 = new THREE.Vector3();

function build() {
  const g = new THREE.Group();
  const yogo = rigFigure({ role: 'chonin', id: 131, seed: 2, dress: dress(0x8b9370, MUJI, 0x3a3228) });
  const kashira = rigFigure({ role: 'shonin', id: 152, seed: 4, dress: dress(0x4f3a2c, SHIMA, 0x1f1a18) });
  const azukari = rigFigure({ role: 'chonin', id: 143, seed: 1, dress: dress(0x2f3d55, KASURI) });
  const folk = CHORUS.map((m, i) => rigFigure({ role: ['chonin', 'shonin', 'tedai'][i % 3], id: 160 + i * 7, seed: (i + 3) % 6, detail: !!m.near, dress: dress(...FOLK_DRESS[i]) }));
  yogo.group.userData.label = '与五兵衛';
  kashira.group.userData.label = '頭';
  azukari.group.userData.label = '預かる人';
  folk.forEach((f, i) => { f.group.userData.label = `町衆${i + 1}`; });
  const pack = wearPack(yogo);

  const zushi = makeIchigami();
  zushi.userData.label = '厨子';
  const tray = makeKoban({ n: 12 });
  tray.userData.label = '三方';
  const sho = makeShomon();
  sho.group.userData.label = '証文';
  sho.group.scale.setScalar(SHO);
  const halves = sho.group.children.slice(0, 2), grips = sho.group.userData.grips;
  kashira.group.add(sho.group);
  const { stone } = makeIchigamiProps();
  stone.scale.set(1, 1.5, 1);
  stone.userData.label = '石の台';
  // 厨子の中の光（扉が開くと、漏れる）
  const inner = glowSprite(0xffd98a, 0.5, 0), halo = glowSprite(0xffc56a, 2.6, 0);
  inner.position.set(0, 0.24, 0.02);
  halo.position.set(0, 0.26, 0.12);
  zushi.add(inner, halo);
  const glint = glowSprite(0xfff0b0, 0.5, 0); // 小判のきらめき
  glint.position.set(0.05, 0.16, 0);
  tray.add(glint);
  inner.userData.ghost = halo.userData.ghost = glint.userData.ghost = true;
  g.add(stone, zushi, tray, yogo.group, kashira.group, azukari.group, ...folk.map((f) => f.group));

  /** 物を持つ手。w = 握りの強さ（1 = 物に付いて動く）。放したあとは、rest の所に linger だけ残る。 */
  function holding(f, prop, map, w, linger = 0, rest = null) {
    if (w <= 0.001 && linger <= 0.001) return null;
    const h = f.grab(prop, map, 1);
    for (const key of ['R', 'L']) {
      if (rest) h[key].p.lerp(v0.set(...rest[key]), 1 - w);
      h[key].w = rest ? Math.max(w, linger) : w;
    }
    return h;
  }
  /** 指し示す手（手刀の形。親指が上・指先を d へ）。 */
  const pointing = (side, p, d, w) => ({ p, hold: 'flat', axis: [0, 1, 0], n: [side * d[2], 0, -side * d[0]], w });
  /** 手のひらを上にして、差し伸べる手。 */
  const offering = (side, p, d, w) => ({ p, hold: 'flat', n: [0, -1, 0], axis: [side * d[2], 0, -side * d[0]], w });
  /** 手のひらを前へ向けて、上げる手（待った）。 */
  const palm = (side, y, z, w, x = 0.2) => ({ p: [side * x, y, z], hold: 'flat', axis: [0, 1, 0], n: [0, 0, -1], w });
  /** 2 つの手の形を、重みで混ぜる（腕を組む → ほどく、など）。 */
  const blend = (a, b, k) => {
    if (k <= 0.001 || !b) return a;
    const out = {};
    for (const key of ['R', 'L']) {
      const p = a?.[key], q = b[key];
      if (!q) { out[key] = p; continue; }
      const wq = (q.w ?? 1) * k;
      out[key] = !p || (p.w ?? 1) < 0.01 ? { ...q, w: wq } : wq > (p.w ?? 1) ? { ...q, w: wq } : p;
    }
    return out;
  };
  const FOLD = (w) => ({ R: { p: [0.1, 1.06, 0.2], axis: [0.9, 0.3, 0.2], pole: [-0.7, -0.6, 0.2], w }, L: { p: [-0.1, 1.02, 0.215], axis: [-0.9, 0.3, 0.2], pole: [0.7, -0.6, 0.2], w } }); // 腕を組む
  const CLASP = (w) => ({ R: { p: [0.025, 0.86, 0.2], axis: [0.7, 0.5, 0.3], w }, L: { p: [-0.02, 0.89, 0.215], axis: [-0.7, 0.5, 0.3], w } }); // 前で手を重ねる

  return {
    group: g,
    look: (name) => (name === 'kashira' ? kashira.R : name === 'zushi' ? zushi : name === 'folk' ? folk[6].group : yogo.R).getWorldPosition(new THREE.Vector3()),
    update(st, c) {
      c.put(stone, STONE[0], STONE[1], 0.3, ZUSHI_YAW, true);
      // 人を置く
      const Y = st.yogo, K = st.kashira, Z = st.azukari;
      place(yogo, Y.s, c);
      place(kashira, K.s, c);
      place(azukari, Z.s, c);
      st.folk.forEach((m, i) => place(folk[i], m.s, c));
      pack.visible = Y.pack;

      // 厨子
      const z = st.zushi;
      c.put(zushi, z.p[0], z.p[1], z.p[2], z.yaw, true);
      zushi.userData.doors.forEach((d, i) => { d.rotation.y = (i ? 1 : -1) * 1.95 * z.open; });
      inner.material.opacity = 0.2 * z.glow * (0.86 + 0.14 * Math.sin(c.t * 2.3)); // 像の朱の衣と顔が、光に飛ばないように
      halo.material.opacity = 0.5 * z.glow * z.open;
      if (z.glow > 0.01) {
        const a = z.yaw * RAD;
        c.lamp(z.p[0] + 0.95 * Math.sin(a), z.p[1] + 0.95 * Math.cos(a), z.p[2] + 0.5, 8.5 * z.glow * (0.9 + 0.1 * Math.sin(c.t * 2.3)), { color: 0xffc06a, reach: 7, follow: true });
      }
      // 三方
      tray.visible = st.tray.on;
      glint.material.opacity = 0.9 * st.tray.glint;
      glint.scale.setScalar(0.25 + 0.5 * st.tray.glint);
      c.put(tray, st.tray.p[0], st.tray.p[1], st.tray.p[2] - 0.106, st.tray.yaw, true);

      // 与五兵衛
      {
        let hands = holding(yogo, zushi, ZG.out, Y.zOut, Y.zLinger, EMPTY) || holding(yogo, zushi, ZG.in, Y.zIn, Y.zFree, { R: [-0.15, 0.7, 0.42], L: [0.15, 0.7, 0.42] });
        if (!hands && Y.trayIn > 0.001) hands = holding(yogo, tray, TG.in, Y.trayIn);
        if (!hands) hands = pray(Y.pray);
        if (Y.point1 > 0.01) hands.R = offering(-1, [-0.36, 1.02, 0.44], [-0.42, -0.12, 0.9], Y.point1);
        if (Y.point2 > 0.01) hands.R = pointing(-1, [-0.14, 1.37, 0.53], [0.08, 0.24, 0.97], Y.point2);
        act(yogo, Y.s, { hands, stoop: Y.stoop, nod: Y.nod, bow: Y.bow, look: Y.look, stance: Y.crouch > 0.01 ? 'crouch' : undefined, depth: 0.85 * Y.crouch });
      }
      // 頭: 一幕は三方、二幕は証文（落としたあとは消し、三幕は手を合わせる）
      {
        sho.group.visible = K.shoOn;
        let hands = holding(kashira, tray, TG.out, K.trayOut, K.trayLinger, { R: [-0.132, OFFER[0], OFFER[1] - 0.05], L: [0.132, OFFER[0], OFFER[1] - 0.05] }) || {};
        if (K.shoOn) {
          // 証文: 右手で突きつける → 下げる → 両手で掲げる（カメラ側へ見せる）→ 裂いて左右に開く → 手を離して落とす
          const up = K.thrust, b = K.show, ap = K.apart * (1 - K.drop), dr = K.drop, fl = K.shoFall;
          const cx = lerp(lerp(-0.05, 0.03, up), 0, b), cy = lerp(lerp(0.96, 1.2, up), 1.27, b), cz = lerp(lerp(0.3, 0.52, up), 0.39, b) + 0.035 * K.shake * Math.sin(c.t * 11) - 0.06 * K.apart * (1 - dr);
          sho.group.position.set(cx, cy, cz);
          sho.group.rotation.set(lerp(-0.5 * (1 - up), 0, b), -lerp(0.75, 0.62, b) * (1 - dr) * (1 - 0.25 * K.apart), lerp(0.25 * (1 - up), 0, b), 'YXZ');
          halves.forEach((h, i) => {
            const s = i ? 1 : -1;
            // 握りの行く先（証文の座標）: そのまま → 外・少し上（大きく開く）→ 体のわきへ下ろして落とす
            const gx = s * (0.19 + (0.13 * ap + 0.06 * dr + 0.1 * fl) / SHO), gy = (0.05 * ap - 0.44 * dr - 0.78 * fl * fl) / SHO, gz = (-0.02 * ap - 0.2 * dr + 0.08 * fl) / SHO;
            h.rotation.set(0.9 * dr + 0.6 * fl, s * 0.4 * fl, -s * (0.34 * K.tear + 0.9 * dr + 0.5 * fl));
            h.position.set(gx, gy, gz).sub(v0.set(s * 0.19, 0, 0).applyEuler(h.rotation));
            grips[i].p.set(gx, gy, gz);
            grips[i].axis.set(0, 1, 0).applyEuler(h.rotation);
          });
          if (K.shoHold > 0.01) hands = kashira.grab(sho.group, { R: 'right', L: 'left' }, { R: K.shoHold, L: b * K.shoHold });
          if (K.halt > 0.01 && b < 0.5) hands.L = palm(1, 1.36, 0.43, K.halt * (1 - 2 * b));
        }
        if (K.pray > 0.01) hands = pray(K.pray);
        act(kashira, K.s, { hands: Object.keys(hands).length ? hands : undefined, stoop: K.stoop, nod: K.nod, bow: K.bow, look: K.look });
      }
      // 預かる人
      {
        const hands = holding(azukari, zushi, ZG.in, Z.zIn) || holding(azukari, zushi, ZG.out, Z.zOut, Z.zLinger, EMPTY) || pray(Z.pray);
        act(azukari, Z.s, { hands, stoop: Z.stoop, nod: Z.nod, bow: Z.bow, look: Z.look });
      }
      st.folk.forEach((m, i) => {
        // 手: わきに下げる・前で重ねる（一幕）・腕を組む（二幕のはじめ）→ 色めき立って、手が出る → 手を合わせる
        let hands = null;
        if (i % 2 === 0 || st.two) hands = blend(hands, CLASP(1), m.clasp * (1 - m.fuss));
        hands = blend(hands, FOLD(1), m.fold);
        if (m.fuss > 0.01) {
          const up = 0.06 * m.beat;
          const fuss = m.kind === 1 ? { R: palm(-1, 1.22 + up, 0.38, 1), L: palm(1, 1.22 - up, 0.38, 1) } // 両手を上げる（待て待て）
            : m.kind === 2 ? { R: pointing(-1, [-0.2, 1.18 + up, 0.5], [0, -0.1, 1], 1) } // 指さして、言い立てる
              : { R: offering(-1, [-0.24, 1.02 + up, 0.4], [-0.3, 0, 0.95], 1), L: offering(1, [0.24, 1.0 - up, 0.38], [0.3, 0, 0.95], 1) }; // 両手を広げる（どうする）
          hands = blend(hands, fuss, m.fuss);
        }
        if (m.pray > 0.01) hands = blend(null, pray(1), m.pray);
        act(folk[i], m.s, { hands: hands || undefined, stoop: m.stoop, nod: m.nod, bow: m.bow, look: m.look });
      });
    },
  };
}

export default {
  act: 'ichigami',
  info: { dur: DUR, stage: [-274, -116.5, 13], ref: { a: [-279.8, -111.8], yaw: 252 }, reach: 1.0, clear: [[-274, -116.5, 15]] },
  state, cam, hero, build,
  times: { ARR, G1, G2, BOW1, CUT, P1, P2, GO, ALARM, CALL, SHOW, TEAR, DROP, G3, BOW3, TOSTONE, PUT, OPEN, PRAY, DUR },
};
