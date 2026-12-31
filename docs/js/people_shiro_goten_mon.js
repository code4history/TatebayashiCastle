// 城の門と番所の番人（昼も夜も）: 門の外の左右に立つ足軽・番所の縁の足軽・大番所の当番の侍と、槍を持つ足軽。three.js に頼らない。
//
// もとにした記録: 門と番所の場所は設計図（秋元図・二の丸の間取図・10 坪の大番所）。番人の人数・立ち位置・しぐさは演出。
//   - 登城の組（people_shiro_goten_tojo.js）が近づくと、背すじを伸ばして道を向き、上の者には棒を立てて頭を下げる。平の侍には、軽くうなずく
//   - 千貫門では、供の少ない侍に歩み寄って、通り札をあらためる
//   - 大番所の当番は、年寄が通ると、座り直して手を突く。通った人の刻を帳面に付ける
//   - 人の来ない間は、道をながめ、ふた言み言話し、棒を持って行き来し、あくびをかみ殺す。夜は、龕灯の先を追うように、暗がりを見回す
import { Mochi, Nin, kakeru, nigiru, smooth, te } from './people_shiro_goten_kata.js';
import { jimen } from './people_shiro_goten_ma.js';
import { kakimono } from './people_shiro_goten_kaku.js';
import { mood } from './people_still.js';

const mod = (x, n) => ((x % n) + n) % n,
  rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); },
  kazu = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
const ASHIGARU = [{ seed: 1 }, { seed: 5, h: 0.97 }, { seed: 0, gray: 0.5, wide: 1.05, h: 0.96 }, { seed: 3, h: 1.02 }, { seed: 2, gray: 0.2, h: 0.98 }, { seed: 4, wide: 1.04, fat: 1.08 }];
/** 名 '門/役' → 見かけ。役: t 立ち番・s 縁の足軽・b 当番の侍・y 槍を持つ足軽。 */
export function look(name) {
  const yaku = name.split('/')[1], n = kazu(name);
  if (yaku[0] === 'b')
    return yaku === 'b0'
      ? { seed: 0, gray: 0.55, cloth: 0x44403a, haori: 0x2a3036, lower: 0x55594f, stripe: 0x424640, sho: true, ogi: true, tabi: 0x3a4a5e, mon: true, wide: 1.05, uchi: true }
      : { seed: 4, cloth: 0x37404c, haori: 0x322e2a, lower: 0x4a4f58, sho: true, tabi: 0x3a4a5e, mon: true, h: 0.98, uchi: true };
  return { ...ASHIGARU[n % 6], cloth: 0x27384f, happi: 0xe8e2d2, hem: 0.36, suneiro: 0x232a38, momo: 0x232a38, sleeve: 0.13, sodeguchi: 0.1, sho: true, obi: 0x3a3630, hakimono: 'waraji', ...(yaku[0] !== 's' && { kaburi: 'jingasa' }) };
}

const memo = new WeakMap();
export function cast(g) {
  const m = memo.get(g.hito) ?? memo.set(g.hito, {}).get(g.hito), key = mood.night ? 'yoru' : 'hiru';
  return (m[key] ??= make(g, !!mood.night));
}
/** 折れ線 [(時刻, 道のり)] が、道のり s になる時刻。 */
const toki = (q, s) => {
  const up = q.at(-1)[1] > q[0][1];
  for (let i = 1; i < q.length; i++) if (up ? q[i][1] >= s : q[i][1] <= s) return q[i - 1][0] + ((q[i][0] - q[i - 1][0]) * (s - q[i - 1][1])) / (q[i][1] - q[i - 1][1] || 1);
  return q.at(-1)[0];
};

/** 体に付いて動く置き方（体の局所 → 舞台）。 */
const karada = (y, p, dirY, dirZ) => (t) => {
  const w = y.whereAt(t);
  return { p: Nin.stage(w, p), y: Nin.dirStage(w, dirY), z: Nin.dirStage(w, dirZ) };
};
const MOMO_L = { p: [0.135, 0.7, 0.16], f: [-0.18, -0.98, 0.14], n: [-0.15, -0.1, -1], hold: 'hira', pole: [0.9, -0.15, -0.5] };

