/** Mesa de pinball: física em coordenadas fixas de 400 × 700. */
export const W = 400, H = 700, R = 9;
export type Seg = [number, number, number, number, number]; // x1, y1, x2, y2, quique
export const WALLS: Seg[] = [
  [12, 560, 12, 130, .4], [12, 130, 34, 70, .4], [34, 70, 90, 30, .4], [90, 30, 190, 14, .4], [190, 14, 290, 24, .4], [290, 24, 355, 58, .4], [355, 58, 388, 130, .4],
  [388, 130, 388, 670, .4], [352, 170, 352, 670, .4], [352, 670, 388, 670, .1],
  [12, 560, 108, 632, .3], [352, 560, 256, 632, .3],
  // Defletores: tiram a bola rápida da parede e jogam para o meio da mesa.
  [12, 205, 46, 240, .8], [46, 240, 12, 300, .6], [352, 250, 320, 290, .8], [320, 290, 352, 345, .6],
];
export const GATE: Seg = [352, 170, 388, 128, .5];
export const SLINGS: Seg[] = [[58, 486, 100, 560, 1], [306, 486, 264, 560, 1]];
export const BUMPERS = [{ x: 128, y: 190, r: 27 }, { x: 250, y: 190, r: 27 }, { x: 189, y: 278, r: 27 }];
export const LETTERS = 'RONDA'.split('').map((l, i) => ({ l, x: 79 + i * 55, y: 95, r: 13 }));
export const PIVOTS = [{ x: 108, y: 634, rest: .48, up: -.5, len: 64 }, { x: 256, y: 634, rest: Math.PI - .48, up: Math.PI + .5, len: 64 }];

export type Table = {
  x: number; y: number; vx: number; vy: number; live: boolean; inLane: boolean;
  angle: number[]; press: boolean[]; charge: number; charging: boolean;
  score: number; balls: number; lit: boolean[]; mult: number; flash: number[]; over: boolean;
};
export type Sound = 'bumper' | 'sling' | 'target' | 'siren' | 'drain' | 'launch';

export const newTable = (): Table => ({ x: 370, y: 658, vx: 0, vy: 0, live: false, inLane: true, angle: [PIVOTS[0].rest, PIVOTS[1].rest], press: [false, false], charge: 0, charging: false, score: 0, balls: 3, lit: LETTERS.map(() => false), mult: 1, flash: [0, 0, 0], over: false });

export function release(t: Table): Sound | undefined {
  if (!t.charging) return;
  t.charging = false;
  if (t.live || t.over) return;
  t.live = true; t.vy = -(1120 + 430 * t.charge); t.charge = 0;
  return 'launch';
}

function hit(t: Table, [x1, y1, x2, y2, e]: Seg, pad = 0, sv?: { x: number; y: number; w: number }) {
  const dx = x2 - x1, dy = y2 - y1;
  const k = Math.max(0, Math.min(1, ((t.x - x1) * dx + (t.y - y1) * dy) / (dx * dx + dy * dy)));
  const cx = x1 + dx * k, cy = y1 + dy * k, d = Math.hypot(t.x - cx, t.y - cy), min = R + pad;
  if (d >= min || d === 0) return false;
  const nx = (t.x - cx) / d, ny = (t.y - cy) / d;
  t.x = cx + nx * min; t.y = cy + ny * min;
  const ux = sv ? -sv.w * (cy - sv.y) : 0, uy = sv ? sv.w * (cx - sv.x) : 0;
  const v = (t.vx - ux) * nx + (t.vy - uy) * ny;
  if (v >= 0) return false;
  t.vx -= (1 + e) * v * nx; t.vy -= (1 + e) * v * ny;
  return -v;
}

export function step(t: Table, dt: number, sound: (s: Sound) => void) {
  if (t.charging) t.charge = Math.min(1, t.charge + dt * 1.1);
  const n = 10, h = dt / n;
  for (let s = 0; s < n; s++) {
    const w = PIVOTS.map((p, i) => {
      const goal = t.press[i] && !t.over ? p.up : p.rest, was = t.angle[i];
      t.angle[i] += Math.max(-17 * h, Math.min(17 * h, goal - was));
      return (t.angle[i] - was) / h;
    });
    t.flash = t.flash.map((f) => Math.max(0, f - h * 4));
    if (!t.live) continue;
    t.vy += 900 * h;
    const speed = Math.hypot(t.vx, t.vy);
    if (speed > 1600) { t.vx *= 1600 / speed; t.vy *= 1600 / speed; }
    t.x += t.vx * h; t.y += t.vy * h;
    if (t.inLane && t.x < 340) t.inLane = false;
    for (const wall of WALLS) hit(t, wall);
    if (!t.inLane) hit(t, GATE);
    for (const sl of SLINGS) { const v = hit(t, sl, 2); if (v && v > 60) { const out = sl[0] < 200 ? 1 : -1; t.vx += out * 230; t.vy -= 130; t.score += 50 * t.mult; sound('sling'); } }
    PIVOTS.forEach((p, i) => hit(t, [p.x, p.y, p.x + Math.cos(t.angle[i]) * p.len, p.y + Math.sin(t.angle[i]) * p.len, .25], 7, { x: p.x, y: p.y, w: w[i] }));
    BUMPERS.forEach((b, i) => {
      const d = Math.hypot(t.x - b.x, t.y - b.y);
      if (d >= b.r + R || !d) return;
      const nx = (t.x - b.x) / d, ny = (t.y - b.y) / d;
      t.x = b.x + nx * (b.r + R); t.y = b.y + ny * (b.r + R);
      t.vx = nx * 520; t.vy = ny * 520; t.flash[i] = 1; t.score += 100 * t.mult; sound('bumper');
    });
    LETTERS.forEach((l, i) => {
      if (t.lit[i] || Math.hypot(t.x - l.x, t.y - l.y) >= l.r + R) return;
      t.lit[i] = true; t.score += 500 * t.mult; sound('target');
      if (t.lit.every(Boolean)) { t.lit = t.lit.map(() => false); t.mult = Math.min(5, t.mult + 1); t.score += 5000; sound('siren'); }
    });
    // Bola fraca que volta pela canaleta pode ser lançada de novo.
    if (t.inLane && t.y > 650 && Math.abs(t.vy) < 40) { t.live = false; t.x = 370; t.y = 658; t.vx = t.vy = 0; }
    if (t.y > H + 20) {
      sound('drain'); t.balls--; t.over = t.balls <= 0; t.live = false; t.inLane = true; t.x = 370; t.y = 658; t.vx = t.vy = 0; t.mult = 1;
    }
  }
}
