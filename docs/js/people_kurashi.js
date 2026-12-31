// 武家の屋敷の暮らしの動き（演出）。three.js に頼らない。置き場所は model3d/people_kurashi.py、道具は people_kurashi_props.js。
//
// もとにした記録は docs/research/buke-kurashi.md（菜園と日傭取・山田家の人と年・音羽子の絵と雛・白蓮院のいろは短歌）。だれが・どこで・いつ、は演出。
// 組の持ち方は people_games.js の path.game と同じ: { kind, id, c: [東, 北], turn: 局所の +z（前）の向き（度）, order, … }。局所の +x は左。
// どこにいるかと姿は、時刻だけで決まる（同じ組の人は、同じ時計）。人ごとの役は path.gear（people_kurashi_acts.js の手の形の名前）。
// 姿の値の約束は gait.js の pose と people_still.js の冒頭と同じ。この部品だけの値:
//   floor   家の床と庭を行き来する人の、足もとの高さ（1 = 床の上 〜 0 = その場の地面。people.js が読む）
//   道具へ渡す値は、場面ごとに下に書く（fude・nui・ido・kuwa・zaru・bokuto など）
// 音の部品へ渡す値（その音が出てからの秒。出ていない間は null。people_still.js の tsuku・fumi と同じ書き方）:
//   zaku 鍬の刃が土に入る ／ ochi 釣瓶が水に落ちる ／ taguru 縄を 1 手たぐる ／ sosogu 手桶や水甕へ注ぐ ／ oku 手桶を地面に置く
//   furu 木刀を振り下ろす（いちばん速い所から） ／ mekuru 本の丁をめくる ／ tsumi 菜を折り取る
//   haku 刷毛で糊を引く ／ naderu 張り板の布を手のひらでなでる ／ pata 濡れた布を振りさばく
//   mawaru 糸車の輪が 1 回りするごと ／ hajiku 琴の弦を弾く（gen は、弦の番号 0〜8。低い弦から）
//   tsutsuku 字突き棒で、見台の本を軽くたたく ／ pachi 碁石を盤に置く
import { facing, stand, walk, wrap } from './people_koyomi.js';
import { chainOf, solveArm } from './people_arms.js';
import { ACTS } from './people_kurashi_acts.js';

const TAU = Math.PI * 2,
  RAD = Math.PI / 180;
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, k) => a + (b - a) * k;
const blend = (a, b, k) => a.map((v, n) => mix(v, b[n], k));
const mod = (x, n) => ((x % n) + n) % n;
/** from から to までの間が 1 の台形（両端は edge 秒でなだらか）。 */
const span = (u, from, to, edge = 0.5) => smooth((u - from) / edge) * smooth((to - u) / edge);
/** 時刻 at に、幅 width の山を 1 つ。 */
const beat = (u, at, width) => Math.max(0, 1 - ((u - at) / width) ** 2) ** 2;
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** 音の出る時刻 at からの秒（at より前と、last 秒より後は null）。 */
const since = (u, at, last = 1.2) => (u >= at && u < at + last ? u - at : null);
const add = (a, b) => a.map((v, n) => v + b[n]);
const scale = (a, k) => a.map((v) => v * k);
const unit = (a) => scale(a, 1 / (Math.hypot(...a) || 1));

/** その人の背丈の比（手の形の表に h があれば、それ。無ければ体の背丈）。 */
export const kOf = (path) => ACTS[path.gear]?.spec?.h ?? path.k ?? 1;
/** 組の局所の点 [左, 高さ, 前] → (px, pz) に立って a（左回りが正）を向く人の局所。 */
export const local = ([x, y, z], [px, pz], a) => {
  const dx = x - px,
    dz = z - pz;
  return [dx * Math.cos(a) - dz * Math.sin(a), y, dx * Math.sin(a) + dz * Math.cos(a)];
};
/** 人の局所の点 → 組の局所。local の逆。 */
export const teamOf = ([x, y, z], [px, pz], a) => [px + x * Math.cos(a) + z * Math.sin(a), y, pz - x * Math.sin(a) + z * Math.cos(a)];
/** (x, z) に立って a を向く人から見た、組の局所の点 to の向き（左が正）。 */
const toward = ([x, z], a, to) => wrap(Math.atan2(to[0] - x, to[1] - z) - a);
/** 組の局所 (x, z) に、a を向いて居る。 */
const at = (g, x, z, a) => Object.assign(stand(g, x, z, a), { chat: 1 });
/** 顔を to へ向ける（首で足りない分は、体を少しひねる）。w は割合。 */
function lookAt(m, from, a, to, w = 1, twist = 0.4) {
  const d = toward(from, a, to),
    head = clamp(d, -1.0, 1.0);
  m.look = mix(m.look ?? 0, head, w);
  if (twist) m.sway = (m.sway ?? 0) + w * clamp(d - head, -twist, twist);
}
/**
 * 体をひねった人（m.sway。左へが正）の局所へ、ひねる前の局所の点を移す。
 * sway は、形をまるごと回す（people.js）。据えた物（机・箱・置いた木刀）へ伸ばす手の行き先は、ひねった分だけ回しておかないと、物から離れる。
 */
export const turned = ([x, y, z], s) => (s ? [x * Math.cos(s) - z * Math.sin(s), y, x * Math.sin(s) + z * Math.cos(s)] : [x, y, z]);
/** 姿 m（x・y は現地）の、組の局所の前後（+z）。 */
const frontOf = (g, m) => Math.sin(g.turn * RAD) * (m.x - g.c[0]) + Math.cos(g.turn * RAD) * (m.y - g.c[1]);
/** 姿 m の、組の局所の左右（+x が左）。 */
const leftOf = (g, m) => -Math.cos(g.turn * RAD) * (m.x - g.c[0]) + Math.sin(g.turn * RAD) * (m.y - g.c[1]);
/** 歩いている姿 m の、組の局所での向き（0 = 前。左回りが正）。 */
const headingOf = (g, m) => wrap(g.turn * RAD - m.yaw);
/** 下ろした手（身長比。右は x が負）。 */
const DOWN = { [-1]: [-0.235, 0.775, 0.1], 1: [0.235, 0.775, 0.1] };
/** 正座の人の、膝の上に置いた手（その人の局所。m）。 */
const lap = (side, k) => [side * 0.11 * k, 0.262 * k, 0.2 * k];
const up = (v, k) => v.map((q) => q * k);
/** 年寄りの丸い背（figure.js と同じ式）で、高さ y（身長比）の所が、[前へ出る分, 下がる分]（身長比）。 */
export const bowAt = (y) => {
  const d = clamp(y - 0.81, 0, 0.54);
  return [d * (0.14 + 0.32 * d), 0.06 * d];
};
/** 年寄りの肩が、丸い背で前へ出ている分（その人の局所。m）。腕で扱う物は、肩と一緒に移す。 */
const hunch = (k, aged) => (aged ? [0, -bowAt(1.21)[1] * k, bowAt(1.21)[0] * k] : [0, 0, 0]);
/** まっすぐな背で決めた点（その人の局所。m）を、年寄り（path.aged）の丸い背に合わせて、前へ移す。 */
export const bowed = (p, k, aged) => {
  if (!aged) return p;
  const [f, dn] = bowAt(p[1] / k);
  return [p[0], p[1] - dn * k, p[2] + f * k];
};

// ================================================================ 山田家の座敷（絵巻を描く音羽子と、ちづ・八九郎）
// 組の原点は、座敷の縁の、外の端のまん中。+z が庭、−z が座敷の奥。g.sill は、縁と座敷の境（敷居）の z（負）。高さは、畳の上から。
// 音羽子（0）は敷居の内に、庭を向いて座る。文机は、その前。巻紙は机の左寄り、硯は右の端。ちづ（1）は左どなり、雛と端切れは、ちづの左前。
// 八九郎（2）は、雛の向こう（敷居のそば）にしゃがみ、ときどき立って、縁を歩いて庭を見て、戻る。
export const ZASHIKI = {
  T: 46, // ひと巡りの秒
  otowa: [0, -1.04], // 音羽子の腰（敷居から奥へ。[左, 前]）
  desk: [0.02, -0.54], // 文机のまん中
  top: 0.28, // 天板の高さ
  roll: [0.13, -0.54], // 巻紙のまん中（紙は左右 0.62・前後 0.236。両端に軸）
  suzuri: [-0.345, -0.555], // 硯のまん中
  ink: [-0.327, 0.045, -0.511], // 硯の海（墨のたまり。[左, 天板からの高さ, 前]）
  chizu: [0.74, -1.02, -0.9], // ちづの腰と、向き
  hina: [0.76, -0.59], // 紙雛と端切れ
  hakkuro: [0.8, -0.17, Math.PI], // 八九郎のしゃがむ所と、向き
  fude: 0.125, // 筆の、握りから穂先まで
};
/** 筆の軸の向き（握りから穂先へ。音羽子の局所）。少し手前へ寝かせて持つ。 */
export const FUDE = unit([0.1, -0.93, 0.26]);
/** 絵を描く穂先の所（組の局所 [左, 天板からの高さ, 前]。敷居を 0 とした前後）。s は描いた秒。筆を運んでは、離して次の筆を置く。 */
export function strokeAt(s) {
  const n = Math.floor(s / 2.6),
    p = s / 2.6 - n,
    line = (m) => {
      const h = (q) => hash(m * 3.7 + q),
        x0 = -0.1 + 0.2 * h(1),
        z0 = -0.585 + 0.09 * h(2),
        len = 0.04 + 0.06 * h(3),
        dir = TAU * h(4);
      return { from: [x0, z0], to: [x0 + len * Math.sin(dir), clamp(z0 + 0.6 * len * Math.cos(dir), -0.645, -0.435)] };
    },
    now = line(n),
    w = smooth(p / 0.72), // 1 筆の中の進み
    next = smooth((p - 0.76) / 0.22), // 筆を上げて、次の筆を置く所へ
    on = span(p, 0.06, 0.74, 0.07),
    at = blend(blend(now.from, now.to, w), line(n + 1).from, next);
  return [at[0] + 0.006 * Math.sin(9 * p + n) * on, 0.012 + 0.035 * (1 - on), clamp(at[1] + 0.004 * Math.sin(7 * p) * on, -0.645, -0.435), on];
}
function emaki(path, t) {
  const g = path.game,
    k = kOf(path),
    u = mod(t, ZASHIKI.T),
    Z = ZASHIKI,
    sill = g.sill ?? -0.91,
    top = Z.top,
    see = g.see || [0, 4]; // 庭の、木刀を振る子のいる所
  // ひと巡り: 墨をつける → 描く → 身を引いてながめる（ちづがのぞき込む） → 墨 → 描く → 巻紙を送る → 手を止めて庭を見る
  const ink = span(u, 0.3, 3.1, 0.45) + span(u, 18.6, 21.3, 0.45),
    draw = span(u, 3.2, 13.6, 0.5) + span(u, 21.4, 30.2, 0.5),
    back = span(u, 13.9, 18.3, 0.8),
    feed = span(u, 30.6, 35.4, 0.6),
    gaze = span(u, 36, 44.4, 0.9);
  if (path.gear === 'otowa') {
    const [ox, oz] = [Z.otowa[0], sill + Z.otowa[1]],
      m = at(g, ox, oz, 0),
      mine = (p) => local([p[0], top + p[1], sill + p[2]], [ox, oz], 0);
    Object.assign(m, { stance: 'seiza', depth: 1 });
    // 穂先の行き先（机の上）
    const dab = 0.5 - 0.5 * Math.cos(TAU * 0.9 * u),
      pool = [Z.ink[0] + 0.012 * Math.sin(TAU * 0.9 * u), Z.ink[1] + 0.012 + 0.03 * dab, Z.ink[2] + 0.014 * Math.cos(TAU * 0.9 * u)],
      st = strokeAt(u < 18 ? u - 3.2 : u - 21.4 + 40),
      rest = [-0.12, 0.085, -0.6]; // 手を止めた間は、筆を立てて、机の縁の上に
    let tip = blend(rest, [st[0], st[1], st[2]], draw);
    tip = blend(tip, pool, ink);
    tip = blend(tip, [-0.02, 0.1, -0.61], back);
    tip = blend(tip, [Z.roll[0] - 0.31 + 0.04, 0.075 + Z.fude, Z.roll[1] + 0.01], feed); // 巻紙の右の軸に手を掛ける（筆は指にはさんだまま）
    const d = unit(blend(FUDE, [0.3, -0.9, 0.1], Math.max(ink, feed))),
      hand = add(mine(tip), scale(d, -Z.fude));
    // 左の手: 紙を押さえる。巻紙を送るときは、左の軸を巻き取る。身を引く間と、庭を見る間は、膝に置く
    const press = [0.27 + 0.015 * Math.sin(u * 0.31), 0.03, -0.585],
      spool = [Z.roll[0] + 0.31, 0.07 + 0.012 * Math.sin(TAU * 0.8 * u), Z.roll[1] + 0.012 * Math.cos(TAU * 0.8 * u)];
    let left = blend(mine(press), mine(spool), feed);
    left = blend(left, lap(1, k), Math.max(back, gaze));
    m.arms = { [-1]: { to: hand }, 1: { to: left } };
    m.fude = { d, on: draw * st[3] };
    // 体: 描く間は机へかがみ、身を引いてながめ、庭を見るときは背を起こす
    m.stoop = 0.3 * draw + 0.24 * ink + 0.26 * feed - 0.05 * back + 0.02;
    m.nod = 1.0 * Math.max(draw, ink, feed) + 0.75 * back + 0.05;
    m.look = -0.42 * ink + 1.6 * draw * st[0] + 0.12 * back * Math.sin(u * 1.1);
    m.roll = 0.035 * back * Math.sin((u - 13.9) * 0.9); // 首をかしげて、出来を見る
    // のぞき込むちづに、うなずいて答える
    const tell = span(u, 15.4, 18, 0.5);
    lookAt(m, [ox, oz], 0, [Z.chizu[0], sill + Z.chizu[1]], 0.7 * tell, 0);
    m.nod += 0.5 * (beat(u, 16.3, 0.35) + beat(u, 17.2, 0.35)) - 0.3 * tell;
    // 庭の子をながめる
    lookAt(m, [ox, oz], 0, see, gaze, 0.12);
    m.nod = mix(m.nod, -0.12 + 0.4 * beat(u, 41, 0.5), gaze);
    // 体をひねっても、筆は、机の上の同じ所
    if (m.sway) (m.arms[-1].to = turned(m.arms[-1].to, m.sway)), (m.fude.d = turned(m.fude.d, m.sway));
    m.free = 0;
    return m;
  }
  if (path.gear === 'chizu') {
    const [cx, cz, a] = [Z.chizu[0], sill + Z.chizu[1], Z.chizu[2]],
      m = at(g, cx, cz, a);
    Object.assign(m, { stance: 'seiza', depth: 1 });
    // 膝の上で、紙雛に衣裳を着せる。右の手で布を回し、ときどき雛の箱から端切れを取る
    const pick = span(u, 6.5, 9.5, 0.6) + span(u, 27, 30, 0.6),
      peek = span(u, 14.3, 18.2, 0.8),
      out = span(u, 37.5, 43.4, 0.9),
      busy = 1 - Math.max(pick, peek * 0.6),
      wrapA = TAU * 0.55 * u;
    const doll = [0.025 * k, 0.375 * k, 0.24 * k], // 膝の上の雛（左の手で持つ）
      wind = [-0.05 * k + 0.035 * k * Math.sin(wrapA), 0.395 * k + 0.03 * k * Math.cos(wrapA), 0.25 * k + 0.02 * k * Math.sin(wrapA + 1)],
      box = local([Z.hina[0] - 0.02, 0.05, sill + Z.hina[1] - 0.09], [cx, cz], a);
    m.arms = { [-1]: { to: blend(wind, box, pick) }, 1: { to: [doll[0] + 0.045 * k, doll[1] - 0.01 * k, doll[2]] } };
    m.kire = { p: doll, turn: wrapA };
    m.stoop = 0.1 + 0.2 * pick + 0.34 * peek;
    m.nod = 0.85 * busy + 0.5 * peek;
    m.look = 0.1 * Math.sin(u * 0.7) * busy;
    lookAt(m, [cx, cz], a, [Z.roll[0], sill + Z.roll[1]], peek, 0.25);
    lookAt(m, [cx, cz], a, [Z.hina[0], sill + Z.hina[1]], 0.8 * pick, 0.3);
    // 祖母に尋ねて、うなずく
    m.nod += 0.5 * beat(u, 17.6, 0.35);
    // 祖母が庭を見ると、つられて庭を見る
    lookAt(m, [cx, cz], a, see, 0.85 * out, 0.3);
    m.nod = mix(m.nod, -0.1, 0.85 * out);
    if (m.sway) m.arms[-1].to = blend(wind, turned(box, m.sway), pick); // 体をひねっても、手は、雛の箱の同じ所へ
    m.free = 0;
    return m;
  }
  // 八九郎: 雛をいじる → 立つ → 縁へ出て、東へ歩く → 縁の端で庭の 2 人（叔父の十一郎と、兄の七郎）を見て、はねる → 戻って、しゃがむ
  const [hx, hz, ha] = [Z.hakkuro[0], sill + Z.hakkuro[1], Z.hakkuro[2]],
    edge = [1.34, -0.2, 0], // 縁の端の、庭を見る所
    pts = [[hx, hz], [0.72, sill + 0.34], [1.05, -0.42], [edge[0], edge[1]]],
    T0 = 16.2,
    go = 6.2,
    stay = 9.6,
    T1 = T0 + go + stay;
  let m,
    low = 1, // しゃがんでいる割合
    a = ha;
  if (u >= T0 && u < T0 + go) {
    m = walk(g, pts, (u - T0) / go, go);
    a = ha + wrap(headingOf(g, m) - ha) * smooth((u - T0) / 0.8);
    a += wrap(edge[2] - a) * smooth((u - T0 - go + 0.9) / 0.9);
    low = 1 - smooth((u - T0 + 1.1) / 1.0);
  } else if (u >= T1 && u < T1 + go) {
    m = walk(g, [...pts].reverse(), (u - T1) / go, go);
    a = edge[2] + wrap(headingOf(g, m) - edge[2]) * smooth((u - T1) / 0.9);
    a += wrap(ha - a) * smooth((u - T1 - go + 0.9) / 0.9);
    low = smooth((u - T1 - go + 0.2) / 1.0);
  } else if (u >= T0 + go && u < T1) {
    m = at(g, edge[0], edge[1], edge[2]);
    a = edge[2];
    low = 0;
  } else {
    m = at(g, hx, hz, ha);
    low = u < T0 ? 1 - smooth((u - T0 + 1.1) / 1.0) : 1;
  }
  m.chat = 1;
  m.yaw = facing(g, a);
  if (low > 0) Object.assign(m, { stance: 'crouch', depth: low });
  // 縁の板は、畳より 3.5 cm 低い（敷居をまたぐ間に、足もとが下がる）
  m.hop = -0.035 * smooth((frontOf(g, m) - sill + 0.06) / 0.16);
  // 雛に手を伸ばして、さわる
  const touch = low * (span(u, 1.5, 6.5, 0.7) + span(u, 9.5, 14.6, 0.7) + span(mod(u - 42, Z.T), 0.6, 3.6, 0.6)),
    pat = 0.02 * Math.sin(TAU * 1.3 * u),
    doll = local([Z.hina[0] - 0.075, 0.17 + pat, sill + Z.hina[1] + 0.02], [hx, hz], ha);
  const idle = (side) => [side * 0.1 * k, 0.34 * k, 0.23 * k];
  // 縁の端で: 庭の 2 人を指さし、両手を上げて、はねる
  const s = u - T0 - go,
    cheer = low === 0 && s > 0 ? span(s, 2.2, 7.6, 0.6) : 0,
    jump = cheer * Math.max(0, Math.sin(TAU * 0.9 * (s - 2.2))) ** 2;
  const armUp = (side) => [side * 0.2 * k, (1.32 + 0.12 * jump) * k, 0.2 * k],
    hang = (side) => up(DOWN[side], k);
  const base = (side) => blend(hang(side), idle(side), low);
  m.arms = { [-1]: { p: blend(base(-1), armUp(-1), cheer), to: doll, k: touch }, 1: { p: blend(base(1), armUp(1), 0.8 * cheer) } };
  m.hop += 0.05 * jump;
  m.dip = 0.03 * cheer * (1 - jump) || undefined;
  m.nod = 0.7 * low - 0.25 * cheer;
  m.stoop = 0.1 * touch;
  if (low === 0 && s > 0) lookAt(m, [edge[0], edge[1]], edge[2], see, span(s, 0.5, stay - 0.6, 0.8), 0.3);
  m.free = 0;
  return m;
}

// ================================================================ 針仕事（縁か、開けた座敷で）
// 組の原点は、縁の外の端のまん中。人は正座。縫う布（道具の makeNuimono）は膝の上、針箱は右の前。
// 道具へ渡す値: nui = { pull: 糸を引いた割合, at: 布の原点（その人の局所）, shift: 布を送った分 }
/** 縫う布の原点（膝がしらの上。その人の局所。m）。布は、腹の前から膝に掛かり、膝の先へ垂れる（前へ NUI.tilt だけ傾け、前後を NUI.deep に縮める）。
 * 布の大きさは同じなので、背の低い人と、背の丸い年寄り（aged）は、布が腹に当たらないだけ、前へ寄せる。 */
export const lapAt = (k, aged = 0) => [0, 0.272 * k, 0.262 * k + 0.3 * (0.94 - Math.min(0.94, k)) + 0.025 * aged];
export const NUI = { tilt: 0.6, deep: 0.72 };
/** 布の上の点（道具の座標）→ その人の局所。L は布の原点。 */
export const onCloth = (L, [x, y, z]) => [L[0] + x, L[1] + y * Math.cos(NUI.tilt) - z * NUI.deep * Math.sin(NUI.tilt), L[2] + y * Math.sin(NUI.tilt) + z * NUI.deep * Math.cos(NUI.tilt)];
/** 縫う手の筋書き: u は秒。3.4 秒で 1 針。5 針めのあとに布を送り、ときどき糸を切る。返すのは { pull, poke, feed, snip }。 */
export function stitchAt(u) {
  const T = 30,
    v = mod(u, T);
  if (v < 20.4) {
    const n = Math.floor(v / 3.4),
      p = v - n * 3.4;
    return { pull: span(p, 0.9, 3.05, 0.75), poke: beat(p, 0.45, 0.4), feed: 0, snip: 0, n };
  }
  return { pull: 0, poke: 0, feed: span(v, 20.6, 23.4, 0.6), snip: span(v, 24, 29.4, 0.7), n: 6 };
}
/** 針の所（布の原点から。buke_props.js の makeNuimono の set と同じ式）。 */
export const needleAt = (pull) => [0.0145 - 0.15 * pull, 0.0113 + 0.26 * pull, 0.025 * pull];
/**
 * 縁の猫（形の担当の makeNeko）の、息と尾。sit = 1 は、座って庭を見る猫、0 は、丸くなって眠る猫。
 * 眠る猫は、ゆっくり息をして、ときどき尾の先を振る。座る猫は、尾を左右にゆっくり振る。返すのは { breathe: −1〜1, tail: −1〜1 }。
 */
