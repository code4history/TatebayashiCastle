// 町名・描画範囲に依存しない時刻から各人の現在地を求める。座標は東、北、角度は北から時計回り。
import { ACTS } from './people_roles.js';
import { gameAt } from './people_games.js';
import { reading } from './people_still.js';
import { lull, sprinkle, townIdle } from './people_town.js';

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);
const mod = (x, n) => ((x % n) + n) % n;
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function preparePath(p) {
  if (!p.points) return p;
  // 交差点で向きが瞬時に変わらないよう、小さな弧で角を落とす。
  const points = [p.points[0]];
  for (let i = 1; i < p.points.length - 1; i++) {
    const a = p.points[i - 1],
      b = p.points[i],
      c = p.points[i + 1];
    const ab = distance(a, b),
      bc = distance(b, c),
      r = Math.min(0.75, ab * 0.4, bc * 0.4);
    if (r < 0.01) {
      points.push(b);
      continue;
    }
    for (let j = 0; j <= 4; j++) {
      const t = j / 4;
      points.push(b.map((v, k) => v + r * (((a[k] - v) * (1 - t) ** 2) / ab + ((c[k] - v) * t * t) / bc)));
    }
  }
  points.push(p.points.at(-1));
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + distance(points[i - 1], points[i]));
  const length = lengths.at(-1);
  const initial = p.trot ? timeFraction(clamp(p.start / length), p.speed, p.trot) : 0;
  const room = typeof p.room === 'number' ? [-p.room, p.room] : p.room;
  return { ...p, points, lengths, length, initial, room };
}

function along(path, d) {
  const { points, lengths } = path;
  let i = 1;
  while (i < points.length - 1 && d > lengths[i]) i++;
  const t = clamp((d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1));
  return points[i - 1].map((v, k) => v + (points[i][k] - v) * t);
}

function chase({ play, order, size = 1, turn = 0 }, seconds) {
  // 同じ楕円で距離を詰めたり離したりする。追う子の足は先の子の足と同期させない。
  // size は輪の大きさ（道ばたでは小さくする）、turn は輪の長い方の向き（道に沿わせる）。
  seconds += Math.abs(play[0]) % 5;
  const phase = seconds * 0.84 - order * 1.17 + 0.32 * Math.sin(seconds * 1.15 + order * 2);
  const rate = 0.84 + 0.32 * 1.15 * Math.cos(seconds * 1.15 + order * 2);
  const c = Math.cos(turn),
    s = Math.sin(turn);
  const spin = (x, y) => [size * (x * c - y * s), size * (x * s + y * c)];
  const [x, y] = spin(2.72 * Math.cos(phase), 1.86 * Math.sin(phase)),
    [dx, dy] = spin(-2.72 * Math.sin(phase), 1.86 * Math.cos(phase));
  // 楕円弧長の近似。走る速さが変わっても歩幅を維持する。
  return {
    x: play[0] + x,
    y: play[1] + y,
    yaw: Math.atan2(dx, dy),
    travel: size * (phase * 2.31 - 0.214 * Math.sin(2 * phase)),
    speed: rate * Math.hypot(dx, dy),
    play: true,
  };
}

// 子をとろ子とろ。鬼（order 0）が、親（1）の後ろにつながった子（2〜）のいちばん後ろを捕まえようとして左右へ回り込み、
// 親は両手を広げて鬼の前へ回る。子の列は、前の子に少し遅れて付いて行くので、尾のように振れる。
// 向きは北から時計回り。turn は、親から見た鬼のいる向きのまん中。動きは演出（豊雅『風流十二月 四月』の並びを見て決めた）。
function kotoro({ kotoro: [cx, cy], turn = 0, order }, seconds) {
  const t = seconds + (Math.abs(cx) % 7);
  const sway = (u) => 0.95 * Math.sin(0.8 * u) + 0.45 * Math.sin(1.9 * u + 1);
  const rate = (u) => 0.76 * Math.cos(0.8 * u) + 0.855 * Math.cos(1.9 * u + 1);
  const at = (a, r) => [cx + r * Math.sin(a), cy + r * Math.cos(a)];
  if (order === 0) {
    // 鬼: 親の前 1.9 m ほどを、左右へ回り込む
    const a = turn + sway(t),
      r = 1.9 + 0.25 * Math.sin(1.3 * t);
    const [x, y] = at(a, r),
      v = Math.abs(rate(t)) * r;
    return {
      x,
      y,
      yaw: a + Math.PI + 0.5 * Math.sign(rate(t)) * Math.min(1, v),
      travel: 1.5 * t,
      speed: v,
      stride: clamp(0.35 + v / 1.4),
      kotoro: true,
    };
  }
  // 親と子: 前の子より 0.28 秒ずつ遅れて、同じ向きへ回る
  let x = cx,
    y = cy,
    a = turn + sway(t - 0.3);
  for (let j = 2; j <= order; j++) {
    a = turn + sway(t - 0.3 - 0.28 * (j - 1));
    x -= 0.44 * Math.sin(a);
    y -= 0.44 * Math.cos(a);
  }
  const v = Math.abs(rate(t - 0.3 - 0.28 * (order - 1))) * (0.3 + 0.44 * (order - 1));
  return { x, y, yaw: a, travel: 0.9 * t, speed: v, stride: clamp(0.3 + v / 1.2), kotoro: true };
}

// 道端で会い、交互に話し、会釈をして戻る。両側とも同じ時刻に到着する。
function meet(path, seconds) {
  const leg = 14,
    chat = 11,
    turn = 1.5;
  const time = mod(seconds + leg - 2.25 - path.delay * 0.68, 2 * leg + chat + turn * 2);
  const returnAt = leg + chat + turn;
  const elapsed = time - leg;
  const out = clamp(time / leg),
    back = clamp((time - returnAt) / leg);
  // 半秒ずつ加減速する。止まっている間は足を固定する。
  function progress(u) {
    const t = u * leg;
    return (t < 0.5 ? t * t : t > leg - 0.5 ? leg - 0.5 - (leg - t) ** 2 : t - 0.25) / (leg - 0.5);
  }
  const d = path.length * (progress(out) - progress(back));
  const a = path.points[0],
    b = path.points.at(-1);
  const [x, y] = along(path, d);
  const yaw =
    Math.atan2(b[0] - a[0], b[1] - a[1]) +
    Math.PI * (smooth(clamp((elapsed - chat) / turn)) + smooth(clamp((time - returnAt - leg) / turn)));
  const moving = time < leg ? time : time - returnAt;
  const stride = clamp(2 * Math.min(moving, leg - moving));
  const pulse = (at, width) => Math.max(0, 1 - ((elapsed - at) / width) ** 2) ** 2;
  const early = path.chat === 0;
  const gesture = early ? pulse(2.2, 1.15) + 0.72 * pulse(7.2, 1) : pulse(4.9, 1.42) + 0.46 * pulse(8.5, 0.6);
  const nod = early ? pulse(4.6, 0.32) + 0.5 * pulse(5.1, 0.23) : pulse(2.45, 0.34) + pulse(7.7, 0.29);
  const bow = pulse(0.43 + path.chat * 0.21, 0.47) + pulse(10.14 + path.chat * 0.16, 0.58);
  const span = distance(a, b) || 1;
  return {
    x,
    y,
    yaw,
    stride,
    tx: (b[0] - a[0]) / span,
    ty: (b[1] - a[1]) / span,
    travel: path.length * (progress(out) + progress(back)),
    speed: (stride * path.length) / (leg - 0.5),
    chat: clamp(3 * Math.min(elapsed + 0.38, chat - elapsed)),
    gesture,
    nod,
    bow,
  };
}

