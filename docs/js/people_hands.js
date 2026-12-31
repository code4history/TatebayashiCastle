// 手の形の部品（people_acts.js と、分野ごとの手の表が使う）。three.js に頼らない。
/** 役柄の持ち物を外した、手ぶらの姿。 */
export const bare = { staff: false, cane: false, toolbox: false, pole: false, pack: 0, pack2: 0 };
// 握りこぶしの両手（左右対称。figure_town.js の workArm の腕になり、決めた所へ伸ばせる）
export const fists = ([x, y, z], [ex, ey, ez], part = 'body') =>
  Object.fromEntries([-1, 1].map((s) => [s, { hand: [s * x, y, z], elbow: [s * ex, ey, ez], part, shape: 'fist' }]));
export const palms = ([x, y, z], [ex, ey, ez]) => Object.fromEntries([-1, 1].map((s) => [s, { hand: [s * x, y, z], elbow: [s * ex, ey, ez], part: 'body', shape: 'palm' }]));
