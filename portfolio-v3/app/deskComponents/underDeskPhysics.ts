export interface Vec2 {
  x: number;
  y: number;
}

export interface BinBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  omega: number;
  mass: number;
  invMass: number;
  inertia: number;
  invInertia: number;
  width: number;
  height: number;
  comFracX: number;
  comFracY: number;
  wallR: number;
  // Local-space vertices relative to CoM
  tl: Vec2;
  tr: Vec2;
  bl: Vec2;
  br: Vec2;
  il: Vec2;
  ir: Vec2;
}

export interface BallBody {
  id: number;
  src: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  omega: number;
  mass: number;
  invMass: number;
  inertia: number;
  invInertia: number;
  radius: number;
  renderW: number;
  renderH: number;
}

export type ActiveGrab =
  | { kind: "bin"; localX: number; localY: number }
  | { kind: "ball"; index: number }
  | null;

interface PointerSample {
  x: number;
  y: number;
  t: number;
}

export interface UnderDeskWorld {
  width: number;
  height: number;
  ceilingY: number;
  floorY: number;
  leftWallX: number;
  rightWallX: number;
  bin: BinBody;
  balls: BallBody[];
  grab: ActiveGrab;
  pointerX: number;
  pointerY: number;
  pointerHistory: PointerSample[];
}

const GRAVITY = 2100;
const SUBSTEPS = 8;
const MAX_THROW_SPEED = 2400;
const MAX_GRAB_SPEED = 2200;

const BALL_SPECS = [
  {
    src: "/media/desk/paperball1.png",
    // 624x468, opaque ~63%x75%
    scaleX: 1.48,
    aspectH: 468 / 624,
  },
  {
    src: "/media/desk/paperball2.png",
    // 534x575, opaque ~85%
    scaleX: 1.16,
    aspectH: 575 / 534,
  },
  {
    src: "/media/desk/paperball3.png",
    // 970x1011, opaque ~100%
    scaleX: 1.04,
    aspectH: 1011 / 970,
  },
] as const;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function cross(ax: number, ay: number, bx: number, by: number): number {
  return ax * by - ay * bx;
}

function rotateVec(x: number, y: number, angle: number): Vec2 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: x * c - y * s, y: x * s + y * c };
}

function computeBinGeometry(width: number, height: number) {
  const binH = height * 0.36;
  const binW = binH * 0.808;
  const comFracX = 0.5;
  const comFracY = 0.56;
  const wallR = binW * 0.024;
  const mass = 6.0;
  const inertia = (mass * (binW * binW + binH * binH)) / 10;

  return {
    width: binW,
    height: binH,
    comFracX,
    comFracY,
    wallR,
    mass,
    invMass: 1 / mass,
    inertia,
    invInertia: 1 / inertia,
    tl: { x: -0.395 * binW, y: -0.375 * binH },
    tr: { x: 0.395 * binW, y: -0.375 * binH },
    bl: { x: -0.33 * binW, y: 0.355 * binH },
    br: { x: 0.33 * binW, y: 0.355 * binH },
    il: { x: -0.33 * binW, y: 0.305 * binH },
    ir: { x: 0.33 * binW, y: 0.305 * binH },
  };
}

function computeBallMetrics(binW: number, specIndex: number) {
  const radius = binW * 0.135;
  const spec = BALL_SPECS[specIndex];
  const renderW = 2 * radius * spec.scaleX;
  const renderH = renderW * spec.aspectH;
  const mass = 0.5;
  const inertia = 0.5 * mass * radius * radius;
  return {
    radius,
    renderW,
    renderH,
    mass,
    invMass: 1 / mass,
    inertia,
    invInertia: 1 / inertia,
  };
}

