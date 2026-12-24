/**
 * Pool table physics for the hero. Pure maths, no rendering.
 *
 * Units are inches and seconds. The table is a regulation 7-footer (78 x 39
 * playing surface), long axis on x, centred on the origin. Balls carry a
 * linear velocity (vx, vz) and a rolling velocity (ux, uz); cloth friction
 * pulls the two together, which is what gives natural follow after a hit.
 */

export const TABLE = { hx: 39, hz: 19.5, r: 1.125 };

const R = TABLE.r;
const SLIDE = 77; // sliding friction, in/s²
const ROLL = 7.5; // rolling resistance, in/s²
const BALL_E = 0.95;
const RAIL_E = 0.76;
const STEP = 1 / 600;

/** Where the cushions stop, measured from the pocket along each rail. */
const CORNER_GAP = 3.3;
const SIDE_GAP = 2.75;

export const POCKETS = [
  { x: -39.7, z: -20.2, cap: 2.5 },
  { x: 0, z: -21.3, cap: 2.35 },
  { x: 39.7, z: -20.2, cap: 2.5 },
  { x: -39.7, z: 20.2, cap: 2.5 },
  { x: 0, z: 21.3, cap: 2.35 },
  { x: 39.7, z: 20.2, cap: 2.5 },
];

/** Cushion tips a ball can rattle against. */
const JAWS = [];
for (const sx of [-1, 1])
  for (const sz of [-1, 1]) {
    JAWS.push({ x: sx * (39 - CORNER_GAP), z: sz * 19.5 });
    JAWS.push({ x: sx * 39, z: sz * (19.5 - CORNER_GAP) });
    JAWS.push({ x: sx * SIDE_GAP, z: sz * 19.5 });
  }

