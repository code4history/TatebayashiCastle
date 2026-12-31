// 井戸から水をくむ動き（釣瓶の桶を縄で上げて、手桶へあける）。台所と勝手で使い回す。three.js に頼らない。
import { Mochi, smooth, toward, unit } from './people_shiro_goten_kata.js';

const NAWA = 2.0, // 縄を下ろす深さ
  st = (p, f, n, hold = 'hira') => ({ stage: true, p, f, n, hold });
/**
 * 人 y が、井戸 [x, z] へ向かって立つ場。U は、井戸から人のほうへの向き（長さ 1）。things に、釣瓶を足す。
 * 返り値: { IDO: 立つ所, muki: 向き, YO: 人の左, MA: 人の前, kumu(t0, B, k): 1 杯くんで、点 B（右なら k = 1・左なら −1）の桶へあける。あけ始めは t0 + 10.3、返り値は終わる時刻 }。
 */
export function ido(y, things, [ix, iz], U, yuka) {
  const IDO = [ix + 0.98 * U[0], iz + 0.98 * U[2]], muki = toward(IDO, [ix, iz]), YO = [Math.cos(muki), 0, -Math.sin(muki)], MA = [Math.sin(muki), 0, Math.cos(muki)], tsuru = new Mochi('tsurubeoke', null, {}, y), kai = [];
  things.push(tsuru);
  tsuru.shape = (u) => { const q = kai.filter(([v]) => v - 0.1 <= u).at(-1); return { nawa: q && u < q[0] + 8.1 ? Math.max(0.05, 0.03 + q[1](u)) : 0.02 }; };
  const kumu = (t0, B, k0) => {
    const R0 = [ix + 0.4 * U[0], 0, iz + 0.4 * U[2]], y0 = () => yuka(ix, iz), sage = (u) => { const v = u - t0; return v < 2.6 ? NAWA * smooth(v / 2.6) : v < 3.4 ? NAWA : NAWA * (1 - Math.min(1, (Math.floor((v - 3.4) / 0.9) + smooth(((v - 3.4) % 0.9) / 0.72)) / 5)); },
      at = (u) => ({ p: [R0[0], y0() + 0.86 - sage(u), R0[2]], y: [0, 1, 0], z: YO });
    tsuru.put(t0 - 0.05, { on: at });
    kai.push([t0, sage]);
    (y.oto.ochi ||= []).push(t0 + 2.6); // 音: 釣瓶が水に着く・縄をたぐる 5 手・手桶へあける
    (y.oto.taguru ||= []).push(...[0, 1, 2, 3, 4].map((i) => t0 + 3.4 + 0.9 * i));
    (y.oto.akeru ||= []).push(t0 + 8.1 + 1.4);
    y.trunk(t0 - 0.4, 0.5, { lean: 0.34, curl: 0.09 });
    y.look(t0 - 0.4, 0.5, [0, 0.72, 0]);
    // 縄をたぐる手: 右と左が、代わる代わる
    for (const [sd, k, f0] of [['R', 1, 0], ['L', -1, 0.5]]) y.hand(sd, t0 - 0.4, 0.4, (u) => { const v = u - t0, ph = ((((v - 3.4) / 1.8 + f0) % 1) + 1) % 1, h = v < 3.4 ? 1.12 + 0.05 * Math.sin(v * 8 + f0 * 6.3) : 1.0 + 0.32 * (ph < 0.5 ? 1 - smooth(ph / 0.5) : smooth((ph - 0.5) / 0.5)); return st([R0[0] - k * 0.03 * YO[0], y0() + h, R0[2] - k * 0.03 * YO[2]], unit([k * 0.7 * YO[0] + 0.5 * MA[0], 0.2, k * 0.7 * YO[2] + 0.5 * MA[2]]), unit([k * 0.5 * YO[0] - 0.3 * MA[0], -0.4, k * 0.5 * YO[2] - 0.3 * MA[2]]), 'kobushi'); });
    // 桶を両手で取り、わきの手桶へ傾ける
    const A = t0 + 8.1, MOTSU = (u) => { const b = B(), w = smooth((u - A - 0.5) / 0.9), p = [R0[0], y0() + 0.86, R0[2]], e = [b[0] + 0.1 * MA[0] - k0 * 0.02 * YO[0], b[1] + 0.52, b[2] + 0.1 * MA[2] - k0 * 0.02 * YO[2]], tilt = smooth((u - A - 1.4) / 0.7) * (1 - smooth((u - A - 2.6) / 0.45)); return { p: p.map((v, i) => v + (e[i] - v) * w), y: unit([-MA[0] * 1.5 * tilt, 1 - 0.7 * tilt, -MA[2] * 1.5 * tilt]), z: YO }; };
    tsuru.put(A, { on: MOTSU });
    for (const [sd, k] of [['R', 1], ['L', -1]]) y.hand(sd, A - 0.1, 0.5, (u) => { const f = MOTSU(u); return st(f.p.map((v, i) => v + 0.12 * f.y[i] - k * 0.13 * YO[i]), unit([MA[0] * 0.8, -0.4, MA[2] * 0.8]), YO.map((v) => k * v)); });
    y.trunk(A + 0.3, 0.9, { lean: 0.9, curl: 0.14, twist: -k0 * 0.7 });
    y.pose(A + 0.3, 0.9, { hip: [0, 0.66, -0.12], pelvis: 0.25 });
    y.look(A + 0.3, 0.6, [-k0 * 0.4, 0.6, 0]);
    tsuru.put(A + 3.3, { on: at }, 0.3);
    tsuru.put(A + 3.62, null);
    y.trunk(A + 3.2, 0.7, { lean: 0.3, curl: 0.08, twist: 0 });
    y.pose(A + 3.2, 0.7, 'sugu');
    y.te('RL', A + 3.5, 0.5, 'waki');
    return A + 4.1;
  };
  return { IDO, muki, YO, MA, kumu };
}