export function createUnderDeskWorld(
  width: number,
  height: number
): UnderDeskWorld {
  const safeW = Math.max(320, width);
  const safeH = Math.max(240, height);
  const ceilingY = safeH * 0.045;
  const floorY = safeH * 0.98;
  const leftWallX = 8;
  const rightWallX = safeW - 8;

  const binGeo = computeBinGeometry(safeW, safeH);
  const binX = Math.max(binGeo.width * 0.62, safeW * 0.15);
  const binY = floorY - (binGeo.bl.y + binGeo.wallR);

  const bin: BinBody = {
    x: binX,
    y: binY,
    vx: 0,
    vy: 0,
    angle: 0,
    omega: 0,
    ...binGeo,
  };

  const ballRadius = binGeo.width * 0.135;
  const initialBallOffsets: Vec2[] = [
    // Inside bin (left)
    {
      x: binX - ballRadius * 0.85,
      y: binY + binGeo.il.y - binGeo.wallR - ballRadius - 2,
    },
    // Inside bin (right)
    {
      x: binX + ballRadius * 0.85,
      y: binY + binGeo.ir.y - binGeo.wallR - ballRadius - 10,
    },
    // Outside on carpet floor to the right of bin
    {
      x: binX + binGeo.width * 0.72,
      y: floorY - ballRadius,
    },
  ];

  const balls: BallBody[] = BALL_SPECS.map((spec, idx) => {
    const m = computeBallMetrics(binGeo.width, idx);
    return {
      id: idx,
      src: spec.src,
      x: initialBallOffsets[idx].x,
      y: initialBallOffsets[idx].y,
      vx: 0,
      vy: 0,
      angle: idx === 0 ? -0.25 : idx === 1 ? 0.35 : 0.15,
      omega: 0,
      ...m,
    };
  });

  return {
    width: safeW,
    height: safeH,
    ceilingY,
    floorY,
    leftWallX,
    rightWallX,
    bin,
    balls,
    grab: null,
    pointerX: 0,
    pointerY: 0,
    pointerHistory: [],
  };
}

export function resizeWorld(
  world: UnderDeskWorld,
  newWidth: number,
  newHeight: number
): void {
  const safeW = Math.max(320, newWidth);
  const safeH = Math.max(240, newHeight);
  if (
    Math.abs(world.width - safeW) < 1 &&
    Math.abs(world.height - safeH) < 1
  ) {
    return;
  }

  const sx = safeW / world.width;
  const sy = safeH / world.height;

  world.width = safeW;
  world.height = safeH;
  world.ceilingY = safeH * 0.045;
  world.floorY = safeH * 0.98;
  world.leftWallX = 8;
  world.rightWallX = safeW - 8;

  const binGeo = computeBinGeometry(safeW, safeH);
  world.bin.x = clamp(
    world.bin.x * sx,
    world.leftWallX + binGeo.wallR,
    world.rightWallX - binGeo.wallR
  );
  world.bin.y = clamp(
    world.bin.y * sy,
    world.ceilingY + binGeo.wallR,
    world.floorY - binGeo.wallR
  );
  Object.assign(world.bin, binGeo);

  for (let i = 0; i < world.balls.length; i++) {
    const ball = world.balls[i];
    const m = computeBallMetrics(binGeo.width, i);
    Object.assign(ball, m);
    ball.x = clamp(
      ball.x * sx,
      world.leftWallX + ball.radius,
      world.rightWallX - ball.radius
    );
    ball.y = clamp(
      ball.y * sy,
      world.ceilingY + ball.radius,
      world.floorY - ball.radius
    );
  }
}

function recordPointerSample(world: UnderDeskWorld, x: number, y: number) {
  const now = performance.now();
  world.pointerX = x;
  world.pointerY = y;
  world.pointerHistory.push({ x, y, t: now });
  const cutoff = now - 75;
  while (world.pointerHistory.length > 2 && world.pointerHistory[0].t < cutoff) {
    world.pointerHistory.shift();
  }
}

function computeThrowVelocity(world: UnderDeskWorld): Vec2 {
  const hist = world.pointerHistory;
  if (hist.length < 2) return { x: 0, y: 0 };
  const first = hist[0];
  const last = hist[hist.length - 1];
  const dtSec = (last.t - first.t) / 1000;
  if (dtSec < 0.004) return { x: 0, y: 0 };

  let vx = (last.x - first.x) / dtSec;
  let vy = (last.y - first.y) / dtSec;
  const speed = Math.hypot(vx, vy);
  if (speed > MAX_THROW_SPEED) {
    const scale = MAX_THROW_SPEED / speed;
    vx *= scale;
    vy *= scale;
  }
  return { x: vx, y: vy };
}

export function startBinGrab(
  world: UnderDeskWorld,
  worldX: number,
  worldY: number
): void {
  const dx = worldX - world.bin.x;
  const dy = worldY - world.bin.y;
  const local = rotateVec(dx, dy, -world.bin.angle);
  world.grab = { kind: "bin", localX: local.x, localY: local.y };
  world.pointerHistory = [];
  recordPointerSample(world, worldX, worldY);
}