export function nekoAt(t, sit) {
  if (sit) return { breathe: Math.sin((TAU * t) / 2.7), tail: 0.7 * Math.sin((TAU * t) / 3.9) + 0.3 * Math.sin((TAU * t) / 1.3) * beat(mod(t, 17), 9, 2.5) };
  const flick = mod(t, 13.5); // 13.5 秒に 1 度、尾を 2 度振る
  return { breathe: Math.sin((TAU * t) / 3.6), tail: flick < 1.8 ? Math.sin((TAU * flick) / 0.9) * span(flick, 0, 1.8, 0.3) : 0 };
}
function hari(path, t) {
  const g = path.game,
    k = kOf(path),
    me = g.order,
    [x, z, a] = g.seats[me],
    m = at(g, x, z, a),
    u = t + 4.7 * me + 11 * hash(g.id);
  Object.assign(m, { stance: 'seiza', depth: 1 });
  const q = stitchAt(u * (me ? 0.82 : 1)), // 娘は、ゆっくり
    L = lapAt(k, path.aged ? 1 : 0),
    needle = onCloth(L, needleAt(q.pull));
  // 右の手は針。糸を切るときは、針箱の上の握り鋏へ手をやって、糸の根もとで切る
  const box = g.box ? local([g.box[0], 0.24, g.box[1]], [x, z], a) : [-0.3, 0.24, 0.3],
    cut = onCloth(L, [0.05, 0.075, 0.0]),
    fetch = span(mod(u * (me ? 0.82 : 1), 30), 24.2, 26, 0.6),
    snip = q.snip * (1 - fetch);
  let right = add(needle, [-0.012, 0.03 - 0.012 * q.poke, -0.008]);
  right = blend(right, box, fetch);
  right = blend(right, add(cut, [0, 0.01 * Math.sin(TAU * 2 * u), 0]), snip);
  // 左の手は、布を押さえる。布を送るときは、左へたぐる
  const hold = onCloth(L, [0.085 + 0.05 * q.feed, 0.03, 0.035]);
  m.arms = { [-1]: { to: right }, 1: { to: hold } };
  m.nui = { pull: q.pull * (1 - q.snip), at: L, shift: 0.03 * q.feed, hasami: snip > 0.5 ? 1 : 0, held: q.feed + q.snip + fetch < 0.01 };
  if (g.neko && me === 0) m.neko = nekoAt(t + 17 * hash(g.id + 3), g.neko[3]);
  m.stoop = 0.16 + 0.05 * q.poke - 0.04 * q.pull;
  m.nod = 0.95 - 0.25 * q.pull;
  m.look = -0.16 * q.pull + 0.3 * fetch * Math.sign(-box[0] || 1) * -1;
  // 2 人のとき: 娘が手を止めて見せ、母がのぞいて、うなずく
  if (g.count > 1) {
    const w = mod(t + 9 * hash(g.id + 1), 52),
      show = span(w, 30, 38.5, 0.9),
      other = g.seats[1 - me];
    if (me) {
      m.arms[-1] = { to: blend(right, add(L, [-0.1, 0.19, 0.13]), show) };
      m.arms[1] = { to: blend(hold, add(L, [0.1, 0.19, 0.13]), show) };
      m.nui.lift = 0.13 * show;
      m.nui.fore = 0.07 * show; // 持ち上げた布が、胸に当たらないだけ、前へ出す
      m.nui.pull *= 1 - show;
      m.nod = mix(m.nod, 0.2, show);
    } else m.nod += 0.6 * (beat(w, 35, 0.4) + beat(w, 36, 0.4)) * show;
    lookAt(m, [x, z], a, [other[0], other[1]], (me ? 0.9 : 0.8) * show, 0.2 * (1 - fetch)); // 針箱へ手をやる間は、体をひねらない
    if (!me) m.stoop += 0.1 * show;
  } else {
    // ひとりのとき: ときどき手を休めて、庭を見る
    const w = mod(t + 13 * hash(g.id + 2), 47),
      rest = span(w, 38, 45.5, 0.9);
    m.nod = mix(m.nod, -0.05, rest);
    m.look = mix(m.look, (a > 0 ? -1 : 1) * 0.5 * Math.min(1, Math.abs(a) * 2), rest);
    m.stoop = mix(m.stoop, 0.04, rest);
  }
  m.free = 0;
  return m;
}

// ================================================================ 井戸（釣瓶で汲み、手桶 2 つを勝手口の水甕へ運ぶ）
// 組の原点は、井戸のまん中。汲む人は −z の側に立って、+z（井戸）を向く。滑車は井戸の上（横木は左右の向き）。縄は左右 ±0.14 に下がり、釣瓶が 1 つずつ付く。
// 片方の縄をたぐり下ろすと、その釣瓶が下り、もう片方が水を汲んで上がる。上がった釣瓶を手前の脇へ引き寄せて、足もとの手桶へあける。
// 右・左と 1 杯ずつ汲むと、手桶が 2 つとも満ちる。両手に提げて、勝手口の脇の水甕（g.jar）へ運んで移し、空の桶で戻る。
// 道筋 g.way は [立つ所, そこからまっすぐ下がった所, …, 水甕の前からまっすぐ下がった所, 水甕の前]。提げた手桶は、体の左右に 0.5 m 張り出すので、
// 井桁と水甕のそばでは、向きを変えずに、まっすぐ下がってから歩き出し、まっすぐ寄って止まる（手桶が、井桁と水甕に当たらない）。
// 道具へ渡す値: ido = { tubs: 釣瓶の底の高さ [右, 左], tub: 手で扱っている釣瓶 { side, p: 底のまん中（組の局所）, tilt }, grip: 縄を握っている手,
//   pour: あけている水 { from, to, well: 釣瓶からあけているか }, oke: 手桶 [右, 左] の { p: 底のまん中（組の局所。手に提げている間は null）, tilt, dir, water } }
// 高さのもと: 釣瓶と縄は、井戸を据えた所の地面。手桶と、水甕へ移す水は、その人の足もとの地面（水甕の前は、井戸の所と高さが違うことがある）。
export const IDO = {
  stand: [0, -0.74], // 汲む人の立つ所（井桁に、体の前が触れるくらい）
  rope: 0.14, // 縄の下がる所（左右）
  pulley: 1.86, // 滑車の軸の高さ
  wheel: 0.146, // 滑車の半径
  rim: 0.75, // 井桁の縁
  top: 0.86, // 汲み上げた釣瓶の底の高さ（井桁の縁を越えて、手前へ引き寄せられる高さ）
  idle: 0.56, // あけ終えて放した、空の釣瓶の底の高さ（井戸の口の中に下がっている）
  low: -0.4, // 井戸の中（見えない）
  ear: 0.328, // 釣瓶の底から、吊り手の上まで
  mouth: [0.13, 0.194], // 釣瓶の口の半径と、高さ
  oke: [0.36, -0.76], // 手桶を置く所（左右・前後）
  grip: 0.33, // 手桶の底から、持ち手まで
  rimOke: 0.153, // 手桶の口の半径
  jar: [0.3, 0.62], // 水甕の口の半径と、高さ
  haul: 9.6, // 1 杯を汲み上げる秒
  pour: 5.6, // 手桶へあける秒
  lift: 2.4,
  set: 2.2,
  fill: 12.6, // 水甕へ移す秒
  near: 0.78, // 水甕のまん中から、移す人の立つ所まで（傾けた桶の底が、腹に当たらない間）
  loaded: 0.68, // 水の入った桶を提げて歩く速さ
  empty: 0.92,
  back: 1.5, // 手桶を提げて、井桁・水甕から、まっすぐ下がる秒
};
const lengthOf = (pts) => pts.slice(1).reduce((s, q, n) => s + Math.hypot(q[0] - pts[n][0], q[1] - pts[n][1]), 0);
/** 井戸の組の段取り: いまの段（phase）と、その段に入ってからの秒（s）。 */
export function idoPlan(g) {
  const I = IDO,
    way = g.way,
    long = lengthOf(way),
    seg = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]),
    W1 = I.back + (long - seg(way[0], way[1])) / I.loaded + 1.0,
    W2 = I.back + (long - seg(way.at(-1), way.at(-2))) / I.empty + 1.0;
  const rows = [['haul', I.haul, -1], ['pour', I.pour, -1], ['haul', I.haul, 1], ['pour', I.pour, 1], ['lift', I.lift], ['go', W1], ['fill', I.fill], ['back', W2], ['set', I.set]];
  let from = 0;
  const steps = rows.map(([phase, len, side]) => {
    const r = { phase, len, side, from };
    from += len;
    return r;
  });
  return { steps, T: from, long };
}
/** 汲み上げる間の、釣瓶の底の高さ { down: たぐる縄の先の、空の釣瓶（はじめに沈む）, up: 汲んだ釣瓶（終わりに、井戸の口へ上がる） }。間は、どちらも井戸の中。 */
export const haulAt = (s) => ({ down: mix(IDO.idle, IDO.low, smooth(s / 1.7)), up: mix(IDO.low, IDO.top, smooth((s - (IDO.haul - 2.1)) / 1.8)) });
/** 手で引き寄せた釣瓶（side: 右 −1・左 1）の、底のまん中（組の局所）と傾き。s は、あけ始めてからの秒。 */
export function tippingAt(side, s) {
  const I = IDO,
    out = smooth((s - 0.9) / 1.2) * (1 - smooth((s - 4.5) / 0.9)),
    tilt = 1.25 * span(s, 2.3, 4.35, 0.6);
  // あけ終えて、井戸のまん中へ戻してから放すと、空の釣瓶は、井戸の口の中へ下がる
  return { p: [mix(side * I.rope, side * (I.oke[0] + 0.01), out), mix(I.top, I.idle, smooth((s - 5.28) / 0.3)) + 0.07 * out + 0.04 * Math.sin(Math.PI * out), -0.45 * out], tilt, out, flow: span(s, 2.85, 3.85, 0.25) };
}
/** 手前（−z）へ tilt だけ傾けた器の、底のまん中 p から見た点 [左, 上, 前] の所。 */
const tipped = (p, tilt, [x, y, z]) => [p[0] + x, p[1] + y * Math.cos(tilt) + z * Math.sin(tilt), p[2] + z * Math.cos(tilt) - y * Math.sin(tilt)];
/** 向き dir（組の局所。0 = 前。左回りが正）へ tilt だけ傾けた器の、点の所。 */
const tippedTo = (p, tilt, dir, [x, y, z]) => {
  // 器の局所の −z を、dir の向きにとる
  const c = Math.cos(dir),
    s = Math.sin(dir),
    y2 = y * Math.cos(tilt) + z * Math.sin(tilt),
    z2 = z * Math.cos(tilt) - y * Math.sin(tilt);
  return [p[0] - x * c - z2 * s, p[1] + y2, p[2] + x * s - z2 * c];
};
/**
 * 縄をたぐる両手（組の局所 [左, 高さ, 前]）。pull は、たぐる縄の側（右 −1・左 1）、s は、たぐり始めてからの秒、k は背丈の比。
 * 片手ずつ、高い所で握って引き下ろし、放して上へ戻す。はじめは、下がった縄へ手を伸ばして握り、手前へ引き寄せる。
 * 返すのは { hands: [{ side, p, grip: 握っているか }]（右・左）, reach: 手を縄へ伸ばした割合, on: 縄が手を通っている割合 }。
 */
export function haulHands(pull, s, k) {
  const hi = 1.43 * k,
    lo = 0.97 * k,
    P = 1.5,
    near = mix(-0.25, -0.34, smooth((s - 0.55) / 0.5)); // 握った縄を、手前へ引き寄せる
  const hands = [-1, 1].map((side, n) => {
    const c = mod(s / P + 0.5 * n, 1),
      grip = c < 0.58,
      y = grip ? mix(hi, lo, c / 0.58) : mix(lo, hi, smooth((c - 0.58) / 0.42)),
      off = grip ? 0 : Math.sin((Math.PI * (c - 0.58)) / 0.42);
    return { side, grip, p: [pull * 0.1 + 0.05 * side * off, y, near - 0.03 * off] };
  });
  return { hands, reach: smooth((s - 0.05) / 0.5), on: smooth((s - 0.42) / 0.2) };
}
/** 手を休める所（組の局所。井戸の前に立つ人の、胸の前）。 */
const idoRest = (side, k) => [side * 0.14, 1.0 * k, IDO.stand[1] + 0.27];
/** 歩き出しと着く所で、向きをなだらかに変えながら、道筋 pts を歩く。s は歩き出してからの秒、T は掛ける秒、a0・a1 は、始めと終わりの向き。 */
function stroll(g, pts, s, T, a0, a1, turn = 1.0) {
  const m = walk(g, pts, clamp(s / T), T),
    along = headingOf(g, m),
    a = a0 + wrap(along - a0) * smooth(s / turn),
    b = a + wrap(a1 - a) * smooth((s - T + turn) / turn);
  m.yaw = facing(g, b);
  m.chat = 1;
  return { m, a: b, p: [leftOf(g, m), frontOf(g, m)] };
}
/** 手桶を両手に提げた腕（体の座標。身長比）。w は、歩みに合わせた揺れ。 */
const carryArm = (side, k, w = 0) => [side * 0.372 * k, 0.665 * k, (-0.02 + 0.025 * w * side) * k]; // 桶の縁が腿に当たらないだけ、腕を外へ張る。前後は、井桁の脇で提げても、桶が井桁に当たらない所
function ido(path, t) {
  const g = path.game,
    k = kOf(path),
    I = IDO,
    plan = idoPlan(g),
    u = mod(t, plan.T),
    step = plan.steps.findLast((r) => u >= r.from),
    s = u - step.from,
    [sx, sz] = I.stand;
  const okeAt = (side) => [side * I.oke[0], 0, I.oke[1]];
  let m = at(g, sx, sz, 0),
    a = 0,
    pos = [sx, sz];
  const st = { tubs: [I.low, I.idle], tub: null, grip: null, pour: null, oke: [null, null].map((_, n) => ({ p: okeAt(n ? 1 : -1), tilt: 0, dir: 0, water: false })) };
  const mine = (p) => local(p, pos, a);
  const reach = {}; // 手の行き先（その人の局所）と、点検の名前
  if (step.phase === 'haul') {
    const f = step.side, // 上がる釣瓶の側
      pull = -f, // たぐる縄の側
      h = haulAt(s),
      q = haulHands(pull, s, k);
    st.tubs = f < 0 ? [h.up, h.down] : [h.down, h.up];
    st.oke[0].water = f > 0; // 2 杯めの間は、右の桶（番号 0）は、もう満ちている
    st.grip = { side: pull, on: q.on, hands: q.hands.filter((o) => o.grip).map((o) => o.p) };
    m.arms = {};
    for (const o of q.hands) m.arms[o.side] = { to: mine(blend(idoRest(o.side, k), o.p, q.reach)) };
    const tug = Math.max(0, Math.sin((TAU * s) / 1.5)) ** 2,
      peer = smooth((s - I.haul + 2.6) / 0.9); // 上がって来た釣瓶を見る
    m.stoop = 0.16 + 0.12 * q.reach * (1 - smooth((s - 0.6) / 0.6)) + 0.05 * tug * q.on + 0.1 * peer;
    m.dip = 0.022 * tug * q.on || undefined;
    m.nod = mix(-0.62, 0.55, peer) * q.reach + 0.2 * (1 - q.reach);
    m.look = -0.2 * pull * q.reach * (1 - peer);
    m.ochi = since(s, 2.4); // 空の釣瓶が、井戸の底の水に落ちる
    m.taguru = s > 0.6 && s < I.haul - 0.2 ? mod(s, 0.75) : null; // 片手ずつ、0.75 秒ごとに引き始める
  } else if (step.phase === 'pour') {
    const f = step.side,
      q = tippingAt(f, s);
    st.tubs = f < 0 ? [q.p[1], I.low] : [I.low, q.p[1]];
    st.tub = { side: f, ...q };
    a = 0.45 * f * q.out; // 釣瓶を引き寄せた側へ、体を向ける（右は負）
    m = at(g, sx, sz, a);
    st.oke[0].water = f > 0 || s > 3.4;
    st.oke[1].water = f > 0 && s > 3.4;
    if (q.flow > 0.05) st.pour = { from: tipped(q.p, q.tilt, [0, I.mouth[1], -I.mouth[0]]), to: [okeAt(f)[0], 0.17, okeAt(f)[2] + 0.03], k: q.flow, well: true };
    // 近い手は吊り手の上、遠い手は、縄を離して、釣瓶の底の奥の縁を持ち上げる
    // はじめは、たぐり終えた手のまま。近い手は吊り手へ、遠い手は、縄を握ったまま待ってから、釣瓶の底の奥の縁を持ち上げる
    const ear = tipped(q.p, q.tilt, [0, I.ear - 0.03, 0]),
      under = tipped(q.p, q.tilt, [-f * 0.05, 0.015, 0.105]),
      was = haulHands(-f, I.haul, k).hands,
      from = (side) => was[side < 0 ? 0 : 1].p,
      near = smooth(s / 0.8) * (1 - smooth((s - I.pour + 0.75) / 0.7)),
      far = smooth((s - 1.3) / 0.8) * (1 - smooth((s - 4.4) / 0.7));
    m.arms = {
      [f]: { to: mine(blend(s < 2 ? from(f) : idoRest(f, k), ear, near)) },
      [-f]: { to: mine(blend(s < 2.5 ? from(-f) : idoRest(-f, k), under, far)) },
    };
    // 縄は、遠い手が放すまで、その手を通っている
    st.grip = { side: -f, on: 1 - smooth((s - 1.15) / 0.3), hands: [from(-f)] };
    reach[f] = near > 0.99 ? ['釣瓶の吊り手と手', ear] : null;
    m.sosogu = since(s, 2.8, 1.4);
    m.stoop = 0.16 + 0.44 * near * (1 - q.out) + 0.17 * q.out + 0.07 * (q.tilt / 1.25); // 傾けた釣瓶の吊り手が、胸に当たらないだけ、身を起こす
    m.nod = 0.3 + 0.5 * q.out;
    m.look = 0;
    lookAt(m, pos, a, [okeAt(f)[0], okeAt(f)[2]], 0.6 * (q.tilt / 1.25), 0);
  } else {
    // 手桶を提げる・運ぶ・移す・戻る・置く
    const R = st.oke[0],
      Lf = st.oke[1];
    const swingOf = (mm) => Math.sin((TAU * (mm.travel ?? 0)) / (1.02 * k)) * (mm.stride ?? 0);
    const carry = (mm, w = 1) => {
      mm.arms = { [-1]: { p: carryArm(-1, k, swingOf(mm) * w) }, 1: { p: carryArm(1, k, swingOf(mm) * w) } };
      R.p = Lf.p = null;
    };
    // かがんで、置いてある手桶の持ち手を握る（bend 0〜1〜0）。握る・放すのは、いちばん低い所
    const bend = (mm, b) => {
      mm.stoop = 1.05 * b;
      mm.dip = 0.26 * k * b || undefined;
      mm.nod = 0.5 * b;
    };
    if (step.phase === 'lift' || step.phase === 'set') {
      const lift = step.phase === 'lift',
        low = lift ? 1.15 : 1.1, // いちばん低い時刻
        b = smooth(s / low) * (1 - smooth((s - low - 0.15) / (step.len - low - 0.2))),
        held = lift ? s >= low : s < low;
      R.water = Lf.water = lift;
      bend(m, b);
      m.arms = {};
      for (const side of [-1, 1]) {
        const grip = mine([okeAt(side)[0], I.grip, okeAt(side)[2]]);
        m.arms[side] = { p: carryArm(side, k), to: grip, k: held ? (lift ? 1 - smooth((s - low) / 0.9) : smooth((s - 0.25) / (low - 0.3))) : lift ? smooth(s / (low - 0.1)) : 1 - smooth((s - low) / 0.8) };
        if (!held && !lift) m.arms[side] = { to: blend(grip, mine(idoRest(side, k)), smooth((s - low) / 0.9)) };
        if (!held && lift) m.arms[side] = { to: blend(mine(idoRest(side, k)), grip, smooth(s / (low - 0.1))) };
      }
      if (held) R.p = Lf.p = null;
      if (Math.abs(s - low) < 0.12) (reach[-1] = ['手桶の持ち手と手', [okeAt(-1)[0], I.grip, okeAt(-1)[2]]]), (reach[1] = ['手桶の持ち手と手', [okeAt(1)[0], I.grip, okeAt(1)[2]]]);
      if (!lift) m.oku = since(s, low, 0.8);
    } else if (step.phase === 'go' || step.phase === 'back') {
      const go = step.phase === 'go',
        pts = go ? g.way : [...g.way].reverse(),
        end = g.way.at(-1),
        aj = Math.atan2(g.jar[0] - end[0], g.jar[1] - end[1]),
        a0 = go ? 0 : aj;
      if (s < I.back) {
        // 手桶を提げたまま、向きを変えずに、まっすぐ下がる
        const w = smooth(s / I.back),
          d = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]),
          v = (d / I.back) * 6 * (s / I.back) * (1 - s / I.back);
        pos = blend(pts[0], pts[1], w);
        a = a0;
        m = at(g, pos[0], pos[1], a);
        Object.assign(m, { travel: -d * w, speed: v, stride: smooth(v / 0.3) }); // 進んだ長さを負に数える（後ろ歩き）
      } else {
        const r = stroll(g, pts.slice(1), s - I.back - 0.1, step.len - I.back - 0.6, a0, go ? aj : 0, 1.1);
        m = r.m;
        a = r.a;
        pos = r.p;
      }
      R.water = Lf.water = go;
      carry(m, go ? 0.5 : 1);
      m.nod = go ? 0.25 : 0.05;
      m.stoop = go ? 0.05 : 0;
      m.sway = go ? 0.03 * Math.sin((TAU * (m.travel ?? 0)) / (1.02 * k)) * (m.stride ?? 0) : 0; // 水の重みで、歩みごとに肩が振れる
    } else {
      // 水甕の前で: 2 つとも下ろす → 右の桶を両手で持ち上げて、甕へあける → 置く → 左の桶も → 2 つとも提げる
      const end = g.way.at(-1),
        aj = Math.atan2(g.jar[0] - end[0], g.jar[1] - end[1]);
      pos = end;
      a = aj;
      m = at(g, end[0], end[1], aj);
      const ground = (side) => teamOf([side * 0.35, 0, 0.1], pos, aj), // 足もとに置いた手桶（組の局所）
        dj = Math.hypot(g.jar[0] - end[0], g.jar[1] - end[1]),
        lipAt = [0, I.jar[1] + 0.25, dj - I.jar[0] + 0.07], // 桶の口の、向こうの縁を据える所（その人の局所。甕の口の手前の縁の上）
        LIP = [0, 0.229, -I.rimOke]; // 桶の口の、向こうの縁（器の座標）
      // 桶を tilt だけ向こうへ傾けたときの、底のまん中（その人の局所）。口の縁を軸に回す
      const baseOf = (tilt) => {
        const q = tippedTo([0, 0, 0], tilt, 0, LIP);
        return [lipAt[0] - q[0], lipAt[1] - q[1], lipAt[2] - q[2]];
      };
      // 0〜1.3 下ろす ／ 1.5〜6.5 右 ／ 6.7〜11.7 左 ／ 11.6〜12.6 提げる
      const down = smooth(s / 0.95) * (1 - smooth((s - 1.0) / 0.6)),
        again = smooth((s - 11.5) / 0.6) * (1 - smooth((s - 12.15) / 0.45));
      let b = Math.max(down, again);
      const hang = (side) => [side * 0.2 * k, 0.8 * k, 0.12 * k];
      m.arms = { [-1]: { p: hang(-1) }, 1: { p: hang(1) } };
      for (const side of [-1, 1]) {
        const n = side < 0 ? 0 : 1,
          o = st.oke[n],
          T0 = side < 0 ? 1.5 : 6.7,
          v = s - T0, // その桶を扱い始めてからの秒（0〜5）
          mineNow = v >= 0 && v < 5,
          grab = smooth(v / 0.7) * (1 - smooth((v - 4.35) / 0.6)), // かがんで持ち手を握る〜置いて放す
          rise = smooth((v - 0.75) / 0.9) * (1 - smooth((v - 3.45) / 0.9)), // 甕の口まで持ち上げている割合
          tilt = 1.3 * span(v, 1.7, 3.3, 0.55),
          gp = ground(side);
        o.water = s < T0 + 2.6;
        o.dir = aj;
        if (s < 1.0 || s >= 12.0) o.p = null;
        else if (mineNow && v > 0.6 && v < 4.4) {
          // 持ち上げた桶: 口の縁を甕の縁の上に据えて、甕のほうへ傾ける。はじめに前へ出してから、体の前へ寄せる（かがんだ膝に当てない）
          const top = teamOf(baseOf(tilt), pos, aj),
            fore = teamOf([side * 0.35, 0, baseOf(tilt)[2]], pos, aj), // 置いた所の、まっすぐ前
            inward = smooth((rise - 0.3) / 0.7),
            ahead = smooth(rise * 1.7),
            p = [mix(mix(gp[0], fore[0], ahead), top[0], inward), mix(gp[1], top[1], rise), mix(mix(gp[2], fore[2], ahead), top[2], inward)];
          p[1] += 0.06 * Math.sin(Math.PI * rise);
          o.p = p;
          o.tilt = tilt * rise;
          if (tilt > 0.75) st.pour = { from: tippedTo(p, o.tilt, aj, LIP), to: [g.jar[0], I.jar[1] - 0.12, g.jar[1]], k: span(v, 2.0, 3.1, 0.25) };
        } else o.p = gp;
        if (mineNow) {
          // 同じ側の手で持ち手、もう片方の手で、底の脇を支える
          const p = o.p || gp,
            handle = tippedTo(p, o.tilt, aj, [0, I.grip, 0]),
            base = tippedTo(p, o.tilt, aj, [side * 0.1, 0.0, 0.06]),
            both = smooth((v - 0.9) / 0.6) * (1 - smooth((v - 3.6) / 0.6));
          m.arms[side] = { p: hang(side), to: mine(handle), k: grab };
          m.arms[-side] = { p: hang(-side), to: mine(base), k: both };
          b = Math.max(b, smooth(v / 0.65) * (1 - smooth((v - 0.75) / 0.8)), smooth((v - 3.5) / 0.8) * (1 - smooth((v - 4.4) / 0.6)));
          if (grab > 0.99) reach[side] = ['手桶の持ち手と手', handle];
          m.sosogu = since(v, 2.0, 1.3);
          if (v >= 4.3) m.oku = since(v, 4.3, 0.7);
          m.stoop = 0.1 * rise + 0.07 * (tilt / 1.3); // 傾けた桶の底が、胸に当たらないだけ、身を起こす
          lookAt(m, pos, aj, [g.jar[0], g.jar[1]], 0.5 * rise, 0);
        }
      }
      if (s < 1.5 || s >= 11.4) {
        // 提げて来た桶を下ろす・また提げる
        const held = s < 1.0 || s >= 12.0,
          w = s < 1.5 ? (held ? smooth(s / 0.9) : 1 - smooth((s - 1.0) / 0.5)) : held ? 1 - smooth((s - 12.0) / 0.6) : smooth((s - 11.4) / 0.55);
        for (const side of [-1, 1]) m.arms[side] = { p: held ? carryArm(side, k) : hang(side), to: mine([ground(side)[0], I.grip, ground(side)[2]]), k: w };
        if (Math.abs(s - 1.0) < 0.1 || Math.abs(s - 12.0) < 0.1) for (const side of [-1, 1]) reach[side] = ['手桶の持ち手と手', [ground(side)[0], I.grip, ground(side)[2]]];
        if (s < 1.9) m.oku = since(s, 1.0, 0.8);
      }
      const stoop = m.stoop ?? 0;
      bend(m, b);
      m.stoop += stoop;
      m.nod = 0.45;
    }
  }
  st.me = [pos[0], pos[1], a]; // その人の所と向き（組の局所）
  m.ido = st;
  m.reach = reach;
  m.free = step.phase === 'back' || step.phase === 'go' ? 0.5 : 0;
  return m;
}