// その場にいる人（番人・茶屋の客・店先・井戸端）のしぐさ。場所は動かず、首・手・上体だけを時刻から決める。
// 周期と順番は演出。人ごとに始まりをずらす（phase）。mate は、話す相手の方へ首を回す角度。
function idle(path, seconds) {
  const [x, y, yaw] = path.home;
  const t = seconds + path.phase,
    mate = path.look ?? 0;
  const wave = (period, shift = 0) => Math.sin((Math.PI * 2 * (t + shift)) / period);
  // 周期 period の中の時刻 at に、幅 width の山を 1 つ。
  const beat = (period, at, width) => Math.max(0, 1 - ((mod(t, period) - at) / width) ** 2) ** 2;
  // 周期 period の中の from〜to の間だけ 1（前後 ramp 秒でならす）。
  const span = (period, from, to, ramp = 0.6) => {
    const u = mod(t, period);
    return smooth(clamp((u - from) / ramp)) * smooth(clamp((to - u) / ramp));
  };
  const act = ACTS[path.idle] || {};
  const m = {
    x,
    y,
    yaw,
    travel: 0,
    speed: 0,
    stride: 0,
    chat: 1,
    look: 0,
    nod: 0,
    bow: 0,
    gesture: 0,
    stance: act.stance,
    seat: path.seat ?? act.seat,
    reach: act.reach,
  };
  // 槌の 1 打ち（周期 period）: ゆっくり振り上げ、速く打ち下ろして、少し止まる。0 が打った所、1 が振り上げた所。
  const blow = (period, shift = 0) => {
    const u = mod(t + shift, period) / period;
    return u < 0.56 ? smooth(u / 0.56) : u < 0.7 ? 1 - smooth((u - 0.56) / 0.14) ** 2 : 0;
  };
  switch (path.idle) {
    case 'guard': // ゆっくり左右を見る
      m.look = 0.42 * wave(23) + 0.16 * wave(8.7, 3);
      break;
    case 'sit':
      m.look = 0.5 * wave(31) + 0.12 * wave(9.1, 2);
      m.nod = 0.5 * beat(27, 9, 0.5);
      break;
    case 'tea': {
      // 湯呑みを口へ運び、隣と話す。
      m.sip = span(16, 2, 4.4, 0.75);
      const talk = span(16, 6, 13.5);
      m.look = mate * talk + 0.1 * wave(7.3) * (1 - talk);
      m.nod = -0.35 * m.sip + talk * (beat(16, 8.4, 0.35) + 0.7 * beat(16, 11.3, 0.3));
      break;
    }
    case 'serve':
      m.look = mate;
      m.bow = beat(19, 4, 0.6);
      m.nod = 0.5 * beat(19, 11, 0.4);
      break;
    case 'browse': {
      // 品を見下ろし、指さし、ときどき顔を上げて店の者や連れと話す。
      const talk = span(17, 9, 13.2);
      m.nod = 0.8 * (1 - talk) + 0.3 * beat(17, 4.6, 0.4) + talk * beat(17, 11.6, 0.3);
      m.look = mate * talk + 0.22 * wave(6.3) * (1 - talk);
      m.gesture = 0.8 * beat(17, 6.2, 0.9) + 0.45 * beat(17, 10.4, 0.7);
      break;
    }
    case 'clerk':
      m.look = mate;
      m.bow = beat(17, 9.3, 0.55) + 0.7 * beat(17, 14.2, 0.5);
      m.gesture = 0.7 * beat(17, 11.4, 0.9);
      m.nod = 0.6 * beat(17, 6.5, 0.3);
      break;
    case 'wash': {
      // たらいの洗い物をこすり、手を止めて相手を見上げる。
      const work = span(13, 0.3, 8.4, 0.5);
      m.scrub = work * wave(0.62);
      m.look = mate * (1 - work);
      m.nod = 0.85 * work - 0.5 * (1 - work) + (1 - work) * beat(13, 10.8, 0.3);
      break;
    }
    case 'plane': {
      // 鉋を手前へ引いては戻す。ときどき手を止めて、材の面を見る。
      const on = span(14, 0.4, 10.4, 0.5),
        pull = on * wave(1.9);
      m.work = pull;
      m.bow = act.lean - 0.2 * pull;
      m.nod = 0.45 + 0.25 * (1 - on);
      m.look = mate * (1 - on);
      break;
    }
    case 'saw': {
      // 材の上で前かがみになり、大鋸を上へ引いては下ろす。腕だけでなく、腰と膝も一緒に動かす。
      // ときどき手を止めて顔を上げる（大鋸は挽き目に入れたままなので、体は起こさない）。
      const on = span(15, 0.5, 11.2, 0.6),
        pull = on * wave(1.5);
      m.work = pull;
      m.stoop = act.stoop - 0.05 * pull;
      m.drop = act.drop + 0.025 * (1 - pull) * on;
      m.feet = act.feet;
      m.slope = act.slope;
      m.nod = -0.3 - 0.9 * (1 - on);
      m.look = mate * (1 - on);
      break;
    }
    case 'forge':
    case 'tap': {
      // 小槌で続けて打ち、手を止めて鉄（建具）の具合を見る。横座は、止めた間に火床か客の方を見る。
      const on = span(11, 0.4, 7.4, 0.35);
      m.swing = (path.idle === 'forge' ? 0.85 : 0.6) * on * blow(path.idle === 'forge' ? 1.2 : 0.8);
      m.nod = path.idle === 'forge' ? 0.55 : 0.1;
      m.look = (mate || (path.idle === 'forge' ? -0.45 : 0)) * (1 - on);
      break;
    }
    case 'sledge': {
      // 向鎚は、横座の小槌の合間に大槌を振り下ろす（半拍ずらす）。
      const on = span(11, 0.4, 7.4, 0.35),
        up = on * blow(1.2, 0.6);
      m.swing = 1.45 * up;
      m.bow = 0.85 * on * (1 - up) + 0.15;
      m.nod = 0.45 * (1 - up);
      break;
    }
    case 'polish': {
      // 刀身を砥石の上で前後に送る。ときどき止めて刃を見る。
      const on = span(16, 0.5, 12, 0.6);
      m.work = on * wave(1.7);
      m.nod = 0.7 * on;
      m.look = mate * (1 - on);
      break;
    }
    case 'carve':
    case 'wrap':
    case 'file': {
      // 膝の上の品に道具を当てる。手を止めて、客の方を見る。
      const on = span(13, 0.3, 9.5, 0.5);
      m.work = on * wave(path.idle === 'carve' ? 1.15 : 0.8);
      m.nod = 0.85 * on + 0.2;
      m.look = mate * (1 - on);
      break;
    }
    case 'dye': {
      // 布を藍に浸しては引き上げる。
      const on = span(12, 0.4, 9.2, 0.6);
      m.work = on * (0.5 - 0.5 * wave(2.7, 0.675));
      m.nod = 0.6 * on;
      m.look = mate * (1 - on);
      break;
    }
    case 'hang': {
      // 干した反物を両手で引いて、しわを伸ばす。見上げてから、次へ。
      const on = span(12, 0.6, 8.6, 0.7);
      m.work = on * wave(1.6);
      m.nod = -0.55 * on;
      m.look = mate * (1 - on) + 0.12 * wave(5.2) * on;
      break;
    }
    case 'draw': {
      // 道ばたにしゃがんで、地面に何か描いて遊ぶ子。手を動かしては、相手の顔を見る。
      const on = span(9, 0.3, 5.6, 0.5);
      m.scrub = on * wave(0.9);
      m.nod = 0.7 * on - 0.4 * (1 - on);
      m.look = 0.25 * wave(4.3) * on;
      m.gesture = 0;
      break;
    }
    case 'temari': {
      // 手鞠をつく。前かがみになって鞠を見ながら、手のひらでつき続ける。ときどき手を止めて、鞠を拾い上げる。
      const on = span(14, 0.4, 10.8, 0.5),
        beat = 0.62,
        u = mod(t, beat) / beat;
      m.ball = on * 0.47 * 4 * u * (1 - u) * 0.9; // 鞠の高さ（m）。地面で弾んで、手の下まで上がる
      m.work = on * (0.5 - Math.abs(2 * u - 1)) * 2 - 0.3 * (1 - on);
      m.bow = 0.9;
      m.nod = 0.7 * on;
      m.look = mate * (1 - on);
      break;
    }
    case 'koma': {
      // 独楽を投げる。ひもを巻いて構え、腕を振って投げ、回る独楽を見る。
      const cast = beat(13, 2.2, 0.55);
      m.swing = 1.1 * cast;
      m.bow = 0.9 * span(13, 3, 11.5, 0.8);
      m.nod = 0.6 * span(13, 3, 11.5, 0.8);
      m.look = mate * span(13, 11.6, 12.8, 0.4);
      break;
    }
    case 'komami':
      // しゃがんで、回る独楽を見る。ときどき相手の顔を見上げる。
      m.nod = 0.75 - 1.1 * span(11, 7.5, 9.6, 0.5);
      m.look = mate * span(11, 7.5, 9.6, 0.5);
      break;
    case 'vend':
    case 'call': {
      // 通りを見回して呼び込み、客が来れば品をすすめる。
      const talk = span(18, 8, 14.5);
      m.look = mate * talk + (0.5 * wave(9.5) + 0.15 * wave(3.7, 1)) * (1 - talk);
      m.gesture = 0.85 * beat(18, 2.6, 0.9) + 0.6 * beat(18, 5.6, 0.7) + 0.8 * talk * beat(18, 10.4, 1.0);
      m.bow = 0.8 * beat(18, 12.8, 0.55);
      m.nod = talk * (0.5 * beat(18, 9.2, 0.3) + 0.3) + 0.4 * beat(18, 16.4, 0.3);
      break;
    }
    default: // 立ち話（手桶を提げた人・話し相手）
      m.look = mate;
      m.gesture = 0.9 * beat(15, 3, 1.1) + 0.6 * beat(15, 9.5, 0.9);
      m.nod = beat(15, 6.2, 0.33) + 0.6 * beat(15, 12.4, 0.3);
  }
  return m;
}