export function startBallGrab(
  world: UnderDeskWorld,
  index: number,
  worldX: number,
  worldY: number
): void {
  if (index < 0 || index >= world.balls.length) return;
  world.grab = { kind: "ball", index };
  world.pointerHistory = [];
  recordPointerSample(world, worldX, worldY);
}

export function updateGrabPointer(
  world: UnderDeskWorld,
  worldX: number,
  worldY: number
): void {
  if (!world.grab) return;
  recordPointerSample(world, worldX, worldY);
}

export function releaseGrab(world: UnderDeskWorld): void {
  if (!world.grab) return;
  const throwVel = computeThrowVelocity(world);

  if (world.grab.kind === "ball") {
    const ball = world.balls[world.grab.index];
    if (ball) {
      ball.vx = throwVel.x;
      ball.vy = throwVel.y;
      ball.omega = throwVel.x * 0.015;
    }
  } else {
    // Preserve angular swing momentum while damping extreme fling velocity
    const speed = Math.hypot(world.bin.vx, world.bin.vy);
    if (speed > MAX_THROW_SPEED * 0.75) {
      const scale = (MAX_THROW_SPEED * 0.75) / speed;
      world.bin.vx *= scale;
      world.bin.vy *= scale;
    }
  }

  world.grab = null;
  world.pointerHistory = [];
}

function solveBinCornerBounds(world: UnderDeskWorld): void {
  const bin = world.bin;
  const corners = [bin.tl, bin.tr, bin.bl, bin.br];
  const restitution = 0.22;
  const mu = 0.55;

  for (let i = 0; i < corners.length; i++) {
    const r = rotateVec(corners[i].x, corners[i].y, bin.angle);
    const cx = bin.x + r.x;
    const cy = bin.y + r.y;

    const contacts: { nx: number; ny: number; pen: number }[] = [];
    if (cy + bin.wallR > world.floorY) {
      contacts.push({ nx: 0, ny: -1, pen: cy + bin.wallR - world.floorY });
    }
    if (cy - bin.wallR < world.ceilingY) {
      contacts.push({ nx: 0, ny: 1, pen: world.ceilingY - (cy - bin.wallR) });
    }
    if (cx - bin.wallR < world.leftWallX) {
      contacts.push({ nx: 1, ny: 0, pen: world.leftWallX - (cx - bin.wallR) });
    }
    if (cx + bin.wallR > world.rightWallX) {
      contacts.push({ nx: -1, ny: 0, pen: cx + bin.wallR - world.rightWallX });
    }

    for (let j = 0; j < contacts.length; j++) {
      const { nx, ny, pen } = contacts[j];

      // Positional correction
      const corr = pen * 0.65;
      bin.x += nx * corr;
      bin.y += ny * corr;

      const vx = bin.vx - bin.omega * r.y;
      const vy = bin.vy + bin.omega * r.x;
      const vn = vx * nx + vy * ny;

      if (vn < 0) {
        const rn = cross(r.x, r.y, nx, ny);
        const kN = bin.invMass + bin.invInertia * rn * rn;
        const jn = (-(1 + restitution) * vn) / kN;

        bin.vx += jn * nx * bin.invMass;
        bin.vy += jn * ny * bin.invMass;
        bin.omega += rn * jn * bin.invInertia;

        // Coulomb friction along tangent
        const tx = -ny;
        const ty = nx;
        const vx2 = bin.vx - bin.omega * r.y;
        const vy2 = bin.vy + bin.omega * r.x;
        const vt = vx2 * tx + vy2 * ty;
        const rt = cross(r.x, r.y, tx, ty);
        const kT = bin.invMass + bin.invInertia * rt * rt;
        const jt = clamp(-vt / kT, -mu * jn, mu * jn);

        bin.vx += jt * tx * bin.invMass;
        bin.vy += jt * ty * bin.invMass;
        bin.omega += rt * jt * bin.invInertia;
      }
    }
  }
}