// ================================================================ 菜園（鍬を振る日傭取・菜を摘む家の人）
// 組の原点は、畝と畝の間（溝）の、手前の端。+z が畝に沿う向き。溝の幅は 0.8 m おき（g.next は、となりの溝の左右）。g.len は、畝の長さ。
// 鍬の形は buke_props.js の makeKuwa: 右の手が原点（柄尻から 0.165）、左の手は先へ 0.467、刃先は 先へ 1.129・下へ 0.285。
// 道具へ渡す値: kuwa = { p: 右の手の握る所（その人の局所）, d: 柄の向き（先へ）, y: 刃の反対の向き, left: 左の手の握る所, tip: 刃先, right: 右の手が握っている割合（無ければ 1）, two: 両手で振っているか }
export const KUWA = { left: 0.467, tip: [1.129, -0.285], reach: Math.hypot(1.129, 0.285), lead: Math.atan2(0.285, 1.129), stroke: 2.5, back: 0.26 };
/** 右の手 R から、点 T のほうへ刃先を向けた鍬（刃は、柄を含む縦の面の中で、下の側）。返すのは { p, d, y, left, tip }。 */
export function kuwaAt(R, T) {
  const v = [T[0] - R[0], T[1] - R[1], T[2] - R[2]],
    H = Math.hypot(v[0], v[2]) || 1e-6,
    h = [v[0] / H, v[2] / H],
    phi = Math.atan2(v[1], H) + KUWA.lead,
    c = Math.cos(phi),
    s = Math.sin(phi),
    d = [h[0] * c, s, h[1] * c],
    y = [-h[0] * s, c, -h[1] * s];
  return { p: R, d, y, left: add(R, scale(d, KUWA.left)), tip: add(add(R, scale(d, KUWA.tip[0])), scale(y, KUWA.tip[1])) };
}
/** 刃先を地面の点 T（その人の局所。高さ 0）に置いた鍬。右の手は、高さ ry・向き h（前から左への単位の向き [左, 前]）の手前。 */
const kuwaOn = (T, ry, h) => {
  const H = Math.sqrt(Math.max(0.01, KUWA.reach ** 2 - (ry - T[1]) ** 2));
  return kuwaAt([T[0] - h[0] * H, ry, T[2] - h[1] * H], T);
};
/** 鍬の刃先が地面より下へ出ないように、右の手を上げる（形を移す途中で、刃が土に潜らないように）。tip も入れて返す。 */
function aboveGround(q) {
  const tipOf = (R) => add(add(R, scale(q.d, KUWA.tip[0])), scale(q.y, KUWA.tip[1])),
    low = tipOf(q.p)[1];
  const p = low < 0.012 ? [q.p[0], q.p[1] + 0.012 - low, q.p[2]] : q.p;
  return { ...q, p, tip: tipOf(p) };
}
/** 1 振りの中の鍬と体。p は 0〜1（0 = 打ち込んだ瞬間）。土を手前へ引く → 持ち上げながら 1 歩下がる → 振りかぶる → 打ち下ろす。aged は、背の丸い年寄りか。 */
export function strokeOf(p, k, aged = 0) {
  const h = unit([0.3, 0.954]), // 柄は、右の腰の脇から、体のまん中の前へ
    far = 0.87 * k,
    near = 0.7 * k,
    pull = smooth((p - 0.03) / 0.25), // 土を引く
    lift = smooth((p - 0.3) / 0.32), // 持ち上げる
    fall = smooth((p - 0.68) / 0.18); // 打ち下ろす（0.45 秒）
  // 地面の上（引く間）
  const ground = kuwaOn([0.0, 0.012, mix(far, near, pull)], mix(0.86, 0.82, pull) * k, h),
    // 振りかぶった形: 右の手は胸の前、柄は立って、頭の上へ
    upR = add([-0.17 * k, 1.57 * k - 0.45, 0.3 * k], hunch(k, aged)), // 柄が、頭の手拭いに触れないだけ、前と右へ離す（背の低い人は、左の手が届くだけ、低く構える）
    high = kuwaAt(upR, add(upR, [0.04, 1.0, -0.3])),
    low = kuwaOn([0.0, 0.012, far], 0.86 * k, h);
  const w = lift * (1 - fall); // 0 = 地面・1 = 振りかぶった
  // 手と柄の向きを、弧の上でなめらかに移す（柄の仰ぎ角で混ぜる）
  const from = p < 0.66 ? ground : low,
    out = p < 0.66 ? Math.sin(Math.PI * w) : 0, // 持ち上げる間だけ、柄尻を腰の外へ逃がす
    R = add(blend(from.p, high.p, w), [-0.1 * k * out, 0, 0.09 * k * out]),
    ang = (q) => [Math.atan2(q.d[1], Math.hypot(q.d[0], q.d[2])), Math.atan2(q.d[0], q.d[2])],
    [e0, a0] = ang(from),
    [e1] = ang(high),
    e = mix(e0, e1 + 0.0, w),
    az = a0, // 振る面は、打つ向きのまま（頭の上では、柄が立つので、向きは効かない）
    d = [Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)],
    y = [-Math.sin(az) * Math.sin(e), Math.cos(e), -Math.cos(az) * Math.sin(e)];
  // 年寄りは腕が短いので、振りかぶる間、左の手を、柄に沿って右の手のほうへ滑らせる
  const q = { p: R, d, y, left: add(R, scale(d, KUWA.left - (aged ? 0.14 * w : 0))), tip: add(add(R, scale(d, KUWA.tip[0])), scale(y, KUWA.tip[1])) };
  return { ...q, w, pull, lift, fall, step: smooth((p - 0.32) / 0.3) };
}
/** 菜園の日傭取の段取り。 */
export function hatakePlan(g) {
  const z1 = Math.min(g.len - 0.5, 6.8),
    z0 = 0.45,
    n = Math.max(2, Math.round((z1 - z0) / KUWA.back)),
    hoe = n * KUWA.stroke,
    out = g.turn0 ?? -0.75, // 畝の端の外（となりの溝へ移る所）
    next = g.next ?? 0,
    end = z1 - n * KUWA.back, // 耕し終える所
    way = next ? [[0, end], [0, out], [next, out], [next, z1]] : [[0, end], [0, z1]],
    walkT = lengthOf(way) / 0.82 + 1.5,
    rest = 11.5;
  const lap = hoe + rest + walkT;
  return { z0, z1, end, n, hoe, rest, walkT, way, lap, T: next ? 2 * lap : lap, next };
}
function hatake(path, t) {
  const g = path.game,
    k = kOf(path),
    aged = path.aged ? 1 : 0;
  if (path.gear !== 'kuwa') return tsumu(path, t);
  // 体の横幅（path.build。ならして 1）の広い人は、胸も肩も、そのぶん外へ張る。鍬は、体の右の脇からの間が同じになるだけ、左右へ移す
  const side = [-((path.build ?? 1) - 1) * 0.19 * k, 0, 0],
    wide = (q) => ({ ...q, p: add(q.p, side), left: add(q.left, side), tip: add(q.tip, side) });
  const P = hatakePlan(g),
    u = mod(t, P.T),
    second = P.next && u >= P.lap, // となりの溝を耕す番
    v = second ? u - P.lap : u,
    x = second ? P.next : 0;
  let m, q;
  if (v < P.hoe) {
    // 1 振りごとに、1 歩下がる
    const n = Math.floor(v / KUWA.stroke),
      p = v / KUWA.stroke - n,
      st = strokeOf(p, k, aged),
      z = P.z1 - KUWA.back * (n + st.step);
    m = at(g, x, z, 0);
    // 下がる歩みは、進んだ長さを負に数える（後ろ歩きになる）
    Object.assign(m, { travel: z - P.z1, speed: (KUWA.back / KUWA.stroke) * (st.step > 0 && st.step < 1 ? 2.9 : 0), stride: 1 });
    q = wide(st);
    m.stoop = mix(mix(0.74, 0.56, st.pull), 0.1, st.w);
    m.dip = 0.09 * k * (1 - st.w) || undefined;
    m.nod = mix(0.75, 0.25, st.w);
    m.kuwa = { ...q, two: 1 };
    m.arms = { [-1]: { to: q.p }, 1: { to: q.left } };
    m.zaku = since(mod(p - 0.86, 1) * KUWA.stroke, 0, 0.9); // 刃が土に入ってからの秒
  } else if (v < P.hoe + P.rest) {
    // 鍬を立てて、柄の頭に両手を重ね、もたれて息をつく。手拭いで額をぬぐい、空を見る
    // 体を起こしてから鍬を立て、鍬を寝かせてから、かがむ（かがんだ胸に、柄尻を当てない）
    const s = v - P.hoe,
      z = P.z1 - KUWA.back * P.n,
      up = smooth(s / 0.9) * (1 - smooth((s - P.rest + 0.9) / 0.9)), // 体を起こしている割合
      on = smooth((s - 0.5) / 1.3) * (1 - smooth((s - P.rest + 1.8) / 1.3)), // 鍬を立てている割合
      wipe = span(s, 3.4, 7.4, 0.7),
      sky = span(s, 7.6, 9.8, 0.8);
    m = at(g, x, z, 0);
    Object.assign(m, { travel: z - P.z1, stride: 1 });
    // 立てた鍬: 柄の頭は胸の前、刃先は、柄の長さの届く前の地面（背の低い人ほど、鍬は寝る）
    const R0 = add([0.08 * k, (aged ? 1.07 : 1.12) * k, (aged ? 0.36 : 0.34) * k], hunch(k, aged)),
      hh = unit([-0.03, 1]),
      H = Math.sqrt(Math.max(0.01, KUWA.reach ** 2 - (R0[1] - 0.012) ** 2)),
      lean = kuwaOn([R0[0] + hh[0] * H, 0.012, R0[2] + hh[1] * H], R0[1], hh),
      work = strokeOf(0.999, k, aged),
      R = add(blend(work.p, lean.p, on), [0, 0, 0.2 * k * Math.sin(Math.PI * on)]), // 立てる間は、柄の頭を胸から離す
      mixDir = (a, b) => unit(blend(a, b, on));
    q = aboveGround({ p: R, d: mixDir(work.d, lean.d), y: mixDir(work.y, lean.y) });
    // 左の手は、体を起こすのに合わせて、柄を上へ滑らせ、柄の頭で右の手に重ねる
    const slide = smooth((s - 0.1) / 0.9) * (1 - smooth((s - P.rest + 1.0) / 0.9));
    q.left = add(q.p, scale(q.d, mix(KUWA.left, -0.09, slide)));
    q = wide(q);
    m.kuwa = { ...q, right: 1 - wipe }; // 額をぬぐう間、右の手は柄を離れる（鍬は、左の手で立てたまま）
    const brow = bowed([(-0.05 + 0.05 * Math.sin(s * 3.1)) * k, 1.5 * k, 0.19 * k], k, aged);
    m.arms = { [-1]: { p: brow, to: q.p, k: 1 - wipe }, 1: { to: q.left } };
    m.stoop = mix(0.74, 0.15 - 0.1 * sky, up);
    m.dip = 0.09 * k * (1 - up) || undefined;
    m.nod = mix(0.75, 0.3 + (aged ? 0.12 : 0.35) * wipe - 0.9 * sky, up); // 年寄りは、顎が柄の頭に近いので、うつむかない
    m.look = 0.5 * sky * Math.sin(s * 0.9);
    m.sweat = wipe;
  } else {
    // 鍬を右の肩に担いで、次の溝の始めへ歩く
    const s = v - P.hoe - P.rest,
      pts = second ? P.way.map(([a, b]) => [P.next - a, b]) : P.way,
      r = stroll(g, pts, s - 0.7, P.walkT - 1.4, 0, 0, 1.2),
      on = smooth(s / 0.8) * (1 - smooth((s - P.walkT + 0.8) / 0.8));
    m = r.m;
    // 担ぐ: 柄を体の前で立ててから、右の肩へ倒す（柄の仰ぎ角を、前の下 → 真上 → 後ろの上へ回す。刃は、肩の後ろで上を向く）
    // 年寄りは、丸い背で、肩が前へ出て下がっている。担ぐ手も、肩と一緒に移す
    const carryR = add([-0.2 * k, 1.195 * k, 0.2 * k], hunch(k, aged)),
      work = strokeOf(0.999, k, aged),
      e0 = Math.atan2(work.d[1], Math.hypot(work.d[0], work.d[2])),
      az = mix(Math.atan2(work.d[0], work.d[2]), 0.04, on),
      e = mix(e0, Math.PI - 0.555, on),
      R = add(blend(work.p, carryR, on), [0, 0, 0.13 * k * Math.sin(Math.PI * on)]);
    q = aboveGround({ p: R, d: [Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)], y: [-Math.sin(az) * Math.sin(e), Math.cos(e), -Math.cos(az) * Math.sin(e)] });
    q.left = add(q.p, scale(q.d, KUWA.left));
    q = wide(q);
    m.kuwa = q;
    const swing = 0.1 * Math.sin((TAU * (m.travel ?? 0)) / (1.02 * k)) * (m.stride ?? 0);
    m.arms = { [-1]: { to: q.p }, 1: { p: [0.235 * k, 0.78 * k, (0.08 + swing) * k], to: q.left, k: 1 - on } };
    m.stoop = mix(0.74, 0.03, on);
    m.dip = 0.09 * k * (1 - on) || undefined;
    m.nod = mix(0.75, 0.1, on);
  }
  m.free = 0;
  return m;
}
// ---- 菜を摘む家の人 ----
// 溝の中を、畝に向いてしゃがみ、菜を 4 つ摘んでは、右の脇のざるに入れる。立って、ざるの縁を右の手に提げ、溝を 1.25 m 歩いて、またしゃがむ。
// 2 つの株の間を行き来する（短い菜園では、同じ株で、立って腰を伸ばす）。g.side は、向く畝の側（左 1・右 −1）。ざるは、いつも体の右の脇。
// 道具へ渡す値: zaru = { p: ざるの底のまん中（組の局所）, a: 向き, held: 手に提げているか }, na = 手の中の菜（0〜1）
export const TSUMU = { work: 13.2, move: 7.0, hop: 1.25, pluck: 2.5, first: 1.6, off: [-0.18, 0.04, 0.22, -0.06], zaru: 0.44, rim: 0.22, lip: 0.08, carry: 0.5 };
/** しゃがむ深さ 0〜1（0.1 刻み）ごとの、肩の高さ（身長比。gait.js の crouch の姿から測った値）。 */
const SHOULDER = [1.21, 1.204, 1.186, 1.156, 1.115, 1.065, 1.007, 0.943, 0.874, 0.802, 0.73];
const shoulderAt = (d) => {
  const f = clamp(d) * 10,
    i = Math.min(9, Math.floor(f));
  return mix(SHOULDER[i], SHOULDER[i + 1], f - i);
};
export function tsumuPlan(g) {
  const n = g.len >= 2.6 ? 2 : 1; // 行き来する株の数
  return { n, lap: TSUMU.work + TSUMU.move, T: 2 * (TSUMU.work + TSUMU.move) };
}
function tsumu(path, t) {
  const g = path.game,
    k = kOf(path),
    C = TSUMU,
    P = tsumuPlan(g),
    side = g.side ?? 1,
    face = (side * Math.PI) / 2,
    x0 = side * 0.09,
    u = mod(t + 5 * hash(g.id), P.T),
    half = u < P.lap ? 0 : 1,
    s = u - half * P.lap,
    here = P.n > 1 ? half : 0, // いまの株（0 か 1）
    there = P.n > 1 ? 1 - here : here,
    zAt = (i) => 0.75 + i * C.hop,
    v = s - C.work, // 移り始めてからの秒
    moving = v >= 0;
  let m,
    a = face,
    pos = [x0, zAt(here)];
  if (moving && P.n > 1 && v >= 1.9 && v < 4.9) {
    const r = stroll(g, [[x0, zAt(here)], [x0, zAt(there)]], v - 1.9, 3.0, face, face, 1.0);
    m = r.m;
    a = r.a;
    pos = r.p;
  } else {
    if (moving && P.n > 1 && v >= 4.9) pos = [x0, zAt(there)];
    m = at(g, pos[0], pos[1], face);
  }
  // しゃがむ深さ: 摘む間は深く、移る間は立つ
  // しゃがむ深さ: 縁をつかんでから立ち、しゃがみきってから放す
  const low = moving ? 1 - smooth((v - 0.45) / 1.5) + smooth((v - 4.9) / 1.5) : 1;
  if (low > 0) Object.assign(m, { stance: 'crouch', depth: low });
  const mine = (p) => local(p, pos, a);
  // ざる: 体の右の脇。置いてある間は地面、移る間は、手前の縁を右の手でつかんで提げる
  // 提げる高さは、しゃがみの深さに合わせる（腰を落とすほど低く。右の手が、いつも縁に届く高さ）。地面に近い間は、身をかがめて届かせる
  const grab = moving && P.n > 1 ? smooth((v + 0.05) / 0.4) * (1 - smooth((v - 6.5) / 0.3)) : 0,
    bend = 0.42 * grab * smooth((low - 0.55) / 0.4),
    reach = k * (shoulderAt(low) - 0.55 - 0.44 * (Math.cos(0.6 * low) - Math.cos(0.6 * low + bend))) - C.lip,
    up = grab > 0.999 ? clamp(reach / C.carry) : 0,
    zc = teamOf([-C.zaru, C.carry * up, 0.02], pos, a),
    rim = [-C.zaru + C.rim, C.carry * up + C.lip, 0.02]; // 手前（体の側）の縁
  const rest = (sd) => blend(scale(DOWN[sd], k), [sd * 0.13 * k, 0.4 * k, 0.3 * k], low);
  let right = rest(-1),
    left = rest(1),
    na = 0;
  const picking = !moving && s >= C.first && s < C.first + 4 * C.pluck;
  if (picking) {
    // 摘む手: 株へ伸ばす → つまんで折る → ざるへ運んで放す
    const n = Math.floor((s - C.first) / C.pluck),
      p = (s - C.first) / C.pluck - n,
      plant = mine([x0 + side * 0.31, 0.2 + 0.03 * hash(n + here), zAt(here) + C.off[n % 4]]),
      drop = [-C.zaru, 0.2, 0.02],
      go = smooth(p / 0.24),
      snap = span(p, 0.26, 0.5, 0.08),
      carry = smooth((p - 0.52) / 0.26),
      free = smooth((p - 0.86) / 0.12);
    right = blend(n ? drop : rest(-1), plant, go);
    right = add(right, [0.012 * Math.sin(p * 40) * snap, 0.03 * snap, -0.02 * snap]);
    // ざるへ運ぶ手は、膝と前掛けの前を回る（前へふくらむ弧。かがんだ胸より低く）
    const via = [-0.3, 0.34, 0.5],
      c1 = (1 - carry) * (1 - carry),
      c2 = 2 * carry * (1 - carry),
      c3 = carry * carry;
    right = right.map((q, i) => c1 * q + c2 * via[i] + c3 * drop[i]);
    if (n === 3) right = blend(right, rest(-1), free);
    na = p > 0.46 && p < 0.9 ? 1 : 0;
    left = blend(rest(1), add(plant, [0.09, -0.02, -0.02]), span(p, 0.1, 0.5, 0.12)); // 左の手は、株の葉を分ける
    m.nod = 0.75;
    m.look = -0.5 * carry * (1 - free);
    m.stoop = 0.12 * go * (1 - carry);
    m.tsumi = since(p * C.pluck, 0.4 * C.pluck, 0.5); // 菜を折り取ってからの秒
  } else if (moving && P.n === 1) {
    // 株を移らない人は、立って、腰に手を当てて背を伸ばす
    const ease = span(v, 1.9, 4.9, 0.7);
    right = blend(right, [-0.17 * k, 0.95 * k, -0.09 * k], ease);
    left = blend(left, [0.17 * k, 0.95 * k, -0.09 * k], ease);
    m.stoop = -0.14 * ease;
    m.nod = 0.3 - 0.7 * ease;
    m.look = 0.4 * ease * Math.sin(v * 1.1);
  } else {
    m.nod = moving ? 0.3 + 0.3 * up : 0.45;
    m.stoop = bend + 0.08 * up; // 身をかがめて縁をつかみ、提げて歩く
  }
  m.arms = { [-1]: { p: right, to: rim, k: grab }, 1: { p: left } };
  if (picking) (m.arms[-1] = { to: right }), (m.arms[1] = { to: left });
  m.zaru = { p: zc, a, held: grab > 0.99 };
  m.na = na;
  m.free = moving ? 0.5 * (1 - low) : 0;
  return m;
}

