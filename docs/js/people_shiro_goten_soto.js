// 城内の外回り: 本丸の見廻り 4 人（昼も夜も。夜は提灯を提げる）・三の丸の物見の番 1 人・八幡宮でお百度を踏む侍と、社人 2 人。three.js に頼らない。
//
// もとにした記録: 本丸・籾蔵・井戸・本城門・八幡宮・唐門・鳥居は、秋元図と設計図の所。物見は絵馬と、藤牧の「於三ノ丸物見ヨリ本丸ヲ望ム」（市史）。だれが・どう廻ったかは演出。
import { Mochi, Nin, furu, kaoOf, nigiru, smooth, te, toward, unit, wrap } from './people_shiro_goten_kata.js';
import { jimen } from './people_shiro_goten_ma.js';
import { Ayumi, toru, wa } from './people_shiro_goten_michi.js';
import { houkiOf, houkiTe, sageru } from './people_shiro_goten_niwa.js';
import { mood } from './people_still.js';

const PI = Math.PI,
  jimenNo = (x, z) => (jimen.at ? jimen.at(x, z) : 0),
  narabu = (who, things) => {
    for (const y of Object.values(who)) for (const m of Object.values(y.keys)) m.sort((p, q) => p.t0 - q.t0);
    for (const m of things) m.keys.sort((p, q) => p.t - q.t);
  },
  karada = (y, p, dY, dZ) => (t) => { const w = y.whereAt(t); return { p: Nin.stage(w, p), y: Nin.dirStage(w, dY), z: Nin.dirStage(w, dZ) }; },
  ASHI = { cloth: 0x27384f, happi: 0xe8e2d2, hem: 0.36, suneiro: 0x232a38, momo: 0x232a38, sleeve: 0.13, sodeguchi: 0.1, sho: true, obi: 0x3a3630, hakimono: 'waraji', kaburi: 'jingasa' };