function solveBallBinSegment(
  ball: BallBody,
  bin: BinBody,
  localA: Vec2,
  localB: Vec2
): void {
  const ra = rotateVec(localA.x, localA.y, bin.angle);
  const rb = rotateVec(localB.x, localB.y, bin.angle);
  const ax = bin.x + ra.x;
  const ay = bin.y + ra.y;
  const bx = bin.x + rb.x;
  const by = bin.y + rb.y;

  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby;
  const t =
    abLenSq > 1e-6
      ? clamp(((ball.x - ax) * abx + (ball.y - ay) * aby) / abLenSq, 0, 1)
      : 0;

  const cx = ax + abx * t;
  const cy = ay + aby * t;

  let dx = ball.x - cx;
  let dy = ball.y - cy;
  let dist = Math.hypot(dx, dy);
  const minDist = ball.radius + bin.wallR;

  if (dist >= minDist) return;

  if (dist < 1e-5) {
    // Fallback normal perpendicular to segment
    const len = Math.sqrt(abLenSq) || 1;
    dx = -aby / len;
    dy = abx / len;
    dist = 1;
  }

  const nx = dx / dist;
  const ny = dy / dist;
  const pen = minDist - (dist === 1 && Math.hypot(ball.x - cx, ball.y - cy) < 1e-5 ? 0 : dist);

  const totalInvMass = ball.invMass + bin.invMass;
  const ballShare = ball.invMass / totalInvMass;
  const binShare = bin.invMass / totalInvMass;

  ball.x += nx * pen * ballShare;
  ball.y += ny * pen * ballShare;
  bin.x -= nx * pen * binShare;
  bin.y -= ny * pen * binShare;

  const rBinX = cx - bin.x;
  const rBinY = cy - bin.y;
  const rBallX = -ball.radius * nx;
  const rBallY = -ball.radius * ny;

  const vBinX = bin.vx - bin.omega * rBinY;
  const vBinY = bin.vy + bin.omega * rBinX;
  const vBallX = ball.vx - ball.omega * rBallY;
  const vBallY = ball.vy + ball.omega * rBallX;

  const rvx = vBallX - vBinX;
  const rvy = vBallY - vBinY;
  const vn = rvx * nx + rvy * ny;

  if (vn < 0) {
    const rBinN = cross(rBinX, rBinY, nx, ny);
    const rBallN = cross(rBallX, rBallY, nx, ny);
    const kN =
      ball.invMass +
      bin.invMass +
      rBinN * rBinN * bin.invInertia +
      rBallN * rBallN * ball.invInertia;
    const restitution = 0.36;
    const jn = (-(1 + restitution) * vn) / kN;

    ball.vx += jn * nx * ball.invMass;
    ball.vy += jn * ny * ball.invMass;
    ball.omega += rBallN * jn * ball.invInertia;

    bin.vx -= jn * nx * bin.invMass;
    bin.vy -= jn * ny * bin.invMass;
    bin.omega -= rBinN * jn * bin.invInertia;

    // Tangential friction
    const tx = -ny;
    const ty = nx;
    const vt = rvx * tx + rvy * ty;
    const rBinT = cross(rBinX, rBinY, tx, ty);
    const rBallT = cross(rBallX, rBallY, tx, ty);
    const kT =
      ball.invMass +
      bin.invMass +
      rBinT * rBinT * bin.invInertia +
      rBallT * rBallT * ball.invInertia;
    const mu = 0.45;
    const jt = clamp(-vt / kT, -mu * jn, mu * jn);

    ball.vx += jt * tx * ball.invMass;
    ball.vy += jt * ty * ball.invMass;
    ball.omega += rBallT * jt * ball.invInertia;

    bin.vx -= jt * tx * bin.invMass;
    bin.vy -= jt * ty * bin.invMass;
    bin.omega -= rBinT * jt * bin.invInertia;
  }
}

