// 伝説の景: 獅子頭の渡御・外加法師（ムカデのように廻る獅子）。
// 外加法師の天王の本殿前で、黒漆の獅子頭をかぶった先頭と、唐草の幕を頭上で支える 7 人の若者が立ち上がり、
// 口を打ち鳴らして拍子を踏み、鳥居をくぐって堀端の通りへ出て、城下町の方角へムカデのようにうねりながら練り歩く。
// 幕の下からそろう足並みの波と、見物の子どもたちの驚き・歓声を見せ、最後は道の先へ遠ざかりながら全部いっしょに薄れる。
import * as THREE from 'three';

import { shots } from '../legend_cam.js';
import {
  clamp, clamp01, hold, lerp, pulse, rise, sm, track, walker,
} from '../legend_core.js';
import { act, openHand, place, rigFigure } from '../legend_rig.js';
import { buildShishiTroupe, SHISHI_CYCLE, syncedTravel } from './lion_dance.js';

const DUR = 34;
const COUNT = 8;
const SPACING = 1.08;
const ID0 = 111;

const info = {
  dur: DUR, season: 'natsu',
  stage: [589.4, -96, 90],
  ref: { a: [589.4, -96], yaw: 246.6 },
  reach: 1.6,
  clear: [[589, -96, 18], [566, -85, 18], [548, -70, 22], [539, -52, 20]],
  zones: [[555, -72, 70]],
};

// 格子（out3d/v3/grid）で障害物・堀・屋根を避けて引いた道筋（舞台の局所 [lx, ly, dz]）:
// 本殿の前 [-2.4, -5.4] → 参道 → 鳥居の中央 [-10.5, -23.8] → 堀を避けて北西の広い通り → 城下町の方角 [-49.0, -51.9]
const KABOSHI_POINTS = [
  [-2.40, -5.40, 0.03],
  [-5.90, -13.40, 0.11],
  [-8.80, -19.90, 0.18],
  [-10.50, -23.80, 0.20], // 鳥居（幅 2.47 m）のまん中
  [-13.00, -28.40, 0.22],
  [-17.50, -35.40, 0.26],
  [-24.00, -43.80, 0.29],
  [-31.50, -46.90, 0.30],
  [-39.50, -49.90, 0.30],
  [-49.00, -51.90, 0.29],
];
const TR = track(KABOSHI_POINTS, { r: 2.2, look: 0.7 });
const TORII_S = 20.1;
const START_S = 8.8;

/**
 * 時刻 t における先頭の進行距離 lead（m）と速さ v（m/s）、拍子踏みの強さ stomp（0〜1）。
 * 0〜4.4 秒: 本殿前で立ち上がり・歯打ち・最初の拍子踏み
 * 4.4〜13.8 秒: 参道を進み鳥居をくぐる（8.8 → 27.6 m）
 * 13.8〜17.6 秒: 鳥居を抜けた広場で全員が拍子踏み＆見物の子どもへ威嚇
 * 17.6〜34.0 秒: 堀端の広い通りを城下町の方角へ大きくうねりながら練り歩く（27.6 → 59.4 m）
 */
function marchProfile(t) {
  const f = (x) => x * x * x - 0.5 * x * x * x * x;
  const seg = (u, len, v) => {
    const ramp = Math.min(0.65, len / v);
    const T = len / v + ramp;
    if (u <= 0) return { d: 0, v: 0, T };
    if (u >= T) return { d: len, v: 0, T };
    const a = u < ramp ? ramp * f(u / ramp) : ramp * 0.5 + Math.min(u, T - ramp) - ramp;
    const b = u > T - ramp ? ramp * (0.5 - f((T - u) / ramp)) : 0;
    return { d: v * (a + b), v: v * Math.min(sm(u / ramp), sm((T - u) / ramp)), T };
  };
  const leg1 = seg(t - 4.4, 18.8, 2.15);
  const leg2 = seg(t - 17.6, 31.8, 2.05);
  const lead = START_S + leg1.d + leg2.d;
  const v = leg1.v + leg2.v;
  const stomp1 = hold(t, 2.9, 3.25, 3.95, 4.3);
  const stomp2 = hold(t, 13.9, 14.3, 16.9, 17.35);
  return { lead, v, stomp: Math.max(stomp1, stomp2), stomp1, stomp2 };
}

