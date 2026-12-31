// 御殿の「間」: 間取図の座標（間）と組の座標（m）の行き来・床と段の高さ・据え付けの高さ。three.js に頼らない。
//
// 間取図（rules/plans/goten_ninomaru.json）の座標は、x が図の右（東寄り）・y が図の上（北寄り）、単位は間。
// 組の座標は [左, 前] = [図の右, 図の下]（m）。原点は組ごとに決める図の点 O で、前（+z）は南の庭の側。高さは、御殿を据えた高さが 0。
export const KEN = 1.818,
  FL = 0.7, // 床（縁と板の間）
  TATAMI = 0.035,
  SHIKIDAI = 0.35, // 玄関の式台
  DOMA = 0.06, // 台所の土間（shapes/goten_room.py の DOMA と同じ）
  JODAN = 0.18; // 上段の高さ（shapes/goten_room.py の rise と同じ）

/** 間取図の点 → 組の座標 [左, 前]。 */
export const ma = ([ox, oy]) => (x, y) => [(x - ox) * KEN, (oy - y) * KEN];
/** 組の座標 → 間取図の点。 */
export const zu = ([ox, oy], x, z) => [x / KEN + ox, oy - z / KEN];

/** 床のある所 [x0, y0, x1, y1, 高さ]（間取図の座標。先に書いた物が勝つ）。どれにも入らない所は、地面。 */
const YUKA = [
  [31, 15, 34, 17, FL + JODAN + TATAMI], // 上段之間
  [31, 12, 34, 15, FL + TATAMI], // 壱ノ間
  [26.5, 10.5, 35.5, 12, FL + TATAMI], // 入側（南）
  [34, 12, 35.5, 17.5, FL + TATAMI], // 入側（東）
  [29.5, 17.5, 35.5, 18.5, FL + TATAMI], // 入側（北）
  [23.5, 10, 36, 10.5, FL], // 縁（南）
  [35.5, 10.5, 36, 18, FL], // 縁（東）
  [16, 21.5, 18, 24.75, SHIKIDAI], // 玄関の式台
  [18, 21.5, 19.5, 25.75, FL], // 板の間（玄関の上がり）
  [19.5, 19.5, 22, 25.75, FL + TATAMI], // 広間
  [18, 18.25, 24.75, 19.5, FL + TATAMI], // 入側（広間の南）
  [18, 19.5, 19.5, 21.5, FL + TATAMI],
  [16.75, 24.75, 17.5, 28.75, FL + TATAMI], // 広間休憩所（白洲に面した部屋）
  [35.25, 39.75, 37.25, 42.25, FL + TATAMI], // 家老部屋
  [34.5, 38.5, 37.25, 39.75, FL + TATAMI], // 家老部屋 二ノ間
  [37.25, 38, 38, 42.25, FL], // 家老部屋の縁
  [35.25, 38, 37.25, 38.5, FL],
  [28.5, 37.25, 32.5, 39.25, FL + TATAMI], // 用所
  [30.5, 36.75, 33, 37.25, FL], // 用所の縁
  [32.5, 37.25, 33, 38.75, FL],
  [30, 35.25, 30.5, 36.75, FL], // 用所の南の縁
  [29, 34.25, 30, 37.25, FL], // 廊下
  [28, 27.75, 29, 31.25, FL + TATAMI], // 勘定奉行役所
  [29, 28.75, 30.5, 30.5, FL + TATAMI], // その東の間
  [30.5, 28.75, 31, 30.5, FL], // 勘定奉行役所の縁
  [27, 24.25, 32, 25.25, FL + TATAMI], // 入側（時計之間の南）
  [27, 23.75, 31, 24.25, FL], // その縁
  [31, 18.5, 32, 23.75, FL], // 渡り廊下
  [30.88, 23.63, 31.12, 23.87, FL], // 縁と渡り廊下が、角で接する所
  [30.38, 36.63, 30.62, 36.87, FL], // 縁と縁が、角で接する所
  [16.5, 34.75, 23, 37.75, FL], // 台所の板敷（囲炉裏）
  [16.5, 33.25, 18, 34.75, FL],
  [22, 33.25, 23, 34.75, FL],
  [11.5, 33.25, 16.5, 37.75, DOMA], // 台所の土間
];
/** 地面の高さ（据え付けからの差 m）。町では、町の地面から読む（people_shiro_goten_props.js が、組を描く前に入れる）。 */
export const jimen = { at: null };
/** 組 O の、立つ所の高さ (左, 前) → m。more は、その組だけの台など [(px, py) → 高さか null]。 */
export const yukaOf = (O, more = null) => (x, z) => {
  const [px, py] = zu(O, x, z);
  const q = more?.(px, py, x, z);
  if (q != null) return q;
  for (const [x0, y0, x1, y1, h] of YUKA) if (px >= x0 && px <= x1 && py >= y0 && py <= y1) return h;
  return jimen.at ? jimen.at(x, z, O) : 0;
};
/**
 * 御殿を据えた高さ（標高 m）。形の側（model3d/parts/town_lots.py の _base と castle_goten.py）と同じ式: 平面を囲む箱の、正面の 3 点の平均から、
 * いちばん低い所までの差の半分を引く。sue = [東, 北, 部材の向き（度）, 幅, 奥行]。地面がまだ無い所があれば null。
 */
export function sueru([x, y, yaw, w, d], ground) {
  const a = (yaw * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), z = [];
  for (const v of [-d / 2, 0, d / 2])
    for (const u of [-w / 2, 0, w / 2]) {
      const h = ground(x + c * u - s * v, y + s * u + c * v);
      if (h == null) return null;
      z.push(h);
    }
  const front = (z[0] + z[1] + z[2]) / 3, low = front - Math.min(...z);
  return low < 1 ? front - low / 2 : front;
}