function solveBallBall(a: BallBody, b: BallBody): void {
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  let dist = Math.hypot(dx, dy);
  const minDist = a.radius + b.radius;

  if (dist >= minDist) return;

  if (dist < 1e-5) {
    dx = 1;
    dy = 0;
    dist = 1;
  }

  const nx = dx / dist;
  const ny = dy / dist;
  const pen = minDist - (dist === 1 && Math.hypot(b.x - a.x, b.y - a.y) < 1e-5 ? 0 : dist);

  const totalInvMass = a.invMass + b.invMass;
  a.x -= nx * pen * (a.invMass / totalInvMass);
  a.y -= ny * pen * (a.invMass / totalInvMass);
  b.x += nx * pen * (b.invMass / totalInvMass);
  b.y += ny * pen * (b.invMass / totalInvMass);

  const rAx = a.radius * nx;
  const rAy = a.radius * ny;
  const rBx = -b.radius * nx;
  const rBy = -b.radius * ny;

  const vAx = a.vx - a.omega * rAy;
  const vAy = a.vy + a.omega * rAx;
  const vBx = b.vx - b.omega * rBy;
  const vBy = b.vy + b.omega * rBx;

  const rvx = vBx - vAx;
  const rvy = vBy - vAy;
  const vn = rvx * nx + rvy * ny;

  if (vn < 0) {
    const restitution = 0.35;
    const jn = (-(1 + restitution) * vn) / totalInvMass;

    a.vx -= jn * nx * a.invMass;
    a.vy -= jn * ny * a.invMass;
    b.vx += jn * nx * b.invMass;
    b.vy += jn * ny * b.invMass;

    const tx = -ny;
    const ty = nx;
    const vt = rvx * tx + rvy * ty;
    const rAT = cross(rAx, rAy, tx, ty);
    const rBT = cross(rBx, rBy, tx, ty);
    const kT =
      a.invMass +
      b.invMass +
      rAT * rAT * a.invInertia +
      rBT * rBT * b.invInertia;
    const mu = 0.4;
    const jt = clamp(-vt / kT, -mu * jn, mu * jn);

    a.vx -= jt * tx * a.invMass;
    a.vy -= jt * ty * a.invMass;
    a.omega -= rAT * jt * a.invInertia;

    b.vx += jt * tx * b.invMass;
    b.vy += jt * ty * b.invMass;
    b.omega += rBT * jt * b.invInertia;
  }
}

function solveBallBounds(world: UnderDeskWorld, ball: BallBody): void {
  const applyBoundary = (
    nx: number,
    ny: number,
    pen: number,
    restitution: number,
    mu: number
  ) => {
    ball.x += nx * pen;
    ball.y += ny * pen;

    const rx = -ball.radius * nx;
    const ry = -ball.radius * ny;
    const vx = ball.vx - ball.omega * ry;
    const vy = ball.vy + ball.omega * rx;
    const vn = vx * nx + vy * ny;

    if (vn < 0) {
      const jn = (-(1 + restitution) * vn) / ball.invMass;
      ball.vx += jn * nx * ball.invMass;
      ball.vy += jn * ny * ball.invMass;

      const tx = -ny;
      const ty = nx;
      const vt = vx * tx + vy * ty;
      const rt = cross(rx, ry, tx, ty);
      const kT = ball.invMass + rt * rt * ball.invInertia;
      const jt = clamp(-vt / kT, -mu * jn, mu * jn);

      ball.vx += jt * tx * ball.invMass;
      ball.vy += jt * ty * ball.invMass;
      ball.omega += rt * jt * ball.invInertia;
    }
  };

  if (ball.y + ball.radius > world.floorY) {
    applyBoundary(0, -1, ball.y + ball.radius - world.floorY, 0.38, 0.55);
  }
  if (ball.y - ball.radius < world.ceilingY) {
    applyBoundary(0, 1, world.ceilingY - (ball.y - ball.radius), 0.3, 0.35);
  }
  if (ball.x - ball.radius < world.leftWallX) {
    applyBoundary(1, 0, world.leftWallX - (ball.x - ball.radius), 0.45, 0.4);
  }
  if (ball.x + ball.radius > world.rightWallX) {
    applyBoundary(-1, 0, ball.x + ball.radius - world.rightWallX, 0.45, 0.4);
  }
}