// ================================================================ 山田家の文と武（縁で素読する子と、庭で木刀を振る子。交代する）
// 音羽子が孫のために描いた絵と歌（「文と武と二つの道をふみしめて…」。『山田音羽子とお国替絵巻』198 頁）から。組の原点は、座敷の縁の外の端のまん中（座敷の組と同じ）。
// 1 人（0）は縁の西寄りに正座して、見台の本を読む。木刀は、その右に置いてある。もう 1 人（1）は、庭で素振り。75 秒ごとに、沓脱石を踏んで入れ替わる。
// 道具へ渡す値: bokuto = { lie: 置いてある所（組の局所）か null, d: 先の向き（その人の局所）, y: 峰の向き, two: 両手で持つ割合 }
export const BUNBU = {
  half: 75, // 入れ替わるまでの秒
  seat: [-1.3, -0.66], // 読む子の腰（縁の上）
  kendai: [-1.3, -0.2], // 見台のまん中
  rest: [-1.6, 0.02, -0.6], // 置いた木刀の握り（縁の板の上。正座した子の手が、身をかがめて届く所。先は庭へ向け、縁の端から出ない）
  edge: [-0.55, -0.17], // 縁から下りる所
  stone: [-0.55, 0.36], // 沓脱石のまん中
  foot: [-0.55, 1.02], // 石から下りた所
  wait: [0.55, 1.75], // 上がる子が、下りる子を待つ所
  spot: [-0.2, 3.3], // 木刀を振る所
  face: 0.93, // 振る向き（門のほう）
  swing: 2.75, // 1 振りの秒（振る間の 60.5 秒が、ちょうど 22 振り）
  lunge: 0.3, // 踏み込む長さ（身長比）
  grip: 0.165, // 木刀の、両手の間（おとなの木刀で）
};
/** 木刀の大きさ（子どもの背に合わせて縮める）。 */
export const bokutoScale = (k) => clamp(k / 0.95, 0.7, 1);
/** 縁と庭の間の、足もとの高さ（1 = 縁の上・0 = 地面）。z は、組の局所の前後。沓脱石の上は、その間。 */
export const stepAt = (z) => 1 - 0.42 * smooth((z + 0.06) / 0.34) - 0.58 * smooth((z - 0.52) / 0.36);
/** 素振りの 1 振り: p は 0〜1。返すのは { hand: 右の手（身長比。体の座標）, d: 木刀の向き, go: 踏み込んだ長さ（身長比）, feet: [右, 左] の [前後, 上下], drop } 。 */
export function suburiAt(p) {
  const up = smooth((p - 0.3) / 0.2), // 振りかぶる
    cut = smooth((p - 0.53) / 0.1), // 打ち下ろす
    back = smooth((p - 0.82) / 0.16); // 構えに戻る
  const CH = { hand: [-0.01, 0.8, 0.36], e: 0.34 }, // 中段: 手は臍の前、先は相手の喉
    FU = { hand: [-0.01, 1.71, 0.17], e: 2.2 }, // 振りかぶり: 手は額の前の上、先は後ろの上（柄が頭に触れない）
    UC = { hand: [-0.01, 1.2, 0.53], e: 0.06 }; // 打ち: 手は肩の高さ、先は面の高さ
  let hand = blend(CH.hand, FU.hand, up),
    e = mix(CH.e, FU.e, up);
  hand = blend(hand, UC.hand, cut);
  e = mix(e, UC.e, cut);
  hand = blend(hand, CH.hand, back);
  e = mix(e, CH.e, back);
  // 足: 右足を前に構える。打つときに右足から踏み込み、左足を引き付ける。戻りは、左足から下がる
  const L = BUNBU.lunge,
    body = L * (smooth((p - 0.52) / 0.12) - smooth((p - 0.84) / 0.14)),
    right = 0.13 + L * (smooth((p - 0.5) / 0.1) - smooth((p - 0.9) / 0.1)),
    left = -0.13 + L * (smooth((p - 0.58) / 0.1) - smooth((p - 0.82) / 0.1)),
    hopR = 0.035 * (span(p, 0.5, 0.6, 0.04) + span(p, 0.9, 1.0, 0.04)),
    hopL = 0.02 * (span(p, 0.58, 0.68, 0.04) + span(p, 0.82, 0.92, 0.04));
  return { hand, d: [0, Math.sin(e), Math.cos(e)], y: [0, Math.cos(e), -Math.sin(e)], go: body, feet: [[right - body, hopR], [left - body, hopL]], drop: 0.025 + 0.03 * cut * (1 - back), cut: cut * (1 - back), up: up * (1 - cut) };
}
function bunbu(path, t) {
  const g = path.game,
    k = kOf(path),
    B = BUNBU,
    T = 2 * B.half,
    v = mod(t, T),
    h = v < B.half ? 0 : 1,
    u = v - h * B.half,
    A = (g.order + h) % 2 === 0, // この半分で、読んでから庭へ下りる番（偽なら、振ってから縁へ上がる番）
    sc = bokutoScale(k),
    seatA = 0;
  let m,
    a = 0,
    pos,
    floor = 1,
    read = 0, // 読んでいる割合
    low = 0, // 正座の割合
    swing = null, // 素振りの時計（秒）
    sage = 1; // 木刀を右の手に提げている割合（0 なら、両手か、置いてある）
  const bok = { lie: null, d: unit([-0.03, -0.5, 0.86]), y: unit([0, 0.86, 0.5]), two: 0 }; // 提げた木刀: 先を前の下へ
  const onto = (pts, s, len, a0, a1, turn = 0.9) => {
    const r = stroll(g, pts, s, len, a0, a1, turn);
    m = r.m;
    a = r.a;
    pos = r.p;
  };
  const still = (p, face) => {
    pos = p;
    a = face;
    m = at(g, p[0], p[1], face);
  };
  const spotA = B.face;
  if (A) {
    if (u < 60.6) {
      still(B.seat, seatA);
      low = 1 - smooth((u - 59.0) / 1.5);
      read = smooth((u - 0.2) / 1.3) * (1 - smooth((u - 56.6) / 0.8));
      bok.lie = u < 58.5 ? B.rest : null;
      bok.touch = u > 58.36 && u < 58.5 ? 1 : 0; // 置いた木刀の握りに、手が掛かっている（点検用）
      sage = u < 58.5 ? 0 : 1;
    } else if (u < 63.8) onto([B.seat, [-0.92, -0.6], B.edge], u - 60.6, 3.2, seatA, 0, 0.8);
    else if (u < 66.3) {
      onto([B.edge, B.stone, B.foot], u - 63.8, 2.5, 0, 0, 0.5);
      m.stride = Math.min(m.stride ?? 0, 0.55);
    } else if (u < 70.5) onto([B.foot, [-0.42, 2.1], B.spot], u - 66.3, 3.6, 0, spotA, 0.9);
    else {
      still(B.spot, spotA);
      swing = u - 70.5;
    }
  } else if (u < 56) {
    still(B.spot, spotA);
    swing = u + B.half - 70.5;
  } else if (u < 59) still(B.spot, spotA);
  else if (u < 63) onto([B.spot, [0.3, 2.4], B.wait], u - 59, 3.4, spotA, -2.2, 0.9);
  else if (u < 67.5) still(B.wait, -2.2);
  else if (u < 69.6) onto([B.wait, B.foot], u - 67.5, 2.1, -2.2, Math.PI, 0.8);
  else if (u < 71.8) {
    onto([B.foot, B.stone, B.edge], u - 69.6, 2.2, Math.PI, Math.PI, 0.5);
    m.stride = Math.min(m.stride ?? 0, 0.55);
  } else if (u < 73.4) onto([B.edge, [-0.92, -0.6], B.seat], u - 71.8, 1.6, Math.PI, seatA, 0.6);
  else {
    still(B.seat, seatA);
    low = smooth((u - 73.4) / 1.3);
    bok.lie = u > 74.75 ? B.rest : null;
    bok.touch = u > 74.75 && u < 74.8 ? 1 : 0;
    sage = u > 74.75 ? 0 : 1;
  }
  floor = stepAt(pos[1]);
  m.floor = floor;
  const mine = (p) => local(p, pos, a);
  if (low > 0) Object.assign(m, { stance: 'seiza', depth: low });
  // ---- 手と木刀 ----
  const hang = (side) => up(DOWN[side], k),
    sageR = [-0.3 * k, 0.8 * k, 0.1 * k]; // 提げた木刀の、右の手（柄尻が腰に当たらないだけ、外へ）
  let right = { p: sageR },
    left = { p: hang(1) };
  if (swing != null) {
    // 素振り。始めに、提げた木刀を中段に構える
    const n = Math.floor(swing / B.swing),
      p = swing / B.swing - n,
      q = suburiAt(p),
      ready = smooth((swing - 0.2) / 1.0),
      hand = up(q.hand, k),
      dl = scale(q.d, -B.grip * sc);
    // 構えるまでの間は、手を前へ出して回す（柄尻が腰に当たらないように）
    const fore = [0, 0, 0.17 * k * Math.sin(Math.PI * ready)];
    right = { p: add(blend(sageR, hand, ready), fore) };
    left = { p: blend(hang(1), add(add(hand, dl), fore), ready) };
    bok.d = unit(blend(bok.d, q.d, ready));
    bok.y = unit(blend(bok.y, q.y, ready));
    bok.two = ready;
    sage = 0;
    // 踏み込みは、振る向きへ
    const go = q.go * k * ready,
      [px, pz] = [B.spot[0] + go * Math.sin(spotA), B.spot[1] + go * Math.cos(spotA)];
    still([px, pz], spotA);
    m.floor = 0;
    m.feet = q.feet.map(([f, y]) => [f * ready, y * ready]);
    m.drop = q.drop * ready;
    m.stride = 0;
    m.stoop = 0.05 + 0.1 * q.cut - 0.06 * q.up;
    m.nod = 0.1 - 0.2 * q.up;
    m.furu = ready > 0.99 ? since(p * B.swing, 0.58 * B.swing, 0.9) : null; // 振り下ろしの、いちばん速い所から
  } else if (!A && u >= 56 && u < 59) {
    // 振り終えて、木刀を提げ、袖で額をぬぐう
    const q = suburiAt(0),
      w = smooth((u - 56.2) / 1.0),
      hand = up(q.hand, k),
      wipe = span(u, 57.4, 58.8, 0.4);
    right = { p: add(blend(hand, sageR, w), [0, 0, 0.17 * k * Math.sin(Math.PI * w)]) };
    left = { p: blend(blend(add(hand, scale(q.d, -B.grip * sc)), hang(1), w), [0.05 * k, 1.5 * k, 0.19 * k], wipe) };
    bok.d = unit(blend(q.d, bok.d, w));
    bok.y = unit(blend(q.y, bok.y, w));
    bok.two = 1 - smooth((u - 56.2) / 0.5);
    m.feet = q.feet.map(([f, y]) => [f * (1 - w), y]);
    m.drop = q.drop * (1 - w);
    m.stride = 0;
    m.nod = 0.3 * wipe;
  } else if (A && u < 60.6) {
    // 読む。右の手で行を追い、ときどき左の手で丁をめくる。読み終えると、右に置いた木刀を取って立つ
    const book = (x, y, z) => mine([B.kendai[0] + x, 0.35 + y, B.kendai[1] + z]),
      row = mod(u, 8.4) / 8.4,
      line = smooth(row / 0.86) * (1 - smooth((row - 0.88) / 0.12)), // 右の行から左へ追って、次の丁の右へ戻る
      turn = span(mod(u, 25), 21.6, 23.6, 0.5),
      finger = book(-0.02 - 0.13 * (1 - line), 0.075 + 0.04 * Math.sin(TAU * 3 * row) * (1 - smooth((row - 0.8) / 0.1)), -0.035),
      take = smooth((u - 57.2) / 1.2),
      grip = mine(B.rest);
    const gripAt = [grip[0], grip[1] + 0.03, grip[2]];
    // 握ったあとは、握った所から、提げる所へ手を上げる（行き先は動かさない）
    right = u < 58.5 ? { to: add(blend(blend(lap(-1, k), finger, read * (1 - turn * 0.3)), gripAt, take), [-0.1 * Math.sin(Math.PI * take), 0, 0]) } : { p: sageR, to: gripAt, k: 1 - smooth((u - 58.5) / 0.9) };
    left = { to: blend(lap(1, k), book(0.1 - 0.16 * turn, 0.09 + 0.05 * Math.sin(Math.PI * turn), -0.03), turn * read), p: hang(1), k: low };
    const rock = Math.sin((TAU * u) / 1.75);
    m.stoop = 0.1 + read * (0.07 + 0.055 * rock) + 0.45 * take * (u < 59.2 ? 1 - smooth((u - 58.6) / 0.6) : 0); // 床の木刀へ、身をかがめる
    m.nod = 0.75 * read + 0.12 * read * rock + 0.2 * (1 - read);
    m.look = read * (0.22 - 0.44 * line) - 0.5 * take * (u < 59 ? 1 : 0) * (1 - smooth((u - 58.6) / 0.5));
    m.roll = 0.012 * read * Math.sin((TAU * u) / 3.5);
    m.mekuru = read > 0.9 ? since(mod(u, 25), 22.3, 0.8) : null;
    if (u >= 58.5) {
      // 取った木刀は、はじめ床に沿わせたまま持ち上げ、立ちながら、先を下げて提げる（置いてある間は u < 58.5。境の瞬間も、床に沿わせる）
      const w = smooth((u - 58.9) / 1.3);
      m.sway = -0.3 * (1 - smooth((u - 58.5) / 0.6));
      // 体をひねっている間も、木刀は、置いてあった向き（庭のほう）のまま持ち上げる（ひねった分だけ回すと、先が縁の柱へ振れる）
      bok.d = turned(unit(blend([0, 0.02, 1], bok.d, w)), m.sway);
      bok.y = turned(unit(blend([0, 1, 0], bok.y, w)), m.sway);
    } else if (u > 57.2) m.sway = -0.3 * take;
  } else if (!A && u >= 73.4) {
    // 座って、木刀を右へ置く
    const put = smooth((u - 73.9) / 0.9),
      grip = mine(B.rest),
      done = smooth((u - 74.75) / 0.25);
    right = { p: sageR, to: add(blend([grip[0], grip[1] + 0.03, grip[2]], lap(-1, k), done), [-0.1 * Math.sin(Math.PI * put) * (1 - done), 0, 0]), k: put };
    left = { p: hang(1), to: lap(1, k), k: low };
    // 座りながら、先を上げて床に沿わせ、右の脇へ置く
    const flat = smooth((u - 73.5) / 0.7);
    m.stoop = 0.5 * put * (1 - done);
    m.sway = -0.3 * put * (1 - done);
    // 体をひねっても、木刀は、置く向き（庭のほう）へ向けたまま下ろす
    bok.d = turned(unit(blend(bok.d, [0, 0.02, 1], flat)), m.sway);
    bok.y = turned(unit(blend(bok.y, [0, 1, 0], flat)), m.sway);
    m.nod = 0.4 * put;
  } else {
    // 木刀を提げて歩く・待つ
    const sw = 0.1 * Math.sin((TAU * (m.travel ?? 0)) / (1.02 * k)) * (m.stride ?? 0);
    left = { p: [0.235 * k, 0.775 * k, (0.1 + sw) * k] };
    if (!A && u >= 63 && u < 67.5) {
      // 下りて来る相手を見て、待つ
      lookAt(m, pos, a, B.stone, span(u, 63.3, 67.3, 0.6), 0.2);
      m.gesture = 0;
    }
    if (floor > 0.02 && floor < 0.98) m.nod = 0.5; // 足もとを見る
  }
  if (m.sway && right.to) right = { ...right, to: turned(right.to, m.sway) }; // 体をひねっても、右の手は、置いた木刀の握りへ
  m.arms = { [-1]: right, 1: left };
  m.bokuto = bok;
  m.reading = read;
  m.free = 0;
  void sage;
  return m;
}