/** Small deterministic generator so the opening break always looks the same. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class PoolSim {
  constructor(seed = 8) {
    this.rand = seeded(seed);
    this.balls = Array.from({ length: 16 }, (_, n) => ({
      n, x: 0, z: 0, vx: 0, vz: 0, ux: 0, uz: 0, in: false, pocket: null,
    }));
    this.acc = 0;
    this.rack();
  }

  rack() {
    // 8 in the middle, a solid and a stripe in the back corners.
    const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 6, 13, 7, 14, 15];
    const gap = R * 2 + 0.012;
    let i = 0;
    for (let row = 0; row < 5; row++)
      for (let c = 0; c <= row; c++) {
        const b = this.balls[order[i++]];
        this.place(
          b,
          19.5 + row * gap * 0.866 + (this.rand() - 0.5) * 0.006,
          (c - row / 2) * gap + (this.rand() - 0.5) * 0.006,
        );
      }
    this.place(this.balls[0], -21, 3.5);
  }

  place(b, x, z) {
    Object.assign(b, { x, z, vx: 0, vz: 0, ux: 0, uz: 0, in: false, pocket: null });
  }

  /** Strike the cue ball toward (dx, dz) at `speed` in/s. */
  strike(dx, dz, speed, follow = 0) {
    const c = this.balls[0];
    const l = Math.hypot(dx, dz) || 1;
    c.vx = (dx / l) * speed;
    c.vz = (dz / l) * speed;
    c.ux = c.vx * follow;
    c.uz = c.vz * follow;
  }

  break() {
    const c = this.balls[0];
    this.strike(19.5 - c.x, 0.25 - c.z, 300, 0.2);
  }

  get still() {
    return this.balls.every((b) => b.in || (b.vx === 0 && b.vz === 0 && b.ux === 0 && b.uz === 0));
  }

  get remaining() {
    return this.balls.filter((b) => b.n && !b.in).length;
  }

  advance(dt) {
    this.acc += Math.min(dt, 0.05);
    while (this.acc >= STEP) {
      this.step(STEP);
      this.acc -= STEP;
    }
  }

  step(dt) {
    const bs = this.balls;
    for (const b of bs) {
      if (b.in) continue;
      const sx = b.vx - b.ux, sz = b.vz - b.uz;
      const slip = Math.hypot(sx, sz);
      if (slip > 3.5 * SLIDE * dt) {
        const k = (SLIDE * dt) / slip;
        b.vx -= sx * k; b.vz -= sz * k;
        b.ux += sx * k * 2.5; b.uz += sz * k * 2.5;
      } else {
        b.vx -= (sx * 2) / 7; b.vz -= (sz * 2) / 7;
        const v = Math.hypot(b.vx, b.vz);
        const f = v > ROLL * dt ? 1 - (ROLL * dt) / v : 0;
        b.vx *= f; b.vz *= f;
        b.ux = b.vx; b.uz = b.vz;
      }
      b.x += b.vx * dt;
      b.z += b.vz * dt;
    }

    for (let i = 0; i < 16; i++) {
      const a = bs[i];
      if (a.in) continue;
      for (let j = i + 1; j < 16; j++) {
        const b = bs[j];
        if (b.in) continue;
        const dx = b.x - a.x, dz = b.z - a.z;
        const d2 = dx * dx + dz * dz;
        if (d2 >= 4 * R * R || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, nz = dz / d;
        const push = (2 * R - d) / 2;
        a.x -= nx * push; a.z -= nz * push;
        b.x += nx * push; b.z += nz * push;
        const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
        if (rel <= 0) continue;
        const p = (rel * (1 + BALL_E)) / 2;
        a.vx -= p * nx; a.vz -= p * nz;
        b.vx += p * nx; b.vz += p * nz;
      }
    }

    for (const b of bs) if (!b.in) this.rails(b);
  }

  rails(b) {
    for (const p of POCKETS)
      if (Math.hypot(b.x - p.x, b.z - p.z) < p.cap) return this.pocket(b, p);

    const { hx, hz } = TABLE;
    const ax = Math.abs(b.x), az = Math.abs(b.z);
    if (az + R > hz && ax > SIDE_GAP && ax < hx - CORNER_GAP) {
      const s = Math.sign(b.z);
      b.z = s * (hz - R);
      if (b.vz * s > 0) this.bounce(b, 'z');
    }
    if (ax + R > hx && az < hz - CORNER_GAP) {
      const s = Math.sign(b.x);
      b.x = s * (hx - R);
      if (b.vx * s > 0) this.bounce(b, 'x');
    }
    for (const j of JAWS) {
      const dx = b.x - j.x, dz = b.z - j.z, d = Math.hypot(dx, dz);
      if (d >= R || d === 0) continue;
      const nx = dx / d, nz = dz / d, vn = b.vx * nx + b.vz * nz;
      b.x = j.x + nx * R; b.z = j.z + nz * R;
      if (vn < 0) {
        b.vx -= 1.6 * vn * nx; b.vz -= 1.6 * vn * nz;
        b.ux = b.vx * 0.6; b.uz = b.vz * 0.6;
      }
    }
    // Anything past the cushion line inside a mouth is on its way down.
    if (Math.abs(b.x) > hx + 1.6 || Math.abs(b.z) > hz + 2.4) {
      let best = POCKETS[0], bd = Infinity;
      for (const p of POCKETS) {
        const d = Math.hypot(b.x - p.x, b.z - p.z);
        if (d < bd) { bd = d; best = p; }
      }
      this.pocket(b, best);
    }
  }

  bounce(b, axis) {
    const t = axis === 'x' ? 'z' : 'x';
    b['v' + axis] *= -RAIL_E;
    b['v' + t] *= 0.96;
    b.ux = b.vx * 0.55;
    b.uz = b.vz * 0.55;
  }

  pocket(b, p) {
    b.in = true;
    b.pocket = p;
    b.vx = b.vz = b.ux = b.uz = 0;
  }

  /** Put the cue ball back in play after a scratch, clear of everything else. */
  spotCue() {
    for (let i = 0; i < 60; i++) {
      const x = -21 + (this.rand() - 0.5) * 24 * (i / 60);
      const z = (this.rand() - 0.5) * 26;
      if (this.balls.every((b) => !b.n || b.in || Math.hypot(b.x - x, b.z - z) > 3)) {
        this.place(this.balls[0], x, z);
        return;
      }
    }
    this.place(this.balls[0], -21, 0);
  }

  /** Is the lane between two points free of balls (other than those listed)? */
  clear(x1, z1, x2, z2, skip) {
    const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1;
    return this.balls.every((b) => {
      if (b.in || skip.includes(b.n)) return true;
      const t = Math.min(1, Math.max(0, ((b.x - x1) * dx + (b.z - z1) * dz) / l2));
      return Math.hypot(b.x - x1 - dx * t, b.z - z1 - dz * t) > 2 * R;
    });
  }

  /** Ghost-ball aiming: the most makeable shot on the table. */
  plan() {
    const c = this.balls[0];
    let best = null;
    const open = this.balls.filter((b) => b.n && !b.in);
    for (const b of open) {
      if (b.n === 8 && open.length > 1) continue;
      for (const p of POCKETS) {
        const px = p.x * 0.985, pz = p.z * 0.97;
        const bx = px - b.x, bz = pz - b.z, d2 = Math.hypot(bx, bz);
        // Side pockets only accept balls that come in fairly square.
        if (p.x === 0 && Math.abs(bz) / d2 < 0.55) continue;
        const gx = b.x - (bx / d2) * 2 * R, gz = b.z - (bz / d2) * 2 * R;
        if (Math.abs(gx) > 39 - R || Math.abs(gz) > 19.5 - R) continue;
        const cx = gx - c.x, cz = gz - c.z, d1 = Math.hypot(cx, cz);
        if (d1 < 0.5) continue;
        const cut = (cx * bx + cz * bz) / (d1 * d2);
        if (cut < 0.35) continue;
        if (!this.clear(c.x, c.z, gx, gz, [0, b.n])) continue;
        if (!this.clear(b.x, b.z, px, pz, [0, b.n])) continue;
        const score = cut / (22 + d1 + d2);
        if (!best || score > best.score)
          best = { score, dx: cx, dz: cz, speed: Math.min(170, (52 + 0.95 * d2 + 0.55 * d1) / Math.sqrt(cut)) };
      }
    }
    if (best) return best;
    const near = open.sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0];
    return near ? { dx: near.x - c.x, dz: near.z - c.z, speed: 120, score: 0 } : null;
  }
}