// 道の中央で速歩になり、端に着く前に常歩に戻す。速度の積分から位置を求める。
function fraction(t, base, peak) {
  return t - (((peak - base) / (peak + base)) * Math.sin(Math.PI * 2 * t)) / (Math.PI * 2);
}
function timeFraction(distance, base, peak) {
  let l = 0,
    r = 1;
  for (let i = 0; i < 24; i++) {
    const m = (l + r) / 2;
    if (fraction(m, base, peak) < distance) l = m;
    else r = m;
  }
  return (l + r) / 2;
}

// ---- 行き先を持って歩く人（model3d/people_trips.py が道順を作る）----
// 家（戸口・門・町の口の外）を出て、道順をたどり、行き先で用を足して、同じ道を戻る。戸口や門の中にいる間は描かない（hidden）。
// 位置は時刻だけで決まる。1 巡り = 行き + 行き先に居る + 帰り + 家に居る。人ごとに始まりをずらす（phase は 1 巡りに対する割合）。
const TURN = 1.65;
export function prepareTrip(p) {
  const path = preparePath(p);
  const walk = path.length / path.speed;
  const far = p.end[1] === 'in' ? p.end[0] : p.end[0] + TURN; // 見える所では、戻る向きへ向き直る時間を足す
  const near = p.home[1] === 'in' ? p.home[0] : p.home[0] + TURN; // 見える所で折り返す人は、向き直ってから home[0] 秒待つ（家族の足並みをそろえる）
  const cycle = 2 * walk + far + near;
  return { ...path, walk, far, near, cycle, offset: p.phase * cycle, face: (p.end[2] * Math.PI) / 180 };
}

/** 行き先を持って歩く人（早馬など）が、ある所 [東, 北] のそばを通る時刻: { cycle: 1 巡りの秒, at: [行き, 帰り] }。 */
export function passTimes(path, [x, y]) {
  const { points, lengths, walk, far, cycle, offset, speed } = path;
  let near = Infinity,
    s = 0;
  for (let n = 1; n < points.length; n++) {
    const [ax, ay] = points[n - 1],
      [dx, dy] = [points[n][0] - ax, points[n][1] - ay],
      k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)),
      d = Math.hypot(ax + dx * k - x, ay + dy * k - y);
    if (d < near) [near, s] = [d, lengths[n - 1] + k * (lengths[n] - lengths[n - 1])];
  }
  return { cycle, at: [s / speed, 2 * walk + far - s / speed].map((v) => v - offset) };
}

// 角度 a から b へ、近い回りで k だけ回す。
const swing = (a, b, k) => a + (mod(b - a + Math.PI, 2 * Math.PI) - Math.PI) * k;

function trip(path, seconds) {
  const { walk, far, near, cycle, length, speed } = path;
  const t = mod(seconds + path.offset, cycle);
  // 行き（0）・行き先（1）・帰り（2）・家（3）
  const stage = t < walk ? 0 : t < walk + far ? 1 : t < 2 * walk + far ? 2 : 3;
  const u = t - [0, walk, walk + far, 2 * walk + far][stage]; // その段に入ってからの秒
  const s = stage === 0 ? u * speed : stage === 1 ? length : stage === 2 ? length - u * speed : 0;
  const hidden = (stage === 1 && path.end[1] === 'in') || (stage === 3 && path.home[1] === 'in');
  const [x, y] = along(path, s);
  const a = along(path, s - 0.32),
    b = along(path, s + 0.32);
  const ahead = Math.atan2(b[0] - a[0], b[1] - a[1]); // 行きの向き
  let yaw = stage >= 2 ? ahead + Math.PI : ahead;
  const m = {
    x,
    y,
    trip: true,
    hidden,
    travel: stage < 2 ? s : 2 * length - s,
    speed: stage % 2 ? 0 : speed,
    edge: Math.min(s, length - s),
  };
  if (path.gallop) m.gallop = m.trot = 1; // 早馬は駈歩
  m.stride = stage % 2 ? 0 : clamp(Math.min(s, length - s) / 0.35);
  // 戸口や門から現れてから・消えるまでの秒。現れたばかりの人・消える間際の人に、まわりが急に寄らないようにする（fade）。
  // 見える所で折り返す端は、数えない（そこに立っている人として、よけてもらう）。
  if (stage % 2 === 0) {
    const [from, to] = stage ? [path.end[1], path.home[1]] : [path.home[1], path.end[1]];
    m.since = from === 'in' ? u : 99;
    m.until = to === 'in' ? walk - u : 99;
  }
  if (stage === 1 && !hidden) {
    // 行き先で向き直り、用を足して、戻る向きへ向き直る。
    const stay = far - TURN,
      what = path.end[1];
    yaw = swing(swing(ahead, path.face, smooth(clamp(u / 0.8))), ahead + Math.PI, smooth(clamp((u - stay) / (TURN - 0.3))));
    const pulse = (at, width) => Math.max(0, 1 - ((u - at) / width) ** 2) ** 2;
    m.chat = clamp(u / 0.6) * clamp((stay - u) / 0.6);
    if (what === 'browse') {
      const g = idle({ idle: 'browse', home: [x, y, yaw], phase: 0 }, u + 1.5);
      Object.assign(m, { nod: g.nod * m.chat, gesture: g.gesture * m.chat, look: g.look * m.chat });
    } else if (what === 'pray') {
      m.bow = 1.3 * (pulse(1.9, 0.75) + pulse(Math.max(4.4, stay - 2.4), 0.75));
      m.nod = 0.5 * m.chat;
    } else if (what === 'read') {
      // 高札を、右の行から左へ読む。笠の人（gear が yomikasa）は、縁を上げて見る
      Object.assign(m, reading(u, stay, path.k ?? 1, path.gear, path.yomi));
    } else if (what === 'stop') {
      // 道ばたで足を止めて、あたりを見回す
      m.look = 0.7 * Math.sin(u * 0.95) * m.chat;
      m.nod = 0.15 * m.chat;
      m.free = 1;
    } else m.bow = 1.1 * pulse(1.6, 0.6);
  } else if (stage === 3 && !hidden) yaw = ahead + Math.PI * (1 - smooth(clamp(u / (TURN - 0.3))));
  m.yaw = yaw;
  // よける計算のための、いまいる道の軸と、その軸から見た線の位置。出入りの線（軸の番号が負）では横へ寄らない。
  const f = s / length,
    leg = path.legs.find((q) => f <= q[0]) || path.legs.at(-1);
  const from = along(path, s - 1.5),
    to = along(path, s + 1.5);
  const span = distance(from, to) || 1,
    sign = leg[2] ? -1 : 1;
  m.tx = (sign * (to[0] - from[0])) / span;
  m.ty = (sign * (to[1] - from[1])) / span;
  if (leg[1] >= 0) {
    // 出入りの線（戸口・門・店先へ向かう所）の手前では、寄れる幅をしぼって元の線へ戻す。辻では、しぼらない
    // （横の位置は settle がなだらかに動かすので、道が変わっても飛ばない）。
    const n = path.legs.indexOf(leg),
      before = n && path.legs[n - 1][1] < 0 ? (f - path.legs[n - 1][0]) * length : 9,
      after = path.legs[n + 1]?.[1] < 0 ? (leg[0] - f) * length : 9;
    const k = smooth(clamp(Math.min(before, after) / 1.6));
    m.axis = leg[1];
    m.lane = sign * leg[3];
    m.room = sign > 0 ? [leg[4] * k, leg[5] * k] : [-leg[5] * k, -leg[4] * k];
  }
  return m;
}

/** 2 人連れの、右に並ぶ人。m は、先に求めた連れの動き。 */
export function beside(m, side) {
  return { ...m, x: m.x + side * Math.cos(m.yaw), y: m.y - side * Math.sin(m.yaw), room: undefined, axis: undefined, kasa: undefined };
}

/** 行列の供: 先頭の人の道筋 lead を、間 path.gap（m）だけ遅れて、右へ path.side（m）ずれて歩く。戸口の前後では、もとの線に寄る。 */
export function attend(lead, path, seconds) {
  const m = motionAt(lead, seconds - path.gap / lead.speed),
    k = path.side * smooth(clamp((m.edge ?? 9) / 2.5));
  return { ...m, x: m.x + k * Math.cos(m.yaw), y: m.y - k * Math.sin(m.yaw), room: undefined, axis: undefined, lane: undefined };
}