/** 道筋上の距離 s にムカデの大きな S 字うねりを重ねる（鳥居の前後 3.8 m は柱に当たらないよう真っ直ぐ抜ける）。 */
function snakeAt(s, t, swayGain) {
  const p = TR.at(clamp(s, 0.2, TR.len - 0.2));
  const toriiSafe = 1 - pulse(s, TORII_S, 3.8);
  // 鳥居のあとの広い通りではうねりを大きく（1.18 m）してムカデの迫力を強調！
  const wide = lerp(0.85, 1.05, rise(s, TORII_S + 2.5, TORII_S + 8.0));
  const amp = wide * swayGain * toriiSafe;
  const phase = s * 0.46 - t * 0.4;
  const lat = amp * Math.sin(phase);
  const dlat = amp * 0.46 * Math.cos(phase);
  const yaw = p.yaw + (Math.atan2(dlat, 1) * 180) / Math.PI;
  return { x: p.x + p.nx * lat, y: p.y + p.ny * lat, z: p.z, yaw };
}

// 見物人たち: 鳥居を抜けた先で驚き・拍手し、終盤は城下町へ向かう獅子の脇・奥を並んで付いて歩き、最後まで祭のにぎわいを映す
const boy1 = walker({ at: [-14.2, -30.2], yaw: 110, t: 0 }, [
  { until: 11.4 },
  // 獅子が鳥居から迫って大口を開けると驚いて北東の空き地へ数歩走る
  { go: [[-16.4, -29.0], [-17.4, -27.8]], speed: 2.3, run: true },
  { face: [-14.2, -31.0] },
  { until: 21.8 },
  // 獅子のすぐ北東脇を追いかけ、終盤の後ろ姿カット（30〜34 秒）で獅子の右脇に並んで手を振る
  { go: [[-17.2, -34.2], [-23.8, -41.4], [-34.0, -44.8], [-43.2, -47.6]], speed: 2.35 },
  { face: [-49.5, -51.8] },
]);
const girl1 = walker({ at: [-18.2, -32.2], yaw: 130, t: 0 }, [
  { until: 15.0 },
  { face: [-15.0, -31.0] },
  { until: 24.4 },
  { go: [[-24.4, -43.4], [-33.2, -46.0], [-40.6, -48.2]], speed: 2.0 },
  { face: [-49.0, -51.6] },
]);
const mom1 = walker({ at: [-19.2, -32.8], yaw: 135, t: 0 }, [
  { until: 15.0 },
  { face: [-15.0, -31.0] },
  { until: 25.0 },
  { go: [[-24.8, -44.2], [-32.4, -46.9], [-39.0, -49.0]], speed: 1.9 },
  { face: [-48.5, -51.4] },
]);
const boy2 = walker({ at: [-31.0, -44.2], yaw: 170, t: 0 }, [
  { until: 23.5 },
  { go: [[-34.2, -44.6]], speed: 2.2, run: true },
  { face: [-35.0, -48.5] },
  { until: 27.6 },
  // 獅子の先頭近くの脇を一緒に城下町の方角へ駆け歩き、手を振る
  { go: [[-42.0, -47.6], [-48.5, -49.2]], speed: 2.2 },
  { face: [-50.5, -51.9] },
]);