export function stepUnderDeskWorld(world: UnderDeskWorld, dt: number): void {
  const clampedDt = Math.min(0.033, Math.max(0.001, dt));
  const subDt = clampedDt / SUBSTEPS;
  const bin = world.bin;

  for (let s = 0; s < SUBSTEPS; s++) {
    // 1. Apply gravity and light air drag
    bin.vy += GRAVITY * subDt;
    bin.vx *= 0.9992;
    bin.vy *= 0.9992;
    bin.omega *= 0.997;

    for (let i = 0; i < world.balls.length; i++) {
      const b = world.balls[i];
      b.vy += GRAVITY * subDt;
      b.vx *= 0.999;
      b.vy *= 0.999;
      b.omega *= 0.997;
    }

    // 2. Apply active grab constraint
    if (world.grab?.kind === "bin") {
      // Exact 2D pin-joint constraint rotating bin around exact grab point
      const r = rotateVec(world.grab.localX, world.grab.localY, bin.angle);
      const anchorX = bin.x + r.x;
      const anchorY = bin.y + r.y;

      const vAnchorX = bin.vx - bin.omega * r.y;
      const vAnchorY = bin.vy + bin.omega * r.x;

      let dvx = (world.pointerX - anchorX) * (0.32 / subDt) - vAnchorX * 0.85;
      let dvy = (world.pointerY - anchorY) * (0.32 / subDt) - vAnchorY * 0.85;
      const dvMag = Math.hypot(dvx, dvy);
      if (dvMag > MAX_GRAB_SPEED) {
        const scale = MAX_GRAB_SPEED / dvMag;
        dvx *= scale;
        dvy *= scale;
      }

      const k11 = bin.invMass + bin.invInertia * r.y * r.y;
      const k22 = bin.invMass + bin.invInertia * r.x * r.x;
      const k12 = -bin.invInertia * r.x * r.y;
      const det = k11 * k22 - k12 * k12;

      if (Math.abs(det) > 1e-8) {
        const invDet = 1 / det;
        let jx = (k22 * dvx - k12 * dvy) * invDet;
        let jy = (-k12 * dvx + k11 * dvy) * invDet;

        const maxJ = bin.mass * 3200;
        const jMag = Math.hypot(jx, jy);
        if (jMag > maxJ) {
          const scale = maxJ / jMag;
          jx *= scale;
          jy *= scale;
        }

        bin.vx += jx * bin.invMass;
        bin.vy += jy * bin.invMass;
        bin.omega += cross(r.x, r.y, jx, jy) * bin.invInertia;
      }

      // Gentle swing damping while held
      bin.omega *= 0.996;
    } else if (world.grab?.kind === "ball") {
      const ball = world.balls[world.grab.index];
      if (ball) {
        let tvx = (world.pointerX - ball.x) * 28;
        let tvy = (world.pointerY - ball.y) * 28;
        const speed = Math.hypot(tvx, tvy);
        if (speed > MAX_GRAB_SPEED) {
          const scale = MAX_GRAB_SPEED / speed;
          tvx *= scale;
          tvy *= scale;
        }
        ball.vx = ball.vx * 0.25 + tvx * 0.75;
        ball.vy = ball.vy * 0.25 + tvy * 0.75;
        ball.omega *= 0.92;
      }
    }

    // 3. Integrate positions and angles
    bin.x += bin.vx * subDt;
    bin.y += bin.vy * subDt;
    bin.angle += bin.omega * subDt;

    for (let i = 0; i < world.balls.length; i++) {
      const b = world.balls[i];
      b.x += b.vx * subDt;
      b.y += b.vy * subDt;
      b.angle += b.omega * subDt;
    }

    // 4. Solve collisions
    solveBinCornerBounds(world);

    for (let i = 0; i < world.balls.length; i++) {
      const b = world.balls[i];
      // 3 capsule walls forming hollow U-shape (open top TL -> TR has NO collider)
      solveBallBinSegment(b, bin, bin.tl, bin.bl);
      solveBallBinSegment(b, bin, bin.tr, bin.br);
      solveBallBinSegment(b, bin, bin.il, bin.ir);
    }

    for (let i = 0; i < world.balls.length; i++) {
      for (let j = i + 1; j < world.balls.length; j++) {
        solveBallBall(world.balls[i], world.balls[j]);
      }
    }

    for (let i = 0; i < world.balls.length; i++) {
      solveBallBounds(world, world.balls[i]);
    }
  }

  // 5. Micro-rest damping when nearly stationary (prevents resting jitter)
  if (!world.grab) {
    if (
      Math.hypot(bin.vx, bin.vy) < 6 &&
      Math.abs(bin.omega) < 0.04
    ) {
      bin.vx *= 0.7;
      bin.vy *= 0.7;
      bin.omega *= 0.6;
    }
    for (let i = 0; i < world.balls.length; i++) {
      const b = world.balls[i];
      if (Math.hypot(b.vx, b.vy) < 8 && Math.abs(b.omega) < 0.08) {
        b.vx *= 0.75;
        b.vy *= 0.75;
        b.omega *= 0.65;
      }
    }
  }
}