export function motionAt(path, seconds) {
  if (path.mise != null) return { x: path.door[0], y: path.door[1], yaw: 0, hidden: true, speed: 0, stride: 0, travel: 0 }; // 店の者（雨のときだけ出て来る。people_rain.js）
  if (path.trip) return trip(path, seconds);
  if (path.maki) return sprinkle(path, seconds);
  if (path.game) return gameAt(path, seconds);
  if (path.idle) return townIdle(path, seconds) || idle(path, seconds);
  if (path.chat != null) return meet(path, seconds);
  if (path.play) return chase(path, seconds);
  if (path.kotoro) return kotoro(path, seconds);
  const { length, speed } = path;
  const pause = path.horse ? 5.1 : 1.65,
    leg = path.trot ? (2 * length) / (speed + path.trot) : length / speed,
    half = leg + pause;
  const t = mod(
    seconds +
      (path.trot ? path.initial * leg : Math.min(length, path.start) / speed) * (path.reverse ? -1 : 1) +
      (path.reverse ? leg + half : 0),
    2 * half,
  );
  const back = t >= half,
    elapsed = t % half;
  const u = clamp(elapsed / leg);
  const trot = path.trot ? Math.sin(Math.PI * u) ** 2 : 0;
  const d = path.trot ? length * fraction(u, speed, path.trot) : Math.min(elapsed * speed, length),
    s = back ? length - d : d;
  const [x, y] = along(path, s);
  const a = along(path, s - 0.32),
    b = along(path, s + 0.32);
  const turning = clamp((elapsed - leg - 0.26) / (pause - 0.52));
  const turn = smooth(turning);
  // 馬が向きを変える間、口取りは馬の前で半円を歩く。前進と回転の間に足を止める。
  const turnSpeed = (6 * turning * (1 - turning) * Math.PI) / (pause - 0.52);
  // よける計算の基準にする道の向き。角を曲がる間に遠くの相手の左右が急に入れ替わらないよう、前後 1.5 m でならす。
  const from = along(path, s - 1.5),
    to = along(path, s + 1.5);
  const span = distance(from, to) || 1;
  return {
    ...(path.gear === 'komori' ? lull(seconds + Math.abs(path.points[0][0]), 0.6) : null), // 歩きながら、背の子を揺らす
    x,
    y,
    tx: (to[0] - from[0]) / span,
    ty: (to[1] - from[1]) / span,
    edge: Math.min(s, length - s),
    yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) + (Number(back) + turn) * Math.PI,
    travel: d + (back ? length : 0) + (path.horse ? turn * Math.PI * Math.hypot(1.55, 0.55) : 0),
    turnSpeed,
    trot,
    speed: elapsed < leg ? speed + ((path.trot || speed) - speed) * trot : 0,
    stride: path.horse && turnSpeed ? 0.26 * turnSpeed : clamp(Math.min(d, length - d) / 0.35),
  };
}

const GROOM = [0.55, 1.55]; // 口取りの所（馬の右・前。m）
export function escort(leader) {
  const { x, y, yaw, turnSpeed } = leader,
    [right, fore] = GROOM;
  const speed = turnSpeed * Math.hypot(fore, right);
  const face = smooth(clamp(speed / 0.75));
  return {
    ...leader,
    x: x + fore * Math.sin(yaw) + right * Math.cos(yaw),
    y: y + fore * Math.cos(yaw) - right * Math.sin(yaw),
    yaw: yaw + face * (Math.PI / 2 + Math.atan2(right, fore)),
    speed: speed || leader.speed,
    stride: speed ? clamp(speed) : leader.stride,
  };
}

// すれ違う相手との横の間隔が足りないとき、少し前から横へ寄る。位置は元の道筋から毎回計算し、時刻を戻しても同じになる。
//
// 寄る向きを相手の向きや進む向きで決めると、近くの人が折り返した瞬間に左右が入れ替わって跳ぶ。
// ここでは道の線の向き（tx, ty）を基準にする。同じ道（axis）の人どうしは、線の左右の位置（lane）の並び順のまま間隔を広げる。
// 並び順は時間で変わらないので、向きは入れ替わらない。要る間隔は相手との前後の距離で滑らかに増減する。
// 3 人以上が並ぶときに、よけた先で別の人に重ならないよう、近くの全員の間隔を数回くり返して詰める。
const CLEAR = 0.95, // 人どうしの中心の間隔
  LORD = 1.35, // 士分と町の人の間隔（町の人が先に寄る）
  SQUEEZE = 0.25, // 士分をよける町の人は、道の端へこれだけ余分に寄れる
  HORSE = 1.45, // 馬（口取り・馬子を含む）との間隔
  BESIDE_STEED = 1.6, // 引く馬の、馬のいる側を通るときの、引く人との間隔
  SHRINK = 0.35, // 馬をよける間だけ、道の端へ余分に寄れる幅
  SWEEP = 0.75, // 馬が折り返すとき、口取りが馬の前を回るぶん
  ROUNDS = 12;

// a が b をよける重み。別の道を交わる向きで歩いている相手には寄らない（横へ寄っても避けられない）。止まっている相手はよける。
function heed(a, b) {
  if (b.motion?.tx == null) return 1;
  const t = Math.abs(a.motion.tx * b.motion.tx + a.motion.ty * b.motion.ty);
  return 1 - (b.motion.stride ?? 1) * (1 - smooth(clamp((t - 0.5) / 0.4)));
}

// 歩き出したばかり・歩き終わる間際の人への反応を、なだらかにする重み（0〜1）。止まっている人・時刻を持たない人は 1。
const fade = (m, time = 2.5) => (m?.since == null ? 1 : smooth(clamp(Math.min(m.since, m.until) / time)));

// いまいる道の軸と、その軸から見た線の位置・寄れる幅。行き先を持って歩く人は、道ごとに変わる。
export const lanes = (path, m) =>
  m?.trip ? { room: m.room, lane: m.lane, axis: m.axis } : { room: path?.room, lane: path?.lane, axis: path?.axis };

// 交わる向きに歩く相手は、横へ寄ってもよけられない。すぐ前を横切る人（や、前で止まった人）がいる間は、足を止めて待つ。
// 待ったぶんは、その人の時計の遅れ（lag 秒）として覚え、位置は「いまの時刻 − 遅れ」から求める。道筋からは外れない。
// 遅れは取り戻さない（その人の 1 巡りが、待ったぶんだけ後ろへずれる）。時刻を戻したら、覚えた遅れは捨てる（People が持つ）。
//   state: 人の番号 → { lag: 遅れ, held: 待ち続けている秒, ease: 歩みの大きさ（0 = 止まっている） }
// 鉢合わせ（互いに前をふさぐ）は、番号の小さい方が先に行く。6 秒待っても空かなければ、2 秒だけ構わずに進む（三すくみを解く）。
// 馬は止まらない。馬には、体のこれから通る所（道の端で向きを変えて戻る分も）を空けて待つ（intoSteed）。
//
// 士分（rank の高い人。武士・馬上の武士）には、町の人が早めに道をあける（演出）。町の人は、士分の前を広く空けて
// （前 LORD_AHEAD・左右 LORD_BESIDE）足を止め、頭を下げて通り過ぎるのを待つ。士分は、歩いている町の人を待たない。
const SLIDE = 1.1, // 横へ寄る速さの上限（m/s）
  NUDGE = 0.58, // 横へ寄る先に、これより近い人がいれば、寄るのを待つ
  AHEAD = 1.25, // 前のこの距離までを見る
  BESIDE = 0.62, // 左右のこの幅までを見る
  LORD_AHEAD = 2.6,
  LORD_BESIDE = 1.05;
const rankOf = (a) => a.rank ?? 0;
// 乗り物（駕籠・大八車。people.js の bodyOf）の、いまの形と、これから 2.4 秒の形（soon）。曲がり角では、曲がった先の形で見る。
const over = (b, q, x, y, side, end) => {
  const dx = x - q.x,
    dy = y - q.y,
    sin = Math.sin(q.yaw),
    cos = Math.cos(q.yaw);
  return Math.abs(dy * sin - dx * cos) < b.half + side && Math.abs(dx * sin + dy * cos) < b.long + end;
};
const sweeps = (b, x, y) => over(b, b, x, y, 0.42, 0.4) || b.soon.some((q) => over(b, q, x, y, 0.42, 0.4));

// 馬の体（人の局所。左・左右の半分・後ろの端・前の端。m）。引く馬は、荷も入れて、人の左どなり。形（figure.js）から測った値で、ずれたら試験が落ちる。
export const STEED = { lead: { left: 0.86, half: 0.47, back: -0.71, front: 1.49 }, ride: { left: 0, half: 0.28, back: -0.99, front: 1.21 } };
const MAN = 0.25, // 引く人・口取りの、体の半分
  FLANK = 0.25, // 馬の横から、よける人の体のまん中まで
  LOOK = 3.6, // これから何秒の通り道を見るか
  TICK = 0.4; // 見る間隔（秒）
/**
 * 馬の、いまとこれから通る所（引く人・口取りも入れた長い形）。at(u) は、u 秒後の motionAt。馬は待たないので、時刻だけで決まる。
 * 道の端では、向きを変えて戻り始めるまで先を見る（端で止まった馬の脇で待つ人の上へ、体が回って来ないように）。
 */