function state(t) {
  const { lead, v, stomp, stomp2 } = marchProfile(t);
  const moving = v > 0.08;
  const swayGain = rise(t, 4.4, 6.2);

  // 拍子踏みのリズム（1 秒に 2.2 拍、全員で右・左と力強く足踏みして腰を落とす）
  const beat = Math.sin(t * Math.PI * 2.2);
  const stompDrop = stomp * (0.12 + 0.06 * Math.abs(beat));
  const rFootUp = stomp * Math.max(0, beat) * 0.15;
  const lFootUp = stomp * Math.max(0, -beat) * 0.15;

  const poses = [];
  for (let i = 0; i < COUNT; i++) {
    const wake = rise(t, 0.5 + i * 0.15, 1.9 + i * 0.15);
    const crouchDepth = 0.68 * (1 - wake);
    const s = lead - i * SPACING;
    const pt = snakeAt(s, t, swayGain);
    const walkTravel = syncedTravel(lead - START_S, ID0 + i, i, 0.15, SHISHI_CYCLE);
    const stoop = (i === 0 ? 0.15 : 0.24) + stomp * 0.08 + (1 - wake) * 0.15;
    poses.push({
      x: pt.x,
      y: pt.y,
      z: 0,
      yaw: pt.yaw,
      travel: walkTravel,
      stride: moving ? clamp01(v / 1.4) : 0,
      stoop,
      drop: stompDrop,
      stance: crouchDepth > 0.02 ? 'crouch' : undefined,
      depth: crouchDepth,
      feet: stomp > 0.05 && !moving ? [[-0.14, rFootUp], [0.16, lFootUp]] : undefined,
      sidestep: !moving,
    });
  }

  // 獅子頭（先頭の人が両手で操る）
  const wakeSnap = hold(t, 1.4, 1.8, 3.2, 3.6);
  const toriiDuck = pulse(lead, TORII_S, 2.2);
  const jawBase = moving ? 0.22 + 0.52 * Math.pow(Math.abs(Math.sin(t * 3.4)), 1.5) : 0.12;
  const jawSnap = (wakeSnap + stomp2) * Math.pow(Math.abs(Math.sin(t * 6.8)), 1.2);
  const lion = {
    jaw: clamp01(Math.max(jawBase, jawSnap)),
    turn: 0.28 * Math.sin(t * 2.1) * (1 - toriiDuck * 0.8) + (wakeSnap * 0.38 + stomp2 * 0.58) * Math.sin(t * 3.8),
    nod: -0.26 * (1 - rise(t, 0.8, 2.2)) + 0.30 * toriiDuck + 0.20 * stomp * Math.sin(t * Math.PI * 2.2) + 0.08 * Math.sin(t * 2.8),
    roll: 0.16 * Math.sin(t * 1.9) * (1 - toriiDuck * 0.7) + stomp2 * 0.26 * Math.sin(t * 3.8 + 0.6),
  };

  const b1 = boy1(t), g1 = girl1(t), m1 = mom1(t), b2 = boy2(t);
  const clap1 = hold(t, 12.2, 12.7, 19.2, 20.0) + hold(t, 28.0, 28.6, 33.4, 34.0) * 0.85;
  const startle1 = pulse(t, 11.4, 0.7);
  const wave1 = hold(t, 27.5, 28.2, 33.2, 34.0);
  const wave2 = hold(t, 24.5, 25.0, 33.2, 34.0);

  return {
    poses,
    lion,
    folk: [
      { s: b1, startle: startle1, clap: 0, wave: wave1 },
      { s: g1, startle: 0, clap: clamp01(clap1), wave: 0 },
      { s: m1, startle: 0, clap: clamp01(clap1) * 0.65, wave: 0 },
      { s: b2, startle: pulse(t, 23.5, 0.6), clap: 0, wave: wave2 },
    ],
    fade: hold(t, 0, 1.0, DUR - 2.6, DUR),
  };
}

function headAim(t) {
  const { lead } = marchProfile(t);
  const p = TR.at(clamp(lead, 0.2, TR.len - 0.2));
  return [p.x, p.y, p.z + 1.25];
}

function midAim(t) {
  const { lead } = marchProfile(t);
  const p = TR.at(clamp(lead - 2.4, 0.2, TR.len - 0.2));
  return [p.x, p.y, p.z + 1.0];
}

