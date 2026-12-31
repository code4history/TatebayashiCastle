// 数が多くて細かい物（木・石仏・墓石など）を、近くでは細かい形、離れたら粗い形で描く。three.js に頼らない（試験から読める）。
//
// タイルの GLB の作り（model3d/meshio.py）: 束の三角形の並びは「いつも描く分 → 所ごとに、細かい分・粗い分」。
// 数は束の extras.swap = [いつも描く三角形の数, [[所の番号, 細かい数, 粗い数], …]]、所は場面の extras.spots = [[東, 北, 替える距離 m], …]。
// 描く番号の並び（index）だけを組み直すので、描く回数も、頂点の置き場も増えない。

/** 束 1 つの控え。index は、GLB にある全部の番号の並び。 */
export class Swap {
  constructor(index, [base, rows]) {
    this.all = index.slice();
    this.base = base * 3;
    let at = this.base;
    this.rows = rows.map(([spot, a, b]) => {
      const row = { spot, at, a: a * 3, b: b * 3 };
      at += row.a + row.b;
      return row;
    });
    this.fineCount = this.rows.reduce((n, r) => n + r.a, this.base);
  }

  /** 描く並びを out（index と同じ長さ）に書いて、描く番号の数を返す。fine[所] は、近いか。 */
  write(fine, out) {
    let n = this.base;
    for (const { spot, at, a, b } of this.rows) {
      const from = fine[spot] ? at : at + a,
        len = fine[spot] ? a : b;
      out.set(this.all.subarray(from, from + len), n);
      n += len;
    }
    return n;
  }
}

/** 近いと決めた所は、少し離れるまで（m）替えない（境めで立ち止まっても、行き来しない）。 */
const HOLD = 4;
/**
 * 所ごとの、近い・遠いを決め直す。
 * @param {number[][]} spots [[東, 北, 替える距離], …]
 * @param {Uint8Array} fine 所ごとの、いまの近さ（書き換える）
 * @param {number[]} eye 目 [東, 北, 上]
 * @param {number} floor そのあたりの地面の高さ
 * @param {number} k 距離の倍率（画面が大きいとき・上から眺めるときは、遠くまで細かく描く）
 * @returns {Uint8Array|null} 変わった所（1）。どこも変わらなければ null
 */
export function judge(spots, fine, eye, floor, k = 1) {
  const up = Math.max(0, eye[2] - floor - 10);
  let changed = null;
  for (let i = 0; i < spots.length; i++) {
    const [x, y, d] = spots[i],
      r = d * k + (fine[i] ? HOLD : 0),
      near = (x - eye[0]) ** 2 + (y - eye[1]) ** 2 + up * up < r * r ? 1 : 0;
    if (near !== fine[i]) {
      fine[i] = near;
      (changed ||= new Uint8Array(spots.length))[i] = 1;
    }
  }
  return changed;
}
