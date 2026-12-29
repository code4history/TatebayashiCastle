// テクスチャに使う絵の読み込み。
// img.decode() は使わない: 読み込みの途中でタブを裏へ回したときなどに、ブラウザが断ることがあり（EncodingError）、
// 断られると、その回は最後まで絵の無い色だけの面になる（石垣が灰色の板に見える）。

/**
 * 絵のファイルの中身を、テクスチャに渡せる絵にする。
 * @param {ArrayBuffer} buf 絵のファイルの中身
 * @param {string} type 'image/png' など
 * @param {object} env 絵を扱う口（試験で差し替える）
 * @returns {Promise<{image: object, flipY: boolean}>} flipY は、テクスチャの側で上下を返すか（ImageBitmap は、作るときに返してある）
 */
export async function decodeImage(buf, type, env = globalThis) {
  const blob = new env.Blob([buf], { type });
  if (typeof env.createImageBitmap === 'function') {
    try {
      // 画面の描き直しと関係なく進む（裏のタブでも止まらない）。選べない環境は、下の方法へ
      const image = await env.createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      return { image, flipY: false };
    } catch (e) { /* 下の方法へ */ }
  }
  const url = env.URL.createObjectURL(blob);
  try {
    const image = new env.Image();
    await new Promise((ok, no) => {
      image.onload = () => ok();
      image.onerror = () => no(new Error('絵を開けない'));
      image.src = url;
    });
    return { image, flipY: true };
  } finally {
    env.URL.revokeObjectURL(url);
  }
}

/**
 * 失敗したら、間を置いてやり直す。
 * @param {() => Promise<any>} job
 * @param {number[]} waitsMs やり直す前に待つ時間（ms）。この数だけやり直す
 */
export async function withRetry(job, waitsMs = [1000, 4000], sleep = (ms) => new Promise((r) => setTimeout(r, ms))) {
  for (let i = 0; ; i++) {
    try {
      return await job();
    } catch (e) {
      if (i >= waitsMs.length) throw e;
      await sleep(waitsMs[i]);
    }
  }
}