// ================================================================ 本丸の見廻り
/** 筋: 組頭の侍を先に、槍・六尺棒の足軽 3 人が 1 列で廻る。籾蔵の錠をあらため、井戸をのぞき、塀ぎわで外をうかがい、本城門の番人と会釈する。 */
export const mimawari = (() => {
  const LOOK = {
    kashira: { seed: 4, gray: 0.35, cloth: 0x3c4048, haori: 0x2b3036, lower: 0x50544c, stripe: 0x42463f, hem: 0.72, suneiro: 0x2a3140, dai: true, sho: true, ogi: true, tabi: 0x3a4a5e, mon: true, wide: 1.03 },
    yari: { seed: 1, ...ASHI },
    bo1: { seed: 3, ...ASHI, h: 0.98 },
    bo2: { seed: 5, ...ASHI, h: 1.01, wide: 0.97 },
  };
  const memo = new WeakMap(), AIDA = { kashira: 0, yari: 1.7, bo1: 3.1, bo2: 4.5 }, V = 0.95;
  const cast = (g) => { const m = memo.get(g.michi) ?? memo.set(g.michi, {}).get(g.michi), k = mood.night ? 'yoru' : 'hiru'; return (m[k] ??= make(g, !!mood.night)); };
  const make = (g, yoru) => {
    const MACHI = { kura: 12.5, ido: 11, hei: 9, mon: 5 }, who = {}, things = [], { road, S, L, len: LEN, stops } = wa(g.michi, { v: V, hajime: 15, tomaru: g.tomaru.map(([s, naze, x, z]) => ({ s, naze, at: [x, z], long: MACHI[naze] })) });
    for (const [name, aida] of Object.entries(AIDA)) {
      const h = LOOK[name].h ?? 1, okure = 0.09 * aida, A = new Ayumi(road, S, { iki: false, aida, okure, yoko: () => (name === 'kashira' ? 0 : 0.12 * (name === 'bo1' ? 1 : -1)), step: 0.52 * h }), mae = stops.at(-1), d0 = mae.s - aida, [x, z] = A.at(d0),
        y = (who[name] = new Nin({ x, z, a: A.muki(d0), shisei: 'sugu', h, yuka: jimenNo, haku: true, karada: { lean: 0.05, curl: 0.04 }, kao: [0, 0.04, 0] }));
      const mono = name === 'kashira' ? null : new Mochi(name === 'yari' ? 'yari' : 'bo', null, { seed: 1 }, y), TATE = karada(y, name === 'yari' ? [-0.27, 1.22, 0.12] : [-0.27, 0.13, 0.12], [0.01, 1, 0.06], [0, -0.06, 1]), OKU = karada(y, name === 'yari' ? [-0.29, 1.1, 0.17] : [-0.29, 0, 0.17], [0.012, 1, -0.03], [0, 0.03, 1]);
      const teNo = (high) => (t) => { const f = mono.frame(t), w = y.whereAt(t); return nigiru('R', f.p.map((v, i) => v + (name === 'yari' ? high - 1.1 : high) * f.y[i]), f.y, [Math.cos(w.a) + 0.5 * Math.sin(w.a), 0, -Math.sin(w.a) + 0.5 * Math.cos(w.a)]); };
      if (mono) {
        mono.keys[0].at = { on: TATE };
        y.keys.R[0].v = teNo(1.05);
        things.push(mono);
      }
      const aruki = (t) => {
        y.trunk(t, 0.45, y.todoku({ lean: 0.055, curl: 0.04 }));
        y.look(t, 0.6, [0, 0.03, 0]);
        if (!mono) y.hand('R', t, 0.45, yoru ? CHOCHIN_TE : furu('R', 0.6));
        y.hand('L', t, 0.45, name === 'kashira' ? te('koiguchi', 'L') : furu('L', 0.8));
      };
      // 夜: 組頭は、右の手に提灯
      const CHOCHIN_TE = { p: [-0.24, 0.98, 0.3], f: [0.05, -0.25, 1], n: [1, 0, 0.1], hold: 'kobushi', pole: [-0.7, -0.7, -0.2] };
      if (!mono && yoru) {
        const lamp = new Mochi('chochin', null, {}, y);
        lamp.keys[0].at = { on: (t) => { const q = y.core(t), p = Nin.stage(q.where, q.R.p), d = Nin.dirStage(q.where, unit([0.05, 0.12, 1])); return { p, y: [0, 1, 0], z: d }; } };
        things.push(lamp);
        y.keys.R[0].v = CHOCHIN_TE;
      }
      let d = d0, t = mae.t1 - LEN + okure - 0.5; // 前の周の、おしまいの止まり所から
      aruki(t - 0.1);
      const go = (B, t1) => { A.aruku(y, d, B, t, t1); y.pose(t - 0.05, 0.4, 'sugu'); d = B; };
      for (const q of stops) {
        const a = q.t0 + okure + 0.5, b = q.t1 + okure - 0.5;
        go(q.s + L - aida, a);
        y.trunk(a - 0.1, 0.5, { lean: 0.04, curl: 0.04 });
        if (mono) (mono.put(a, { on: OKU }, 0.3), y.hand('L', a, 0.5, te('waki', 'L')), (y.oto.ishizuki ||= []).push(a + 0.3)); // 音: 石突・棒の先が、地に着く
        shigusa(y, name, q, a, b, { TATE, OKU, mono, teNo, who, yoru });
        t = b;
        if (mono) mono.put(b - 0.5, { on: TATE }, 0.5);
        aruki(b - 0.1);
        y.first = 'L';
      }
      go(stops[0].s + 2 * L - aida, stops[0].t0 + LEN + okure + 0.5);
    }
    narabu(who, things);
    return { who, things, len: LEN, marks: { stops: stops.map((q) => [q.naze, +q.t0.toFixed(1)]) } };
  };
  /** 止まった所での、しぐさ。 */
  const shigusa = (y, name, q, a, b, { TATE, OKU, mono, who, yoru }) => {
    const [x, z] = q.at, a0 = y.a, home = [y.x, y.z], muki = Math.atan2(x - y.x, z - y.z), kata = Math.max(-1.1, Math.min(1.1, wrap(muki - a0)));
    if (q.naze === 'kura' || q.naze === 'ido') {
      const yaku = q.naze === 'kura' ? 'bo1' : 'bo2';
      if (name === yaku) {
        // 棒を提げて歩み寄り、錠を引いてみる・井戸をのぞき込む
        y.look(a + 0.4, 0.5, [kata, 0, 0]);
        mono.put(a + 1.0, { on: TATE }, 0.3);
        const D = Math.hypot(x - y.x, z - y.z), go = Math.min(1.9, D - (q.naze === 'kura' ? 0.62 : 1.05)), p = [y.x + ((x - y.x) / D) * go, y.z + ((z - y.z) / D) * go];
        let s = toru(y, a + 1.1, [p], { v: 1.0, step: 0.46 });
        mono.put(s, { on: OKU }, 0.25);
        if (q.naze === 'kura') {
          y.trunk(s, 0.6, { lean: 0.22, curl: 0.06 });
          y.look(s, 0.5, [0, 0.25, 0]);
          y.hand('L', s, 0.55, { p: [0.06, 1.02, 0.43], f: [-0.1, 0.05, 1], n: [-0.7, -0.5, 0], hold: 'kobushi', pole: [0.9, -0.7, 0] });
          for (const u of [s + 0.75, s + 1.15]) (y.trunk(u, 0.12, { lean: 0.12, curl: 0.04 }), y.trunk(u + 0.14, 0.2, { lean: 0.22, curl: 0.06 }));
          (y.oto.jo ||= []).push(s + 0.8); // 音: 錠を引く
        } else {
          y.trunk(s, 0.7, { lean: 0.62, curl: 0.1 });
          y.look(s, 0.6, [0, 0.6, 0]);
          y.hand('L', s, 0.6, { p: [0.16, 0.9, 0.42], f: [0, -0.5, 0.85], n: [0, -0.85, -0.5], hold: 'hira', pole: [0.9, -0.3, 0] });
        }
        s += 1.7;
        y.trunk(s, 0.6, { lean: 0.05, curl: 0.04 });
        y.te('L', s, 0.5, 'waki');
        miru(y, s, who.kashira);
        y.look(s + 0.7, 0.3, [0.3, 0.3, 0]);
        y.say(s + 0.4, s + 1.1, { big: 0.5 });
        mono.put(s + 0.5, { on: TATE }, 0.3);
        s = y.turn(s + 0.8, Math.atan2(home[0] - y.x, home[1] - y.z), 0.8);
        s = toru(y, s, [home], { v: 1.1, step: 0.46 });
        y.turn(s, a0, 0.7);
        mono.put(s + 0.1, { on: OKU }, 0.4);
      } else if (name === 'kashira') {
        y.turn(a + 0.2, a0 + kata, 0.8);
        y.hand('R', a + 0.5, 0.6, yoru ? { p: [-0.2, 1.22, 0.42], f: [0.05, 0.1, 1], n: [1, 0, 0.1], hold: 'kobushi', pole: [-0.7, -0.7, -0.2] } : { p: [-0.12, 1.16, 0.46], f: [0.1, 0.0, 1], n: [0.8, -0.5, 0], hold: 'hira', pole: [-0.9, -0.6, 0] }); // 指図する・提灯を掲げる
        y.say(a + 0.7, a + 1.6, { big: 0.5 });
        if (!yoru) y.te('R', a + 2.2, 0.6, 'waki');
        y.look(a + 0.8, 0.5, { to: [x, z, 1.1] });
        y.look(b - 2.6, 0.3, [0, 0.28, 0]);
        y.look(b - 2.3, 0.3, [0, 0.04, 0]);
        y.turn(b - 1.4, a0, 0.8);
      } else {
        y.look(a + 0.5, 0.7, [kata * 0.8, 0.04, 0]);
        y.look(a + 4, 0.8, [-kata * 0.7, 0.0, 0]);
        y.look(b - 2, 0.7, [0, 0.03, 0]);
      }
    } else if (q.naze === 'hei') {
      // 塀ぎわで、外をうかがう
      const s = y.turn(a + 0.1 * (name.length % 3), a0 + kata, 0.8);
      y.look(s, 0.7, [0.45, -0.04, 0]);
      y.look(s + 2.2, 1.0, [-0.45, -0.04, 0]);
      if (name === 'kashira' && !yoru) {
        y.hand('R', s + 0.2, 0.5, { p: [-0.07, 1.545, 0.17], f: [0.85, 0.1, 0.25], n: [0.15, -0.95, 0.25], hold: 'hira', pole: [-0.95, -0.2, 0.2] });
        y.te('R', s + 4.2, 0.6, 'waki');
      }
      y.look(s + 4.6, 0.6, [0, 0.03, 0]);
      y.turn(b - 1.2, a0, 0.8);
    } else {
      // 門の番人と、会釈
      y.look(a, 0.5, { to: [x, z, 1.4] });
      y.trunk(a + 0.7, 0.5, { lean: name === 'kashira' ? 0.16 : 0.3, curl: 0.05 });
      y.trunk(a + 1.6, 0.6, { lean: 0.04, curl: 0.04 });
      y.look(a + 2.4, 0.6, [0, 0.03, 0]);
    }
  };
  const miru = (y, t, to) => y.look(t, 0.5, (s) => ({ to: kaoOf(to, s), max: 1.2 }));
  return { LOOK, ORDER: Object.keys(LOOK), ame: { kasa: (C, g, name) => (name === 'kashira' ? () => 1 : null) }, cast };
})();

