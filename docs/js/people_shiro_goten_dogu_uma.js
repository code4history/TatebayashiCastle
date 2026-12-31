// 引かれて歩く、鞍を外した馬（three.js）。形は people_bugei_props.js の馬屋の馬のまま、脚と体を、歩く馬（gait.js）と同じ式で動かす。
import { umaHoof } from './gait.js';
import { MAKE } from './people_bugei_props.js';
import { umaPoint } from './people_uma.js';

/** 原点は足もとの真ん中、前が +z。set(u) の u は people_shiro_goten_uma.js の値（motion.uma と同じ物に、go = 歩く割合 0〜1 を足した物）。 */
export function makeHikiuma(o = {}) {
  const v = MAKE.uma(o), g = v.group.children[0].geometry, at = g.attributes.position, rest = at.array.slice(), { parts } = g.userData, p = [0, 0, 0];
  return {
    group: v.group,
    set(u) {
      const pos = at.array;
      parts.forEach(({ name, side, rest: offset, start }, n) => {
        const end = parts[n + 1]?.start ?? rest.length;
        if (name === 'hoof') {
          const front = offset > 0, h = umaHoof(u, side, front), bias = side * (front ? 0.042 : -0.048), sage = u.y + u.pitch * offset * 0.46;
          for (let a = start; a < end; a += 3) {
            const q = Math.min(1, Math.max(0, (1.03 - rest[a + 1]) / 0.89));
            pos[a] = rest[a];
            pos[a + 1] = rest[a + 1] + q * h.up * u.go + sage * (1 - q);
            pos[a + 2] = rest[a + 2] + (q * (h.forward - bias) + q * (1 - q) * h.up * (front ? 1.9 : -1.65)) * u.go;
          }
          return;
        }
        for (let a = start; a < end; a += 3) {
          [p[0], p[1], p[2]] = [rest[a], rest[a + 1], rest[a + 2]];
          umaPoint(u, p, p);
          [pos[a], pos[a + 1], pos[a + 2]] = p;
        }
      });
      at.needsUpdate = true;
    },
  };
}