// ================================================================ 洗い張りと物干し
// ---- 伸子張り: 張った反物に、刷毛で糊を引きながら、布に沿って移る ----
// 組の原点は、反物のまん中。反物は左右（x）に張ってあり、人は −z の側から +z を向く。g.len は、反物の長さ。
// 布の面の高さは、形の担当の makeShinshibari と同じ式（両端で 0.95、まん中は 0.108 たわむ。奥の耳が 0.16 の傾きで高い）。
// 道具へ渡す値: hake = { d: 刷毛の柄の向き（先へ。その人の局所）, on: 布に当たっている割合 }。音: hake（刷毛を引き始めてから）
export const SHINSHI = {
  stand: -0.65, // 立つ所（糊の盆を腹の前に持って、盆が、反物の耳と、耳から出た伸子の先の下に入らないだけ、布から離れる）
  step: 0.36, // 1 か所を引き終えて、横へ移る幅
  strokes: [-0.16, -0.07, 0.02, 0.11], // 1 か所で引く筋（立つ所から左右へ）
  stroke: 1.05, // 1 筋の秒
  dip: 1.1, // 盆の糊に、刷毛を浸ける秒
  move: 1.8,
  tip: 0.164, // 刷毛の、握りから毛先まで（makeHake）
  bon: [0.1, 0.74, 0.335], // 盆の底のまん中（身長比。その人の局所）
  rim: [0.13, 0.11, 0], // 左の手が持つ、盆の縁（盆の底のまん中から。m。makeNoribon は、半径 0.138・高さ 0.109）
  nori: 0.085, // 盆の底から、糊の面まで
};
/** 張った反物の、面の高さ。 */
export const clothAt = (x, z, len) => 0.95 + 0.16 * z - 0.108 * Math.cos((Math.PI * x) / len);
export function shinshiPlan(g) {
  const S = SHINSHI,
    n = Math.max(2, Math.floor((g.len - 1.0) / S.step) + 1),
    x0 = (-(n - 1) * S.step) / 2,
    stay = S.dip + S.strokes.length * S.stroke,
    back = ((n - 1) * S.step) / 0.75 + 2.2;
  return { n, x0, stay, back, T: n * stay + (n - 1) * S.move + back };
}
function shinshi(path, t) {
  const g = path.game,
    k = kOf(path),
    S = SHINSHI,
    P = shinshiPlan(g),
    u = mod(t, P.T),
    per = P.stay + S.move,
    work = P.n * P.stay + (P.n - 1) * S.move,
    xAt = (i) => P.x0 + i * S.step;
  let m,
    a = 0,
    pos,
    s = 0, // その場に立ってからの秒（歩く間は −1）
    i = 0;
  if (u >= work) {
    // 端まで引いたら、始めの所へ歩いて戻る
    const r = stroll(g, [[xAt(P.n - 1), S.stand], [xAt(0), S.stand]], u - work - 0.2, P.back - 0.5, 0, 0, 0.9);
    m = r.m;
    a = r.a;
    pos = r.p;
    s = -1;
  } else {
    i = Math.min(P.n - 1, Math.floor(u / per));
    s = u - i * per;
    if (s >= P.stay && i < P.n - 1) {
      const r = stroll(g, [[xAt(i), S.stand], [xAt(i + 1), S.stand]], s - P.stay, S.move, 0, 0, 0.55);
      m = r.m;
      a = r.a;
      pos = r.p;
      s = -1;
    } else {
      pos = [xAt(i), S.stand];
      m = at(g, pos[0], pos[1], 0);
    }
  }
  const mine = (p) => local(p, pos, a);
  // 左の手は、糊の盆の縁（体の前の左）。右の手は、刷毛
  const bon = [S.bon[0] * k, S.bon[1] * k, S.bon[2] * k], // 盆の底のまん中（その人の局所）
    bonHand = add(bon, S.rim),
    carry = [-0.2 * k, 0.95 * k, 0.3 * k], // 刷毛を持って歩く手
    DOWNWARD = unit([0, -0.6, 0.8]);
  let hand = carry,
    d = unit([0.05, -0.35, 0.93]),
    on = 0,
    dip = 0, // 盆の糊に、刷毛の先を浸けている割合
    sound = null;
  if (s >= 0) {
    if (s < S.dip) {
      // 盆の糊を、刷毛に含ませる
      const w = span(s, 0.1, S.dip - 0.1, 0.3),
        dab = 0.015 * Math.sin(TAU * 1.6 * s);
      dip = w;
      d = unit(blend(d, [0.3, -0.92, -0.2], w)); // 柄を前へ倒して浸ける（柄の尻が、胸に当たらない）
      hand = blend(carry, add(add(bon, [0, S.nori + 0.004 + dab, 0]), scale(d, -S.tip)), w);
      hand[2] += 0.07 * k * Math.sin(Math.PI * w); // 盆へ運ぶ間・盆から離す間は、手を前へ出して、回る柄の尻を、胸から離す
      m.look = 0.3 * w;
      m.nod = 0.7;
      m.stoop = 0.12;
    } else {
      const v = s - S.dip,
        n = Math.min(S.strokes.length - 1, Math.floor(v / S.stroke)),
        p = v / S.stroke - n,
        next = smooth((p - 0.74) / 0.24), // 引き終えると、刷毛を上げて、次の筋の奥へ戻す
        x = pos[0] + mix(S.strokes[n], S.strokes[Math.min(S.strokes.length - 1, n + 1)], next),
        pull = smooth((p - 0.12) / 0.56), // 奥の耳から手前の耳へ引く
        lift = 1 - span(p, 0.08, 0.72, 0.08),
        z = mix(mix(0.13, -0.13, pull), 0.13, next),
        tip = [x, clothAt(x, z, g.len) + 0.006 + 0.05 * lift, z],
        into = span(v, 0, S.strokes.length * S.stroke, 0.28); // 盆から布へ・布から離す間は、なだらかに
      d = unit(blend(d, DOWNWARD, into));
      hand = blend(carry, add(mine(tip), scale(DOWNWARD, -S.tip)), into);
      on = (1 - lift) * (into > 0.99 ? 1 : 0);
      sound = since(p * S.stroke, 0.12 * S.stroke, 0.6);
      m.nod = 0.75;
      m.look = -0.2 + 0.5 * (S.strokes[n] + 0.02);
      m.stoop = 0.12 + (0.03 + 0.31 * clamp((z + 0.13) / 0.26)) * into; // 奥の耳へは、身を乗り出す（手前では、柄の尻が胸に当たらないだけ、身を起こす）
    }
  } else {
    m.nod = 0.25;
    m.stoop = 0.06;
  }
  m.arms = { [-1]: { to: hand }, 1: { to: bonHand } }; // 盆は、かがんでも、足もとから同じ所に持つ
  m.hake = { d, on, dip };
  m.bon = bon;
  m.haku = sound;
  m.free = s < 0 ? 0.4 : 0;
  return m;
}
// ---- 張り板: 板に張った布を、手のひらで上から下へなでて、しわをのばす ----
// 組の原点は、2 枚の板の間。板は x = ±0.35 に立て掛けてあり（上が +z へ倒れる）、人は −z の側から +z を向く。
export const HARIITA = {
  boards: [-0.35, 0.35], // 2 枚の板の左右
  stand: -0.5, // 立つ所（腰を落としても、歩み寄っても、爪先が板の裾に当たらない）
  top: 1.46, // 手のひらの届く上の端（身長比。背の低い人は、届く所から）
  most: 1.38, // 上の端の、いちばん高い所（m）
  low: 0.7, // なで下ろす下の端
  stay: 16, // 1 枚の板の前にいる秒
  move: 2.4,
  cols: [-0.07, 0.0, 0.07], // なでる筋（板のまん中から左右へ）
  stroke: 2.9, // 1 筋の秒
};
/** 板の面（布の表）の前後。y は高さ。形の担当の makeHariita と同じ傾き。 */
export const boardAt = (y) => -0.19 + Math.tan(0.17) * y;
function hariita(path, t) {
  const g = path.game,
    k = kOf(path),
    H = HARIITA,
    per = H.stay + H.move,
    u = mod(t, 2 * per),
    here = u < per ? 0 : 1,
    s = u - here * per;
  let m,
    a = 0,
    pos = [H.boards[here], H.stand];
  if (s >= H.stay) {
    const r = stroll(g, [[H.boards[here], H.stand], [H.boards[1 - here], H.stand]], s - H.stay, H.move, 0, 0, 0.7);
    m = r.m;
    a = r.a;
    pos = r.p;
  } else m = at(g, pos[0], pos[1], 0);
  const mine = (p) => local(p, pos, a),
    hang = (sd) => scale(DOWN[sd], k);
  let right = hang(-1),
    left = hang(1),
    palm = 0; // 両の手のひらが、板の布に当たっている割合
  const top = Math.min(H.most, H.top * k);
  if (s < H.stay) {
    // 両の手のひらをそろえて、上から下へ 3 筋なでる。そのあと、身を起こして出来を見て、右の耳をなで下ろす
    const strokes = H.cols.length * H.stroke,
      v = s - 0.6;
    if (v < strokes) {
      // はじめの 0.6 秒で、手を 1 筋めの上へ上げる。終わりの筋は、下で手を離して下ろす
      const vv = Math.max(0, v),
        n = Math.floor(vv / H.stroke),
        p = vv / H.stroke - n,
        lastOne = n === H.cols.length - 1,
        down = smooth((p - 0.1) / 0.6),
        off = 1 - span(p, 0.06, 0.74, 0.07), // 板から手を離している割合
        next = lastOne ? 0 : smooth((p - 0.76) / 0.22), // 下まで行くと、手を離して、次の筋の上へ戻す
        y = mix(mix(top, H.low, down), top, next),
        x = H.boards[here] + mix(H.cols[n], H.cols[Math.min(H.cols.length - 1, n + 1)], next),
        onto = (sd) => mine([x + sd * 0.075, y, boardAt(y) - 0.022 - 0.06 * off]),
        into = smooth((s - 0.05) / 0.5) * (lastOne ? 1 - smooth((p - 0.76) / 0.22) : 1);
      right = blend(hang(-1), onto(-1), into);
      left = blend(hang(1), onto(1), into);
      palm = into > 0.99 ? 1 - off : 0;
      // 下のほうは、膝を折って腰を落とす（前へかがむと、顔が板に当たる）
      const lowness = smooth((1.25 - y) / 0.5) * into;
      m.stoop = 0.05 + 0.13 * lowness + 0.1 * smooth((y - 1.15) / 0.2) * into; // 上のほうへは、少し身を寄せる
      m.dip = 0.21 * k * lowness || undefined;
      m.nod = 0.15 + 0.55 * lowness - 0.3 * smooth((y - 1.3) / 0.2) * into;
      m.naderu = into > 0.99 ? since(p * H.stroke, 0.1 * H.stroke, 0.8) : null;
    } else if (v >= strokes) {
      const w = v - strokes,
        see = span(w, 0.2, 2.6, 0.6),
        edge = span(w, 3.0, H.stay - 0.6 - strokes - 0.3, 0.5),
        y = mix(top - 0.06, 0.75, smooth((w - 3.3) / 2.6));
      right = blend(hang(-1), mine([H.boards[here] - 0.17, y, boardAt(y) - 0.02]), edge);
      left = blend(hang(1), [0.17 * k, 0.95 * k, -0.08 * k], see); // 腰に手を当てる
      const lowness = edge * smooth((1.2 - y) / 0.4);
      m.stoop = -0.05 * see + 0.12 * lowness;
      m.dip = 0.19 * k * lowness || undefined;
      m.roll = 0.04 * see * Math.sin(w * 1.4);
      m.nod = -0.1 * see + 0.4 * edge;
    }
  } else m.nod = 0.15;
  m.arms = { [-1]: { to: right }, 1: { to: left } };
  if (s >= H.stay) m.arms = { [-1]: { p: right }, 1: { p: left } };
  m.palm = { on: palm };
  m.free = s >= H.stay ? 0.4 : 0;
  return m;
}
// ---- 物干し: たらいの絞った物を竿に掛けてしわを引き、乾いた物を取り込んで畳み、籠へ入れる ----
// 組の原点は、竿のまん中。竿は左右（x）に 3.6 m、高さ 1.64。掛かる物は 4 つ（左から、着物・襦袢・手拭い・子の着物。形の担当の makeMonohoshi と同じ所）。
// 人は −z の側から +z を向く。たらい（絞った物）と籠（取り込んだ物）は、手前の地面。
// 半巡り（34 秒）ごとに、空いている所へ 1 枚掛けて、次の所の 1 枚を取り込む。空く所は、右の端 → 左の端 → 2 つめ → 3 つめ、と巡る（掛けた物は、次に取り込むまで 100 秒ほど掛かっている）。
// 道具へ渡す値: hoshi = { on: [掛かっているか × 4], spread: [袖を広げた割合 × 4], cloth: 手に持つ布 { mode: 'roll'（絞った物）・'open'（広げて提げた物）・'fold'（畳んだ物）, slot, wide, long } か null,
//   reach: 竿に手を掛けているか, calm: [手で扱っている割合 × 4]（その間は、風で揺らさない）, dip: たらい（1）か籠（2）へ手を入れているか }。音: pata（濡れた布を振りさばくたびに、それからの秒）
export const HOSHI = {
  slots: [-1.005, 0.122, 0.797, 1.357], // 掛かる物のまん中
  wide: [0.578, 0.456, 0.31, 0.348], // 身ごろの幅（袖を除く）
  full: [1.23, 0.97, 0.31, 0.74], // 袖を広げた幅
  long: [1.39, 1.21, 0.79, 0.83], // 丈
  pole: 1.64,
  stand: -0.32, // 竿の手前の、立つ所（竿に手が届くだけ近く）
  grip: [0.08, -0.05], // 掛ける・外すときに持つ所（竿から下へ・手前へ）
  tub: [0.35, -1.25], // たらいのまん中
  kago: [-0.55, -1.2], // 籠のまん中
  off: [0.72, 0.66], // たらい・籠のまん中から、その前にしゃがむ所まで（歩いて来た足と、しゃがんだ膝が、縁に当たらない）
  into: [0.26, 0.2, 0.3, 0.24], // 手を入れる所: まん中から手前へ（たらい・籠）と、高さ（たらい・籠）
  half: 34,
  order: [3, 0, 1, 2], // 空いている所の順
};
/** 物干しの、半巡り h（0〜3）の段取り。 */
export function hoshiPlan(h) {
  const H = HOSHI,
    put = H.order[h % 4],
    take = H.order[(h + 1) % 4],
    T = [H.tub[0], H.tub[1] + H.off[0]],
    K = [H.kago[0], H.kago[1] + H.off[1]],
    A = [H.slots[put], H.stand],
    B = [H.slots[take], H.stand],
    time = (p, q) => Math.max(1.5, Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.62 + 1.0);
  const rows = [['pick', 2.6], ['toA', time(T, A)], ['hang', 9.0], ['toB', time(A, B)], ['take', 6.8], ['toK', time(B, K)], ['lay', 2.4], ['toT', time(K, T)]];
  let from = 0;
  const steps = rows.map(([phase, len]) => {
    const r = { phase, len, from };
    from += len;
    return r;
  });
  steps.push({ phase: 'rest', len: H.half - from, from });
  return { put, take, T, K, A, B, steps };
}
const HOSHI_PLANS = [0, 1, 2, 3].map(hoshiPlan);
function hoshi(path, t) {
  const g = path.game,
    k = kOf(path),
    H = HOSHI,
    v = mod(t, 4 * H.half),
    h = Math.min(3, Math.floor(v / H.half)),
    u = v - h * H.half,
    P = HOSHI_PLANS[h],
    step = P.steps.findLast((r) => u >= r.from),
    s = u - step.from,
    { put, take } = P;
  const on = [true, true, true, true],
    spread = [1, 1, 1, 1],
    calm = [0, 0, 0, 0];
  on[put] = false;
  let m,
    a = 0,
    pos,
    cloth = null,
    reach = 0,
    dip = 0,
    bend = 0;
  const stay = (p, face) => {
    pos = p;
    a = face;
    m = at(g, p[0], p[1], face);
  };
  const go = (from, to, a0, a1, via = null) => {
    const r = stroll(g, via ? [from, via, to] : [from, to], s - 0.1, step.len - 0.3, a0, a1, 0.7);
    m = r.m;
    a = r.a;
    pos = r.p;
  };
  const hang = (sd) => scale(DOWN[sd], k),
    hold = (sd, w = 0.14, y = 0.98, z = 0.3) => [sd * w, y * k, z * k], // 布を胸の前に持つ手（w は m）
    done = (name) => u >= P.steps.find((r) => r.phase === name).from; // その段が始まったあとか
  let right = hang(-1),
    left = hang(1),
    free = false; // 腕を、歩みに任せるか
  // 竿の上で、布を持つ両手（組の局所）。half は、両手の間の半分
  const top = (x, sd, half) => [x + sd * half, H.pole - H.grip[0], H.grip[1]];
  const mine = (p) => local(p, pos, a);
  const sizeOf = (slot) => ({ slot, wide: Math.min(0.42, H.wide[slot]), long: H.long[slot] });
  if (step.phase === 'pick') {
    // たらいへかがんで、絞った物を取り上げる
    stay(P.T, Math.PI);
    bend = span(s, 0.2, 2.3, 0.8);
    const tubTop = mine([H.tub[0], H.into[2], H.tub[1] + H.into[0]]),
      down = smooth((s - 0.2) / 0.9),
      rise = smooth((s - 1.4) / 0.9);
    dip = Math.abs(s - 1.25) < 0.12 ? 1 : 0;
    right = blend(blend(hang(-1), add(tubTop, [-0.1, 0, 0]), down), hold(-1), rise);
    left = blend(blend(hang(1), add(tubTop, [0.1, 0, 0]), down), hold(1), rise);
    if (s >= 1.25) cloth = { mode: 'roll', ...sizeOf(put) };
  } else if (step.phase === 'toA') {
    go(P.T, P.A, Math.PI, 0);
    right = hold(-1);
    left = hold(1);
    cloth = { mode: 'roll', ...sizeOf(put) };
  } else if (step.phase === 'hang') {
    stay(P.A, 0);
    const z = sizeOf(put),
      x = H.slots[put],
      half = z.wide / 2,
      // 広げた布の裾が、地面に着かない高さに持つ（長い着物は、腕を上げて持つ）
      hi = clamp((z.long + 0.1) / k, 0.98, 1.52),
      open = smooth((s - 0.25) / 0.5),
      shake = span(s, 0.3, 1.9, 0.3),
      flap = Math.sin(TAU * 1.4 * (s - 0.3)) * shake,
      up = smooth((s - 1.9) / 1.0),
      hung = s >= 2.9,
      wider = smooth((s - 3.0) / 0.9), // 掛けたあと、竿に沿って両手を広げる（袖を広げる）
      shaken = (sd) => add(blend(hold(sd, 0.14), hold(sd, half, hi, 0.4), open), [0, 0.08 * flap, 0.04 * flap]); // 広げた布は、裾が爪先に掛からないだけ、前に持つ
    right = blend(shaken(-1), mine(top(x, -1, Math.min(0.2, half))), up);
    left = blend(shaken(1), mine(top(x, 1, Math.min(0.2, half))), up);
    if (!hung) cloth = { mode: s < 0.25 ? 'roll' : 'open', ...z, wide: mix(0.28, z.wide, open), long: z.long * mix(0.35, 1, open), sway: flap };
    on[put] = hung;
    spread[put] = wider;
    calm[put] = 1 - smooth((s - 8.3) / 0.7);
    reach = hung ? 1 - smooth((s - 3.9) / 0.4) : up > 0.99 ? 1 : 0;
    m.pata = shake > 0.5 ? mod(s - 0.3, 1 / 1.4) : null;
    if (hung) {
      const outer = Math.min(0.3, half + 0.08),
        topNow = (sd) => mine(top(x, sd, mix(Math.min(0.2, half), outer, wider)));
      right = topNow(-1);
      left = topNow(1);
      // 袖口と裾を、片側ずつ引き下ろして、しわをのばす
      const pulls = s - 3.9,
        pn = Math.floor(pulls / 1.45),
        pp = pulls / 1.45 - pn,
        py = mix(H.pole - 0.22, H.pole - Math.min(0.78, z.long * 0.62), smooth(pp / 0.62)),
        tug = (sd) => mine([x + sd * (half + 0.015), py, -0.05]);
      if (pulls >= 0 && pulls < 4.35) {
        const w = span(pulls, 0, 4.35, 0.35),
          sd = pn % 2 ? 1 : -1,
          slide = span(pp, 0.04, 0.98, 0.28);
        if (sd < 0) right = blend(topNow(-1), blend(topNow(-1), tug(-1), slide), w);
        else left = blend(topNow(1), blend(topNow(1), tug(1), slide), w);
        m.stoop = 0.1 * w * slide * smooth((H.pole - 0.5 - py) / 0.3);
      } else if (pulls >= 4.35) {
        const down = smooth((pulls - 4.35) / 0.6);
        right = blend(topNow(-1), hang(-1), down);
        left = blend(topNow(1), hang(1), down);
      }
    }
    m.nod = -0.5 * up * (s < 4.2 ? 1 : 0.35) * (1 - smooth((s - 8.3) / 0.5));
  } else if (step.phase === 'toB') {
    // 掛かった物の前を横へ歩くときは、竿から 1 歩さがる（踏み出した脚が、掛かった物に当たらない）
    go(P.A, P.B, 0, 0, [(P.A[0] + P.B[0]) / 2, H.stand - 0.26]);
    free = true;
  } else if (step.phase === 'take') {
    stay(P.B, 0);
    const z = sizeOf(take),
      x = H.slots[take],
      half = Math.min(0.2, z.wide / 2),
      feel = span(s, 0.15, 1.5, 0.4), // 手で触れて、乾きぐあいを見る
      up = smooth((s - 1.5) / 0.9),
      off = s >= 2.4,
      low = smooth((s - 2.4) / 1.0),
      touch = mine([x - z.wide / 2 + 0.03, 1.0 + 0.03 * Math.sin(TAU * 1.1 * s), -0.06]);
    right = blend(blend(hang(-1), touch, feel), mine(top(x, -1, half)), up);
    left = blend(hang(1), mine(top(x, 1, half)), up);
    spread[take] = 1 - smooth((s - 1.7) / 0.7); // 袖を寄せてから外す
    calm[take] = smooth(s / 0.4);
    reach = up > 0.99 && s < 2.5 ? 1 : 0;
    if (off) {
      // 外した物を、腕に掛けて下ろし、2 つに、また 2 つに畳む
      on[take] = false;
      const f1 = smooth((s - 3.6) / 0.7),
        f2 = smooth((s - 4.8) / 0.7),
        folded = s >= 5.5,
        meet = Math.sin(Math.PI * f1) + Math.sin(Math.PI * f2), // 畳むたびに、両手を合わせて、また開く
        w = mix(half, 0.12, 0.5 * (f1 + f2)) * (1 - 0.6 * clamp(meet));
      right = blend(mine(top(x, -1, half)), add(hold(-1, w, 0.98, 0.4), [0, 0.06 * clamp(meet), 0]), low);
      left = blend(mine(top(x, 1, half)), add(hold(1, w, 0.98, 0.4), [0, 0.06 * clamp(meet), 0]), low);
      cloth = folded ? { mode: 'fold', ...z } : { mode: 'open', ...z, wide: mix(z.wide, 0.3, f1), long: z.long * mix(1, 0.5, low) * mix(1, 0.5, f1) * mix(1, 0.55, f2) };
    }
    m.nod = -0.5 * up * (1 - low) + 0.45 * low;
    m.look = -0.25 * feel * (1 - up);
  } else if (step.phase === 'toK') {
    go(P.B, P.K, 0, Math.PI);
    right = hold(-1, 0.12, 0.95);
    left = hold(1, 0.12, 0.95);
    cloth = { mode: 'fold', ...sizeOf(take) };
  } else if (step.phase === 'lay') {
    // 畳んだ物を、籠へ入れる
    stay(P.K, Math.PI);
    bend = span(s, 0.1, 2.2, 0.8);
    const kagoTop = mine([H.kago[0], H.into[3], H.kago[1] + H.into[1]]),
      low = smooth((s - 0.1) / 0.9),
      rise = smooth((s - 1.3) / 0.9);
    dip = Math.abs(s - 1.12) < 0.12 ? 2 : 0;
    right = blend(blend(hold(-1, 0.12, 0.95), add(kagoTop, [-0.12, 0, 0]), low), hang(-1), rise);
    left = blend(blend(hold(1, 0.12, 0.95), add(kagoTop, [0.12, 0, 0]), low), hang(1), rise);
    if (s < 1.15) cloth = { mode: 'fold', ...sizeOf(take) };
  } else if (step.phase === 'toT') {
    go(P.K, P.T, Math.PI, Math.PI);
    free = true;
  } else {
    // 腰に手を当てて、空を見る
    stay(P.T, Math.PI);
    const ease = span(s, 0.2, step.len - 0.2, 0.7);
    right = blend(hang(-1), [-0.17 * k, 0.95 * k, -0.08 * k], ease);
    left = blend(hang(1), [0.17 * k, 0.95 * k, -0.08 * k], ease);
    m.nod = -0.75 * ease;
    m.look = 0.45 * ease * Math.sin(s * 0.9);
    m.stoop = -0.08 * ease;
  }
  if (done('take') && step.phase !== 'take') on[take] = false;
  if (done('hang') && step.phase !== 'hang') on[put] = true;
  // 竿の前に立つ間は、そばに掛かった物も、風で人の脚へ寄らない（体に当たって止まる）
  const by = smooth((pos[1] + 0.52) / 0.12);
  for (let n = 0; n < 4; n++) calm[n] = Math.max(calm[n], by * clamp(1 - (Math.abs(H.slots[n] - pos[0]) - H.full[n] / 2 - 0.25) / 0.3));
  if (bend) {
    // たらいと籠の前では、しゃがむ
    Object.assign(m, { stance: 'crouch', depth: bend });
    m.stoop = 0.38 * bend;
    m.nod = 0.6 * bend;
  }
  const still = !m.speed;
  if (free) m.arms = { [-1]: { p: right }, 1: { p: left } };
  else if (bend || step.phase === 'rest') m.arms = { [-1]: { p: hang(-1), to: right, k: 1 }, 1: { p: hang(1), to: left, k: 1 } };
  else m.arms = { [-1]: { to: right }, 1: { to: left } };
  if (step.phase === 'rest') m.arms = { [-1]: { p: right }, 1: { p: left } };
  m.hoshi = { on, spread, calm, cloth, reach, dip, put, take };
  m.free = still ? 0 : 0.3;
  return m;
}

// ================================================================ 糸車（縁の上で、綿から糸を紡ぐ）
// 組の原点は、縁の外の端のまん中（+z が庭）。人は g.seat = [左, 前, 向き] に正座し、糸車（形の担当の makeItoguruma。使う人が −z の側）は、その前。
// 右の手で輪の取っ手を回し、左の手で、紡錘（つむ）の先から篠綿を斜め後ろへ引いて糸をのばし（輪の回りで、撚りが掛かる）、
// 輪を少し戻してから、手を横へ回して、輪を回しながら紡錘に巻き取る。
// 道具へ渡す値: guruma = { turn: 輪の回った角, at: 糸車の原点（その人の局所 [左, 前]）, ito: 左の手の、糸の端（その人の局所） }。音: mawaru（輪が 1 回りするごとに、それからの秒）
export const GURUMA = {
  at: [-0.06, 0.46], // 糸車の原点（その人の局所 [左, 前]。台の脚が、膝の先に当たらない所）
  hub: [-0.165, 0.33], // 輪の軸（糸車の原点から [左, 高さ]。makeItoguruma と同じ）
  arm: 0.159, // 取っ手の半径
  grip: -0.16, // 取っ手の前後（糸車の原点から）
  tip: [0.38, 0.33, -0.208], // 紡錘の先（糸車の原点から）
  T: 7.2, // ひと巡りの秒: のばす 3.4・戻す 0.5・巻く 2.2・次の綿へ 1.1
  draw: 2.5, // のばす間に、輪の回る数
  wind: 1.5, // 巻く間に、輪の回る数
};
/** 0〜1 の時刻 s を、始めと終わりだけなだらかな、ほぼ一定の速さの進み（0〜1）にする。r は、なだらかな分の割合。 */
const steady = (s, r = 0.14) => {
  const t = clamp(s),
    v = 1 / (1 - r);
  return t < r ? (v * t * t) / (2 * r) : t > 1 - r ? 1 - (v * (1 - t) ** 2) / (2 * r) : v * (t - r / 2);
};
/** 糸車のひと巡りの中の時刻 u（秒）の、輪の回った角（ラジアン。ひと巡りの始めを 0）と、段の進み { draw, back, wind, next }。 */
export function gurumaAt(u) {
  const G = GURUMA,
    draw = steady(u / 3.4),
    back = smooth((u - 3.4) / 0.5),
    wind = steady((u - 3.9) / 2.2),
    next = smooth((u - 6.1) / 1.0);
  return { turn: TAU * (G.draw * draw - 0.25 * back + G.wind * wind), draw, back, wind, next };
}
function guruma(path, t) {
  const g = path.game,
    k = kOf(path),
    aged = path.aged ? 1 : 0,
    G = GURUMA,
    [x, z, a] = g.seat,
    m = at(g, x, z, a),
    v = t + 3.1 * hash(g.id),
    n = Math.floor(v / G.T),
    u = v - n * G.T,
    q = gurumaAt(u),
    turn = n * gurumaAt(G.T).turn + q.turn;
  Object.assign(m, { stance: 'seiza', depth: 1 });
  // 右の手は、輪の取っ手（形の担当の hand と同じ式）
  const handle = [G.at[0] + G.hub[0] + G.arm * Math.cos(turn), G.hub[1] + G.arm * Math.sin(turn), G.at[1] + G.grip];
  // 左の手: 紡錘の先 → 斜め後ろへ引く → 横へ回す → 紡錘へ寄せる → 先へ戻す（年寄りは、腕が短い分だけ、小さく）
  const tip = [G.at[0] + G.tip[0], G.tip[1], G.at[1] + G.tip[2]],
    reach = aged ? 0.86 : 1,
    from = add(tip, [0.03, 0.035, -0.075]),
    far = add(tip, scale([0.12, 0.3, -0.4], reach)),
    side = add(tip, scale([0.24, 0.1, -0.06], reach)),
    close = add(tip, [0.07, 0.03, -0.03]);
  let left = blend(from, far, q.draw);
  left = blend(left, add(far, [0.03, -0.03, 0.05]), q.back * (1 - smooth((u - 3.9) / 0.5)));
  left = blend(left, side, smooth((u - 3.9) / 0.6));
  left = blend(left, close, steady((u - 4.4) / 1.7, 0.2));
  left = blend(left, from, q.next);
  m.arms = { [-1]: { to: handle }, 1: { to: left } };
  m.guruma = { turn, at: G.at, ito: left, tip };
  // 輪が、前へ 1 回りするごとに、それからの秒（のばす間・巻く間に、回り始めから数える。止まっている間・戻す間は無し）
  m.mawaru = null;
  const [from0, to0] = u < 3.4 ? [0, 3.4] : u >= 3.9 && u < 6.1 ? [3.9, 6.1] : [0, 0];
  if (to0) {
    const start = gurumaAt(from0).turn,
      done = Math.floor((q.turn - start) / TAU); // この段で、回り終えた数
    if (done >= 1) {
      // done 回りめを終えた時刻を、二分法で求める（段の中では、角は増えるだけ）
      let lo = from0,
        hi = u;
      for (let j = 0; j < 22; j++) {
        const mid = (lo + hi) / 2;
        if (gurumaAt(mid).turn - start < done * TAU) lo = mid;
        else hi = mid;
      }
      m.mawaru = u - hi;
    } else if (u - from0 > 0.15) m.mawaru = u - from0 - 0.15; // 回し始め
  }
  // 体: 取っ手を回す腕に合わせて、小さく揺れる。目は、のばす糸の先と、紡錘
  const crank = Math.sin(turn);
  m.stoop = 0.3 - 0.1 * crank + 0.03 * q.wind * (1 - q.next); // 取っ手が下へ回ると、身を乗り出す
  m.nod = 0.62 - 0.22 * q.draw * (1 - smooth((u - 3.9) / 0.6));
  m.look = 0.5 * q.draw * (1 - q.next) + 0.25;
  m.free = 0;
  return m;
}