function make(g, yoru) {
  const R = g.retsu, T = R?.meguri ?? 1620, who = {}, things = [], C = { who, things, len: T }, S = R?.mon?.[g.mon];
  const yuka = (x, z) => {
    const h = jimen.at ? jimen.at(x, z) : 0;
    for (const [cx, cz, a, hw, hd, up] of g.yuka ?? []) {
      const c = Math.cos(a), s = Math.sin(a), u = (x - cx) * c - (z - cz) * s, v = (x - cx) * s + (z - cz) * c;
      if (Math.abs(u) < hw && Math.abs(v) < hd) return h + up;
    }
    return h;
  };
  // ---- 通る組 ----
  const tooru = yoru || S == null ? [] : R.kumi.flatMap((k) => [[k.iki, true], [k.kaeri, false]].map(([q, iki]) => ({ k, iki, t: (s) => toki(q, S + s), tomaru: k.tomaru.find((v) => !!v[5] === iki && v[3] === 'mon') })));
  const h0 = yoru || !tooru.length ? 0 : hajime(tooru.map((e) => mod(e.t(0), T)), T), jikan = (u) => h0 + mod(u - h0, T);
  const ev = tooru.map((e) => ({ ...e, t: (s) => { const b = e.t(0); return jikan(b) + e.t(s) - b; }, zure: jikan(e.t(0)) - e.t(0) })).sort((a, b) => a.t(0) - b.t(0));
  C.jikan = jikan;
  for (const [name, x, z, a, za] of g.hito) {
    const y = new Nin({ x, z, a, yuka, haku: name[0] !== 'b', h: look(`x/${name}`).h ?? 1, shisei: name[0] === 'b' ? 'seiza' : name[0] === 's' ? kakeru(za - 0.0, 0.33, 0.13) : 'sugu', karada: { lean: name[0] === 's' ? 0.1 : 0.04, curl: 0.04 }, kao: [0, 0.03, 0] });
    y.jikan = jikan;
    who[`${g.mon}/${name}`] = y;
    const q = { y, name, x, z, a, za, i: Number(name[1]), n0: kazu(g.mon + name), h0, T, ev, yoru, g, things, jikan, C };
    ({ t: tachiban, y: tachiban, s: suwariban, b: toban })[name[0]](q);
    for (const m of Object.values(y.keys)) m.sort((p, r) => p.t0 - r.t0);
  }
  if (g.tana) things.push(new Mochi('dogutate', { on: () => ({ p: [g.tana[0], yuka(g.tana[0], g.tana[1]), g.tana[1]], y: [0, 1, 0], z: [Math.sin(g.tana[2]), 0, Math.cos(g.tana[2])] }) }, {}, who[`${g.mon}/${g.hito[0][0]}`]));
  for (const m of things) m.keys.sort((p, r) => p.t - r.t);
  return C;
}
/** 出来事の間が、いちばん長く空く所。 */
function hajime(ts, T) {
  const s = [...ts].sort((a, b) => a - b);
  let best = 0, at = 0;
  s.forEach((t, i) => { const gap = mod(s[(i + 1) % s.length] - t, T) || T; if (gap > best) (best = gap), (at = mod(t + gap / 2, T)); });
  return at;
}