// ================================================================ 物見の番（88 秒）
/** 筋: 上の階の縁を、東 → 南 → 西 → 北と廻り、欄干に手を置いて、遠くを見る。東（本丸）では、小手をかざして、人の数をかぞえる。北では、あくびをひとつ。 */
export const monomi = (() => {
  const LOOK = { ban: { seed: 2, ...ASHI, kaburi: undefined, gray: 0.2, uchi: true } }, memo = new WeakMap();
  const cast = (g) => memo.get(g.heya) ?? memo.set(g.heya, make(g)).get(g.heya);
  const make = (g) => {
    const [w, d, taka] = g.heya, X = w / 2 + 0.36, Z = d / 2 + 0.36, yuka = () => taka, y = new Nin({ x: X, z: 0.6, a: PI / 2, shisei: 'sugu', h: LOOK.ban.h ?? 1, yuka, karada: { lean: 0.16, curl: 0.05 }, kao: [0, 0.02, 0] }), RAN = 0.85,
      YOKO = (k) => ({ p: [k * 0.24, RAN + 0.045, 0.3], f: [-k * 0.25, -0.15, 0.95], n: [0, -1, 0], hold: 'hira', free: true, pole: [k * 1, -0.1, -0.4] });
    y.keys.R[0].v = YOKO(-1);
    y.keys.L[0].v = YOKO(1);
    const nozomu = (t, a, long, kou) => {
      // 欄干に手を置いて、右から左へ見渡す
      let s = y.turn(t, a, 0.7);
      y.hand('R', s - 0.2, 0.6, YOKO(-1));
      y.hand('L', s - 0.2, 0.6, YOKO(1));
      y.trunk(s - 0.2, 0.7, { lean: 0.16, curl: 0.05 });
      y.look(s, 0.8, [-0.6, 0.06, 0]);
      y.look(s + 1.6, 2.6, [0.6, 0.06, 0]);
      kou?.(s + 3.6);
      y.look(s + long - 1.2, 0.7, [0, 0.08, 0]);
      return s + long;
    }, yuku = (t, pts) => {
      y.trunk(t, 0.5, y.todoku({ lean: 0.05, curl: 0.04 }));
      for (const s of 'RL') y.hand(s, t, 0.45, furu(s, 0.7));
      y.look(t, 0.6, [0.15, 0.04, 0]);
      return toru(y, t, pts, { v: 0.85, step: 0.44, r: 0.35 });
    };
    // 東（本丸のほう）
    let t = nozomu(0.6, PI / 2, 15, (s) => {
      y.hand('R', s, 0.5, { p: [-0.07, 1.545, 0.17], f: [0.85, 0.1, 0.25], n: [0.15, -0.95, 0.25], hold: 'hira', pole: [-0.95, -0.2, 0.2] });
      y.look(s, 0.5, [0.25, 0.1, 0]);
      y.trunk(s, 0.6, { lean: 0.26, curl: 0.05 });
      // 人の数を、指で折ってかぞえる
      y.hand('L', s + 2.4, 0.6, (u) => ({ p: [0.12, 1.13 + 0.012 * Math.sin((u - s) * 7), 0.33], f: [-0.2, 0.75, 0.6], n: [-0.4, 0.3, -0.85], hold: Math.floor((u - s) * 1.1) % 2 ? 'tsumami' : 'hira', pole: [0.9, -0.7, 0] }));
      y.say(s + 2.8, s + 6.4, { big: 0.2, rate: 1.2 });
      y.look(s + 6.8, 0.3, [0.2, 0.3, 0]);
      y.look(s + 7.1, 0.4, [0.1, 0.08, 0]);
      y.te('RL', s + 7.2, 0.6, 'waki');
    });
    t = yuku(t, [[X, Z], [0.8, Z]]);
    t = nozomu(t, 0, 8);
    t = yuku(t, [[-X, Z], [-X, 0.4]]);
    t = nozomu(t, -PI / 2, 8);
    t = yuku(t, [[-X, -Z], [-0.6, -Z]]);
    t = nozomu(t, PI, 10, (s) => {
      y.hand('R', s, 0.6, { p: [-0.03, 1.4, 0.165], f: [0.85, 0.45, 0], n: [0.1, 0.1, -1], hold: 'hira', pole: [-0.9, -0.5, 0.1] });
      y.aku(s + 0.3, s + 2.2, 0.9);
      y.lids(s + 0.4, 0.4, 0.7);
      y.trunk(s, 0.7, { lean: -0.04, curl: -0.02 });
      y.lids(s + 2.2, 0.3, 0);
      y.trunk(s + 2.4, 0.7, { lean: 0.16, curl: 0.05 });
      y.hand('R', s + 2.4, 0.6, YOKO(-1));
      // 頬をぴしゃりとたたいて、気を入れる
      for (const [i, sd] of [[0, 'R'], [1, 'L']]) (y.hand(sd, s + 3.2, 0.4, { p: [(i ? 1 : -1) * 0.12, 1.43, 0.12], f: [0, 0.95, 0.1], n: [(i ? -1 : 1) * 1, 0, 0], hold: 'hira', pole: [(i ? 1 : -1) * 0.9, -0.5, 0] }), y.hand(sd, s + 3.7, 0.12, { p: [(i ? 1 : -1) * 0.085, 1.42, 0.1], f: [0, 0.95, 0.1], n: [(i ? -1 : 1) * 1, 0, 0], hold: 'hira', pole: [(i ? 1 : -1) * 0.9, -0.5, 0] }), y.te(sd, s + 4.2, 0.6, 'waki'));
    });
    t = yuku(t, [[X, -Z], [X, 0.6]]);
    y.turn(t, PI / 2, 0.6);
    y.hand('R', t + 0.2, 0.6, YOKO(-1));
    y.hand('L', t + 0.2, 0.6, YOKO(1));
    y.trunk(t + 0.2, 0.7, { lean: 0.16, curl: 0.05 });
    y.look(t + 0.2, 0.6, [0, 0.02, 0]);
    narabu({ y }, []);
    return { who: { ban: y }, things: [], len: t + 1.4, marks: {} };
  };
  return { LOOK, ORDER: ['ban'], cast };
})();