// ================================================================ 琴（開けた座敷か、縁の上で）
// 組の原点は、縁の外の端のまん中（+z が庭）。琴（形の担当の makeKoto。長さ 1.82 m。弾く人が −z の側）は、g.koto = [左, 前] に、縁に沿って置く。
// 弾く人は、琴の右の端（竜頭）寄りに正座して、庭を向く。右の手は、竜角の近くで弦を弾き、左の手は、柱の左に添えて、ときどき弦を押す。
// 弦は 13 本。形の番号 i は、手前の巾（いちばん高い弦）が 0、奥の一（いちばん低い弦）が 12。
// 節は、決まった曲を使わない: 時刻から、となりの弦へ上り下りする並びを作る（0.5 秒の拍。4 拍に 1 つは、となりの 2 本を続けて弾く）。16 拍ごとに、ひと息つく。
// 道具へ渡す値: なし。音: hajiku（弾いてからの秒）と gen（弦の番号 0〜8。低い弦から。13 本を 9 つに寄せる）
export const KOTO = {
  seat: [-0.42, -0.44], // 弾く人の腰（琴のまん中から [左, 前]）
  pluck: -0.79, // 弾く所（琴のまん中から、右へ。竜角は −0.854）
  beat: 0.5, // 拍の秒
  phrase: 32, // ひと区切りの拍の数（終わりの 5 拍は、手を休める）
  rest: 5,
};
/** 琴の弦 i（0〜12）の、柱の所の左右（琴のまん中から）。makeKoto と同じ。 */
export const kotoBridge = (i) => -0.57 + i * 0.081;
/** 琴の弦 i の、左右 x の所の [左, 高さ, 前]（琴のまん中から）。makeKoto の stringHeight と同じ式。 */
export const kotoString = (i, x) => {
  const pivot = kotoBridge(i);
  return [x, 0.195 - 0.039 * clamp(Math.abs(x - pivot) / (0.854 - (x < pivot ? -pivot : pivot))), 0.0165 * (i - 6)];
};
/** 拍の番号 n に弾く弦（0〜12）。となりへ上り下りする波。休む拍は null。pair は、続けて弾く、となりの弦（無ければ null）。 */
export function kotoNote(n) {
  const K = KOTO,
    b = mod(n, K.phrase);
  if (b >= K.phrase - K.rest) return null;
  const wave = 6 + 4.2 * Math.sin(0.39 * n) + 1.9 * Math.sin(1.07 * n + 1.3) + 1.1 * (hash(n * 1.31) - 0.5),
    i = Math.round(clamp(wave, 0, 12)),
    skip = hash(n * 2.77 + 5) < 0.14 && b > 0, // ときどき、1 拍のばす
    pair = b % 4 === 3 && hash(n * 3.1) < 0.7 ? clamp(i + (hash(n) < 0.5 ? 1 : -1), 0, 12) : null;
  return skip ? null : { i, pair: pair === i ? null : pair };
}
function koto(path, t) {
  const g = path.game,
    k = kOf(path),
    K = KOTO,
    [kx, kz] = g.koto,
    [sx, sz] = [kx + K.seat[0], kz + K.seat[1]],
    m = at(g, sx, sz, 0),
    mine = ([x, y, z]) => [x - K.seat[0], y, z - K.seat[1]]; // 琴の座標 → その人の局所（向きは同じ）
  Object.assign(m, { stance: 'seiza', depth: 1 });
  const v = t + 4.3 * hash(g.id),
    n = Math.floor(v / K.beat),
    p = v / K.beat - n, // 拍の中の進み（0 で弾く）
    now = kotoNote(n),
    next = kotoNote(n + 1),
    b = mod(n, K.phrase),
    resting = smooth((b + p - (K.phrase - K.rest) + 0.2) / 0.8) * (1 - smooth((b + p - K.phrase + 0.9) / 0.7)); // 区切りの終わりに、手を休める
  // 右の手: 爪の先が、弦の上。弾いたあと、少し上げて、次の弦の上へ運ぶ
  const last = (() => {
    for (let j = 0; j < 4; j++) if (kotoNote(n - j)) return kotoNote(n - j);
    return { i: 6, pair: null };
  })();
  const second = now?.pair != null && p >= 0.26, // 続けて弾く 2 本め
    here = now ? (second ? now.pair : now.i) : last.pair ?? last.i,
    there = next ? next.i : here,
    go = smooth((p - (second ? 0.62 : now?.pair != null ? 0.12 : 0.45)) / 0.33), // 次の弦へ移り始める
    to = now?.pair != null && !second ? now.pair : there,
    zNow = mix(0.0165 * (here - 6), 0.0165 * (to - 6), second || now?.pair == null ? go : smooth((p - 0.1) / 0.14)),
    hit = now ? (second ? p - 0.26 : p) * K.beat : 9, // 弾いてからの秒
    flick = now ? beat(hit, 0.02, 0.07) : 0, // 弾く瞬間の、指の押し
    liftUp = now ? 0.016 * smooth(hit / 0.12) * (1 - smooth((hit - 0.16) / 0.1)) : 0,
    string = kotoString(here, K.pluck),
    tipAt = [K.pluck + 0.004 * flick, string[1] + 0.004 + liftUp, zNow + 0.012 * flick],
    palm = [0.03, 0.055, -0.05], // 爪の先から、手のまん中まで
    rightOn = add(tipAt, palm),
    lap = [0.11 * k, 0.262 * k, 0.2 * k];
  const right = blend(mine(rightOn), [-lap[0], lap[1], lap[2]], resting);
  // 左の手: 柱の左に添える。ときどき、弦を押す（押し手）
  // 添える所は、ゆっくり移る（弾く弦に合わせて飛ばさない）
  const press = now && hash(n * 5.3 + 2) < 0.22 ? span(p, 0.0, 0.8, 0.18) : 0,
    lx = -0.17 + 0.09 * Math.sin(0.21 * v) + 0.03 * Math.sin(0.53 * v + 1),
    lz = 0.0165 * (-2.5 + 2.2 * Math.sin(0.17 * v + 0.7)),
    leftOn = [lx, kotoString(3, lx)[1] + 0.045 - 0.012 * press, lz - 0.03];
  const left = blend(mine(leftOn), lap, resting);
  m.arms = { [-1]: { to: right }, 1: { to: left } };
  // 音: 弾いてからの秒と、弦の番号（低い弦から 0〜8）
  const sounded = (() => {
    if (now) return { since: hit < 0 ? null : hit, i: here };
    for (let j = 1; j < 4; j++) {
      const q = kotoNote(n - j);
      if (q) return { since: (j + p) * K.beat - (q.pair != null ? 0.26 * K.beat : 0), i: q.pair ?? q.i };
    }
    return null;
  })();
  m.hajiku = sounded && sounded.since != null && sounded.since < 1.6 ? sounded.since : null;
  m.gen = m.hajiku != null ? Math.round(((12 - sounded.i) * 8) / 12) : null;
  m.koto = { tip: tipAt, i: here, on: now && hit < 0.03 && !resting ? 1 : 0 }; // 点検用: 爪の先の所（琴の座標）
  // 体: 弦へかがみ、奥の弦ほど身を乗り出す。区切りの終わりに、身を起こして庭を見る
  const far = clamp((here - 4) / 8);
  m.stoop = mix(0.3 + 0.12 * far + 0.02 * flick, 0.08, resting);
  m.nod = mix(0.78, 0.1, resting);
  m.look = mix(-0.45, 0.1 * Math.sin(v * 0.4), resting); // 右の手もとを見る
  m.roll = 0.02 * Math.sin((TAU * v) / (8 * K.beat)) * (1 - resting);
  m.free = 0;
  return m;
}

// ================================================================ 素読（縁で、父か祖父が、字突き棒で字を追い、子が体を揺らして読む）
// 組の原点は、縁の外の端のまん中（+z が庭）。子（1）は g.seat = [左, 前] に正座して庭を向き、見台（形の担当の makeKendai）は、その前。
// 師（0。父か祖父）は、子の左どなりの前に、見台を向いて座り、右の手の字突き棒の先で、開いた本の字を追う。
// 1 行は 1.75 秒（子の体の、ひと揺れ）。右の丁の右の行から左へ読み進み、左の丁の終わりで、子が丁をめくる。
// 4 巡りに 1 度、子がつかえる: 行の途中で止まり、師が行の頭を棒で 2 度たたいて、子は、その行を読み直す。
// 道具へ渡す値: jitsuki = { d: 棒の向き（握りから先へ。その人の局所）, on: 先が紙に当たっている割合 }。音: mekuru（丁をめくる）・tsutsuku（棒で本をたたく）
export const SODOKU = {
  kendai: 0.46, // 子の腰から、見台のまん中まで（前へ）
  shi: [0.68, 0.36], // 子の腰から、師の腰まで [左, 前]
  far: 0.12, // 背の丸い年寄り（祖父）は、これだけ離れて座る（前へ出た胸と顔に、棒と手が当たらない）
  line: 1.75, // 1 行を読む秒
  lines: 12, // 見開きの行の数
  turn: 3.5, // 丁をめくる秒
  halt: [0.6, 1.3], // つかえる所（行の中の進み）と、たたかれて読み直すまでの秒
  bo: 0.34, // 字突き棒の、握りから先まで
};
/**
 * 見台の本の、紙の上の点（見台のまん中から [左, 高さ, 前]。makeKendai の板の傾きと同じ）。
 * col は行（0 = 右の丁の右の端 〜 lines − 1 = 左の丁の左の端。右から左へ読む）、row は、行の中の進み（0 = 上 〜 1 = 下）。
 */
export function pageAt(col, row, lines = SODOKU.lines) {
  const half = lines / 2,
    right = col < half,
    j = right ? half - 1 - col : col - half, // 綴じ目から数えた行
    x = (right ? -1 : 1) * (0.02 + (0.15 * (j + 0.5)) / half),
    zp = 0.1 - 0.2 * row; // 板の上の前後（上が奥）
  return [x, 0.31 + 0.8 * 0.047 + 0.6 * zp, 0.8 * zp - 0.6 * 0.047];
}
/** 素読の組の、いま読んでいる所: { col, row, read（読んでいるか）, halt（つかえて止まっている割合）, taps: たたいてからの秒か null, turn（丁をめくる進み 0〜1）, T }。v は組の時計。 */
export function sodokuAt(v, id) {
  const S = SODOKU,
    reading = S.lines * S.line,
    T = reading + S.turn,
    extra = S.halt[0] * S.line + S.halt[1], // つかえた巡りの、余分の秒
    block = 4 * T + extra,
    w0 = mod(v, block),
    n = Math.floor(v / block);
  // 4 巡りのうち 3 つめ（番号 2）が、つかえる巡り
  let round = 0,
    w = w0;
  for (; round < 3; round++) {
    const len = T + (round === 2 ? extra : 0);
    if (w < len) break;
    w -= len;
  }
  const at = round === 2 ? 3 + Math.floor(6 * hash(id + n * 7.1)) : -1, // つかえる行
    from = at * S.line; // その行を読み始める時刻
  let col,
    row,
    halt = 0,
    taps = null,
    u = w; // つかえた分を抜いた、ふつうの巡りの時計
  if (at >= 0 && w >= from + S.halt[0] * S.line) {
    const s = w - from - S.halt[0] * S.line; // 止まってからの秒
    if (s < S.halt[1]) {
      // 止まって、師が行の頭を 2 度たたく
      halt = span(s, 0, S.halt[1], 0.2);
      taps = s >= 0.75 ? s - 0.75 : s >= 0.35 ? s - 0.35 : null;
      return { col: at, row: S.halt[0], read: false, halt, taps, turn: 0, round, T, back: smooth((s - 0.04) / 0.28) }; // back: 棒を、行の頭へ戻した割合（たたく前に、戻し終える）
    }
    u = w - extra; // 行の頭から読み直す
  }
  if (u < reading) {
    col = Math.min(S.lines - 1, Math.floor(u / S.line));
    row = u / S.line - col;
    return { col, row, read: true, halt: 0, taps: null, turn: 0, round, T, back: 0 };
  }
  return { col: S.lines - 1, row: 1, read: false, halt: 0, taps: null, turn: (u - reading) / S.turn, round, T, back: 0 };
}
function sodoku(path, t) {
  const g = path.game,
    k = kOf(path),
    aged = path.aged ? 1 : 0,
    S = SODOKU,
    [cx, cz] = g.seat,
    kd = [cx, cz + S.kendai], // 見台のまん中（組の局所）
    q = sodokuAt(t + 5.3 * hash(g.id), g.id),
    page = (col, row, up = 0) => {
      const p = pageAt(col, row);
      return [kd[0] + p[0], p[1] + up, kd[1] + p[2]];
    },
    turning = span(q.turn, 0.12, 0.8, 0.14); // 丁をめくっている割合
  if (path.gear === 'yomu') {
    // ---- 子: 正座して、1 行ごとに体を揺らして読む。両手は膝。左の丁の終わりで、左の手で丁をめくる
    const m = at(g, cx, cz, 0),
      mine = (p) => local(p, [cx, cz], 0);
    Object.assign(m, { stance: 'seiza', depth: 1 });
    const read = q.read ? 1 : 0,
      rock = q.read ? Math.sin(TAU * q.row - Math.PI / 2) : -1, // 行の頭で起き、行の中ほどで前へ
      across = (q.col + q.row) / S.lines; // 見開きの中の進み（右から左へ）
    m.stoop = 0.12 + 0.05 * (1 + rock) * (1 - q.halt) + 0.05 * turning;
    m.nod = mix(0.72 + 0.1 * rock, 0.25, q.halt);
    m.look = mix(-0.2 + 0.4 * across, 0.75, q.halt); // つかえると、左の師を見る
    m.roll = 0.012 * Math.sin(TAU * across * 2);
    // 丁をめくる: 左の手を、左の丁の下の端へやって、右へ返す
    const flip = smooth((q.turn - 0.12) / 0.5),
      corner = page(S.lines - 1, 0.92, 0.07),
      over = page(Math.round(S.lines / 2) - 1, 0.92, 0.07),
      hold = blend(corner, over, flip);
    hold[1] += 0.06 * Math.sin(Math.PI * flip);
    m.arms = { [-1]: { to: lap(-1, k) }, 1: { to: blend(lap(1, k), mine(hold), turning) } };
    m.mekuru = q.turn > 0 ? since(q.turn * S.turn, 0.45 * S.turn, 0.8) : null;
    m.free = 0;
    void read;
    return m;
  }
  // ---- 師: 子の左どなりの前に、見台を向いて正座。右の手の字突き棒で、字を追う
  const [tx, tz] = [cx + S.shi[0] + (aged ? S.far : 0), cz + S.shi[1]],
    a = -Math.PI / 2,
    m = at(g, tx, tz, a),
    mine = (p) => local(p, [tx, tz], a);
  Object.assign(m, { stance: 'seiza', depth: 1 });
  // 棒の先: 読んでいる字の、すぐ左（字を隠さない）。つかえた行は、行の頭をたたく。丁をめくる間は、上げて待つ
  // 行の終わりの 15 % で、棒を上げて、次の行の頭へ移す（終わりの行は、そのまま丁をめくるのを待つ）
  const tap = q.taps != null ? beat(q.taps, 0.07, 0.09) : 0,
    next = q.read && q.col < S.lines - 1 ? smooth((q.row - 0.85) / 0.15) : 0,
    lifted = (q.halt ? 0.03 * (1 - tap) * q.back : 0) + 0.025 * Math.sin(Math.PI * next),
    on = q.read ? (next > 0.02 ? 0 : 1) : q.halt ? tap : 0,
    rowNow = mix(mix(q.read ? Math.min(1, q.row / 0.85) : q.row, 0.04, q.back), 0, next),
    wait = page(0, 0.05, 0.07), // 次の見開きの、はじめの行の上
    here = blend(page(q.col, rowNow, 0.004 + lifted), page(Math.min(S.lines - 1, q.col + 1), rowNow, 0.004 + lifted), next),
    tip = blend(blend(here, wait, smooth(q.turn / 0.25)), page(0, 0, 0.004), smooth((q.turn - 0.85) / 0.15));
  tip[0] += 0.011;
  // 棒の向き（握りから先へ。その人の局所: 左前の下）。手前の行ほど、棒を立てる（握る手が、腹に寄りすぎない）
  const closeBy = aged ? 0 : smooth((0.75 - mine(tip)[2]) / 0.22),
    d = unit(blend([0.3, -0.42, 0.85], [0.2, -0.75, 0.6], closeBy)),
    hand = add(mine(tip), scale(d, -S.bo));
  m.arms = { [-1]: { to: hand }, 1: { to: lap(1, k) } };
  m.jitsuki = { d, on, tip };
  m.tsutsuku = q.taps != null ? since(q.taps, 0.07, 0.3) : null;
  // 体: 見台へ少しかがみ、行の終わりに、小さくうなずく。つかえると、首を小さく振って、行の頭を指す
  const endNod = q.read ? beat(q.row, 0.96, 0.08) : 0;
  m.stoop = 0.16 + (aged ? 0.14 * smooth((mine(tip)[2] - 0.68) / 0.22) : 0.04); // 年寄りは、遠い行へは、身を乗り出す
  m.nod = 0.62 + 0.18 * endNod - 0.1 * turning;
  m.look = 0.28 + 0.14 * Math.sin(8 * q.halt) * q.halt; // 左前の本を見る
  if (turning) lookAt(m, [tx, tz], a, [cx, cz], 0.5 * turning, 0); // めくる間は、子を見る
  m.free = 0;
  return m;
}

// ================================================================ 正座した人の、腕の届き（座って物へ手を伸ばす場面の部品）
/**
 * 手のひらの形の、下の端（指の先）: 基準の姿での、手のまん中からの差（m）。年寄りは、背の丸みの分だけ、形が傾いている。
 * 腕の値の tip に渡すと、手のまん中でなく、この点が行き先に届く（gait.js の reachOut）。
 */
export const fingerOf = (k, aged) => (aged ? [0, -0.0674 * k, -0.0283 * k] : [0, -0.0717 * k, -0.0135 * k]);
const chains = new Map(),
  solved = {};
/** その手の形の、腕の鎖（肩・肘・手のまん中。基準の姿）。体の横幅は、ならして 1 とする。 */
function chainFor(gear, k, aged, side) {
  const key = `${gear}:${k}:${aged}:${side}`;
  let arm = chains.get(key);
  if (!arm) {
    const { S, E, H } = chainOf({ h: k, hands: ACTS[gear].spec.hands, elderly: !!aged }, side, 1);
    chains.set(key, (arm = { side, S, E, H, L1: Math.hypot(E[0] - S[0], E[1] - S[1], E[2] - S[2]), L2: Math.hypot(H[0] - E[0], H[1] - E[1], H[2] - E[2]) }));
  }
  return arm;
}
/** 腰の軸（胴を傾ける軸）の [高さ, 前後]（身長比）と、座ったときの胴の傾き。正座（gait.js の座り方を測った値）と、立った姿。 */
export const SEIZA = [0.3007, -0.0164, 0.02],
  STANDING = [0.84, 0, 0];
/**
 * 正座した人（stance 'seiza'・depth 1。pose に STANDING を渡すと、立った人）が、手を p（その人の局所 [左, 高さ, 前]）へ伸ばしたときの、
 * 腕の伸び（肩から手のまん中まで ÷ 腕の長さ。1 で伸び切る）。lean は、胴の前への傾き（stoop + 0.065 × nod）。tip（fingerOf）を渡すと、指の先を p へ届かせる。
 * gait.js の座り方（腰の軸は、高さ 0.3007k・前へ −0.0164k。立った形の腰の高さ 0.84k を、そこへ下ろして 0.02 傾けてある）と、腕の計算（people_arms.js）を、そのまま通す。
 */
export function seizaReach(gear, k, aged, side, p, lean, tip = null, pose = SEIZA) {
  const arm = chainFor(gear, k, aged, side),
    a = lean + pose[2],
    c = Math.cos(a),
    s = Math.sin(a),
    dy = p[1] - pose[0] * k,
    dz = p[2] - pose[1] * k,
    goal = [p[0], 0.84 * k + dy * c + dz * s, dz * c - dy * s];
  let q = goal;
  if (tip)
    for (let n = 0; n < 4; n++) {
      const { fo } = solveArm(arm, q, solved);
      q = [0, 1, 2].map((e) => goal[e] - (fo[3 * e] * tip[0] + fo[3 * e + 1] * tip[1] + fo[3 * e + 2] * tip[2]));
    }
  return Math.hypot(q[0] - arm.S[0], q[1] - arm.S[1], q[2] - arm.S[2]) / (arm.L1 + arm.L2);
}
/** 正座した人が、手（tip を渡せば、指の先）を p へ伸ばすのに要る、胴の傾き（lo〜hi）。腕は、長さの ratio 倍まで伸ばす。 */
export function leanToReach(gear, k, aged, side, p, tip = null, ratio = 0.93, lo = 0.1, hi = 0.8, pose = SEIZA) {
  const short = (a) => seizaReach(gear, k, aged, side, p, a, tip, pose) - ratio;
  if (short(lo) <= 0) return lo;
  if (short(hi) > 0) return hi;
  let from = lo,
    to = hi;
  for (let n = 0; n < 12; n++) {
    const mid = (from + to) / 2;
    if (short(mid) > 0) from = mid;
    else to = mid;
  }
  return to;
}