// ================================================================ 立ち番
function tachiban({ y, name, x, z, a, i, n0, h0, T, ev, yoru, g, things }) {
  const yari = name[0] === 'y', dir = x > 0 ? -1 : 1, // 道のまん中を向く回り（門の外を向いて、左の人は右へ）
    mono = new Mochi(yari ? 'yari' : 'bo', null, { seed: n0 }, y), G = [-0.29, 1.12, 0.15],
    TATE = karada(y, yari ? [-0.29, 1.1, 0.17] : [-0.29, 0, 0.17], [0.012, 1, -0.03], [0, 0.03, 1]), AGE = karada(y, yari ? [-0.27, 1.24, 0.14] : [-0.27, 0.13, 0.14], [0.01, 1, 0.05], [0, -0.05, 1]),
    tePos = (high) => (t) => { const f = mono.frame(t), w = y.whereAt(t), p = f.p.map((v, j) => v + (yari ? high - 1.1 : high) * f.y[j]); return nigiru('R', p, f.y, [Math.cos(w.a) + 0.5 * Math.sin(w.a), 0, -Math.sin(w.a) + 0.5 * Math.cos(w.a)]); };
  things.push(mono);
  mono.keys[0].at = { on: TATE };
  y.keys.R[0].v = tePos(1.14);

  let free = h0 + 1.5 + 2 * rnd(n0), n = n0;
  const za = [x, z], end = h0 + T;
  // 棒を少し浮かせて、向き直る
  const muku = (t, to, long = 0.8) => {
    mono.put(t, { on: AGE }, 0.2);
    const s = y.turn(t + 0.05, to, long);
    mono.put(s - 0.05, { on: TATE }, 0.2);
    return s + 0.15;
  };
  // ---------------------------------------------------------------- 間のしぐさ
  const hima = (until) => {
    while (free + 7 < until) {
      n++;
      const r = rnd(n * 1.7), t = free + 1.2 + 3.5 * rnd(n + 0.4), left = until - t;
      if (left < 5) break;
      if (r < (yoru ? 0.34 : 0.24)) {
        // 道の右と左を、ゆっくり見渡す
        y.look(t, 1.0, [0.75, 0.02, 0]);
        y.look(t + 2.4, 1.6, [-0.75, 0.02, 0]);
        y.look(t + 5.2, 1.0, [0, 0.03, 0]);
        free = t + 6.4;
      } else if (r < 0.4) {
        // 足を踏みかえて、腰を伸ばす
        y.trunk(t, 0.9, { lean: -0.05, curl: -0.02, side: 0.02 });
        y.look(t, 0.9, [0.1, -0.12, 0]);
        y.hand('L', t + 0.1, 0.7, { p: [0.16, 0.93, -0.12], f: [-0.6, -0.5, -0.3], n: [-0.2, 0.2, 1], hold: 'hira', pole: [1, 0, -0.4] });
        y.trunk(t + 2.4, 0.9, { lean: 0.04, curl: 0.04 });
        y.look(t + 2.4, 0.9, [0, 0.03, 0]);
        y.te('L', t + 2.5, 0.7, 'waki');
        free = t + 3.6;
      } else if (r < 0.58 && left > 21 && !yari) {
        // 棒を提げて、門の前を行って戻る
        const L = 3.4, naka = [x * 0.72 + Math.sin(a), z + 1.1], to = [x * 0.72 + L * Math.sin(a), z + L * Math.cos(a)]; // 橋の親柱や扉をよけて、門のまん中寄りを通る
        mono.put(t, { on: AGE }, 0.35);
        let s = y.yuku(t + 0.2, [naka, to], { how: 'michi', v: 0.85, te: null });
        y.hand('L', t + 0.2, 0.4, te('waki', 'L'));
        y.look(s, 0.8, [0.6, 0.0, 0]);
        y.look(s + 1.2, 1.0, [-0.6, 0.0, 0]);
        y.look(s + 2.6, 0.6, [0, 0.03, 0]);
        s = y.turn(s + 2.6, a + Math.PI * 0.999, 1.4);
        s = y.yuku(s, [naka, za], { how: 'michi', v: 0.85, te: null });
        s = y.turn(s, a, 1.4);
        y.trunk(s, 0.5, { lean: 0.04, curl: 0.04 });
        mono.put(s - 0.1, { on: TATE }, 0.3);
        free = s + 0.8;
      } else if (r < 0.74) {
        // となりへ、ひと言
        const k = dir * 1.0;
        y.look(t, 0.7, [k, 0.02, 0]);
        if (i === 0) y.say(t + 0.7, t + 2.6, { big: 0.5 });
        else y.look(t + 2.4, 0.3, [k, 0.2, 0]), y.look(t + 2.7, 0.3, [k, 0.02, 0]), y.say(t + 3.2, t + 4.3, { big: 0.4 });
        y.look(t + 4.8, 0.8, [0, 0.03, 0]);
        free = t + 5.8;
      } else if (r < 0.86) {
        // あくびをかみ殺す
        y.look(t, 0.6, [-dir * 0.4, 0.05, 0]);
        y.aku(t + 0.5, t + 2.3, 0.6);
        y.lids(t + 0.6, 0.4, 0.6);
        y.hand('L', t + 0.3, 0.6, { p: [0.04, 1.4, 0.165], f: [-0.85, 0.45, 0], n: [-0.1, 0.1, -1], hold: 'hira', pole: [0.9, -0.5, 0.1] });
        y.te('L', t + 2.4, 0.6, 'waki');
        y.lids(t + 2.3, 0.3, 0);
        y.look(t + 2.6, 0.7, [0, 0.03, 0]);
        free = t + 3.8;
      } else free = t + 3;
    }
  };
  // ---------------------------------------------------------------- 組が通る
  for (const e of ev) {
    const { k, iki } = e, up = k.kaku, tg = e.t(z), fuda = g.mon === 'senkan' && up === 2 && iki && i === 0 && !yari && e.tomaru; // tg: 主人が、番人の並びを過ぎる時刻
    if (yari) {
      // 大番所の前の槍持ちは、遠いので、上の者にだけ
      if (up < 3) continue;
      hima(tg - 5);
      const s = Math.max(free, tg - 3 + (iki ? 6 : -4));
      y.look(s, 0.6, [0.35 * dir, 0.02, 0]);
      y.trunk(s, 0.6, { lean: 0.0, curl: 0.0 });
      y.trunk(s + 2.2, 1.0, { lean: 0.42, curl: 0.05 }, { ease: smooth });
      y.look(s + 2.2, 0.9, [0, 0.4, 0]);
      y.trunk(s + 6.5, 1.0, { lean: 0.04, curl: 0.04 }, { ease: smooth });
      y.look(s + 6.7, 0.8, [0, 0.03, 0]);
      free = s + 8;
      continue;
    }
    if (tg - 3 < free) continue;
    if (fuda) {
      // ---- 通り札をあらためる: 楼上への礼が済むのを待って、歩み寄る（people_shiro_goten_tojo.js の fudaDasu と同じ段取り）
      const t0 = e.tomaru[0] + e.zure + 0.5;
      hima(t0 - 6);
      if (free > t0 + 1) continue;
      const nushi = g.fuda, at = [nushi[0] + (x > 0 ? 0.62 : -0.62), nushi[1] - 0.62], muki = Math.atan2(nushi[0] - at[0], nushi[1] - at[1]);
      y.look(Math.max(free, t0 - 4), 0.8, { to: [nushi[0], nushi[1], 1.5] });
      mono.put(t0 + 1.4, { on: AGE }, 0.35);
      let s = y.yuku(t0 + 1.6, [at], { how: 'michi', v: 1.0, te: null, end: muki });
      mono.put(s, { on: TATE }, 0.25);
      y.trunk(s, 0.6, { lean: 0.22, curl: 0.08 });
      y.look(s, 0.5, { to: [nushi[0], nushi[1], 1.16] }); // 札をのぞき込む
      y.hand('L', s + 0.1, 0.6, { p: [0.03, 1.1, 0.36], f: [-0.25, 0.05, 1], n: [-0.1, 1, 0], hold: 'hira', pole: [0.9, -0.6, 0] });
      const F = t0 + 5.9;
      y.look(F, 0.5, { to: [nushi[0], nushi[1], 1.5] });
      y.say(F + 0.1, F + 1.1, { big: 0.5 });
      y.te('L', F, 0.6, 'waki');
      y.trunk(F + 0.2, 0.5, { lean: 0.3, curl: 0.05 });
      y.trunk(F + 0.9, 0.6, { lean: 0.05, curl: 0.04 });
      mono.put(F + 1.0, { on: AGE }, 0.35);
      s = y.turn(F + 1.0, Math.atan2(za[0] - y.x, za[1] - y.z), 0.8);
      s = y.yuku(s, [za], { how: 'michi', v: 0.95, te: null });
      s = y.turn(s, a, 1.1);
      mono.put(s, { on: TATE }, 0.25);
      y.trunk(s, 0.5, { lean: 0.04, curl: 0.04 });
      y.look(s, 0.6, [0, 0.03, 0]);
      free = s + 0.6;
      continue;
    }
    const saki = up > 2 ? 9 : 3.4;
    hima(tg - saki);
    let t = Math.max(free, tg - saki);
    if (up > 2) {
      // 上の者: 背すじを伸ばし、道のほうへ向き、棒を立てて頭を下げる
      const muki = a + dir * (iki ? 0.75 : 1.5), yobi = iki ? [dir * -0.15, 0.0, 0] : [dir * 1.05, 0, 0];
      y.look(t, 0.5, yobi);
      y.trunk(t, 0.5, { lean: -0.02, curl: 0.0 });
      t = muku(Math.max(t + 0.7, tg - 6), muki, 0.8);
      const down = Math.max(t + 0.1, tg - 3.2), okiru = Math.max(down + 2, tg + 2.0 + 0.4 * (up - 3));
      y.hand('L', down, 0.9, MOMO_L);
      y.trunk(down, 1.0, { lean: up === 4 ? 0.62 : 0.5, curl: 0.06 }, { ease: smooth });
      y.look(down, 0.9, [0, 0.5, 0]);
      y.hand('R', down, 0.9, tePos(1.0));
      y.trunk(okiru, 1.1, { lean: 0.02, curl: 0.02 }, { ease: smooth });
      y.look(okiru + 0.1, 0.9, [0, 0.03, 0]);
      y.te('L', okiru + 0.2, 0.8, 'waki');
      y.hand('R', okiru, 0.9, tePos(1.14));
      const back = Math.max(okiru + 1.4, tg + k.tomo.length * 1.3 + 2);
      free = muku(back, a, 0.8) + 0.5;
      y.trunk(back + 0.4, 0.7, { lean: 0.04, curl: 0.04 });
      if (i === 0 && up === 4) {
        // 行ってしまってから、ほっと息をつく
        y.trunk(free + 0.4, 0.7, { lean: 0.0, curl: -0.02 });
        y.trunk(free + 1.5, 0.9, { lean: 0.08, curl: 0.09 });
        y.look(free + 0.4, 0.8, [dir * 0.9, 0.02, 0]);
        y.look(free + 2.4, 0.7, [0, 0.03, 0]);
        y.trunk(free + 3.0, 0.8, { lean: 0.04, curl: 0.04 });
        free += 4.2;
      }
    } else {
      // 平の侍: 目で迎えて、軽くうなずく
      y.look(t, 0.6, [dir * (iki ? 0.2 : 1.0), 0.0, 0]);
      y.look(tg - 0.9, 0.5, [dir * 0.8, 0.05, 0]);
      y.trunk(tg - 0.6, 0.5, { lean: 0.22, curl: 0.04 });
      y.trunk(tg + 0.5, 0.7, { lean: 0.04, curl: 0.04 });
      y.look(tg + 1.4, 0.9, [0, 0.03, 0]);
      free = tg + 2.6;
    }
  }
  hima(end - 1);

}

