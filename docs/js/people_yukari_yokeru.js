// 縄が、人の体（胴・袴）をよける。three.js に頼らない。
//
// 縄は、手から手へまっすぐ結ぶ・前の形と次の形を混ぜる、で形が決まるので、そのままでは、途中の体を通り抜ける。
// ここでは、人の体を、姿（people_yukari_kata.js の core）から決まる太さの付いた線の集まりで近似し、中に入った縄の点を、外へ押し出す。
//   胴   腰から首までの、縦に長い楕円の柱（腕を後ろへ回した人は、腕の分だけ太い）
//   袴   右の脚・左の脚・その間を通る線（股 → 膝 → 足首）と、膝の前と尻の後ろから、床までまっすぐ下がる布
// 時刻から決まる姿だけを使うので、どのこまから見ても、同じ形になる。
import { ANKLE, HIP, HIPS, NECK, SHANK, THIGH, add, bendAt, clamp, mix, rot, smooth, sub, turnOf, unit } from './people_yukari_hone.js';
import { Yaku } from './people_yukari_kata.js';

/** 袴の太さ（腰まわり・腿・裾の近く）と、縄との間（m。身長の係数 1 の人）。 */
const KOSHI = 0.165, MOMO = 0.135, SUSO = 0.165, AIDA = 0.016;
/** 胴の半径 [左右, 前後]。腕を後ろで縛られた人は、腕ごと。 */
const DO = [0.185, 0.145], SHIBARI = [0.29, 0.195];

/** 人 y の、時刻 t の体。shibari が真なら、腕を後ろへ回して縛られている。 */
export function karada(y, t, shibari = false) {
  const q = y.core(t), P = turnOf(q.yaw ?? 0, q.pelvis ?? 0, 0), legs = {};
  for (const [key, s] of [['R', -1], ['L', 1]]) {
    const f = q.foot?.[key] ?? { a: [s * 0.07, ANKLE, 0] }, yaw = f.yaw ?? s * 0.06, root = add(q.hip, rot(P, [s * HIPS, -0.02, 0])),
      k = bendAt(root, f.a, THIGH, SHANK, f.knee ?? [Math.sin(yaw) + s * 0.22, 0.05, Math.cos(yaw)]);
    legs[key] = [root, k.mid, k.end];
  }
  const lines = [[legs.R[0], legs.L[0], KOSHI, KOSHI]], ahead = unit([P[2], 0, P[8]]);
  for (const k of [0, 0.5, 1]) {
    const [r, n, a] = [0, 1, 2].map((i) => mix(legs.R[i], legs.L[i], k)),
      // 立っている度合い（people_yukari_yakusha.js の hem と同じ決まり）: 腿とすねが下を向いているほど、布はまっすぐ下がる
      dT = unit(sub(n, r)), dS = unit(sub(a, n)), stand = smooth((-dT[1] - 0.45) / 0.35) * smooth((-dS[1] - 0.3) / 0.35);
    lines.push([r, n, MOMO, MOMO + 0.012], [n, a, MOMO + 0.012, SUSO]);
    if (stand > 0.02) {
      const front = add([n[0], ANKLE, n[2]], ahead, -0.02), back = [r[0], ANKLE, r[2]];
      lines.push([n, mix(a, front, stand), MOMO, SUSO], [r, mix(a, back, stand), MOMO, SUSO]);
    }
  }
  return { where: { ...q.where, h: y.h }, hip: q.hip, B: q.chest.B, lines, R: shibari ? SHIBARI : DO };
}
/** 点 p（体の局所）が体の中なら、外の面までの [左, 上, 前]。外なら null。 */
function osu(b, p, gap) {
  let deep = 0, out = null;
  for (const [a, c, ra, rc] of b.lines) {
    const d = sub(c, a), l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9, u = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l2),
      v = [p[0] - a[0] - d[0] * u, p[1] - a[1] - d[1] * u, p[2] - a[2] - d[2] * u], far = Math.hypot(...v), r = ra + (rc - ra) * u + gap;
    if (r - far > deep) {
      deep = r - far;
      out = far > 1e-4 ? v.map((x) => (x / far) * deep) : [0, 0, deep];
    }
  }
  // 胴: 上体の向きへ戻してから、楕円の柱で見る（背の丸まりは見ない）
  const { B, hip } = b, w = sub(p, hip), x = B[0] * w[0] + B[3] * w[1] + B[6] * w[2], y = B[1] * w[0] + B[4] * w[1] + B[7] * w[2], z = B[2] * w[0] + B[5] * w[1] + B[8] * w[2];
  if (y > 0.02 && y < NECK - HIP - 0.04) {
    const [rx, rz] = b.R, k = Math.hypot(x / (rx + gap), z / (rz + gap));
    if (k < 1) {
      const s = k > 1e-3 ? 1 / k - 1 : 0, e = k > 1e-3 ? [x * s, 0, z * s] : [0, 0, rz + gap], l = Math.hypot(...e);
      if (l > deep) {
        deep = l;
        out = rot(B, e);
      }
    }
  }
  return out;
}
/**
 * 舞台の座標の点の並び pts を、体 bodies の外へ押し出す。rigid が真なら、束ねた縄のように、形を変えずに、いちばん深い分だけ全体をずらす。
 * except(i, 点の番号) が真の点（結び目・握った所）は、動かさない。
 */
export function yokeru(pts, bodies, { rigid = false, gap = AIDA, except = null, round = 3 } = {}) {
  if (!bodies.length) return pts;
  let now = pts;
  for (let n = 0; n < round; n++) {
    let moved = false, most = null, far = 0;
    const next = now.map((p, i) => {
      if (except?.(i)) return p;
      let o = p;
      for (const b of bodies) {
        const e = osu(b, Yaku.local(b.where, o), gap);
        if (!e) continue;
        const d = Yaku.dirStage(b.where, e).map((v) => v * (b.where.h ?? 1)), l = Math.hypot(...d);
        if (l > far) (far = l), (most = d);
        o = add(o, d);
        moved = true;
      }
      if (o[1] < 0.012) o = [o[0], 0.012, o[2]];
      return o;
    });
    if (!moved) break;
    if (rigid) {
      const s = [most[0], Math.max(0, most[1]) * 0.3, most[2]], l = Math.hypot(s[0], s[2]) || 1e-6, k = far / Math.max(l, 0.5 * far); // 横へよける
      now = now.map((p) => [p[0] + s[0] * k, p[1], p[2] + s[2] * k]);
    } else now = next;
  }
  if (rigid) return now;
  // 押し出した所の角を、前後の点でならす
  return now.map((p, i) => (i && i < now.length - 1 && !except?.(i) && Math.hypot(...sub(p, pts[i])) > 1e-4 ? mix(p, mix(now[i - 1], now[i + 1], 0.5), 0.35) : p));
}