// ================================================================ 碁（縁の上で、2 人が向き合う）
// 組の原点は、縁の外の端のまん中（+z が庭）。碁盤（形の担当の makeGoban）は g.ban = [左, 前] に、盤の +z を縁に沿う向き（組の +x）へ向けて置く。
// 黒（0）は、盤の −z の側（組の −x の側）に、盤を向いて正座し、白（1）は、向かい。碁笥は、めいめいの右ひざのわき（腕をまっすぐ下ろして届く所）。
// 1 手は 7.5 秒: 盤をながめる → 右の手を碁笥へ → 指の先で石をつまむ → 盤より高く上げて、打つ所の上へ運ぶ → 打つ（pachi）→ 手を膝へ戻す。
// 手のひらの形の下の端（指の先。fingerOf）を、碁笥の石・打つ所へ届かせ、石は、指の先のすぐ下に付ける。胴は、腕が届く分だけ傾ける（leanToReach）。
// 28 手を打ち終えると、顔を見合わせ、2 人で石を碁笥へ片付けて、また始める。
// 道具へ渡す値: go = { n: 盤の上の石の数, stone: 指の石のまん中（その人の局所）か null, on: 石を置いた瞬間（点検用）, at: 打つ所 }。音: pachi（石を置いてからの秒）
export const GO = {
  seat: 0.52, // 盤のまん中から、打つ人の腰まで
  near: 0.02, // 年寄りは、腕が短い分だけ、盤に寄って座る
  move: 7.5, // 1 手の秒
  tidy: 14, // 打ち終えてから、片付けて、次を始めるまでの秒
  top: 0.2495, // 盤の上の石の、まん中の高さ
  grid: [0.0215, 0.023], // 盤の目の間（盤の左右・前後）
  bowl: [0.27, 0.37, 0.102], // 碁笥: 盤のまん中から、打つ人の右へ・手前へ（右ひざのわき）・中の石の面の高さ
  pinch: 0.0045, // 指の先から、はさんだ石のまん中まで
  rest: 0.12, // 盤をながめる間の、胴の傾き
  // 打つ所: 黒から見た盤の目 [右, 向こう]（まん中が 0。黒から、代わる代わる）。小目・掛かり・コスミ・締まり・辺の大場と、中央への一間飛び。
  // 石を取る手は無い。めいめいの左の向こうの隅（右の手が届きにくい）へは、打たない並びにしてある。
  moves: [
    [7, 6], [-6, 7], [6, -7], [-7, -6], // 黒 右上の小目・白 左上の小目・黒 右下の小目・白 左下の小目
    [-5, -6], [-7, -4], [-1, -7], [5, 7], // 黒 一間高掛かり・白 受ける・黒 下の辺へ開く・白 右上へ掛かり
    [6, 5], [2, 7], [7, -5], [-7, 5], // 黒 コスミ・白 二間に開く・黒 右下の締まり・白 左上の締まり
    [7, 0], [-7, 0], [-5, -4], [-4, 5], // 黒 右の辺・白 左の辺・黒 一間飛び・白 左上を広げる
    [4, 4], [3, 6], [7, 3], [0, 5], // 黒 中央へ飛ぶ・白 受ける・黒 右の辺を固める・白 上の辺から中央へ
    [2, -5], [-3, -2], [-2, -5], [-5, -1], // 黒 下の辺を広げる・白 中央へ・黒 つなぐ・白 左から中央へ
    [3, 0], [-2, 1], [1, -2], [-1, 3], // 中央の一間飛びを、代わる代わる
  ],
};
/** i 手めの石のまん中（盤の座標 [左, 高さ, 前]。盤の −z の側が黒）。黒から見た右は、盤の −x。 */
export const goStone = (i) => [-GO.moves[i][0] * GO.grid[0], GO.top, GO.moves[i][1] * GO.grid[1]];
/** 碁笥の、中の石の面のまん中（盤の座標）。me = 0 黒・1 白。 */
export const goBowl = (me) => (me ? [GO.bowl[0], GO.bowl[2], GO.bowl[1]] : [-GO.bowl[0], GO.bowl[2], -GO.bowl[1]]);
/** 碁の組の段取り: { i: いまの手（打ち終えたあとは −1）, u: その手に入ってからの秒, n: 盤の上の石の数, tidy: 片付けの進み（秒。打つ間は −1）, T }。 */
export function goAt(v) {
  const G = GO,
    N = G.moves.length,
    play = N * G.move,
    T = play + G.tidy,
    w = mod(v, T);
  if (w < play) {
    const i = Math.floor(w / G.move),
      u = w - i * G.move;
    return { i, u, n: i + (u >= 6.25 ? 1 : 0), tidy: -1, T };
  }
  // 片付け: 2.5 秒見合わせてから、8 秒で石を碁笥へ戻す
  const s = w - play;
  return { i: -1, u: 0, n: Math.round(N * (1 - clamp((s - 2.5) / 8))), tidy: s, T };
}
function go(path, t) {
  const g = path.game,
    k = kOf(path),
    aged = path.aged ? 1 : 0,
    G = GO,
    me = g.order, // 0 = 黒・1 = 白
    [bx, bz] = g.ban,
    seat = G.seat - (aged ? G.near : 0),
    a = me ? -Math.PI / 2 : Math.PI / 2,
    m = at(g, bx + (me ? seat : -seat), bz, a),
    q = goAt(t + 11 * hash(g.id));
  Object.assign(m, { stance: 'seiza', depth: 1 });
  // 盤の座標（黒が −z の側）→ その人の局所。白は、盤を反対から見る
  const mine = ([px, py, pz]) => (me ? [-px, py, seat - pz] : [px, py, seat + pz]),
    lapR = lap(-1, k),
    finger = fingerOf(k, aged),
    bowl = mine(goBowl(me)), // 碁笥の石の面のまん中
    leanTo = (p) => leanToReach(path.gear, k, aged, -1, p, finger, 0.94, G.rest, 0.8); // 指の先を p へ届かせるのに要る、胴の傾き
  let to = lapR, // 右の手の行き先（膝の上では手のまん中・伸ばした先では指の先）
    out = 0, // 手を伸ばしている割合（0 = 膝の上）
    lean = G.rest,
    stone = null,
    on = 0;
  m.pachi = null;
  m.look = 0;
  m.nod = 0.6;
  const mover = q.i >= 0 && q.i % 2 === me,
    u = q.u;
  if (mover) {
    const s = mine(goStone(q.i)), // 打つ所（石のまん中）
      toBowl = smooth((u - 3.5) / 0.9),
      dip = span(u, 4.4, 4.95, 0.16), // 指の先を、碁笥の石へ下ろしている割合
      carry = smooth((u - 5.0) / 1.0),
      lift = smooth(carry / 0.3), // つまんだ石を、盤の縁へ掛かる前に、盤より高く上げる（盤に入るのは、道のりの 3 割より先）
      down = smooth((u - 6.0) / 0.25),
      back = smooth((u - 6.45) / 0.9),
      high = G.top + 0.055 + G.pinch, // 運ぶ高さ（指の先）
      over = [bowl[0], bowl[1] + 0.07, bowl[2]];
    let tip = blend(over, [bowl[0], bowl[1] + 0.008, bowl[2]], dip);
    tip = blend(tip, [s[0], tip[1], s[2]], carry);
    tip[1] = mix(tip[1], high + 0.015 * Math.sin(Math.PI * carry), lift);
    tip = blend(tip, [s[0], s[1] + G.pinch, s[2]], down);
    out = toBowl * (1 - back);
    to = blend(lapR, tip, out);
    if (u >= 4.72 && u < 6.25) stone = [tip[0], tip[1] - G.pinch, tip[2]];
    on = u >= 6.2 && u < 6.3 ? 1 : 0;
    m.pachi = since(u, 6.25, 1.0);
    // 碁笥へも、遠い所へも、腕が届く分だけ、身を乗り出す
    const reachBowl = toBowl * (1 - carry),
      reachBoard = carry * (1 - back);
    lean += (leanTo([bowl[0], bowl[1] + 0.008, bowl[2]]) - G.rest) * reachBowl + (leanTo([s[0], s[1] + G.pinch, s[2]]) - G.rest) * reachBoard;
    m.look = -0.4 * reachBowl + 0.8 * Math.atan2(s[0], s[2]) * reachBoard; // 右の碁笥を見て、打つ所を見る
    // 考える間: 盤をながめて、小さく首を動かす
    const think = span(u, 0.3, 3.3, 0.5);
    m.look += 0.18 * think * Math.sin(u * 1.3 + q.i);
    m.roll = 0.02 * think * Math.sin(u * 0.9);
  } else if (q.i >= 0) {
    // 相手の番: 盤をながめる。石が置かれると、少し身を乗り出して、その石を見る
    const s = mine(goStone(q.i)),
      placed = span(u, 6.25, 7.4, 0.3);
    lean += 0.06 * placed;
    m.look = mix(0.1 * Math.sin(u * 0.7 + q.i), 0.8 * Math.atan2(s[0], s[2]), smooth((u - 5.2) / 1.0));
  } else {
    // 打ち終えて: 顔を見合わせ、右の手で石を集めて、碁笥へ戻す（3 度）
    const s = q.tidy,
      face = span(s, 0.3, 2.4, 0.5),
      sweep = s > 2.5 && s < 10.5 ? mod(s - 2.5, 8 / 3) / (8 / 3) : -1,
      toB = sweep >= 0 ? smooth((sweep - 0.3) / 0.4) : 0,
      mid = mine([me ? 0.07 : -0.07, G.top + 0.02, me ? 0.06 : -0.06]), // 盤の上の、石を集める所
      hover = [bowl[0], bowl[1] + 0.03, bowl[2]],
      tip = blend(mid, hover, toB);
    tip[1] += 0.06 * Math.sin(Math.PI * toB); // 盤の縁を越える
    out = sweep >= 0 ? smooth(sweep / 0.25) * (1 - smooth((sweep - 0.75) / 0.25)) : 0;
    to = blend(lapR, tip, out);
    lean += (mix(leanTo(mid), leanTo(hover), toB) - G.rest) * out;
    m.nod = mix(0.6, 0.05, face);
    // 終わりに、背を起こして、ひと息
    lean = mix(lean, 0.03, span(s, 10.8, G.tidy - 0.3, 0.6));
  }
  // 顔は、身を乗り出した分だけ起こして、盤を見続ける
  m.nod = Math.max(0.08, m.nod - 0.7 * Math.max(0, lean - G.rest));
  m.stoop = lean - 0.065 * m.nod;
  m.arms = { [-1]: { to, tip: scale(finger, out) }, 1: { to: lap(1, k) } };
  m.go = { n: q.n, stone, on, black: me === 0, at: mover ? mine(goStone(q.i)) : null };
  m.free = 0;
  return m;
}

// ================================================================ 手習い（座敷の文机で、子が草紙に字を書く）
// 組の原点は、縁の外の端のまん中（+z が庭）。文机（形の担当の makeFuzukue。天板 0.9 × 0.36・高さ 0.28）は g.desk = [左, 前] に、子は、その手前に、庭を向いて正座する。
// 草紙（開いた綴じ本。まん中が綴じ目）は机のまん中、硯箱（形の担当の makeSuzuri）は右、手本は左。草紙は、重ね書きした前の字が薄く残っている。
// 字は、右の丁（右の手に近い側）に書き、書き終えると、左の丁の端を持って、右へ返す。
// ひと巡り 56 秒: 墨を取って、する → 墨を置いて、筆を取り、墨を含ませる → 右の行に「いろは」→ 墨 → 左の行に「にほへ」→ 身を起こして、手本と見比べる → 筆を置いて、丁をめくる。
// 道具へ渡す値: tenarai = { ink: 書いた線の長さ（m。草紙の線が、そこまで出る）, on: 穂先が紙に付いている割合,
//   fude: { d: 筆の向き（握りから穂先へ）, held: 筆を持っているか, grab: 握った筆が手に納まっている割合 }, sumi: 墨を持っているか, stand: 墨を立てている割合, page: 丁をめくる進み 0〜1 }。
// 音: suru（墨を 1 往復するごと）・mekuru（丁をめくる）
export const TENARAI = {
  T: 56, // ひと巡りの秒
  seat: 0.4, // 机のまん中から、子の腰まで（膝は、机の下に入る。これより寄ると、かがんだ腹が、机の縁に当たる）
  top: 0.28, // 天板の高さ
  paper: [0, -0.07], // 草紙の綴じ目のまん中（机のまん中から [左, 前]。子の手が届くように、机の手前の端に寄せる）
  size: [0.34, 0.22], // 開いた草紙の左右・前後（1 丁は、左右 0.17）
  thick: 0.005, // 草紙の厚み（穂先は、この上）
  suzuri: [-0.31, -0.05], // 硯箱のまん中（子の右。手が届くように、手前へ寄せる）
  riku: [0.019, 0.045, -0.05], // 硯の陸（墨をする所。硯箱のまん中から [左, 高さ, 前]。子の手が届く、手前寄り）
  umi: [0.018, 0.047, 0.044], // 硯の海（墨のたまり）
  tehon: [0.33, 0.01], // 手本のまん中（子の左）
  char: 0.056, // 字の大きさ
  cols: [-0.123, -0.047], // 行（右から。綴じ目から左へ。右の丁の中）
  rows: [0.068, 0, -0.068], // 字（上から。草紙のまん中から前へ）
  sumi: 0.075, // 墨の長さ
  rest: [0.019, 0.054, -0.055], // 置いた墨のまん中（硯箱のまん中から。陸の手前に、横に寝かせる）
  brush: [-0.2, 0.007, 0.02], // 置いた筆（机のまん中から [左, 天板からの高さ, 前]。草紙と硯箱の間に、穂先を向こうへ向けて寝かせる）
  grip: 0.05, // 筆は、軸の上の端に近い所を握る（握りが、形の原点より、これだけ上）
  take: [9.4, 10.0, 53.2, 53.9], // 筆へ手を伸ばし始める・握る・置きに行く・放す
  grind: [1.5, 7.9, 0.9], // 墨をする: 始め・終わり・1 往復の秒（その前後に、墨を取る・置く）
  write: [[12.4, 30.0], [32.2, 50.2]], // 右の行・左の行を書く間
  dip: [[10.7, 12.3], [30.2, 32.0]], // 墨を含ませる間
  view: [50.4, 53.2], // 見比べる間
  turn: [53.2, 55.6], // 丁をめくる間
};
// 字の線（1 辺 1 の升の中の [右, 上]。い・ろ・は・に・ほ・へ。筆の順）
const KANA = [
  [[[-0.3, 0.3], [-0.32, -0.08], [-0.22, -0.28], [-0.13, -0.12]], [[0.2, 0.26], [0.31, 0.02], [0.29, -0.14]]],
  [[[-0.24, 0.36], [0.2, 0.36], [-0.2, 0.02], [0.14, 0.1], [0.3, -0.1], [0.16, -0.32], [-0.12, -0.3]]],
  [[[-0.32, 0.36], [-0.34, -0.05], [-0.3, -0.32]], [[-0.06, 0.16], [0.36, 0.16]], [[0.16, 0.38], [0.16, -0.14], [0.02, -0.3], [-0.1, -0.2], [0.02, -0.1], [0.32, -0.3]]],
  [[[-0.32, 0.36], [-0.34, -0.05], [-0.3, -0.32]], [[0, 0.2], [0.3, 0.2]], [[0, -0.18], [0.14, -0.27], [0.32, -0.22]]],
  [[[-0.32, 0.36], [-0.34, -0.05], [-0.3, -0.32]], [[0, 0.3], [0.34, 0.3]], [[0, 0.08], [0.34, 0.08]], [[0.17, 0.3], [0.17, -0.14], [0.03, -0.3], [-0.09, -0.2], [0.03, -0.1], [0.33, -0.3]]],
  [[[-0.38, -0.06], [-0.14, 0.2], [0.38, -0.22]]],
];
/** 草紙の線: [{ at: 字の番号, pts: 草紙のまん中からの [左, 前] の並び, len: 長さ, from: その線までに書いた長さ }]。右の行の上から、左の行の下へ。 */
export const TENARAI_LINES = (() => {
  const T = TENARAI,
    out = [];
  let from = 0;
  KANA.forEach((strokes, at) => {
    const cx = T.cols[Math.floor(at / 3)],
      cz = T.rows[at % 3];
    for (const s of strokes) {
      const pts = s.map(([u, v]) => [cx - u * T.char, cz + v * T.char]);
      let len = 0;
      for (let n = 1; n < pts.length; n++) len += Math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1]);
      out.push({ at, pts, len, from });
      from += len;
    }
  });
  return out;
})();
/** 線 line の、割合 w（0〜1）の所（草紙のまん中からの [左, 前]）。 */
export function tenaraiPoint(line, w) {
  let left = clamp(w) * line.len;
  for (let n = 1; n < line.pts.length; n++) {
    const a = line.pts[n - 1],
      b = line.pts[n],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= d || n === line.pts.length - 1) return [mix(a[0], b[0], d ? Math.min(1, left / d) : 0), mix(a[1], b[1], d ? Math.min(1, left / d) : 0)];
    left -= d;
  }
  return line.pts[0];
}
/**
 * 手習いの段取り。u は、ひと巡りの中の秒。返すのは { grind: 墨をする割合, rub: 墨の前後（−1〜1）, held: 筆を持つ割合, dip: 墨を含ませる割合,
 *   line: いま書く線の番号（書いていない間は −1）, w: その線の進み, on: 穂先が紙に付く割合, ink: 書いた長さ, view: 見比べる割合, page: 丁をめくる進み }。
 */
export function tenaraiAt(u) {
  const T = TENARAI,
    L = TENARAI_LINES,
    [g0, g1, per] = T.grind,
    q = {
      reach: smooth((u - 0.2) / 0.6) * (1 - smooth((u - g1 - 0.7) / 0.7)), // 右の手を、置いた墨へ伸ばしている割合
      stand: smooth((u - 0.9) / 0.6) * (1 - smooth((u - g1) / 0.5)), // 墨を立てて、陸の上に構えている割合
      grind: span(u, g0, g1, 0.4), // 墨をすっている割合
      rub: Math.sin((TAU * (u - g0)) / per),
      sumi: u >= 0.8 && u < g1 + 0.7 ? 1 : 0, // 墨を持っているか
      to: smooth((u - T.take[0]) / 0.6) * (1 - smooth((u - T.take[3] - 0.05) / 0.6)), // 右の手を、筆へ伸ばしている割合
      up: smooth((u - T.take[1]) / 0.6) * (1 - smooth((u - T.take[2]) / 0.6)), // 筆を立てて構えている割合
      held: u >= T.take[1] && u < T.take[3] ? 1 : 0, // 筆を持っているか
      grab: smooth((u - T.take[1]) / 0.15) * (1 - smooth((u - T.take[3] + 0.15) / 0.15)), // 握った筆が、手に納まっている割合
      dip: 0,
      line: -1,
      p: 0,
      w: 0,
      on: 0,
      ink: 0,
      view: span(u, T.view[0], T.view[1], 0.6),
      page: smooth((u - T.turn[0] - 0.5) / 1.5),
    };
  for (const [a, b] of T.dip) q.dip = Math.max(q.dip, span(u, a, b, 0.7));
  // 右の行は、い・ろ・は（6 本）、左の行は、に・ほ・へ（8 本）。1 本ごとに、筆を上げて運び（3 割）、置いて引く（6 割）
  const rows = [L.filter((s) => s.at < 3), L.filter((s) => s.at >= 3)];
  T.write.forEach(([a, b], r) => {
    const each = (b - a) / rows[r].length,
      n = Math.floor((u - a) / each);
    if (u < a) return;
    if (u >= b) {
      q.ink = rows[r].at(-1).from + rows[r].at(-1).len;
      return;
    }
    const s = rows[r][n],
      p = (u - a) / each - n;
    q.line = L.indexOf(s);
    q.p = p;
    q.w = smooth((p - 0.3) / 0.6);
    q.on = span(p, 0.3, 0.92, 0.06);
    q.ink = s.from + s.len * q.w;
  });
  if (q.page > 0.5) q.ink = 0; // めくった丁は、白い
  return q;
}
/** 手習いの筆の向き（握りから穂先へ。子の局所）。ほぼ、まっすぐ立てる（寝かせると、軸の上の端が、うつむいた顔に当たる）。 */
const TENARAI_DIR = unit([0.06, -0.995, 0.06]);
function tenarai(path, t) {
  const g = path.game,
    k = kOf(path),
    T = TENARAI,
    u = mod(t + 13 * hash(g.id), T.T),
    q = tenaraiAt(u),
    [dx, dz] = g.desk,
    seat = [dx, dz - T.seat],
    m = at(g, seat[0], seat[1], 0),
    mine = ([x, y, z]) => [x - seat[0], y, z - seat[1]], // 組の局所 → 子の局所（庭を向く）
    paper = ([x, z], lift = 0) => mine([dx + T.paper[0] + x, T.top + T.thick + lift, dz + T.paper[1] + z]),
    stone = (p, lift = 0) => mine([dx + T.suzuri[0] + p[0], T.top + p[1] + lift, dz + T.suzuri[1] + p[2]]);
  Object.assign(m, { stance: 'seiza', depth: 1 });
  // ---- 右の手 ----
  // 墨: 硯箱の手前に寝かせてある墨を取り、立てて持って、陸の上を前後に引く。すり終えると、もとの所へ置く
  const rubAt = stone([T.riku[0], T.riku[1], T.riku[2] + 0.03 * q.rub * q.grind], 0.058),
    restAt = stone(T.rest, 0.03),
    // 筆の穂先の所: 海で墨を含ませ、陸で穂先を整えて、紙へ
    L = TENARAI_LINES,
    now = q.line >= 0 ? L[q.line] : null,
    last = u >= T.write[1][1] ? L.at(-1) : u >= T.write[0][1] ? L.filter((s) => s.at < 3).at(-1) : null,
    next = L[Math.min(L.length - 1, Math.max(0, q.line))],
    // 1 本ごとに、前の線の終わりから、筆を上げて、次の線の始めへ運ぶ（線の 3 割の間）
    come = now ? smooth(q.p / 0.28) : 0,
    prev = now && q.line > 0 ? L[q.line - 1].pts.at(-1) : null,
    onPaper = now
      ? paper(prev && q.p < 0.3 ? blend(prev, now.pts[0], come) : tenaraiPoint(now, q.w), mix(0.03, 0.022, come) * (1 - q.on) + (prev ? 0.02 * Math.sin(Math.PI * come) : 0))
      : paper(last ? last.pts.at(-1) : next.pts[0], 0.03),
    dipU = T.dip.map(([a]) => u - a).find((s) => s >= 0 && s < 1.9) ?? -1,
    inPool = blend(stone(T.umi, 0.004 - 0.008 * span(dipU, 0.5, 1.0, 0.2)), stone([T.riku[0], T.riku[1], T.riku[2] - 0.02], 0.004), smooth((dipU - 1.05) / 0.4)),
    tip = blend(onPaper, inPool, q.dip),
    // 筆: 寝かせてある筆を握り、立てながら持ち上げる。置くときは、寝かせて戻す。握りは、穂先から軸の長さだけ戻った所
    reachF = ZASHIKI.fude + T.grip,
    dir = unit(blend([0, 0.02, 1], TENARAI_DIR, q.up)),
    laid = mine([dx + T.brush[0], T.top + T.brush[1] + 0.028, dz + T.brush[2] - T.grip]),
    brush = blend(laid, add(tip, scale(dir, -reachF)), q.up);
  let right = blend(lap(-1, k), brush, q.to);
  right = blend(blend(right, restAt, q.reach), rubAt, q.stand);
  // ---- 左の手: 草紙の手前の左の隅を押さえる。丁をめくるときは、左の端をつまんで、右へ返す ----
  // 左の丁の左の端（綴じ目から 0.17）は、綴じ目を軸に、弧を描いて右へ返る。手は、真上を過ぎた所で離す
  const hold = paper([0.15, -0.08], 0.03),
    flip = smooth((u - T.turn[0]) / 0.5) * (1 - smooth((u - T.turn[0] - 1.05) / 0.7)),
    turn = Math.PI * Math.min(q.page, 0.36), // 60 度あまり起こした所で放すと、丁は、ひとりでに右へ倒れる
    edge = paper([0.165 * Math.cos(turn), 0.02], 0.03 + 0.165 * Math.sin(turn)),
    press = smooth((u - 1.0) / 1.2) * (1 - smooth((u - T.T + 0.8) / 0.7)),
    left = blend(blend(lap(1, k), hold, press), edge, flip);
  // ---- 体 ----
  // 胴は、手の届く分だけ傾ける。手の動きに 1 こまずつ付いて行くと、胴が小刻みに揺れるので、段ごとの行き先（硯・海・いま書く線のいちばん遠い所）で決めて、なだらかに移す
  const need = (p, side = -1) => leanToReach(path.gear, k, 0, side, p, null, 0.94, 0.12, 0.76),
    grip = (pt) => add(paper(pt), scale(TENARAI_DIR, -reachF)),
    far = (line) => need(grip(line.pts.reduce((a, b) => (b[1] > a[1] ? b : a)))),
    busy = Math.max(q.reach, q.to * (1 - q.view));
  // 行の変わり目は、墨を含ませている間に、次の行の始めへ構える（線ごとの傾きは、線の半ばまでに、なだらかに移す）
  const row2 = L.findIndex((s) => s.at >= 3);
  let lean = now
    ? mix(q.line === 0 || q.line === row2 ? far(now) : far(L[q.line - 1]), far(now), smooth(q.p / 0.5))
    : u < T.write[0][1]
      ? far(L[0])
      : u < T.write[1][0]
        ? mix(far(L[row2 - 1]), far(L[row2]), smooth((u - T.write[0][1]) / 1.6))
        : far(L.at(-1));
  lean = mix(lean, need(add(stone(T.umi), scale(TENARAI_DIR, -reachF))), q.dip);
  lean = mix(mix(mix(0.1, need(laid), q.to), lean, q.up * (1 - q.view)), need(stone(T.riku, 0.058)), q.reach);
  lean = Math.max(lean, need(paper([0.07, 0.02], 0.18), 1) * span(u, T.turn[0] - 0.4, T.turn[0] + 1.9, 0.9)); // 丁を起こす左の手が届くだけ
  m.stoop = lean - 0.06 * q.view;
  m.nod = mix(0.3, 0.62, busy) - 0.3 * q.view;
  // 墨をする間は右の硯、書く間は紙、見比べる間は、左の手本と紙を代わる代わる
  m.look = -0.42 * q.reach - 0.3 * q.dip * (1 - q.reach) + 0.34 * q.view * (0.5 + 0.5 * Math.sin((u - T.view[0]) * 2.6));
  m.arms = { [-1]: { to: right }, 1: { to: left } };
  m.tenarai = { ink: q.ink, fude: { d: dir, held: q.held, grab: q.grab }, on: q.dip > 0.01 || q.up < 0.99 ? 0 : q.on, sumi: q.sumi, stand: q.stand, grind: q.grind, page: q.page, tip };
  const round = (u - T.grind[0]) / T.grind[2];
  m.suru = q.grind > 0.95 ? since(mod(round, 1) * T.grind[2], 0, 0.6) : null;
  m.mekuru = since(u, T.turn[0] + 0.9, 0.8);
  m.free = 0;
  return m;
}