export function steedOf(kind, at, groom = false) {
  const { left, half, back } = STEED[kind],
    // 乗る馬の口取り（groom）は、馬の右前を歩く（escort）
    right = kind === 'lead' ? -MAN : groom ? -GROOM[0] - MAN : -half,
    front = groom ? GROOM[1] + MAN : STEED[kind].front,
    mid = (left + half + right) / 2,
    fore = (front + back) / 2;
  const soon = [];
  for (let u = 0, end = LOOK; u <= end + 1e-9 && soon.length < 32; u += TICK) {
    const m = at(u);
    if (!m || m.hidden) break;
    const sin = Math.sin(m.yaw),
      cos = Math.cos(m.yaw);
    soon.push({ x: m.x + fore * sin - mid * cos, y: m.y + fore * cos + mid * sin, yaw: m.yaw, speed: m.speed });
    if (m.speed < 0.05) end = u + LOOK;
  }
  return soon.length ? { half: (left + half - right) / 2, long: (front - back) / 2, soon, straight: Math.cos(soon.at(-1).yaw - soon[0].yaw) > 0.94 } : null;
}
// その時の馬の体が、点に掛かるか。room は、体の横から空ける幅（鼻先は、速さに合わせて前を広く取る）
const covers = (s, q, x, y, room) => {
  const dx = x - q.x,
    dy = y - q.y,
    sin = Math.sin(q.yaw),
    cos = Math.cos(q.yaw),
    along = dx * sin + dy * cos;
  return Math.abs(dy * sin - dx * cos) < s.half + room && along > -s.long - room && along < s.long + room + 3.2 * room * q.speed;
};
/**
 * a は、馬のために足を止めるか。このまま歩くと何秒後に馬の体が来るか、止まっていると何秒後に来るかを比べて、遅いほうを選ぶ。
 * 先の所は、その人の道筋（next）から取る（辻や戸口で折れて、馬の前へ入る人も分かる）。
 */
export function intoSteed(a, s) {
  const step = Math.max(0.4, a.motion.speed),
    last = s.straight ? LOOK : Math.max(LOOK, 4.5 / step), // 向きを変える馬のそばは、遅い人でも渡りきるまで（4.5 m 先まで）見る
    reach = s.long + 1.2 + step * last; // 先の数秒で届かない馬は、見なくてよい
  if (!s.soon.some((q) => Math.abs(q.x - a.x) < reach + 0.8 * q.speed && Math.abs(q.y - a.y) < reach + 0.8 * q.speed)) return false;
  const side = [a.x - a.motion.x, a.y - a.motion.y], // いま横へ寄っている分
    wide = Math.hypot(...side),
    ahead = (u) => a.next?.(u) ?? { x: a.motion.x + Math.sin(a.yaw) * step * u, y: a.motion.y + Math.cos(a.yaw) * step * u };
  const now = s.soon[0],
    aside = (x, y) => Math.abs((y - now.y) * Math.sin(now.yaw) - (x - now.x) * Math.cos(now.yaw)), // 馬の進む線からの、横の離れ
    apart = aside(a.x, a.y);
  let stay = Infinity,
    go = Infinity,
    nearing = !s.straight; // まっすぐ来る馬とすれ違う人・並んで歩く人（馬の線へ寄って行かない人）は、止まらずに横へ寄る
  for (let n = 0; n < s.soon.length; n++) {
    const q = s.soon[n],
      u = n * TICK;
    if (stay === Infinity && covers(s, q, a.x, a.y, 0.08)) stay = u;
    if (u > last || (go < Infinity && (nearing || u > 1.6))) continue;
    const m = ahead(u);
    if (m.hidden) continue;
    // 寄っている分は、寄れる幅の無い所（戸口へ入る線）では無くなる。別の道へ折れるときも、無くなることがある
    const keep = wide > 0.1 ? Math.min(1, (m.room ? Math.max(-m.room[0], m.room[1]) + SHRINK : 9) / wide) : 0;
    for (const k of wide > 0.1 && (m.axis ?? a.axis) !== a.axis ? [keep, 0] : [keep]) {
      const x = m.x + side[0] * k,
        y = m.y + side[1] * k;
      if (covers(s, q, x, y, FLANK)) go = Math.min(go, u);
      if (u <= 1.6 && aside(x, y) < apart - 0.12) nearing = true;
    }
  }
  return nearing && go < stay;
}
export function giveWay(actors, state, dt) {
  const moving = (b) => b.path && b.motion?.tx != null && (b.motion.speed > 0.2 || b.horse);
  const blocks = (a, b) => {
    if (b.vehicle) {
      // 乗り物の通る所へ入る手前で止まる。もう通り道の上にいる人は、止まらずに抜ける（横へ寄るか、通り過ぎる）。
      // まっすぐ来る乗り物の正面にいる人も、止まらずに横へ寄る。曲がって来る乗り物は、曲がり終わるまで手前で待つ。
      const straight = Math.cos(b.soon.at(-1).yaw - b.yaw) > 0.94;
      if (sweeps(b, a.x, a.y) || (straight && over(b, b, a.x, a.y, 0.42, 99))) return false;
      const sx = Math.sin(a.yaw),
        sy = Math.cos(a.yaw);
      return [0.35, 0.75, 1.15].some((d) => sweeps(b, a.x + sx * d, a.y + sy * d));
    }
    // a の前の枠の中に b がいるか。
    const ax = Math.sin(a.yaw),
      ay = Math.cos(a.yaw);
    if (b.steed) return intoSteed(a, b.steed); // 馬は、体の通る所で見る
    const lord = !b.horse && rankOf(b) > rankOf(a),
      low = !b.horse && rankOf(b) < rankOf(a);
    // 口取り（馬と一緒に動いて止まれない）と、夜回りの 2 人（続けて来る）は、広めに見る。
    const pair = b.groom || b.post;
    const reach = b.horse ? 2.2 : pair ? 1.7 : lord ? LORD_AHEAD : low ? 0.85 : AHEAD,
      wide = b.horse ? 1.15 : pair ? 0.85 : lord ? LORD_BESIDE : low ? 0.5 : BESIDE;
    // 相手のこれから通る所も見る（人は 0.9 秒先、馬と士分は 1.5 秒先まで）。相手の通り道に入る手前で止まる。
    for (const ahead of b.horse || lord ? [0, 0.5, 1, 1.5] : pair ? [0, 0.5, 1] : low ? [0] : [0, 0.45, 0.9]) {
      const dx = b.x + Math.sin(b.yaw) * b.motion.speed * ahead - a.x,
        dy = b.y + Math.cos(b.yaw) * b.motion.speed * ahead - a.y;
      const along = dx * ax + dy * ay;
      if (along > 0.15 && along < reach && Math.abs(dx * ay - dy * ax) < wide) return true;
    }
    return false;
  };
  for (const a of actors) {
    if (a.motion?.ready) {
      // 水まき: 落ちる所を通る人（1 秒先まで）がいる間は、構えたまま待つ
      const [x, y] = a.motion.aim;
      const near = actors.some((b) => {
        if (b === a) return false;
        const v = b.motion?.speed ?? 0,
          r = b.vehicle ? 3.2 : 1.45;
        return [0, 0.5, 1].some((t) => Math.hypot(b.x + Math.sin(b.yaw) * v * t - x, b.y + Math.cos(b.yaw) * v * t - y) < r);
      });
      if (near) {
        const s = state.get(a.i) || { lag: 0, held: 0, ease: 1 };
        s.lag += dt;
        state.set(a.i, s);
      }
      continue;
    }
    if (!moving(a) || a.horse || a.groom || a.fixed || a.vehicle) continue;
    const s = state.get(a.i) || { lag: 0, held: 0, ease: 1 };
    s.steed = null; // 待っている馬（人の番号）
    let blocked = false,
      lord = false,
      rising = false, // 前の人が、ぶつかって立ち直るところ
      patience = 6; // 待つ秒の上限。長い車が通り切るまでは、もっと待つ
    for (const b of actors) {
      if (b === a || !moving(b) || a.path.leader === b.i || b.path.tsure === a.i || (b.post && b.groom)) continue; // 担ぎ手・引く人は、乗り物の形で見る（夜回りは、人として見る）
      if (a.motion.off && b.motion.off) continue; // 雨で軒下へ走る人・戻る人どうしは、順番を先に決めてある（people_rain.js）
      if (Math.abs(b.x - a.x) > 12 || Math.abs(b.y - a.y) > 12 || !blocks(a, b)) continue;
      // 同じ向きに前を歩いていて、遅くも止まってもいない人には、付いて行く（馬は、並んで歩く人のことも intoSteed が見ている）。
      const same = Math.sin(a.yaw) * Math.sin(b.yaw) + Math.cos(a.yaw) * Math.cos(b.yaw) > 0.7;
      if (same && !b.steed && b.motion.speed >= a.motion.speed - 0.05 && (state.get(b.i)?.ease ?? 1) > 0.6) continue;
      // 鉢合わせは、身分の高い方、同じなら番号の小さい方が先に行く。
      // ただし士分も、立て直している最中で動けない人のすぐ前では、足を止める。
      if (b.vehicle) {
        blocked = true;
        patience = 18;
        break;
      }
      // 行列（年始回り・初参りの家族）は、そろって歩くので止まらない。雨で店の覆いを出す人も急いでいる。ほかの人が待つ
      const first = b.path.retsu == null && !b.errand && (rankOf(a) > rankOf(b) || (rankOf(a) === rankOf(b) && a.i < b.i));
      const down = state.get(b.i)?.bump,
        up = !!down && down.t < down.hold,
        helpless = rankOf(a) > rankOf(b) && up && down.kind !== 'dodge';
      if (!b.horse && !b.groom && first && !helpless && blocks(b, a)) continue;
      blocked = true;
      rising = up;
      lord = !b.horse && !b.groom && rankOf(b) > rankOf(a);
      if (b.steed) s.steed = b.i;
      if (lord) patience = 12;
      if (b.steed) patience = 24; // 馬は、向きを変えると必ず戻って行く
      break;
    }
    // ぶつかって立ち直るまで（collide）は、足を止めている。
    const stunned = !!s.bump && s.bump.t < s.bump.hold;
    // 自分か相手が立ち直るまでは、待つ秒に数えない（立ち上がりかけの人を、通り抜けない）
    if (!blocked) s.held = 0;
    else if (!stunned && !rising) s.held += dt;
    const waiting = stunned || (blocked && s.held % (patience + 2) < patience);
    if (waiting) s.lag += dt;
    s.ease += ((waiting ? 0 : 1) - s.ease) * Math.min(1, dt * 7);
    // 士分を待つ間は、頭を下げる。
    s.defer = (s.defer ?? 0) + ((blocked && lord && !stunned ? 1 : 0) - (s.defer ?? 0)) * Math.min(1, dt * 4);
    if (s.defer > 0.02) a.motion.bow = Math.max(a.motion.bow ?? 0, 1.4 * s.defer * (1 - s.ease));
    if (s.lag || state.has(a.i)) state.set(a.i, s);
  }
}