// ================================================================ 八幡宮のお百度
/** 筋: 侍が、鳥居と拝殿の間を、行っては戻る（お百度）。拝殿の前で鈴を鳴らし、手を打って、長く頭を垂れる。掃く社人は、通るたびに手を止めて、道をあける。年寄りの社人は、頭を下げた侍の上で、大幣を振る。 */
export const hachiman = (() => {
  const LOOK = {
    samurai: { seed: 1, cloth: 0x3f4a56, haori: 0x2b2f38, lower: 0x565a52, stripe: 0x44483f, sho: true, ogi: true, tabi: 0x3a4a5e, mon: true },
    haku: { seed: 5, cloth: 0xd8d4c6, lower: 0x8a9aa0, hem: 0.62, suneiro: 0xcfcabb, sleeve: 0.24, sodeguchi: 0.04, tabi: 0xe6e2d6, h: 0.98 },
    negi: { seed: 0, gray: 0.85, cloth: 0xe4e0d2, lower: 0x5a6a88, sleeve: 0.5, tabi: 0xe6e2d6, kaburi: 'eboshi', h: 0.96, wide: 1.03 },
  }, memo = new WeakMap();
  const cast = (g) => memo.get(g.sando) ?? memo.set(g.sando, make(g)).get(g.sando);
  // sando: 鳥居の内 → 唐門 → 拝殿の前（組の座標。原点は拝殿の前、+z が参道を鳥居のほうへ）
  const make = (g) => {
    const who = {}, things = [], P = g.sando, [T0, , H0] = [P[0], P[1], P.at(-1)], s = (who.samurai = new Nin({ x: T0[0], z: T0[1], a: toward(T0, P[1]), shisei: 'sugu', yuka: jimenNo, haku: true, karada: { lean: 0.04, curl: 0.04 }, kao: [0, 0.1, 0], R: te('momo'), L: te('momo', 'L') })), RYOTE = { p: [-0.012, 1.16, 0.26], f: [0.05, 0.92, 0.35], n: [1, 0, 0], hold: 'hira', pole: [-0.95, -0.55, 0] };
    const aruku = (t, pts, v = 1.0) => { s.trunk(t, 0.45, s.todoku({ lean: 0.05, curl: 0.045 })); for (const k of 'RL') s.hand(k, t, 0.45, furu(k, 0.5)); s.look(t, 0.6, [0, 0.22, 0]); const e = toru(s, t, pts, { v, step: 0.48, r: 0.9 }); s.te('RL', e - 0.3, 0.5, 'momo'); return e; };
    // 鳥居の内で一礼して、拝殿へ
    let t = s.ritsurei(0.6, 0.35, { down: 0.7, hold: 0.5, up: 0.8, modosu: 'momo' });
    t = aruku(t + 0.2, P.slice(1));
    t = s.turn(t, Math.PI, 0.6); // 拝殿へ、まっすぐ向く
    const M = t;
    t = s.ritsurei(t + 0.3, 0.5, { down: 0.9, hold: 0.7, up: 0.9, modosu: 'momo' });
    // 手を打つ
    s.hand('RL', t, 0.6, { ...RYOTE, p: [-0.13, 1.16, 0.27] });
    const UTSU = [t + 1.0, t + 1.7];
    for (const u of UTSU) (s.hand('RL', u - 0.12, 0.12, RYOTE), s.hand('RL', u + 0.06, 0.35, { ...RYOTE, p: [-0.13, 1.16, 0.27] }));
    s.hand('RL', UTSU[1] + 0.45, 0.4, RYOTE);
    s.trunk(UTSU[1] + 0.9, 1.2, { lean: 0.5, curl: 0.12 }, { ease: smooth });
    s.look(UTSU[1] + 0.9, 1.0, [0, 0.55, 0]);
    s.lids(UTSU[1] + 1.2, 0.6, 1);
    const INORI = UTSU[1] + 2.1, AGE = INORI + 8;
    s.lids(AGE, 0.5, 0);
    s.trunk(AGE, 1.2, { lean: 0.04, curl: 0.04 }, { ease: smooth });
    s.look(AGE, 1.0, [0, 0.05, 0]);
    s.te('RL', AGE + 0.6, 0.8, 'momo');
    t = s.ritsurei(AGE + 1.6, 0.45, { down: 0.8, hold: 0.6, up: 0.9, modosu: 'momo' });
    t = s.turn(t + 0.3, toward(H0, P.at(-2)), 1.3);
    t = aruku(t, [...P].reverse().slice(1), 1.08);
    // 鳥居の石の台へ、数取りの小石を 1 つ置く
    const DAI = [T0[0] + 0.55 * (g.ishi ?? 1), T0[1] + 0.1];
    t = s.turn(t, toward(T0, DAI), 0.7);
    const ishi = new Mochi('koishi', null, { n: 1 }, s);
    things.push(new Mochi('koishi', { on: () => ({ p: [DAI[0], jimenNo(DAI[0], DAI[1]) + 0.01, DAI[1]], y: [0, 1, 0], z: [0, 0, 1] }) }, { n: 9 }, s), ishi);
    s.hand('R', t, 0.5, { p: [0.0, 1.13, 0.18], f: [0.75, 0.3, -0.2], n: [0.1, 0, -1], hold: 'tsumami', pole: [-0.9, -0.6, 0] });
    ishi.put(t + 0.55, { on: 'R', who: s });
    const O = s.reachDown(t + 1.7, 'R', { stage: true, p: [DAI[0] - 0.05, 0.07, DAI[1]], f: [0, -1, 0.1], n: [0.5, 0, -0.8], hold: 'tsumami' }, { down: 0.9, up: 0.9, stand: { lean: 0.04, curl: 0.04 } });
    ishi.put(t + 1.75, { on: () => ({ p: [DAI[0] - 0.05, jimenNo(DAI[0], DAI[1]) + 0.045, DAI[1]], y: [0, 1, 0], z: [0, 0, 1] }) });
    s.pose(O - 0.9, 0.9, 'sugu');
    s.te('RL', O - 0.95, 0.7, 'momo');
    const LEN = Math.ceil((s.turn(O + 0.2, toward(T0, P[1]), 0.8) + 0.5) / 1.55) * 1.55; // 掃く手（1 払い 1.55 秒）が、ちょうど切れる長さ
    ishi.put(LEN - 0.02, null);
    s.look(LEN - 0.8, 0.6, [0, 0.1, 0]);
    // ---------------------------------------------------------------- 掃く社人: 参道の脇
    const K = g.haku, h = (who.haku = new Nin({ x: K[0], z: K[1], a: K[2], shisei: 'sugu', h: LOOK.haku.h, yuka: jimenNo, haku: true, karada: { lean: 0.17, curl: 0.08 }, kao: [0.05, 0.5, 0] })), houki = new Mochi('takeboki', null, { seed: 2 }, h);
    things.push(houki);
    const haku = (t0) => { const f = houkiOf(h, 0), [R, Lh] = houkiTe(f); houki.put(t0, { on: f }, 0.5); h.hand('R', t0, 0.5, R); h.hand('L', t0, 0.5, Lh); h.trunk(t0, 0.6, (u) => ({ lean: 0.17, curl: 0.08, twist: 0.1 * Math.sin((2 * PI * u) / 1.55 - 0.6) })); h.look(t0, 0.6, (u) => [0.12 * Math.sin((2 * PI * u) / 1.55 - 0.6), 0.52, 0]); };
    haku(-1);
    // 侍がそばを通る時刻: 参道の上で、いちばん近い時
    const near = (a, b) => { let best = 1e9, at = a; for (let u = a; u < b; u += 0.25) { const w = s.whereAt(u), e = Math.hypot(w.x - K[0], w.z - K[1]); if (e < best) (best = e), (at = u); } return at; };
    for (const u of [near(1, M), near(AGE, O)]) {
      // 手を止めて、ほうきを脇に引き、頭を下げる
      const a = u - 3.4;
      houki.put(a, { on: sageru(h) }, 0.6);
      h.hand('R', a, 0.6, (q) => { const f = sageru(h)(q), w = h.whereAt(q); return nigiru('R', f.p, f.y, [Math.cos(w.a), 0, -Math.sin(w.a)]); });
      h.te('L', a, 0.6, 'momo');
      h.trunk(a, 0.6, { lean: 0.05, curl: 0.04 });
      h.look(a + 0.2, 0.5, (q) => ({ to: kaoOf(s, q), max: 1.2 }));
      h.trunk(u - 1.6, 0.8, { lean: 0.46, curl: 0.06 }, { ease: smooth });
      h.look(u - 1.6, 0.7, [0, 0.45, 0]);
      h.trunk(u + 0.9, 0.9, { lean: 0.06, curl: 0.04 }, { ease: smooth });
      h.look(u + 1.0, 0.8, (q) => ({ to: kaoOf(s, q), max: 1.2 }));
      haku(u + 3.2);
    }
    // ---------------------------------------------------------------- 年寄りの社人: 拝殿の前の脇に立つ
    const N = g.negi, n = (who.negi = new Nin({ x: N[0], z: N[1], a: N[2], shisei: 'sugu', h: LOOK.negi.h, yuka: jimenNo, haku: true, karada: { lean: 0.06, curl: 0.07 }, kao: [0, 0.08, 0] })), nusa = new Mochi('onusa', null, {}, n);
    things.push(nusa);
    const MOTSU = { p: [-0.05, 1.02, 0.27], f: [0.55, -0.1, 0.7], n: [0.4, 0.2, -0.9], hold: 'kobushi', pole: [-0.9, -0.7, 0] }, MOTSU_L = { p: [0.045, 0.93, 0.26], f: [-0.55, -0.1, 0.7], n: [-0.4, 0.2, -0.9], hold: 'kobushi', pole: [0.9, -0.7, 0] };
    const furi = (u) => { const v = u - INORI - 0.6, k = smooth(v / 0.8) * smooth((5.6 - v) / 0.8); return k * Math.sin(Math.max(0, Math.min(4.8, v - 0.4)) * 2 * PI * 0.55); };
    const age = (u) => smooth((u - INORI) / 0.9) * smooth((INORI + 7 - u) / 1.0);
    n.keys.R[0].v = (u) => ({ ...MOTSU, p: [MOTSU.p[0] + 0.16 * furi(u), MOTSU.p[1] + 0.2 * age(u), MOTSU.p[2] + 0.08 * age(u)] });
    n.keys.L[0].v = (u) => ({ ...MOTSU_L, p: [MOTSU_L.p[0] + 0.12 * furi(u), MOTSU_L.p[1] + 0.2 * age(u), MOTSU_L.p[2] + 0.08 * age(u)] });
    nusa.keys[0].at = { on: (u) => { const q = n.core(u), a = Nin.stage(q.where, q.R.p), b = Nin.stage(q.where, q.L.p), d = unit(Nin.dirStage(q.where, [0.55 * furi(u) + 0.5 * (1 - age(u)), 1, 0.12 + 0.25 * age(u)])) /* ふだんは、左の肩のほうへ寝かせて持つ */; return { p: a.map((v, i) => (v + b[i]) / 2), y: d, z: Nin.dirStage(q.where, [0, 0, 1]) }; } };
    nusa.shape = (u) => ({ yure: furi(u - 0.12) });
    n.look(M - 5, 0.8, (q) => ({ to: kaoOf(s, q), max: 1.1 }));
    n.trunk(M - 1.0, 0.8, { lean: 0.3, curl: 0.08 });
    n.trunk(M + 0.6, 0.9, { lean: 0.06, curl: 0.07 });
    n.trunk(INORI, 0.9, { lean: 0.14, curl: 0.06 });
    n.trunk(INORI + 6.4, 0.9, { lean: 0.06, curl: 0.07 });
    n.trunk(AGE + 2.2, 0.8, { lean: 0.26, curl: 0.08 });
    n.trunk(AGE + 3.6, 0.9, { lean: 0.06, curl: 0.07 });
    n.look(AGE + 9, 1.0, [0.4, 0.02, 0]);
    n.look(LEN - 3, 1.0, [0, 0.08, 0]);
    narabu(who, things);
    for (const f of ['R', 'L'])
    return { who, things, len: LEN, marks: { M, UTSU, INORI, AGE } };
  };
  /** 拝殿の階段（3 段。左右 1.25 m まで）と、床の高さ。形は shapes/obiki_hall.py の hall。原点は、拝殿のまん中から mae（決まりの値 4.3 m）手前。 */
  const DAN = (x, z) => jimenNo(x, z) + (Math.abs(x) < 1.25 && z < -0.965 ? (z < -1.455 ? 0.5 : z < -1.21 ? 0.33 : 0.165) : 0);
  /** 夕立のとき（people_shiro_goten_ame.js）: 侍は、雨にも足を止めずに参り続ける。掃く社人は唐門の下へ、年寄りの社人は拝殿の階段を上がって、鈴の緒の下で待つ。 */
  const ame = { yado: (C, g) => { const [, a, b] = g.sando, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], t = Math.atan2(-m[0], -m[1]); return { haku: { to: [m[0] - 0.55 * Math.cos(t), m[1] + 0.55 * Math.sin(t)], a: t }, negi: { to: [0.8, -1.95], a: 0, via: [[0.75, -0.8]], yuka: DAN } }; } };
  return { LOOK, ORDER: Object.keys(LOOK), ame, cast };
})();