// ================================================================ 盆栽の手入れ（庭で、松の鉢に鋏を入れる）
// 組の原点は、庭の空いた所。+z の側に、鉢棚（形の担当の makeHachidana）と、台に載せた松の鉢（makeHachi の matsu）を並べ、人は、松の手前に立って、向こう（+z）を向く。
// ひと巡り 26 秒: 左の手を鉢の縁に掛け、松の葉のかたまり 4 つに、順に鋏を入れる（1 つに 4.5 秒。2 度切る）→ 身を起こし、鋏を下ろして、枝ぶりをながめる。足は動かさない。
// 道具へ渡す値: bonsai = { d: 鋏の向き（握りから刃先へ）, tip: 刃先の所（その人の局所）, cut: 切った瞬間（点検用）, at: 切る所 }。音: chokin（鋏を入れてからの秒）
export const BONSAI = {
  T: 26, // ひと巡りの秒
  matsu: [0.55, 0.55], // 松の鉢のまん中（組の局所 [左, 前]）
  dai: 0.62, // 鉢を載せる台の高さ（葉のかたまりが、胸から肩の高さに来る）
  dana: [-0.75, 0.62], // 鉢棚のまん中（左右 1.47・前後 0.39・高さ 0.54）
  stand: 0.46, // 鉢のまん中から、立つ所まで（鋏を持つ手が、胸に当たらず、左の手が、鉢の縁に届く所）
  far: 0.08, // 年寄りは、丸い背で、胸と顎が前へ出ている分だけ、離れて立つ
  rim: [0.1, 0.18, -0.13], // 左の手を掛ける、鉢の手前の縁（鉢の底のまん中から [左, 高さ, 前]）
  // 松の葉のかたまりのまん中（鉢の底のまん中から [左, 高さ, 前]。形の担当の makeHachi の matsu と同じ）。葉は、左右 0.1・前後 0.08 の楕円
  pads: [[-0.157, 0.3, 0.041], [0.139, 0.356, -0.027], [-0.106, 0.453, -0.006], [0.028, 0.517, 0.035]],
  each: 4.5, // 1 つのかたまりに掛ける秒
  snips: [1.7, 2.6], // かたまりごとの、鋏を入れる時刻
  tip: 0.139, // 鋏の、握りから刃先まで（形の担当の makeHasami）
};
/** i 番めの葉のかたまりの、手前の縁の、n 度めに切る所（組の局所 [左, 高さ, 前]）。 */
export const bonsaiCut = (i, n) => {
  const B = BONSAI,
    [x, y, z] = B.pads[i];
  return [B.matsu[0] + x + (n ? 0.035 : -0.03), B.dai + y + 0.012, B.matsu[1] + z - 0.074];
};
function bonsai(path, t) {
  const g = path.game,
    k = kOf(path),
    aged = path.aged ? 1 : 0,
    B = BONSAI,
    u = mod(t + 9 * hash(g.id), B.T),
    pos = [B.matsu[0], B.matsu[1] - B.stand - (aged ? B.far : 0)],
    m = at(g, pos[0], pos[1], 0),
    mine = (p) => [p[0] - pos[0], p[1], p[2] - pos[1]],
    work = B.pads.length * B.each,
    dir = unit([0.08, -0.16, 0.98]), // 鋏は、刃先を向こうへ、少し下げて
    restR = bowed([-0.2 * k, 0.84 * k, 0.2 * k], k, aged), // 鋏を下ろした右の手
    restL = [0.2 * k, 0.9 * k, 0.0], // 腰に当てた左の手
    // 手の行き先: かたまりごとに、前の所から移って（1.2 秒）、2 度切る
    gripOf = (i, n) => add(mine(bonsaiCut(i, n)), scale(dir, -B.tip)),
    onRim = mine([B.matsu[0] + B.rim[0], B.dai + B.rim[1], B.matsu[1] + B.rim[2]]),
    holdOf = () => onRim,
    lean1 = (p, side) => leanToReach(path.gear, k, aged, side, p, null, 0.92, 0.03, 0.5, STANDING),
    need = (i, n) => Math.max(lean1(gripOf(i, n), -1), lean1(holdOf(i), 1)); // 鋏の手も、添える手も届くだけ
  let right = restR,
    left = restL,
    lean = 0.03,
    cut = 0,
    at2 = null;
  m.chokin = null;
  if (u < work) {
    const i = Math.floor(u / B.each),
      s = u - i * B.each,
      come = smooth(s / 1.2),
      second = smooth((s - B.snips[0] - 0.35) / 0.4),
      here = blend(gripOf(i, 0), gripOf(i, 1), second),
      from = i ? gripOf(i - 1, 1) : restR,
      fromL = i ? holdOf(i - 1) : restL;
    right = blend(from, here, come);
    left = blend(fromL, holdOf(i), come);
    lean = mix(i ? need(i - 1, 1) : 0.03, mix(need(i, 0), need(i, 1), second), come);
    for (const [n, at] of B.snips.entries()) {
      // 切る瞬間、握った手が、わずかに締まる
      right = add(right, scale(dir, 0.006 * beat(s, at, 0.12)));
      if (s >= at && s < at + 0.5) m.chokin = s - at;
      if (Math.abs(s - at) < 0.06) (cut = 1), (at2 = mine(bonsaiCut(i, n)));
    }
    m.nod = 0.3 + 0.2 * come;
    m.look = -0.6 * (B.pads[i][0] / 0.4) * come;
  } else {
    // 身を起こして、ながめる: 鋏を下ろし、左の手を腰に当て、首をかしげる
    const s = u - work,
      rest = smooth(s / 1.4),
      gaze = span(s, 1.0, B.T - work - 0.8, 0.8);
    right = blend(gripOf(B.pads.length - 1, 1), restR, rest);
    left = blend(holdOf(B.pads.length - 1), restL, rest);
    lean = mix(need(B.pads.length - 1, 1), 0.03, rest);
    m.nod = mix(0.5, 0.22, rest);
    m.look = 0.2 * gaze * Math.sin(s * 0.8);
    m.roll = 0.03 * gaze * Math.sin(s * 0.55);
  }
  m.stoop = lean - 0.065 * m.nod;
  m.arms = { [-1]: { to: right }, 1: { to: left } };
  m.bonsai = { d: dir, tip: add(right, scale(dir, B.tip)), cut, at: at2 };
  m.free = 0;
  return m;
}

// ================================================================ 一服（縁で、煙管を吸い、茶を飲む）
// 組の原点は、縁の外の端のまん中（+z が庭）。人は g.seat = [左, 前, 向き] に正座し、煙草盆（形の担当の makeTabakobon）は g.bon = [左, 前, 向き]（右の前）、
// 土瓶と湯呑みを載せた、足付きの盆は g.zen = [左, 前, 向き]（右ひざのわき）。右の手は握り（煙管と湯呑みを持つ）、左の手は手のひら。
// ひと巡り 46 秒: 盆の手前の縁に載せた煙管を取り、煙草を詰めて、火入れの炭で吸い付ける → 3 服（吸い口をくわえ、手を下ろして、煙を吐く）→ 灰吹の縁に雁首を 2 度打ち付けて、灰を落とす
// → 煙管を盆に置き、湯呑みを取って、2 口すする → 手を膝に戻して、庭を見る。
// 道具へ渡す値: ippuku = { kiseru: { held: 持っているか, d: 向き（握りから雁首へ）, roll: 軸まわりの回し, lit: 火が付いている割合, puff: 吐く煙の濃さ }, cup: { held, tilt: 傾き }, mouth: 口の所 }
// 音: kan（雁首を灰吹に打つ）・susuru（茶をすする）
export const IPPUKU = {
  T: 46, // ひと巡りの秒
  fire: [0.054, 0.142, 0], // 火入れの炭の上（煙草盆のまん中から [左, 高さ, 前]）
  hai: [-0.057, 0.188, -0.03], // 灰吹の、手前の縁
  rest: [-0.012, 0.112, -0.078], // 置いた煙管の握り（盆の手前の縁に載せる。雁首は、盆の左）
  mouthpiece: 0.127, // 煙管の、握りから吸い口の端まで
  neck: 0.132, // 握りから、雁首の付け根（灰吹に打ち付ける所）まで
  bowl: [0.024, 0.15], // 握りから、火皿の口まで（上へ・先へ）
  cup: [0.034, 0.072], // 湯呑みの口の半径と、高さ
  zen: 0.12, // 足付きの盆の、面の高さ（床に置いた湯呑みには、正座した手が、深くかがまないと届かない）
  on: [0.065, 0.04], // 盆の上の、湯呑みの所（盆のまん中から [左, 前]）
  puffs: [8.8, 14.2, 19.6], // 吸い口をくわえる時刻（1 服 5.4 秒）
  taps: [26.5, 27.1], // 雁首を打ち付ける時刻
  sips: [32.4, 37.4], // 茶をすする時刻
};
/** 顔の口もと（その人の局所 [左, 高さ, 前]）。正座か、立った姿（pose）で、胴の傾き stoop・うなずき nod・横を向く look のとき。形（figure.js の顔）と、姿の計算（gait.js）と同じ式。 */
export function mouthAt(k, aged, { stoop = 0, nod = 0, look = 0 } = {}, pose = SEIZA) {
  // 首の付け根（年寄りは、丸い背の分だけ、前へ出て下がる）と、そこから口もとまで
  const [f, dn] = aged ? bowAt(1.345) : [0, 0],
    nape = [(1.345 - dn) * k, f * k],
    p = 0.29 * nod,
    x = 0.092 * k * Math.sin(look),
    front = 0.092 * k * Math.cos(look),
    y = nape[0] + 0.05 * k * Math.cos(p) - front * Math.sin(p),
    z = nape[1] + 0.05 * k * Math.sin(p) + front * Math.cos(p),
    a = stoop + 0.065 * nod + pose[2],
    dy = y - 0.84 * k;
  return [x, pose[0] * k + dy * Math.cos(a) - z * Math.sin(a), pose[1] * k + dy * Math.sin(a) + z * Math.cos(a)];
}
/** 並べた時刻の姿（[時刻, 姿]）の間を、なだらかに移す。姿は、数か、数の並びの表。同じ姿が続く間は、止まる。 */
function keyed(keys, u) {
  let n = 0;
  while (n < keys.length - 2 && u >= keys[n + 1][0]) n++;
  const [t0, a] = keys[n],
    [t1, b] = keys[n + 1],
    w = smooth((u - t0) / (t1 - t0)),
    out = {};
  for (const key of Object.keys(a)) out[key] = Array.isArray(a[key]) ? blend(a[key], b[key], w) : mix(a[key], b[key], w);
  return out;
}
function ippuku(path, t) {
  const g = path.game,
    k = kOf(path),
    aged = path.aged ? 1 : 0,
    I = IPPUKU,
    u = mod(t + 23 * hash(g.id), I.T),
    [sx, sz, sa] = g.seat,
    m = at(g, sx, sz, sa),
    mine = (p) => local(p, [sx, sz], sa), // 組の局所 → その人の局所
    onBon = (p) => mine(teamOf(p, [g.bon[0], g.bon[1]], g.bon[2])), // 煙草盆の上の点
    lapR = lap(-1, k),
    lapL = lap(1, k),
    need = (p) => leanToReach(path.gear, k, aged, -1, p, null, 0.92, 0.05, 0.6);
  Object.assign(m, { stance: 'seiza', depth: 1 });
  // ---- 決めた姿 ----
  // 置いた煙管: 握りは盆の上、雁首は盆の左（その人から見た向き）
  const restD = unit(scale(add(onBon([1, 0, 0]), scale(onBon([0, 0, 0]), -1)), 1)),
    restGrip = onBon(I.rest),
    // 詰める: 腹の前で、雁首を左へ向ける
    fillGrip = [-0.1 * k, 0.43 * k, 0.26 * k],
    fillD = unit([0.78, 0.06, 0.62]),
    // 吸い付ける: 火皿を下へ返して、炭の上へ
    fire = onBon(I.fire),
    lightD = unit([fire[0] + 0.2 * k, -0.32, fire[2] - 0.12 * k]),
    lightGrip = add(add(fire, [0, 0.032, 0]), scale(lightD, -I.bowl[1])),
    // くわえる: 吸い口の端を、口もとへ（少し右の前へ向ける）
    smoke = { stoop: 0.05, nod: 0.08, look: -0.1 },
    mouth = mouthAt(k, aged, smoke),
    mouthD = unit([-0.32, -0.3, 0.9]),
    mouthGrip = add(mouth, scale(mouthD, I.mouthpiece - 0.004)),
    // 吐く間は、手を胸の前へ下ろす
    lowGrip = bowed([-0.17 * k, 0.5 * k, 0.3 * k], k, aged),
    lowD = unit([0.22, 0.3, 0.93]),
    // 灰を落とす: 火皿を下へ返して、雁首の付け根を、灰吹の縁へ
    hai = onBon(I.hai),
    tapD = unit([hai[0] + 0.22 * k, -0.1, hai[2] - 0.1 * k]),
    tapGrip = add(add(hai, [0, 0.008, 0]), scale(tapD, -I.neck)),
    // 湯呑み: 足付きの盆の上。握る手は、湯呑みの右の脇
    cupAt = mine(teamOf([I.on[0], I.zen, I.on[1]], [g.zen[0], g.zen[1]], g.zen[2])),
    cupGrip = add(cupAt, [-0.045, I.cup[1] / 2, 0]),
    sip = { stoop: 0.04, nod: -0.06, look: 0 },
    lips = mouthAt(k, aged, sip),
    sipGrip = (tilt) => {
      // 口の縁の手前の点が、口もとに来る
      const a = [0, Math.cos(tilt), -Math.sin(tilt)],
        n = [0, -Math.sin(tilt), -Math.cos(tilt)],
        base = add(add(lips, scale(a, -I.cup[1])), scale(n, -I.cup[0] - 0.008)); // 口の縁は、唇の 8 mm 手前
      return add(add(base, scale(a, I.cup[1] / 2)), [-0.045, 0, 0]);
    },
    holdGrip = bowed([-0.05 * k, 0.5 * k, 0.27 * k], k, aged);
  // ---- 時刻の並び（右の手の握り・煙管の向きと回し・湯呑みの傾き・胴と首）----
  const S = (h, d, roll, tilt, stoop, nod, look) => ({ h, d, roll, tilt, stoop, nod, look }),
    A = S(lapR, restD, 0, 0, 0.06, 0.25, 0),
    R = S(add(restGrip, [0, 0.03, 0]), restD, 0, 0, need(add(restGrip, [0, 0.03, 0])), 0.5, -0.35),
    F = S(fillGrip, fillD, 0, 0, 0.1, 0.62, 0.1),
    L = S(lightGrip, lightD, Math.PI, 0, need(lightGrip), 0.55, -0.4),
    M = S(mouthGrip, mouthD, 0, 0, smoke.stoop, smoke.nod, smoke.look),
    P = S(lowGrip, lowD, 0, 0, 0.03, -0.08, 0.06),
    T1 = S(tapGrip, tapD, Math.PI, 0, need(tapGrip), 0.5, -0.4),
    C = S(cupGrip, restD, 0, 0, need(cupGrip), 0.55, 0),
    S1 = S(sipGrip(0.35), restD, 0, 0.35, sip.stoop, sip.nod, sip.look),
    S2 = S(sipGrip(0.75), restD, 0, 0.75, sip.stoop, sip.nod, sip.look),
    H = S(holdGrip, restD, 0, 0, 0.05, 0.3, 0),
    C2 = S(add(cupGrip, [0, 0.2, 0.04]), restD, 0, 0, 0.5 * need(cupGrip), 0.45, 0), // 盆の真上（ひざの脇を、まっすぐ上げ下ろしする）
    keys = [[0, A], [1.2, R], [2.4, F], [4.6, F], [6.0, L], [7.6, L]];
  for (const t0 of I.puffs) keys.push([t0, M], [t0 + 1.6, M], [t0 + 2.6, P], [t0 + 4.2, P]);
  // 湯呑みは、茶托から、いちど胸の前へ持ち上げてから、口へ運ぶ（まっすぐ運ぶと、胸を通る）
  keys.push([26.2, T1], [27.6, T1], [29.0, R], [30.2, C], [30.8, C2], [31.4, H], [32.0, S1], [33.0, S2], [33.6, S1], [34.6, H], [36.2, H], [37.0, S1], [38.0, S2], [38.6, S1], [39.2, H], [39.8, C2], [40.4, C], [41.4, A], [I.T, A]);
  const q = keyed(keys, u),
    kiseru = u >= 1.2 && u < 29.0,
    cup = u >= 30.2 && u < 40.4;
  let right = q.h;
  // 灰吹に打ち付ける: 2 度、3 cm 上げて、打ち下ろす
  let kan = null;
  for (const at of I.taps) {
    right = add(right, [0, 0.03 * beat(u, at - 0.16, 0.14), 0]);
    if (u >= at && u < at + 0.5) kan = u - at;
  }
  // 左の手: 詰める間は、指の先で、火皿に煙草を押し込む（2 度）。茶を持つ間は、湯呑みの底に添える
  const bowlAt = add(add(fillGrip, scale(fillD, I.bowl[1])), [0, I.bowl[0], 0]),
    press = span(u, 2.4, 4.6, 0.6),
    push = 0.012 * (beat(u, 3.1, 0.2) + beat(u, 3.9, 0.2)),
    under = span(u, 34.4, 36.4, 0.5),
    finger = fingerOf(k, aged);
  let left = blend(lapL, add(bowlAt, [0, 0.03 - push, 0]), press);
  left = blend(left, add(holdGrip, [0.05, -I.cup[1] / 2 - 0.004, 0]), under);
  // 煙: 吸い付けてから、灰を落とすまで、火皿から細く上がる。吐く煙は、手を下ろした間
  const lit = smooth((u - 7.0) / 0.6) * (1 - smooth((u - 26.0) / 0.4));
  let puff = 0;
  for (const t0 of I.puffs) puff = Math.max(puff, span(u, t0 + 2.3, t0 + 4.3, 0.5));
  m.stoop = q.stoop - 0.065 * q.nod;
  m.nod = q.nod;
  m.look = q.look;
  m.arms = { [-1]: { to: right }, 1: { to: left, tip: scale(finger, Math.max(press, under)) } };
  // 点検用: 火皿が炭の上にある間・雁首が灰吹に当たる瞬間・吸い口をくわえている間・湯呑みの縁が口もとにある間
  const check =
    u > 6.2 && u < 7.4 ? ['light', fire] : I.taps.some((at) => Math.abs(u - at) < 0.04) ? ['tap', hai] : I.puffs.some((t0) => u > t0 + 0.2 && u < t0 + 1.4) ? ['mouth', mouth] : (u > 32.9 && u < 33.1) || (u > 37.9 && u < 38.1) ? ['sip', lips] : null;
  m.ippuku = { kiseru: { held: kiseru ? 1 : 0, d: unit(q.d), roll: q.roll, lit, puff }, cup: { held: cup ? 1 : 0, tilt: q.tilt, to: right, rest: cupAt }, mouth: mouthAt(k, aged, { stoop: m.stoop, nod: m.nod, look: m.look }), check };
  m.kan = kan;
  m.susuru = I.sips.map((at) => since(u, at, 1.0)).find((v) => v != null) ?? null;
  m.free = 0;
  return m;
}

// ================================================================ 夜の読書（行灯をともした座敷で、見台の本を読む）
// 組の原点は、縁の外の端のまん中（+z が庭）。人は g.seat = [左, 前]（座敷の畳の上）に、庭を向いて正座し、見台（形の担当の makeKendai）は、その前、行灯は g.andon = [左, 前]。
// 声は出さない。行を上から下へ、右の丁から左の丁へ、目で追い、見開きを読み終えると、左の手で丁をめくる（ひと巡り 31 秒）。ときどき、顔を上げて、ひと息つく。
// 道具へ渡す値: dokusho = { turn: 丁をめくる進み }。音: mekuru（丁をめくる）
export const DOKUSHO = { T: 31, kendai: 0.46, line: 2.3, lines: 12, turn: 3.4 };
function dokusho(path, t) {
  const g = path.game,
    k = kOf(path),
    aged = path.aged ? 1 : 0,
    D = DOKUSHO,
    [x, z] = g.seat,
    m = at(g, x, z, 0),
    u = mod(t + 7 * hash(g.id), D.T),
    reading = D.lines * D.line,
    col = Math.min(D.lines - 1, Math.floor(u / D.line)),
    row = u < reading ? u / D.line - col : 1,
    turning = u < reading ? 0 : span(u, reading, D.T, 0.5),
    flip = smooth((u - reading - 0.5) / 1.6),
    page = (c, r, lift = 0) => {
      const p = pageAt(c, r, D.lines);
      return [p[0], p[1] + lift, D.kendai + p[2]]; // その人の局所（見台は、ひざの前）
    };
  Object.assign(m, { stance: 'seiza', depth: 1 });
  // 丁をめくる: 左の手を、左の丁の下の端へやって、右へ返す
  const corner = page(D.lines - 1, 0.92, 0.07),
    over = page(D.lines / 2 - 1, 0.92, 0.07),
    hold = blend(corner, over, flip);
  hold[1] += 0.06 * Math.sin(Math.PI * flip);
  // 6 行ごとに、顔を上げて、ひと息つく
  const pause = span(mod(u, 6 * D.line), 6 * D.line - 2.2, 6 * D.line - 0.2, 0.6) * (1 - turning);
  m.stoop = 0.14 - 0.07 * pause + 0.04 * turning;
  m.nod = mix(0.55 + 0.14 * row, 0.12, pause);
  m.look = mix(-0.2 + (0.4 * (col + row)) / D.lines, 0.3 * Math.sin(u * 0.5), pause);
  m.arms = { [-1]: { to: bowed(lap(-1, k), k, 0) }, 1: { to: blend(lap(1, k), hold, turning) } };
  m.mekuru = u >= reading ? since(u - reading, 0.45 * D.turn, 0.8) : null;
  m.dokusho = { turn: turning };
  m.free = 0;
  void aged;
  return m;
}

// ================================================================ 火鉢（冬の座敷で、2 人が火鉢に手をかざす）
// 組の原点は、縁の外の端のまん中（+z が庭）。長火鉢（形の担当の makeHibachi。左右 0.6・前後 0.42・高さ 0.32）は g.hibachi = [左, 前] に、縁に沿って置く。
// 0 番は、火鉢の −x の側に、1 番は +x の側に、火鉢を向いて正座する。両手を炭の上にかざし、ときどき手をもみ、相手を見て、うなずく。
// 道具へ渡す値: hibachi = { warm: 手をかざしている割合 }。音は無い。
export const HIBACHI = { T: 23, seat: 0.62, top: 0.32, over: 0.15 };
function hibachi(path, t) {
  const g = path.game,
    k = kOf(path),
    aged = path.aged ? 1 : 0,
    H = HIBACHI,
    me = g.order,
    [hx, hz] = g.hibachi,
    a = me ? -Math.PI / 2 : Math.PI / 2,
    m = at(g, hx + (me ? H.seat : -H.seat), hz, a),
    u = mod(t + 5.7 * me + 19 * hash(g.id), H.T);
  Object.assign(m, { stance: 'seiza', depth: 1 });
  // 炭の上（火鉢のまん中から、自分の側へ 0.1）に、両手をかざす。8 秒ごとに、胸の前で手をもむ
  const warm = 1 - span(u, 9.0, 12.6, 0.7),
    rub = Math.sin(TAU * 1.6 * u) * (1 - warm),
    over = (side) => [side * 0.085 * k, H.top + H.over, H.seat - 0.1],
    chest = (side) => bowed([side * (0.035 + 0.012 * rub * side) * k, 0.5 * k, (0.25 + 0.02 * rub) * k], k, aged),
    hands = (side) => blend(chest(side), over(side), warm),
    lean = leanToReach(path.gear, k, aged, -1, over(-1), null, 0.9, 0.08, 0.45);
  // 相手を見て、うなずく（15 秒ごと。2 人の時計は、ずれている）
  const talk = span(u, 14.5, 19.5, 0.8);
  m.stoop = mix(0.08, lean, warm) - 0.065 * 0.4;
  m.nod = mix(0.5, 0.12 + 0.1 * Math.sin(u * 2.1), talk);
  m.look = 0.1 * Math.sin(u * 0.6) * (1 - talk);
  m.arms = { [-1]: { to: hands(-1) }, 1: { to: hands(1) } };
  m.hibachi = { warm };
  m.free = 0;
  return m;
}

export const KINDS = { emaki, hari, ido, hatake, bunbu, shinshi, hariita, hoshi, guruma, koto, sodoku, go, tenarai, bonsai, ippuku, dokusho, hibachi };