/** 画面に出す人たちの位置を決める。並ぶ相手とは横へよけ、すぐ前を横切る相手は足を止めて待つ（state と dt を渡したとき）。 */
export function settle(actors, state, dt) {
  makeRoom(actors, state);
  if (!state) return;
  // 横へ寄る速さを抑える（毎秒 SLIDE m まで）。相手が現れた・道が変わった瞬間に、横の位置が飛ばないように。
  // 覚える寄り幅は、地図の上の向き（東・北）で持つ。道の軸や進む向きは、辻や折り返しで逆になることがある。
  const steps = [];
  for (const a of actors) {
    const m = a.motion;
    if (m?.tx == null) continue;
    const s = state.get(a.i) || { lag: 0, held: 0, ease: 1 };
    const want = [-(a.shift || 0) * m.ty, (a.shift || 0) * m.tx],
      had = s.seen === true ? s.side : want;
    const gap = Math.hypot(want[0] - had[0], want[1] - had[1]),
      k = dt > 0 && gap > 0 ? Math.min(1, (SLIDE * dt) / gap) : 0;
    const side = [had[0] + (want[0] - had[0]) * k, had[1] + (want[1] - had[1]) * k];
    a.x += side[0] - want[0];
    a.y += side[1] - want[1];
    Object.assign(s, { side, seen: true });
    state.set(a.i, s);
    if (dt > 0 && gap * k > 1e-5) steps.push([a, s, had, side[0] - had[0], side[1] - had[1]]);
  }
  // 寄る先のすぐそばに人がいる間は、寄るのを待つ（道をあける 2 人が、同じ道端へ寄って触れないように）
  for (const [a, s, had, dx, dy] of steps) {
    const stop = actors.some((b) => {
      const ex = b.x - a.x,
        ey = b.y - a.y;
      return Math.abs(ex) < NUDGE && Math.abs(ey) < NUDGE && ex * ex + ey * ey < NUDGE * NUDGE && ex * dx + ey * dy > 0 && b !== a && !b.vehicle && !b.horse && b.path?.tsure !== a.i && a.path?.tsure !== b.i && (a.path?.leader ?? -1) !== b.i && (b.path?.leader ?? -1) !== a.i;
    });
    if (!stop) continue;
    a.x -= dx;
    a.y -= dy;
    s.side = had;
  }
  sideSteps(actors, state, steps, dt);
  if (dt > 0) giveWay(actors, state, dt);
  collide(actors, state, dt);
}

// 足を止めている人が横へ寄る間は、その速さに合わせて足を踏み替える（立った姿のまま滑らないように）。moves は settle の [人, 覚え, 寄る前の幅, …]。
//   覚え: steps は横へ歩いた長さ（歩みの長さに足す）、sway は足の踏み替えの大きさ（0〜1）
function sideSteps(actors, state, moves, dt) {
  const far = new Map();
  for (const [a, s, had] of moves) if (s.ease < 0.95) far.set(a.i, (1 - s.ease) * Math.hypot(s.side[0] - had[0], s.side[1] - had[1]));
  for (const a of actors) {
    const s = a.motion?.tx != null ? state.get(a.i) : null,
      d = far.get(a.i) ?? 0;
    if (!s || !(s.steps || d)) continue;
    if (dt > 0) {
      s.steps = (s.steps ?? 0) + d;
      s.sway = (s.sway ?? 0) + (Math.min(1, d / dt / 0.5) - (s.sway ?? 0)) * Math.min(1, dt * 10);
    }
    a.motion.travel = (a.motion.travel ?? 0) + s.steps;
    a.motion.stride = Math.max(a.motion.stride ?? 1, s.sway > 0.02 ? s.sway : 0);
  }
}

// ---- ぶつかったあとの動き（演出）----
// 待つ・寄るでよけ切れずに体が当たったら（中心の間隔が TOUCH より近い）、気づいて、立て直して、歩き直す。
//   stagger: のけぞる → 相手に頭を下げる → 着物を払う（BUMP.stagger 秒）
//   fall:    尻もちをつく → 立ち上がる → 裾を払う → 相手に頭を下げる（BUMP.fall 秒）。子どもは大人に当たると転ぶ
//   dodge:   士分に触れそうになった町の人。脇へ飛びのいて、深く頭を下げる（士分は何もしない）
// その間は足を止め（giveWay が時計を遅らせる）、相手のいない側へ半歩よける。立ち直ったあとも、よけた幅をしばらく保って、
// 同じ相手ともう一度当たらずにすれ違う。立ち直った人は COOL 秒の間、もう一度は当たらない（同じ場所で繰り返さない）。
// 走って遊ぶ子・立ち話の組・口取り・馬・その場にいる人は、当たられても動きを変えない（相手だけが立て直す）。
const TOUCH = 0.42,
  NEAR_LORD = 0.8, // 士分には、これより近づく前に飛びのく
  COOL = 20,
  BUMP = { stagger: 3.2, fall: 5.4, dodge: 3.4 },
  KEEP = 2.2, // 立ち直ったあと、よけた幅を保つ秒
  BACK = 2.4; // そのあと、もとの線へ戻る秒