// ================================================================ 番所の縁に腰を掛けた足軽
function suwariban({ y, x, z, a, za, i, n0, h0, T, ev, yoru, g, things }) {
  const KOSHI = kakeru(za, 0.33, 0.13), HIZA = { p: [-0.18, za + 0.13, 0.22], f: [0.4, -0.35, 0.85], n: [0.25, -0.9, -0.3], free: true, pole: [-1, 0.1, -0.25] }, HL = { ...HIZA, p: [0.18, za + 0.13, 0.22], f: [-0.4, -0.35, 0.85], n: [-0.25, -0.9, -0.3], pole: [1, 0.1, -0.25] };
  for (const s of ['R', 'L']) y.ashi[s][0].to = { x: x + 0.33 * Math.sin(a) + (s === 'R' ? -1 : 1) * 0.13 * Math.cos(a), z: z + 0.33 * Math.cos(a) - (s === 'R' ? -1 : 1) * 0.13 * Math.sin(a), a: a + (s === 'R' ? -1 : 1) * 0.25 };
  y.keys.R[0].v = HIZA;
  y.keys.L[0].v = HL;
  y.sori(h0 - 3, 0.1, 0.4);

  let free = h0 + 2 + 3 * rnd(n0), n = n0;
  const hima = (until) => {
    while (free + 6 < until) {
      n++;
      const r = rnd(n * 2.3), t = free + 1.5 + 4 * rnd(n + 0.2);
      if (until - t < 5) break;
      if (r < 0.3) (y.look(t, 0.9, [0.6, 0.03, 0]), y.look(t + 2.6, 1.2, [-0.6, 0.03, 0]), y.look(t + 5, 0.8, [0, 0.05, 0]), (free = t + 6));
      else if (r < 0.52) {
        // 膝を抱えるように前かがみ、また起きる
        y.trunk(t, 1.1, { lean: 0.38, curl: 0.14 });
        y.hand('RL', t, 0.9, { p: [-0.07, za + 0.24, 0.36], f: [0.85, -0.1, 0.4], n: [0, -0.8, -0.5], hold: 'hira', free: true, pole: [-1, 0.1, -0.2] });
        y.look(t, 0.9, [0.1, 0.05, 0]);
        y.trunk(t + 5, 1.0, { lean: 0.1, curl: 0.04 });
        y.hand('R', t + 5, 0.8, HIZA);
        y.hand('L', t + 5, 0.8, HL);
        free = t + 6.4;
      } else if (r < 0.7) {
        // 舟をこぐ
        y.look(t, 1.4, [0, 0.5, 0.05]);
        y.lids(t, 1.0, 0.85);
        y.trunk(t, 1.5, { lean: 0.16, curl: 0.15 });
        const w = 3 + 5 * rnd(n + 0.7);
        y.look(t + w, 0.3, [0, 0.0, 0]);
        y.lids(t + w, 0.15, 0);
        y.trunk(t + w, 0.35, { lean: 0.04, curl: 0.02 });
        y.look(t + w + 0.6, 0.4, [i ? 0.8 : -0.8, 0, 0]);
        y.look(t + w + 1.6, 0.6, [0, 0.05, 0]);
        free = t + w + 2.6;
      } else if (r < 0.85) (y.look(t, 0.6, [i ? 0.9 : -0.9, 0.03, 0]), y.say(t + 0.7 + 1.6 * i, t + 2.2 + 1.6 * i, { big: 0.45 }), y.look(t + 4.6, 0.7, [0, 0.05, 0]), (free = t + 5.6));
      else free = t + 3;
    }
  };
  for (const e of ev) {
    const up = e.k.kaku, tg = e.t(g.toori ?? 0);
    if (up < 3) {
      if (tg - 2 < free) continue;
      hima(tg - 3);
      if (free > tg - 1.5) continue;
      y.look(tg - 1.6, 0.6, [0.2, 0.04, 0]);
      y.trunk(tg - 0.4, 0.45, { lean: 0.26, curl: 0.06 });
      y.trunk(tg + 0.6, 0.6, { lean: 0.1, curl: 0.04 });
      y.look(tg + 1.2, 0.8, [0, 0.05, 0]);
      free = tg + 2.4;
      continue;
    }
    if (tg - 6 < free) continue;
    hima(tg - 8);
    // 立って、二つ折りに礼をして、通り過ぎてから、また掛ける
    const t = Math.max(free, tg - 7.5) + 0.25 * i;
    y.look(t, 0.4, [0, 0, 0]);
    y.lids(t, 0.1, 0);
    y.trunk(t + 0.4, 0.45, { lean: 0.44, curl: 0.06 });
    y.pose(t + 0.5, 0.75, 'sugu');
    y.shift(t + 0.5, 0.75, [x + 0.33 * Math.sin(a), z + 0.33 * Math.cos(a)], { feet: false, ease: smooth });
    y.trunk(t + 0.95, 0.6, { lean: 0.03, curl: 0.02 });
    y.te('RL', t + 0.8, 0.6, 'waki');
    y.sori(t + 0.5, 0.6, 0);
    const b = Math.max(t + 2, tg - 3), u = y.ritsurei(b, up === 4 ? 0.72 : 0.55, { down: 0.9, hold: Math.max(1.2, tg + 2.4 - b - 0.9), up: 1.0 }), s = Math.max(u + 0.6, tg + 5.5);
    y.pose(s, 0.9, KOSHI);
    y.shift(s, 0.9, [x, z], { feet: false, ease: smooth });
    y.trunk(s, 0.5, { lean: 0.4, curl: 0.07 });
    y.trunk(s + 0.55, 0.6, { lean: 0.1, curl: 0.04 });
    y.hand('R', s + 0.2, 0.75, HIZA);
    y.hand('L', s + 0.2, 0.75, HL);
    y.sori(s, 0.6, 0.4);
    free = s + 1.6;
  }
  hima(h0 + T - 1);

}