// カメラ:
// 0〜4.4 秒: 黒漆の獅子頭の顔が枠の高さの 1/3〜1/2 に迫る望遠クローズアップ（dist 4.8, lens 2.40）で、立ち上がりと歯打ちを見せる
// 4.4〜12.4 秒: 鳥居をくぐり抜けて迫ってくる獅子を従来の 1.7 倍以上のサイズ（dist 6.8, lens 2.05）で大きく捉える
// 12.4〜18.0 秒: 広場で全員が拍子を踏む姿を低い横斜め目線（az=158°, el=5.5°）で捉え、16 本の足並みと見物の母子を見せる
// 18.0〜25.5 秒: 堀端の広い通りを S 字に大きくうねり進むムカデ獅子を斜め前から追う
// 25.5〜34.0 秒: 後ろ斜め（az=88°→82°）へ回り込み、最後まで獅子を枠のまん中に据え続け、付いて歩く見物の子どもたちと城下町へ遠ざかるにぎわいで終える
const cam = shots([
  { t: 0, at: headAim, dist: 5.2, az: 196, el: 4.5, lens: 2.35 },
  { t: 4.0, at: headAim, dist: 4.9, az: 194, el: 4.0, lens: 2.42 },
  { t: 7.4, at: headAim, dist: 6.4, az: 179, el: 6.0, lens: 2.00 },
  { t: 10.8, at: headAim, dist: 6.8, az: 188, el: 6.0, lens: 2.05 },
  { t: 14.6, at: midAim, dist: 8.2, az: 158, el: 5.5, lens: 1.90 },
  { t: 17.8, at: midAim, dist: 8.6, az: 162, el: 6.0, lens: 1.85 },
  { t: 22.8, at: midAim, dist: 9.6, az: 172, el: 8.5, lens: 1.72 },
  { t: 27.6, at: midAim, dist: 10.6, az: 112, el: 9.5, lens: 1.65 },
  { t: 31.2, at: midAim, dist: 11.2, az: 90, el: 9.5, lens: 1.62 },
  { t: 34.0, at: midAim, dist: 11.8, az: 86, el: 10.0, lens: 1.58 },
], { sigma: 0.45, follow: 0.75 });

function hero(t) {
  const p = t < 13.5 ? headAim(t) : midAim(t);
  return { at: [p[0], p[1], p[2] + 0.05], facing: null, pin: headAim(t) }; // 狭い画面では、獅子の頭を枠に入れる
}

function build() {
  const group = new THREE.Group();
  const troupe = buildShishiTroupe({ variant: 0, count: COUNT, id0: ID0, seed: 2 });
  group.add(troupe.group);

  const folk = [
    rigFigure({ role: 'kodomo', id: 201, seed: 1, detail: true }),
    rigFigure({ role: 'kodomo', body: 'onnanoko', id: 202, seed: 2, detail: true }),
    rigFigure({ role: 'onna', id: 203, seed: 3, detail: false }),
    rigFigure({ role: 'kodomo', id: 204, seed: 4, detail: false }),
  ];
  folk[0].group.userData.label = '見物の子1';
  folk[1].group.userData.label = '見物の子2';
  folk[2].group.userData.label = '見物の母';
  folk[3].group.userData.label = '見物の子3';
  group.add(...folk.map((f) => f.group));

  return {
    group,
    look: (name) => troupe.look(name),
    update(st, c) {
      troupe.update(st.poses, st.lion, c);
      st.folk.forEach((p, i) => {
        const f = folk[i];
        const k = f.spec.h;
        place(f, p.s, c);
        const hands = {};
        if (p.clap > 0.02) {
          const cl = 0.04 + 0.08 * Math.abs(Math.sin(c.t * 9.5 + i));
          hands.R = openHand(-1, [-cl * k, 1.05 * k, 0.28 * k], [0, 0.6, 1], [1, 0, 0], { w: p.clap });
          hands.L = openHand(1, [cl * k, 1.05 * k, 0.28 * k], [0, 0.6, 1], [-1, 0, 0], { w: p.clap });
        } else if (p.startle > 0.02) {
          hands.R = openHand(-1, [-0.18 * k, 1.24 * k, 0.24 * k], [0, 1, 0], [0, 0, 1], { w: p.startle });
          hands.L = openHand(1, [0.18 * k, 1.24 * k, 0.24 * k], [0, 1, 0], [0, 0, 1], { w: p.startle });
        } else if (p.wave > 0.02) {
          const wv = 0.09 * Math.sin(c.t * 8.0);
          hands.R = openHand(-1, [(-0.22 + wv) * k, 1.42 * k, 0.16 * k], [0, 1, 0], [0, 0, 1], { w: p.wave });
        }
        act(f, p.s, {
          hands: Object.keys(hands).length ? hands : undefined,
          nod: p.clap * 0.25 * Math.sin(c.t * 4.8) - p.startle * 0.3,
        });
      });
    },
  };
}

export default { act: 'shishi', info, state, cam, hero, build };