const pulse = (t, a, b, edge = 0.25) => smooth(clamp((t - a) / edge)) * (1 - smooth(clamp((t - b) / edge)));
export function collide(actors, state, dt) {
  const walker = (a) => a.path && a.motion?.tx != null && !a.vehicle && !a.horse && !a.groom && !a.fixed && !a.path.kotoro && !a.path.gear;
  // 1) 続いている動きを進めて、姿と位置に反映する
  for (const a of actors) {
    const s = state.get(a.i);
    if (!s) continue;
    if (s.cool > 0) s.cool -= dt;
    const b = s.bump;
    if (!b) continue;
    b.t += dt;
    const out = b.t - b.hold - KEEP;
    if (out > BACK) {
      s.bump = null;
      s.cool = COOL;
      continue;
    }
    // よける速さは、横へ寄る速さの上限（SLIDE）を超えない。士分から飛びのくときだけ速い。
    const k = smooth(clamp(b.t / (b.kind === 'dodge' ? 0.4 : 0.55))) * (1 - smooth(clamp(out / BACK)));
    a.x += b.off[0] * k;
    a.y += b.off[1] * k;
    if (b.t >= b.hold) continue;
    const m = a.motion,
      t = b.t;
    m.stride = 0;
    // 頭を下げる間は、相手の方へ体を向ける。
    const face = (from, to) => {
      const turn = Math.atan2(Math.sin(b.face - a.yaw), Math.cos(b.face - a.yaw));
      a.yaw += Math.max(-1.3, Math.min(1.3, turn)) * pulse(t, from, to, 0.4);
    };
    const brush = (from, to) => {
      const w = pulse(t, from, to);
      m.gesture = Math.max(m.gesture ?? 0, w * (0.55 + 0.4 * Math.sin((t - from) * 15)));
      m.nod = Math.max(m.nod ?? 0, 0.8 * w);
    };
    if (b.kind === 'stagger') {
      m.stoop = (m.stoop ?? 0) - 0.24 * pulse(t, 0, 0.3, 0.2);
      m.bow = Math.max(m.bow ?? 0, 1.1 * pulse(t, 0.7, 1.7, 0.3));
      face(0.5, 1.9);
      brush(2.0, 2.9);
    } else if (b.kind === 'dodge') {
      m.bow = Math.max(m.bow ?? 0, 1.6 * pulse(t, 0.3, 2.9, 0.35));
      m.nod = Math.max(m.nod ?? 0, 0.9 * pulse(t, 0.3, 2.9, 0.35));
      face(0.2, 3.1);
    } else {
      // 尻もち。腰の高さを地面まで落として、また立つ（座る姿の座面の高さを変える）。
      const up = 0.66 * (a.h ?? 1),
        down = smooth(clamp(t / 0.28)) * (1 - smooth(clamp((t - 1.8) / 0.7)));
      if (down > 0.02) {
        m.stance = 'sit';
        m.seat = Math.round((up + (0.06 - up) * down) * 50) / 50;
        m.stoop = (m.stoop ?? 0) - 0.3 * pulse(t, 0, 0.5, 0.2);
        m.nod = Math.max(m.nod ?? 0, 0.6 * pulse(t, 0.6, 1.7));
      }
      m.bow = Math.max(m.bow ?? 0, 1.0 * pulse(t, 2.7, 4.0, 0.3) + 0.9 * pulse(t, 4.3, 5.1, 0.3));
      brush(2.7, 4.0);
      face(4.2, 5.2);
    }
  }
  if (!(dt > 0)) return;
  // 2) 新しく当たった組を探す（2 m の格子で近い人だけを比べる）
  const grid = new Map();
  for (const a of actors) {
    if (a.vehicle) continue;
    const key = Math.floor(a.x / 2) + ',' + Math.floor(a.y / 2);
    (grid.get(key) || grid.set(key, []).get(key)).push(a);
  }
  const free = (a) => walker(a) && !(state.get(a.i)?.bump || state.get(a.i)?.cool > 0);
  const start = (a, o, kind) => {
    const s = state.get(a.i) || { lag: 0, held: 0, ease: 1 };
    // 相手のいない側へ半歩、少し後ろへ。真正面の相手には、自分の左へ（向かい合う 2 人は、互いに反対の側へ寄る）。
    const hx = Math.sin(a.yaw),
      hy = Math.cos(a.yaw),
      dx = o.x - a.x,
      dy = o.y - a.y;
    const across = -hy * dx + hx * dy; // 相手が左にいれば正
    let side = Math.abs(across) < 0.02 ? 1 : -Math.sign(across),
      wide = kind === 'dodge' ? 0.62 : 0.38;
    // 道の端からは、少ししか出ない（道の線から見た、寄れる幅に EDGE を足した所まで）。出るなら反対の側へ。
    // 士分から飛びのくときは、道の端ぎりぎりまで寄る。
    if (a.room && a.motion?.tx != null) {
      const along = hx * a.motion.tx + hy * a.motion.ty >= 0 ? 1 : -1, // 進む向きが、道の線と同じか逆か
        edge = kind === 'dodge' ? 0.5 : 0.38;
      const can = (sd) => {
        const want = (a.shift || 0) + sd * along * wide;
        return Math.max(a.room[0] - edge, Math.min(a.room[1] + edge, want)) - (a.shift || 0);
      };
      const one = can(side),
        other = can(-side);
      if (Math.abs(one) < 0.2 && Math.abs(other) > Math.abs(one) && Math.abs(across) < 0.25) side = -side;
      wide = Math.abs(can(side));
    }
    const back = kind === 'fall' ? 0.22 : 0.12;
    s.bump = {
      t: 0,
      kind,
      hold: BUMP[kind],
      mate: o.i,
      face: Math.atan2(dx, dy),
      off: [-hy * side * wide - hx * back, hx * side * wide - hy * back],
    };
    state.set(a.i, s);
    return s.bump;
  };
  for (const a of actors) {
    if (a.vehicle) continue;
    const cx = Math.floor(a.x / 2),
      cy = Math.floor(a.y / 2);
    for (let ix = -1; ix <= 1; ix++)
      for (let iy = -1; iy <= 1; iy++)
        for (const o of grid.get(cx + ix + ',' + (cy + iy)) || []) {
          if (o.i <= a.i || o.horse || a.horse) continue;
          if (a.path?.leader === o.i || o.path?.leader === a.i || a.path?.tsure === o.i || o.path?.tsure === a.i) continue;
          if (a.path?.chat != null && a.path.chat === o.path?.chat) continue;
          if (a.motion?.off || o.motion?.off) continue; // 雨で軒下へ走る人・戻る人は、横を通る（people_rain.js の sidestep）
          const d = Math.hypot(a.x + (a.slip?.x ?? 0) - o.x - (o.slip?.x ?? 0), a.y + (a.slip?.y ?? 0) - o.y - (o.slip?.y ?? 0)),
            ra = rankOf(a),
            rb = rankOf(o);
          if (ra !== rb) {
            // 士分と町の人。町の人だけが、触れる前に飛びのく。
            const low = ra < rb ? a : o,
              high = ra < rb ? o : a;
            // 立ち直ったばかり（COOL の間）でも、士分からは飛びのく。
            if (d < NEAR_LORD && walker(low) && !state.get(low.i)?.bump) start(low, high, 'dodge');
            continue;
          }
          if (d >= TOUCH) continue;
          const fa = free(a),
            fo = free(o);
          if (!fa && !fo) continue;
          // 転ぶのは、子ども（大人に当たったとき）か、組ごとに決まる 5 組に 2 組のどちらか 1 人。ほかは、よろけるだけ。
          const tumble = (a.i * 7 + o.i * 13) % 5 < 2;
          const falls = a.kid !== o.kid ? (a.kid ? a : o) : tumble ? ((a.i + o.i) % 2 ? a : o) : null;
          if (fa) start(a, o, falls === a ? 'fall' : 'stagger');
          if (fo) start(o, a, falls === o ? 'fall' : 'stagger');
        }
  }
}

// 乗り物をよける: 寄れる幅の足りる側へ、乗り物の幅と体の幅のぶん寄る。どちらへ寄るかは、近づいたときに決めて、すれ違うまで変えない。
const BODY = 0.42, // 乗り物の横から、人の体のまん中まで
  YIELD = 0.55; // 乗り物をよける間だけ、道の端へ余分に寄れる幅
/**
 * すれ違うとき（これから 2.4 秒で、真横に来るとき）の、その人の線から見た乗り物の横の位置（左が正）。
 * いまの横の位置で決めると、辻を曲がって来る乗り物の、前を横切って寄ることがある。
 */
function passing(a, b, along, across) {
  const m = a.motion,
    v = m.stride ? (m.speed ?? 0) : 0;
  let last = [along, across],
    best = last;
  for (const [n, q] of b.soon.entries()) {
    const u = 0.8 * (n + 1), // people.js の bodyOf の刻み
      dx = q.x - a.x - Math.sin(a.yaw) * v * u,
      dy = q.y - a.y - Math.cos(a.yaw) * v * u,
      now = [m.tx * dx + m.ty * dy, m.tx * dy - m.ty * dx];
    if (last[0] * now[0] < 0) return last[1] + ((now[1] - last[1]) * last[0]) / (last[0] - now[0]); // この間に、真横を通る
    if (Math.abs(now[0]) < Math.abs(best[0])) best = now;
    last = now;
  }
  return best[1];
}
function aside(a, b, along, across, state) {
  // 乗り物の向きを、その人の線から見た [前, 左] の成分に直す。長さのある形なので、人の真横に来る所との間隔を取る
  const cos = a.motion.tx * b.motion.tx + a.motion.ty * b.motion.ty,
    sin = a.motion.tx * b.motion.ty - a.motion.ty * b.motion.tx;
  const beside = Math.max(-b.long, Math.min(b.long, -along / (Math.abs(cos) > 0.3 ? cos : cos < 0 ? -0.3 : 0.3)));
  across = Math.abs(along) > b.long ? passing(a, b, along, across) : across + beside * sin; // 横に並んでからは、いまの形で見る
  const far = Math.abs(along + beside * cos),
    near = smooth(clamp((6.5 - far) / 5));
  const memo = state?.get(a.i);
  if (!near) {
    if (memo?.evade?.n === b.n) memo.evade = null;
    return null;
  }
  // 交わる向きに進む乗り物には寄らない（足を止めて待つ）
  const heedful = b.motion.stride ? smooth(clamp((Math.abs(cos) - 0.5) / 0.4)) : 1;
  if (!heedful) return null;
  const need = b.half + BODY,
    mate = a.beside || 0; // 並んで歩く連れの、左（正）か右（負）への出っぱり。連れも、乗り物の外へ出るまで寄る
  const right = Math.min(0, across - need - Math.max(0, mate)), // 右へ寄る量（負）と、左へ寄る量（正）
    left = Math.max(0, across + need + Math.max(0, -mate));
  if (!right || !left) return null; // もう離れている
  const lack = (x) => Math.max(0, a.room[0] - YIELD - x, x - a.room[1] - YIELD);
  let side = Math.abs(lack(right) - lack(left)) > 0.12 ? (lack(right) < lack(left) ? -1 : 1) : -right < left ? -1 : 1;
  if (memo) {
    if (memo.evade?.n === b.n) side = memo.evade.side;
    else memo.evade = { n: b.n, side };
  }
  const want = Math.abs(side < 0 ? right : left);
  if (lack(side * want) > 0 || want > Math.max(-a.room[0], a.room[1])) a.give = Math.max(a.give || 0, YIELD);
  return { a, side, want: want * near * heedful };
}