// ================================================================ 大番所の当番の侍（板の間に正座）
function toban({ y, name, x, z, a, i, n0, h0, T, ev, yoru, g, things }) {
  let free = h0 + 1.5, n = n0, W = null;
  if (i === 1) {
    // 若いほうは、文机で帳面を付ける
    const D = 0.46, at = [x + D * Math.sin(a), z + D * Math.cos(a)];
    W = kakimono(y, { at, a, top: 0.3 + 0.281, kami: { w: 0.34, l: 0.24, gyo: 9 }, suzuri: [-0.33, 0.01], kamiAt: [0.02, 0], seed: 5 });
    const up = (p) => (t) => { const f = p(t); return { ...f, p: [f.p[0], f.p[1] + (y.yuka(x, z) - 0.3), f.p[2]] }; };

    things.push(new Mochi('fuzukue', { on: () => ({ p: [at[0], y.yuka(x, z), at[1]], y: [0, 1, 0], z: [Math.sin(a), 0, Math.cos(a)] }) }, {}, y), new Mochi('suzuri', { on: () => ({ p: W.de([-0.33, 0, 0.01]), y: [0, 1, 0], z: W.muki([0, 0, 1]) }) }, {}, y), ...W.things);
    W.yasumu(h0 - 2);
  }
  const hima = (until) => {
    while (free + 6 < until) {
      n++;
      const r = rnd(n * 1.9), t = free + 1.5 + 4 * rnd(n + 0.6);
      if (until - t < 5) break;
      if (r < 0.35) (y.look(t, 0.9, [0.4, 0.03, 0]), y.look(t + 2.6, 1.0, [-0.4, 0.03, 0]), y.look(t + 4.6, 0.8, [0, 0.05, 0]), (free = t + 5.6));
      else if (r < 0.6) (y.look(t, 0.7, [i ? -0.95 : 0.95, 0.04, 0]), y.say(t + 0.8 + 1.9 * i, t + 2.5 + 1.9 * i, { big: 0.4 }), y.look(t + 5, 0.8, [0, 0.05, 0]), (free = t + 6));
      else if (r < 0.8) (y.trunk(t, 0.9, { lean: 0.0, curl: 0.0 }), y.trunk(t + 2.6, 0.9, { lean: 0.05, curl: 0.03 }), (free = t + 4));
      else free = t + 3;
    }
  };
  for (const e of ev) {
    const up = e.k.kaku, tg = e.t(g.toori ?? 0), d = tg - (up === 4 ? 5 : up === 3 ? 3.4 : 1.6);
    if (d < free) continue;
    hima(d - 1);
    if (free > d) continue;
    if (up >= 3) {
      if (up === 4) {
        // 座り直す: 腰を上げて、膝をそろえる
        y.pose(d, 0.5, 'hizadachi');
        y.pose(d + 0.7, 0.6, 'seiza');
        y.trunk(d, 0.5, { lean: 0.12, curl: 0.02 });
        y.look(d, 0.5, [0, 0.0, 0]);
      }
      free = y.rei(Math.max(d + (up === 4 ? 1.5 : 0.2), tg - 3), up === 4 ? 'gyo' : 'so', { down: 1.0, hold: up === 4 ? 3.6 : 2.0, up: 1.2 }) + 0.3;
    } else {
      y.look(d, 0.6, [0.15, 0.04, 0]);
      y.trunk(tg - 0.4, 0.5, { lean: 0.2, curl: 0.04 });
      y.trunk(tg + 0.7, 0.7, { lean: 0.05, curl: 0.03 });
      free = tg + 1.8;
    }
    if (W) {
      // 通った刻と名を付ける
      const s = W.toru(free + 0.2);
      y.trunk(free + 0.2, 0.7, { lean: 0.22, curl: 0.1 });
      W.kaku(s, s + 7.6);
      W.yasumu(s + 7.6);
      y.trunk(s + 7.7, 0.8, { lean: 0.05, curl: 0.03 });
      y.look(s + 7.8, 0.8, [0, 0.05, 0]);
      free = s + 9.2;
    }
  }
  hima(h0 + T - 1);

}