export function makeRoom(actors, state = null) {
  const pairs = [],
    alone = [];
  for (const a of actors) {
    a.shift = 0;
    a.give = 0;
    a.moves = !!a.room && a.motion?.tx != null;
    // 馬を待つ間は、横へも動かない（足を止めたまま滑らないように）。ほかの人からは、立っている人と同じに見る。別の馬や車が来たら、よける
    const s = a.moves ? state?.get(a.i) : null;
    if (s?.steed == null || s.seen !== true) continue;
    if (actors.some((b) => (b.vehicle || b.steed) && b.i !== s.steed && Math.hypot(b.x - a.x, b.y - a.y) < 4 + 2 * b.motion.speed)) continue;
    a.shift = s.side[1] * a.motion.tx - s.side[0] * a.motion.ty;
    a.moves = false;
  }
  // 並んで歩く 2 人は、1 つの幅として見る。beside は、道の軸から見た、連れのいる側（左が正）の出っぱり
  const duo = new Map();
  for (const c of actors) if (c.path?.tsure != null) duo.set(c.path.tsure, c);
  for (const a of duo.size ? actors : []) {
    const c = duo.get(a.i);
    a.beside = c && a.moves ? -c.path.side * (a.motion.ty * Math.cos(a.yaw) + a.motion.tx * Math.sin(a.yaw)) : 0;
    if (c) c.lead = a;
  }
  for (const a of actors) {
    if (!a.moves) continue;
    const m = a.motion;
    for (const b of actors) {
      // 口取りは馬の幅に含める。並んで歩く連れは、よけない
      if (a === b || b.groom || b.path?.tsure === a.i || (b.lead?.moves && b.lead.axis === a.axis)) continue;
      let dx = b.x - a.x,
        dy = b.y - a.y;
      if (b.steed && !b.steed.straight && a.axis !== b.axis) {
        // 辻を曲がって来る馬は、いちばん近くを通るときの所で、どちらへ寄るかを決める（曲がった馬の前を、横切らないように）
        const q = b.steed.soon.reduce((p, r) => (Math.hypot(r.x - a.x, r.y - a.y) < Math.hypot(p.x - a.x, p.y - a.y) ? r : p));
        [dx, dy] = [q.x - a.x, q.y - a.y];
      }
      if (Math.abs(dx) > 9 || Math.abs(dy) > 9) continue;
      if (b.path?.play && b.motion?.play) {
        // 走って遊ぶ子の輪は、輪ごとよける（輪の中を通り抜けない）。輪は楕円で、長い方が turn の向き。
        const [px, py] = b.path.play,
          size = b.path.size ?? 1,
          c = Math.cos(b.path.turn ?? 0),
          s = Math.sin(b.path.turn ?? 0);
        const span = (ux, uy) => size * Math.hypot(2.72 * (c * ux + s * uy), 1.86 * (c * uy - s * ux));
        const far = m.tx * (px - a.x) + m.ty * (py - a.y),
          off = m.tx * (py - a.y) - m.ty * (px - a.x); // 輪のまん中が左なら正
        const want = smooth(clamp((span(m.tx, m.ty) + 3.2 - Math.abs(far)) / 2)) * (span(-m.ty, m.tx) + 0.55) - Math.abs(off);
        if (want > 0) alone.push({ a, side: off >= 0 ? -1 : 1, want });
        continue;
      }
      const along = m.tx * dx + m.ty * dy,
        across = m.tx * dy - m.ty * dx; // 線の左が正
      if (b.vehicle) {
        const side = aside(a, b, along, across, state);
        if (side) alone.push(side);
        continue;
      }
      const reach = b.horse ? Math.max(9, 3 * (b.motion?.speed ?? 0)) : 6.4;
      const near = smooth(clamp((reach - Math.abs(along)) / (reach - 1.2)));
      if (!near) continue;
      const ranked = !b.horse && rankOf(a) !== rankOf(b);
      // 引く馬は、人の左どなりにいる。馬のいる側を通る人は、荷の張り出しの分まで離れる
      const flank = b.steed && dx * Math.cos(b.yaw) - dy * Math.sin(b.yaw) > 0 ? BESIDE_STEED : 0;
      const need =
        near *
        fade(b.motion, 1.6) *
        (b.horse ? Math.max(HORSE, flank) + SWEEP * (1 - smooth(clamp((b.motion?.edge ?? 9) / 3.2))) : ranked ? LORD : CLEAR);
      if (ranked && rankOf(a) < rankOf(b)) a.give = SQUEEZE;
      if (b.steed) a.give = Math.max(a.give, SHRINK);
      if (a.axis != null && a.axis === b.axis && b.lane != null) {
        // 同じ道。2 人とも寄れる組は 1 回だけ数える。
        if (b.moves && a.i > b.i) continue;
        const above = a.lane > b.lane || (a.lane === b.lane && a.i < b.i) ? 1 : -1;
        const wide = Math.max(0, -above * (a.beside || 0)) + Math.max(0, above * (b.beside || 0));
        pairs.push({ a, b, above, need: need + wide * near });
        continue;
      }
      // 別の道の相手や、立っている人。相手のいる側の反対へ、足りないぶんだけ寄る。相手も寄るなら半分ずつ。
      // 真正面に近い相手は、近づいてから左右を決める（遠いうちに決めると、道の曲がりで左右が入れ替わる）。
      // 向かい合って歩いて来て、線がほとんど重なっている 2 人は、どちらも自分の左へ寄る（左右が決まらないと、よけずにぶつかる）。
      const facing = b.moves && b.motion.stride && m.stride ? Math.max(0, -Math.cos(a.yaw - b.yaw)) : 0,
        left = facing > 0.5 && Math.abs(across) < 0.12 ? (0.12 - Math.abs(across)) * Math.sign(m.tx * Math.sin(a.yaw) + m.ty * Math.cos(a.yaw)) : 0;
      const side = -Math.max(-1, Math.min(1, (across - left) / (0.12 + 0.1 * Math.abs(along))));
      // 相手も寄るなら半分ずつ。士分と町の人では、町の人が全部寄る（士分は、動けない相手だけをよける）。
      const mutual = b.moves ? heed(b, a) : 0,
        share = !ranked ? 0.5 : rankOf(a) < rankOf(b) ? 0 : 1;
      const want = (need - Math.abs(across)) * Math.abs(side) * heed(a, b) * (1 - share * mutual);
      if (want > 0) alone.push({ a, side: Math.sign(side), want, steed: !!b.steed });
    }
  }
  const fit = (a) => (a.shift = Math.max(a.room[0] - (a.give || 0), Math.min(a.room[1] + (a.give || 0), a.shift)));
  for (let round = 0; round < ROUNDS; round++) {
    for (const { a, b, above, need } of pairs) {
      const gap = () => Math.min(need - above * (a.lane + a.shift - b.lane - b.shift), 2 * need);
      const short = gap();
      if (short <= 0) continue;
      if (b.moves && rankOf(a) !== rankOf(b)) {
        // 士分と町の人。町の人が先に寄れるだけ寄り、足りないぶんだけ士分が寄る。
        const low = rankOf(a) < rankOf(b);
        if (low) a.shift += above * short;
        else b.shift -= above * short;
        fit(low ? a : b);
        const rest = gap();
        if (rest > 0) {
          if (low) b.shift -= above * rest;
          else a.shift += above * rest;
          fit(low ? b : a);
        }
        continue;
      }
      const part = b.moves ? 0.5 : 1;
      a.shift += above * short * part;
      fit(a);
      if (b.moves) {
        b.shift -= above * short * part;
        fit(b);
      }
    }
    for (const { a, side, want } of alone) {
      const short = want - side * a.shift;
      if (short <= 0) continue;
      a.shift += side * short;
      fit(a);
    }
  }
  // 馬の体からの間は、人どうしの間より先に取る
  for (const { a, b, above, need } of pairs) {
    const short = b.steed ? need - above * (a.lane + a.shift - b.lane) : 0;
    if (short > 0) (a.shift += above * short), fit(a);
  }
  for (const { a, side, want, steed } of alone)
    if (steed && want > side * a.shift) (a.shift = side * want), fit(a);
  for (const a of actors) {
    if (!a.shift) continue;
    a.x -= a.shift * a.motion.ty;
    a.y += a.shift * a.motion.tx;
  }
}
