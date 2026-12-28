import {
  CUBE_COLOR_HEX,
  ELEVATION_HEIGHT,
  type CubeDirection,
  type CubeElevation,
  type CubeLaserSegment,
  type CubeProtocolEvent,
  type CubeProtocolState,
  type CubePushBlockState,
  type CubeRobotState,
  type CubeSyncBlockState
} from "../protocol.js";

const MAX_SPEED = 3.25;
const ACCEL = 24;
const FRICTION = 16;
const ICE_ACCEL = 6.5;
const ICE_FRICTION = 1.15;
const ICE_MAX_SPEED_MULT = 1.18;
const BLOCK_FRICTION = 14;
const BLOCK_ICE_FRICTION = 0.9;
export const CUBE_HALF = 0.35;
const BLOCK_HALF = 0.42;
const MIRROR_HALF = 0.42;
const SENSOR_HALF = 0.42;
const LASER_MUZZLE = 0.28;
const TURRET_HALF = 0.44;
const SUPPORT_HALF = 0.56;
const GRAVITY = 15.5;
const VOID_DEATH_Y = -1.65;
const BRIDGE_SPEED = 3.2;
const SPIKE_SPEED = 4.6;
const LIFT_SPEED = 1.9;
const SUBSTEP_S = 0.016;
const TELEPORT_ENTER_RADIUS = 0.38;
const TELEPORT_EXIT_RADIUS = 0.5;
const TELEPORT_CHARGE_MS = 420;
const PIGGYBACK_HEIGHT = 0.8;
const MAX_LASER_BOUNCES = 8;
const PROXIMITY_SPIKE_DEFAULT_RADIUS = 0.46;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function dirToAngleRad(dir: CubeDirection): number {
  switch (dir) {
    case "east": return 0;
    case "south": return Math.PI / 2;
    case "west": return Math.PI;
    case "north": return -Math.PI / 2;
  }
}

export function dirToVector(dir: CubeDirection): { x: number; z: number } {
  switch (dir) {
    case "east": return { x: 1, z: 0 };
    case "south": return { x: 0, z: 1 };
    case "west": return { x: -1, z: 0 };
    case "north": return { x: 0, z: -1 };
  }
}

function oppositeDir(dir: CubeDirection): CubeDirection {
  switch (dir) {
    case "east": return "west";
    case "west": return "east";
    case "north": return "south";
    case "south": return "north";
  }
}

function shortestAngleDiff(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export interface PhysicsOutcome {
  death: { kind: "fall" | "laser" | "spike" | "mine"; robot: CubeRobotState; x: number; z: number } | null;
  buttonPressedEvent: { x: number; z: number; colorHex: string } | null;
  teleportEvent: { x: number; z: number; colorHex: string } | null;
  crumbleEvent: { x: number; z: number; colorHex?: string } | null;
  bridgeLockEvent: { x: number; z: number; colorHex?: string } | null;
  mineArmEvent: { x: number; z: number; colorHex?: string } | null;
  explosionEvent: { x: number; z: number; colorHex?: string } | null;
  goalJustLocked: boolean;
  allGoalsHeld: boolean;
}

function surfaceYForElevation(elev: CubeElevation | undefined): number {
  return (elev ?? 0) * ELEVATION_HEIGHT;
}

interface SupportResult {
  supported: boolean;
  surfaceY: number;
  mover: CubeProtocolState["movers"][number] | null;
  syncCarrier: CubeSyncBlockState | null;
  carrier: CubeRobotState | null;
}

function findEntitySupport(
  state: CubeProtocolState,
  x: number,
  y: number,
  z: number,
  colorId: CubeRobotState["colorId"] | null,
  playerId: string | null,
  robots: CubeRobotState[]
): SupportResult {
  let bestY = -Infinity;
  let bestMover: CubeProtocolState["movers"][number] | null = null;
  let bestSync: CubeSyncBlockState | null = null;
  let bestCarrier: CubeRobotState | null = null;
  const maxStepUp = 0.36;

  const tryFloor = (sy: number): void => {
    if (sy > bestY) {
      bestY = sy;
      bestMover = null;
      bestSync = null;
      bestCarrier = null;
    }
  };

  // Standard tiles
  for (const t of state.tiles) {
    if (t.kind !== "standard") continue;
    const sy = surfaceYForElevation(t.elevation);
    if (sy <= y + maxStepUp && Math.abs(x - t.x) <= SUPPORT_HALF && Math.abs(z - t.z) <= SUPPORT_HALF) {
      tryFloor(sy);
    }
  }

  // Recessed trench floor slabs at Elevation -1: robots can safely drop down onto them,
  // while pushable crates (colorId === null) still lock flush at elevation y = 0 via canLockBridge.
  if (colorId !== null) {
    for (const t of state.tiles) {
      if (t.kind !== "trench") continue;
      const sy = surfaceYForElevation(t.elevation) - 0.76;
      if (sy <= y + maxStepUp && Math.abs(x - t.x) <= SUPPORT_HALF && Math.abs(z - t.z) <= SUPPORT_HALF) {
        tryFloor(sy);
      }
    }
  }

  // Retractable bridges
  for (const b of state.bridges) {
    if (b.progress <= 0.55) continue;
    const sy = surfaceYForElevation(b.elevation);
    if (sy <= y + maxStepUp && Math.abs(x - b.x) <= SUPPORT_HALF && Math.abs(z - b.z) <= SUPPORT_HALF) {
      tryFloor(sy);
    }
  }

  // Crumble tiles (solid while intact or shaking)
  for (const ct of state.crumbleTiles) {
    if (ct.state === "fallen") continue;
    const sy = surfaceYForElevation(ct.elevation);
    if (sy <= y + maxStepUp && Math.abs(x - ct.x) <= SUPPORT_HALF && Math.abs(z - ct.z) <= SUPPORT_HALF) {
      tryFloor(sy);
    }
  }

  // Conveyor belts
  for (const cv of state.conveyors) {
    const sy = surfaceYForElevation(cv.elevation);
    if (sy <= y + maxStepUp && Math.abs(x - cv.x) <= SUPPORT_HALF && Math.abs(z - cv.z) <= SUPPORT_HALF) {
      tryFloor(sy);
    }
  }

  // Ice tiles
  for (const it of state.iceTiles) {
    const sy = surfaceYForElevation(it.elevation);
    if (sy <= y + maxStepUp && Math.abs(x - it.x) <= SUPPORT_HALF && Math.abs(z - it.z) <= SUPPORT_HALF) {
      tryFloor(sy);
    }
  }

  // Sunk pushable blocks locked flush into trenches as bridges (passThroughColor phases through!)
  for (const pb of state.pushBlocks) {
    if (!pb.sunk) continue;
    if (pb.passThroughColor && colorId === pb.passThroughColor) continue;
    const sy = surfaceYForElevation(pb.elevation);
    if (sy <= y + maxStepUp && Math.abs(x - pb.x) <= SUPPORT_HALF && Math.abs(z - pb.z) <= SUPPORT_HALF) {
      tryFloor(sy);
    }
  }

  // Color-phase energy tiles (matching color stands safely; neutral pushBlocks ignore phase tiles)
  if (colorId !== null) {
    for (const pt of state.phaseTiles) {
      if (pt.color !== colorId) continue;
      const sy = surfaceYForElevation(pt.elevation);
      if (sy <= y + maxStepUp && Math.abs(x - pt.x) <= SUPPORT_HALF && Math.abs(z - pt.z) <= SUPPORT_HALF) {
        tryFloor(sy);
      }
    }
  }

  // Moving ferries
  for (const m of state.movers) {
    const sy = surfaceYForElevation(m.elevation);
    if (sy <= y + maxStepUp && Math.abs(x - m.x) <= SUPPORT_HALF && Math.abs(z - m.z) <= SUPPORT_HALF) {
      if (sy > bestY) {
        bestY = sy;
        bestMover = m;
        bestSync = null;
        bestCarrier = null;
      }
    }
  }

  // Synchronized / mirrored platform blocks
  for (const sb of state.syncBlocks) {
    if (sb.role !== "platform") continue;
    const sy = surfaceYForElevation(sb.elevation);
    if (sy <= y + maxStepUp && Math.abs(x - sb.x) <= SUPPORT_HALF && Math.abs(z - sb.z) <= SUPPORT_HALF) {
      if (sy > bestY) {
        bestY = sy;
        bestMover = null;
        bestSync = sb;
        bestCarrier = null;
      }
    }
  }

  // Vertical lifts
  for (const lift of state.lifts) {
    if (lift.height <= y + maxStepUp && Math.abs(x - lift.x) <= SUPPORT_HALF && Math.abs(z - lift.z) <= SUPPORT_HALF) {
      tryFloor(lift.height);
    }
  }

  // Piggyback carrying: elevated cube can ride on top of a lower alive teammate
  if (playerId !== null && y >= 0.45) {
    for (const other of robots) {
      if (other.playerId === playerId || !other.alive || other.falling) continue;
      const roofY = other.y + PIGGYBACK_HEIGHT;
      if (roofY <= y + 0.45 && Math.abs(x - other.x) <= 0.62 && Math.abs(z - other.z) <= 0.62) {
        if (roofY > bestY) {
          bestY = roofY;
          bestMover = null;
          bestSync = null;
          bestCarrier = other;
        }
      }
    }
  }

  return {
    supported: bestY > -Infinity,
    surfaceY: bestY > -Infinity ? bestY : 0,
    mover: bestMover,
    syncCarrier: bestSync,
    carrier: bestCarrier
  };
}

function findSupport(
  state: CubeProtocolState,
  r: CubeRobotState,
  robots: CubeRobotState[]
): SupportResult {
  return findEntitySupport(state, r.x, r.y, r.z, r.colorId, r.playerId, robots);
}

function findBlockSupport(state: CubeProtocolState, pb: CubePushBlockState): SupportResult {
  const colorId =
    pb.color === "red" || pb.color === "blue" || pb.color === "yellow" || pb.color === "green"
      ? pb.color
      : null;
  return findEntitySupport(state, pb.x, pb.y, pb.z, colorId, null, []);
}

export function isOnIce(state: CubeProtocolState, x: number, z: number, y: number): boolean {
  for (const it of state.iceTiles) {
    const sy = surfaceYForElevation(it.elevation);
    if (Math.abs(y - sy) <= 0.3 && Math.abs(x - it.x) <= 0.52 && Math.abs(z - it.z) <= 0.52) {
      return true;
    }
  }
  return false;
}

export function getActiveConveyorVelocity(
  state: CubeProtocolState,
  x: number,
  z: number,
  y: number
): { vx: number; vz: number } {
  let vx = 0;
  let vz = 0;
  let count = 0;
  for (const cv of state.conveyors) {
    if (!cv.active) continue;
    const sy = surfaceYForElevation(cv.elevation);
    if (Math.abs(y - sy) <= 0.3 && Math.abs(x - cv.x) <= 0.52 && Math.abs(z - cv.z) <= 0.52) {
      const vec = dirToVector(cv.effectiveDir);
      vx += vec.x * cv.speed;
      vz += vec.z * cv.speed;
      count++;
    }
  }
  if (count === 0) return { vx: 0, vz: 0 };
  return { vx: vx / count, vz: vz / count };
}

export function hasFloorSupport(state: CubeProtocolState, x: number, z: number): boolean {
  return findEntitySupport(state, x, 0, z, "red", "", []).supported;
}

function resolveStaticObstacles(
  state: CubeProtocolState,
  entity: { x: number; z: number; y: number; vx: number; vz: number },
  half: number
): void {
  const wallMin = 0.5 + half;
  for (const t of state.tiles) {
    const tY = surfaceYForElevation(t.elevation);
    const isWallAtTier = t.kind === "wall" && Math.abs(entity.y - tY) <= 0.55;
    const isHigherDeckCliff = t.kind === "standard" && tY > entity.y + 0.36;
    if (!isWallAtTier && !isHigherDeckCliff) continue;
    const dx = entity.x - t.x;
    const dz = entity.z - t.z;
    const ox = wallMin - Math.abs(dx);
    const oz = wallMin - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) {
        entity.x += dx >= 0 ? ox : -ox;
        entity.vx = 0;
      } else {
        entity.z += dz >= 0 ? oz : -oz;
        entity.vz = 0;
      }
    }
  }

  // Solid laser turret housings (at matching elevation)
  const turretMinDist = TURRET_HALF + half;
  for (const l of state.lasers) {
    if (Math.abs(entity.y - surfaceYForElevation(l.elevation)) > 0.55) continue;
    const dx = entity.x - l.x;
    const dz = entity.z - l.z;
    const ox = turretMinDist - Math.abs(dx);
    const oz = turretMinDist - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) {
        entity.x += dx >= 0 ? ox : -ox;
        entity.vx = 0;
      } else {
        entity.z += dz >= 0 ? oz : -oz;
        entity.vz = 0;
      }
    }
  }
}

function resolveWallCollision(state: CubeProtocolState, r: CubeRobotState): void {
  resolveStaticObstacles(state, r, CUBE_HALF);
}

function resolveCubeCollisions(state: CubeProtocolState, list: CubeRobotState[]): void {
  const minDist = CUBE_HALF * 2.02;
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (!a.alive || a.falling) continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      if (!b.alive || b.falling) continue;
      if (Math.abs(a.y - b.y) > 0.52) continue;

      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const ox = minDist - Math.abs(dx);
      const oz = minDist - Math.abs(dz);
      if (ox > 0 && oz > 0) {
        const pushX = ox < oz;
        const pen = pushX ? ox : oz;
        const sign = pushX ? (dx >= 0 ? 1 : -1) : (dz >= 0 ? 1 : -1);
        if (state.friendlyPush) {
          const aMoving = Math.hypot(a.inputX, a.inputY) > 0.1;
          const bMoving = Math.hypot(b.inputX, b.inputY) > 0.1;
          const aWeight = aMoving && !bMoving ? 0.25 : !aMoving && bMoving ? 0.75 : 0.5;
          const bWeight = 1 - aWeight;
          if (pushX) {
            a.x -= sign * pen * aWeight;
            b.x += sign * pen * bWeight;
          } else {
            a.z -= sign * pen * aWeight;
            b.z += sign * pen * bWeight;
          }
        } else {
          if (pushX) {
            a.x -= sign * pen * 0.5;
            b.x += sign * pen * 0.5;
          } else {
            a.z -= sign * pen * 0.5;
            b.z += sign * pen * 0.5;
          }
        }
      }
    }
  }
}

function resolveEntityVsFixedBox(
  entity: { x: number; z: number; vx: number; vz: number },
  entityHalf: number,
  bx: number,
  bz: number,
  boxHalf: number
): void {
  const minDist = entityHalf + boxHalf;
  const dx = entity.x - bx;
  const dz = entity.z - bz;
  const ox = minDist - Math.abs(dx);
  const oz = minDist - Math.abs(dz);
  if (ox > 0 && oz > 0) {
    if (ox < oz) {
      entity.x += dx >= 0 ? ox : -ox;
      entity.vx = 0;
    } else {
      entity.z += dz >= 0 ? oz : -oz;
      entity.vz = 0;
    }
  }
}

function resolvePushableBoxCollision(
  robot: CubeRobotState,
  box: { x: number; z: number; vx: number; vz: number },
  boxHalf: number,
  dt: number
): void {
  const minDist = CUBE_HALF + boxHalf;
  const dx = box.x - robot.x;
  const dz = box.z - robot.z;
  const ox = minDist - Math.abs(dx);
  const oz = minDist - Math.abs(dz);
  if (ox > 0 && oz > 0) {
    if (ox < oz) {
      const sign = dx >= 0 ? 1 : -1;
      box.x += sign * ox * 0.65;
      robot.x -= sign * ox * 0.35;
      if (Math.sign(robot.vx) === sign) {
        box.vx = robot.vx * 0.96 + sign * (ox * 0.45) / Math.max(0.01, dt * 8);
      }
      robot.vx *= 0.85;
    } else {
      const sign = dz >= 0 ? 1 : -1;
      box.z += sign * oz * 0.65;
      robot.z -= sign * oz * 0.35;
      if (Math.sign(robot.vz) === sign) {
        box.vz = robot.vz * 0.96 + sign * (oz * 0.45) / Math.max(0.01, dt * 8);
      }
      robot.vz *= 0.85;
    }
  }
}

function resolveOneWayGates(
  state: CubeProtocolState,
  entity: { x: number; z: number; y: number; vx: number; vz: number },
  prevX: number,
  prevZ: number,
  half: number
): void {
  for (const gate of state.oneWayGates) {
    if (!gate.active) continue;
    const gY = surfaceYForElevation(gate.elevation);
    if (Math.abs(entity.y - gY) > 0.55) continue;

    const n = dirToVector(gate.dir);
    // Lateral axis perpendicular to gate normal
    const lx = -n.z;
    const lz = n.x;
    const latNow = (entity.x - gate.x) * lx + (entity.z - gate.z) * lz;
    if (Math.abs(latNow) >= 0.5 + half - 0.04) continue;

    const prevProj = (prevX - gate.x) * n.x + (prevZ - gate.z) * n.z;
    const nowProj = (entity.x - gate.x) * n.x + (entity.z - gate.z) * n.z;
    // Block backwards crossing (moving opposite `dir`) at gate entry boundary
    if (prevProj >= -0.08 && nowProj < prevProj && nowProj < half) {
      const targetProj = Math.max(prevProj, half);
      const corr = targetProj - nowProj;
      entity.x += n.x * corr;
      entity.z += n.z * corr;
      const vn = entity.vx * n.x + entity.vz * n.z;
      if (vn < 0) {
        entity.vx -= n.x * vn;
        entity.vz -= n.z * vn;
      }
    }
  }
}

export function computeChannelActiveMap(state: CubeProtocolState): Record<string, boolean> {
  const active: Record<string, boolean> = {};
  for (const [ch, val] of Object.entries(state.channelToggles)) {
    active[ch] = Boolean(val);
  }
  const andGroups = new Map<string, { channelId: string; allPressed: boolean }>();
  for (const btn of state.buttons) {
    if (btn.mode !== "hold") continue;
    if (btn.andGroup) {
      const existing = andGroups.get(btn.andGroup);
      if (existing) {
        existing.allPressed = existing.allPressed && btn.pressed;
      } else {
        andGroups.set(btn.andGroup, { channelId: btn.channelId, allPressed: btn.pressed });
      }
    } else if (btn.pressed) {
      active[btn.channelId] = true;
    }
  }
  for (const grp of andGroups.values()) {
    if (grp.allPressed) {
      active[grp.channelId] = true;
    }
  }
  for (const ls of state.laserSensors) {
    if (ls.powered) {
      active[ls.channelId] = true;
    }
  }
  return active;
}

/** Exact 2D ray-vs-AABB slab intersection returning entry distance >= 0 or null. */
function rayAABB2D(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  cx: number,
  cz: number,
  half: number,
  maxDist: number
): number | null {
  let tMin = 0;
  let tMax = maxDist;

  if (Math.abs(dx) < 1e-8) {
    if (ox < cx - half || ox > cx + half) return null;
  } else {
    let t1 = (cx - half - ox) / dx;
    let t2 = (cx + half - ox) / dx;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dz) < 1e-8) {
    if (oz < cz - half || oz > cz + half) return null;
  } else {
    let t1 = (cz - half - oz) / dz;
    let t2 = (cz + half - oz) / dz;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  return tMin >= 0 && tMin <= maxDist ? tMin : null;
}

export function updateLaserRay(
  state: CubeProtocolState,
  laser: CubeProtocolState["lasers"][number],
  robots: CubeRobotState[],
  prevPositions?: ReadonlyMap<string, { x: number; z: number }>
): CubeRobotState | null {
  if (!laser.active) {
    laser.endX = laser.x;
    laser.endZ = laser.z;
    laser.blockedBy = "wall";
    laser.segments = [];
    return null;
  }

  let dx = Math.cos(laser.angleRad);
  let dz = Math.sin(laser.angleRad);
  let startX = laser.x + dx * LASER_MUZZLE;
  let startZ = laser.z + dz * LASER_MUZZLE;
  const maxDist = Math.hypot(state.gridCols, state.gridRows) + 2;

  const segments: CubeLaserSegment[] = [];
  let lastMirrorId: string | null = null;
  let finalEndX = startX;
  let finalEndZ = startZ;
  let finalBlockedBy: "wall" | "cube" | "edge" = "edge";
  let killedRobot: CubeRobotState | null = null;

  const laserY = surfaceYForElevation(laser.elevation);
  for (let bounce = 0; bounce < MAX_LASER_BOUNCES; bounce++) {
    let bestDist = maxDist;
    let hitKind: "edge" | "wall" | "cube" | "mirror" | "sensor" = "edge";
    let hitRobot: CubeRobotState | null = null;
    let hitMirror: CubeProtocolState["mirrors"][number] | null = null;
    let hitSensor: CubeProtocolState["laserSensors"][number] | null = null;

    // 1. Walls at matching elevation
    for (const t of state.tiles) {
      if (t.kind !== "wall") continue;
      if (Math.abs(surfaceYForElevation(t.elevation) - laserY) > 0.55) continue;
      if (bounce === 0 && t.x === laser.x && t.z === laser.z) continue;
      const d = rayAABB2D(startX, startZ, dx, dz, t.x, t.z, 0.5, bestDist);
      if (d !== null && d < bestDist) {
        bestDist = d;
        hitKind = "wall";
        hitRobot = null;
        hitMirror = null;
        hitSensor = null;
      }
    }

    // 2. Non-sunk pushable blocks at matching elevation
    for (const pb of state.pushBlocks) {
      if (pb.sunk || pb.falling || Math.abs(pb.y - laserY) > 0.55) continue;
      const d = rayAABB2D(startX, startZ, dx, dz, pb.x, pb.z, BLOCK_HALF, bestDist);
      if (d !== null && d < bestDist) {
        bestDist = d;
        hitKind = "wall";
        hitRobot = null;
        hitMirror = null;
        hitSensor = null;
      }
    }

    // 3. Synchronized shield blocks at matching elevation
    for (const sb of state.syncBlocks) {
      if (sb.role !== "shield" || Math.abs(surfaceYForElevation(sb.elevation) - laserY) > 0.55) continue;
      const d = rayAABB2D(startX, startZ, dx, dz, sb.x, sb.z, BLOCK_HALF, bestDist);
      if (d !== null && d < bestDist) {
        bestDist = d;
        hitKind = "wall";
        hitRobot = null;
        hitMirror = null;
        hitSensor = null;
      }
    }

    // 4. Mirrors at matching elevation (reflect ray 90 degrees)
    for (const m of state.mirrors) {
      if (m.id === lastMirrorId || Math.abs(surfaceYForElevation(m.elevation) - laserY) > 0.55) continue;
      const d = rayAABB2D(startX, startZ, dx, dz, m.x, m.z, MIRROR_HALF, bestDist);
      if (d !== null && d < bestDist) {
        bestDist = d;
        hitKind = "mirror";
        hitMirror = m;
        hitRobot = null;
        hitSensor = null;
      }
    }

    // 5. Laser receptor sensors at matching elevation
    for (const ls of state.laserSensors) {
      if (Math.abs(surfaceYForElevation(ls.elevation) - laserY) > 0.55) continue;
      const d = rayAABB2D(startX, startZ, dx, dz, ls.x, ls.z, SENSOR_HALF, bestDist);
      if (d !== null && d < bestDist) {
        bestDist = d;
        hitKind = "sensor";
        hitSensor = ls;
        hitRobot = null;
        hitMirror = null;
      }
    }

    // 6. Robots at matching elevation (exact ray-vs-AABB + swept midpoint/crossing)
    const hitHalf = CUBE_HALF + 0.04;
    for (const r of robots) {
      if (!r.alive || r.falling || Math.abs(r.y - laserY) > 0.55) continue;
      let d = rayAABB2D(startX, startZ, dx, dz, r.x, r.z, hitHalf, bestDist);
      if (d === null && prevPositions && bounce === 0) {
        const prev = prevPositions.get(r.playerId);
        if (prev) {
          const mx = (prev.x + r.x) * 0.5;
          const mz = (prev.z + r.z) * 0.5;
          d = rayAABB2D(startX, startZ, dx, dz, mx, mz, hitHalf, bestDist);
          if (d === null) {
            const pPrev = (prev.x - startX) * -dz + (prev.z - startZ) * dx;
            const pNow = (r.x - startX) * -dz + (r.z - startZ) * dx;
            if ((pPrev <= 0 && pNow >= 0) || (pPrev >= 0 && pNow <= 0)) {
              const denom = pNow - pPrev;
              const frac = Math.abs(denom) > 1e-6 ? clamp(-pPrev / denom, 0, 1) : 0;
              const cx = prev.x + (r.x - prev.x) * frac;
              const cz = prev.z + (r.z - prev.z) * frac;
              const along = (cx - startX) * dx + (cz - startZ) * dz;
              if (along >= 0 && along < bestDist) {
                d = Math.max(0, along - CUBE_HALF);
              }
            }
          }
        }
      }
      if (d !== null && d < bestDist) {
        bestDist = d;
        hitKind = "cube";
        hitRobot = r;
        hitMirror = null;
        hitSensor = null;
      }
    }

    if (hitKind === "mirror" && hitMirror) {
      segments.push({ startX, startZ, endX: hitMirror.x, endZ: hitMirror.z });
      finalEndX = hitMirror.x;
      finalEndZ = hitMirror.z;
      finalBlockedBy = "wall";
      const nextDx = hitMirror.orientation === "ne_sw" ? -dz : dz;
      const nextDz = hitMirror.orientation === "ne_sw" ? -dx : dx;
      dx = nextDx;
      dz = nextDz;
      startX = hitMirror.x + dx * 0.46;
      startZ = hitMirror.z + dz * 0.46;
      lastMirrorId = hitMirror.id;
      continue;
    }

    finalEndX = startX + dx * bestDist;
    finalEndZ = startZ + dz * bestDist;
    segments.push({ startX, startZ, endX: finalEndX, endZ: finalEndZ });

    if (hitKind === "sensor" && hitSensor) {
      finalBlockedBy = "wall";
      if (!hitSensor.colorFilter || hitSensor.colorFilter === "all" || laser.color === hitSensor.colorFilter) {
        hitSensor.powered = true;
      }
    } else if (hitKind === "cube" && hitRobot) {
      finalBlockedBy = "cube";
      if (laser.color === "all" || hitRobot.colorId !== laser.color) {
        killedRobot = hitRobot;
      }
    } else if (hitKind === "wall") {
      finalBlockedBy = "wall";
    } else {
      finalBlockedBy = "edge";
    }
    break;
  }

  laser.segments = segments;
  laser.endX = finalEndX;
  laser.endZ = finalEndZ;
  laser.blockedBy = finalBlockedBy;
  return killedRobot;
}

export function stepChamberPhysics(
  state: CubeProtocolState,
  deltaMs: number,
  _nowMs = 0
): PhysicsOutcome {
  const totalSec = clamp(deltaMs / 1000, 0, 0.12);
  const steps = Math.max(1, Math.ceil(totalSec / SUBSTEP_S));
  const dt = totalSec / steps;
  const robots = Object.values(state.robots);
  const prevPositions = new Map<string, { x: number; z: number }>();
  const prevBlockPositions = new Map<string, { x: number; z: number }>();

  let death: PhysicsOutcome["death"] = null;
  let buttonPressedEvent: PhysicsOutcome["buttonPressedEvent"] = null;
  let teleportEvent: PhysicsOutcome["teleportEvent"] = null;
  let crumbleEvent: PhysicsOutcome["crumbleEvent"] = null;
  let bridgeLockEvent: PhysicsOutcome["bridgeLockEvent"] = null;
  let mineArmEvent: PhysicsOutcome["mineArmEvent"] = null;
  let explosionEvent: PhysicsOutcome["explosionEvent"] = null;
  let goalJustLocked = false;
  let allGoalsHeld = false;

  for (let s = 0; s < steps; s++) {
    state.chamberElapsedMs += dt * 1000;
    for (const r of robots) {
      prevPositions.set(r.playerId, { x: r.x, z: r.z });
    }
    for (const pb of state.pushBlocks) {
      prevBlockPositions.set(pb.id, { x: pb.x, z: pb.z });
    }

    // 1. Update buttons (hold, toggle, multi-weight — counts robots, pushBlocks, sync shields & mirrors)
    for (const btn of state.buttons) {
      const btnY = surfaceYForElevation(btn.elevation);
      const req = btn.requiredWeight ?? 1;
      const padRadius = req > 1 ? 0.62 : 0.48;
      btn.wasPressed = btn.pressed;
      let weight = 0;
      let presser: CubeRobotState | null = null;

      for (const r of robots) {
        if (
          r.alive &&
          !r.falling &&
          Math.abs(r.y - btnY) <= 0.35 &&
          Math.abs(r.x - btn.x) <= padRadius &&
          Math.abs(r.z - btn.z) <= padRadius &&
          (!btn.colorFilter || r.colorId === btn.colorFilter)
        ) {
          weight += 1;
          if (!presser) presser = r;
        }
      }
      for (const pb of state.pushBlocks) {
        if (pb.sunk || pb.falling) continue;
        if (
          Math.abs(pb.y - btnY) <= 0.35 &&
          Math.abs(pb.x - btn.x) <= padRadius &&
          Math.abs(pb.z - btn.z) <= padRadius &&
          (!btn.colorFilter || pb.color === "all" || pb.color === btn.colorFilter)
        ) {
          weight += 1;
        }
      }
      for (const sb of state.syncBlocks) {
        if (sb.role !== "shield") continue;
        const sbY = surfaceYForElevation(sb.elevation);
        if (
          Math.abs(sbY - btnY) <= 0.35 &&
          Math.abs(sb.x - btn.x) <= padRadius &&
          Math.abs(sb.z - btn.z) <= padRadius &&
          !btn.colorFilter
        ) {
          weight += 1;
        }
      }
      for (const m of state.mirrors) {
        const mY = surfaceYForElevation(m.elevation);
        if (
          Math.abs(mY - btnY) <= 0.35 &&
          Math.abs(m.x - btn.x) <= padRadius &&
          Math.abs(m.z - btn.z) <= padRadius &&
          !btn.colorFilter
        ) {
          weight += 1;
        }
      }

      btn.currentWeight = weight;
      btn.pressed = weight >= req;
      if (btn.pressed && !btn.wasPressed) {
        buttonPressedEvent = {
          x: btn.x,
          z: btn.z,
          colorHex: btn.colorFilter ? CUBE_COLOR_HEX[btn.colorFilter] : "#cbd5e1"
        };
        if (presser) presser.switchesPressed += 1;
        if (btn.mode === "toggle") {
          state.channelToggles[btn.channelId] = !state.channelToggles[btn.channelId];
        }
      }
    }

    const chActive = computeChannelActiveMap(state);

    for (const cable of state.cables) {
      cable.active =
        state.buttons.some((b) => b.linkColor === cable.color && Boolean(chActive[b.channelId])) ||
        state.laserSensors.some((ls) => ls.linkColor === cable.color && ls.powered);
    }

    // 2. Dynamic environment states (conveyors, mirrorZones, oneWayGates, rotatable mirrors)
    for (const cv of state.conveyors) {
      if (cv.reverseOnChannel && cv.channelId) {
        cv.active = true;
        cv.effectiveDir = chActive[cv.channelId] ? oppositeDir(cv.dir) : cv.dir;
      } else if (cv.channelId) {
        const ch = Boolean(chActive[cv.channelId]);
        cv.active = cv.invert ? !ch : ch;
        cv.effectiveDir = cv.dir;
      } else {
        cv.active = true;
        cv.effectiveDir = cv.dir;
      }
    }
    for (const mz of state.mirrorZones) {
      if (mz.channelId) {
        const ch = Boolean(chActive[mz.channelId]);
        mz.active = mz.invert ? !ch : ch;
      } else {
        mz.active = true;
      }
    }
    for (const ow of state.oneWayGates) {
      if (ow.channelId) {
        const ch = Boolean(chActive[ow.channelId]);
        ow.active = ow.invert ? !ch : ch;
      } else {
        ow.active = true;
      }
    }
    for (const m of state.mirrors) {
      if (!m.rotatableChannelId) continue;
      const nowActive = Boolean(chActive[m.rotatableChannelId]);
      if (nowActive !== m.lastChannelActive) {
        m.orientation = m.orientation === "ne_sw" ? "nw_se" : "ne_sw";
        m.lastChannelActive = nowActive;
      }
    }

    // 3. Update bridges
    for (const b of state.bridges) {
      const target = chActive[b.channelId] ? !b.invert : Boolean(b.invert);
      b.extended = target;
      const goalVal = target ? 1 : 0;
      if (b.progress < goalVal) b.progress = Math.min(1, b.progress + dt * BRIDGE_SPEED);
      else if (b.progress > goalVal) b.progress = Math.max(0, b.progress - dt * BRIDGE_SPEED);
    }

    // 4. Update lifts (vertical platforms fromElevation <-> toElevation)
    for (const lift of state.lifts) {
      const raised = Boolean(chActive[lift.channelId]);
      lift.raised = raised;
      const minH = surfaceYForElevation(lift.fromElevation ?? 0);
      const maxH = surfaceYForElevation(lift.toElevation ?? 1);
      const targetH = raised ? maxH : minH;
      if (lift.height < targetH) lift.height = Math.min(targetH, lift.height + dt * LIFT_SPEED);
      else if (lift.height > targetH) lift.height = Math.max(targetH, lift.height - dt * LIFT_SPEED);
    }

    // 5. Update moving ferries (switch, auto, or movement-linked)
    for (const m of state.movers) {
      m.prevX = m.x;
      m.prevZ = m.z;
      if (m.linkedSlot !== undefined && m.linkedAxis) {
        const effectiveSlot = m.linkedSlot % Math.max(1, state.playerCount);
        const driver = robots.find((r) => r.slot === effectiveSlot && r.alive);
        if (driver) {
          const minV = m.linkedMin ?? 0;
          const maxV = m.linkedMax ?? 1;
          const coord = m.linkedAxis === "x" ? driver.x : driver.z;
          const targetProg = clamp((coord - minV) / Math.max(0.01, maxV - minV), 0, 1);
          m.progress += (targetProg - m.progress) * clamp(dt * 8, 0, 1);
        }
      } else {
        const isActive = Boolean(chActive[m.channelId]);
        if (m.auto) {
          if (isActive) {
            m.progress += m.direction * m.speed * dt;
            if (m.progress >= 1) { m.progress = 1; m.direction = -1; }
            if (m.progress <= 0) { m.progress = 0; m.direction = 1; }
          }
        } else {
          const target = isActive ? 1 : 0;
          if (m.progress < target) m.progress = Math.min(1, m.progress + m.speed * dt);
          else if (m.progress > target) m.progress = Math.max(0, m.progress - m.speed * dt);
        }
      }
      if (m.waypoints && m.waypoints.length >= 2) {
        const segCount = m.waypoints.length - 1;
        const scaled = clamp(m.progress, 0, 1) * segCount;
        const segIdx = Math.min(segCount - 1, Math.floor(scaled));
        const f = scaled - segIdx;
        const a = m.waypoints[segIdx];
        const b = m.waypoints[segIdx + 1];
        m.x = a.x + (b.x - a.x) * f;
        m.z = a.z + (b.z - a.z) * f;
      } else {
        const eased = m.progress * m.progress * (3 - 2 * m.progress);
        m.x = m.fromX + (m.toX - m.fromX) * eased;
        m.z = m.fromZ + (m.toZ - m.fromZ) * eased;
      }
    }

    // 6. Update synchronized / mirrored blocks (X, Z, or full XY mirror)
    for (const sb of state.syncBlocks) {
      sb.prevX = sb.x;
      sb.prevZ = sb.z;
      const effSlot = sb.linkedSlot % Math.max(1, state.playerCount);
      const driver = robots.find((r) => r.slot === effSlot && r.alive);
      if (driver) {
        const dx = driver.x - sb.anchorPlayerX;
        const dz = driver.z - sb.anchorPlayerZ;
        const targetX =
          sb.axis === "z" ? sb.originX : clamp(sb.originX + dx * sb.scaleX, sb.minX, sb.maxX);
        const targetZ =
          sb.axis === "x" ? sb.originZ : clamp(sb.originZ + dz * sb.scaleZ, sb.minZ, sb.maxZ);
        const blend = clamp(dt * 12, 0, 1);
        sb.x += (targetX - sb.x) * blend;
        sb.z += (targetZ - sb.z) * blend;
        if (sb.role === "shield") {
          const temp = { x: sb.x, z: sb.z, y: surfaceYForElevation(sb.elevation), vx: 0, vz: 0 };
          resolveStaticObstacles(state, temp, BLOCK_HALF);
          sb.x = temp.x;
          sb.z = temp.z;
        }
      }
    }

    // 7. Update crumble tiles (intact -> shaking -> fallen -> optional respawn)
    for (const ct of state.crumbleTiles) {
      const ctY = surfaceYForElevation(ct.elevation);
      if (ct.state === "intact") {
        const someoneOn =
          robots.some(
            (r) =>
              r.alive &&
              !r.falling &&
              Math.abs(r.y - ctY) <= 0.35 &&
              Math.abs(r.x - ct.x) <= SUPPORT_HALF &&
              Math.abs(r.z - ct.z) <= SUPPORT_HALF
          ) ||
          state.pushBlocks.some(
            (pb) =>
              !pb.sunk &&
              !pb.falling &&
              Math.abs(pb.y - ctY) <= 0.35 &&
              Math.abs(pb.x - ct.x) <= SUPPORT_HALF &&
              Math.abs(pb.z - ct.z) <= SUPPORT_HALF
          );
        if (someoneOn) {
          ct.state = "shaking";
          ct.timerMs = ct.crumbleDelayMs;
        }
      } else if (ct.state === "shaking") {
        ct.timerMs -= dt * 1000;
        if (ct.timerMs <= 0) {
          ct.state = "fallen";
          ct.timerMs = ct.respawnMs ?? 0;
          crumbleEvent = { x: ct.x, z: ct.z, colorHex: "#f59e0b" };
        }
      } else if (ct.state === "fallen" && ct.respawnMs !== null && ct.respawnMs > 0) {
        ct.timerMs -= dt * 1000;
        if (ct.timerMs <= 0) {
          ct.state = "intact";
          ct.timerMs = 0;
        }
      }
    }

    // 8. Move robots (mirror zones, ice physics, conveyors, mover/syncPlatform/piggyback carry)
    for (const r of robots) {
      if (!r.alive) continue;
      if (!r.falling) {
        const sup = findSupport(state, r, robots);
        if (sup.mover) {
          r.x += sup.mover.x - sup.mover.prevX;
          r.z += sup.mover.z - sup.mover.prevZ;
        } else if (sup.syncCarrier) {
          r.x += sup.syncCarrier.x - sup.syncCarrier.prevX;
          r.z += sup.syncCarrier.z - sup.syncCarrier.prevZ;
        } else if (sup.carrier) {
          const cPrev = prevPositions.get(sup.carrier.playerId);
          if (cPrev) {
            r.x += sup.carrier.x - cPrev.x;
            r.z += sup.carrier.z - cPrev.z;
          }
          r.carriedByPlayerId = sup.carrier.playerId;
        } else {
          r.carriedByPlayerId = null;
        }

        // Mirrored control zones
        let effInX = r.inputX;
        let effInY = r.inputY;
        let mirrored = false;
        for (const mz of state.mirrorZones) {
          if (!mz.active) continue;
          const mzY = surfaceYForElevation(mz.elevation);
          if (
            Math.abs(r.y - mzY) <= 0.35 &&
            Math.abs(r.x - mz.x) <= 0.5 &&
            Math.abs(r.z - mz.z) <= 0.5
          ) {
            mirrored = true;
            if (mz.invertX) effInX = -effInX;
            if (mz.invertY) effInY = -effInY;
          }
        }
        r.controlsMirrored = mirrored;

        // Ice vs normal friction/acceleration
        const onIce = isOnIce(state, r.x, r.z, r.y);
        const accel = onIce ? ICE_ACCEL : ACCEL;
        const fric = onIce ? ICE_FRICTION : FRICTION;
        const maxSpd = onIce ? MAX_SPEED * ICE_MAX_SPEED_MULT : MAX_SPEED;

        const targetVx = effInX * maxSpd;
        const targetVz = effInY * maxSpd;
        const rate = Math.hypot(effInX, effInY) > 0.05 ? accel : fric;
        const blend = clamp(rate * dt, 0, 1);
        r.vx += (targetVx - r.vx) * blend;
        r.vz += (targetVz - r.vz) * blend;

        const conv = getActiveConveyorVelocity(state, r.x, r.z, r.y);
        r.x += (r.vx + conv.vx) * dt;
        r.z += (r.vz + conv.vz) * dt;

        if (Math.hypot(r.vx, r.vz) > 0.18) {
          r.facingRad = Math.atan2(-r.vz, r.vx);
        }
      } else {
        r.vy -= GRAVITY * dt;
        r.y += r.vy * dt;
        r.x += r.vx * 0.45 * dt;
        r.z += r.vz * 0.45 * dt;
        if (r.y <= VOID_DEATH_Y && !death) {
          r.alive = false;
          death = { kind: "fall", robot: r, x: r.x, z: r.z };
        }
      }
    }

    // 9. Update pushable blocks (carrier, conveyors, ice slide, gravity)
    for (const pb of state.pushBlocks) {
      if (pb.sunk) continue;
      if (pb.falling) {
        pb.vy -= GRAVITY * dt;
        pb.y += pb.vy * dt;
        pb.x += pb.vx * 0.4 * dt;
        pb.z += pb.vz * 0.4 * dt;
        continue;
      }
      const sup = findBlockSupport(state, pb);
      if (sup.mover) {
        pb.x += sup.mover.x - sup.mover.prevX;
        pb.z += sup.mover.z - sup.mover.prevZ;
      } else if (sup.syncCarrier) {
        pb.x += sup.syncCarrier.x - sup.syncCarrier.prevX;
        pb.z += sup.syncCarrier.z - sup.syncCarrier.prevZ;
      }
      const onIce = isOnIce(state, pb.x, pb.z, pb.y);
      const fric = onIce ? BLOCK_ICE_FRICTION : BLOCK_FRICTION;
      const damp = Math.max(0, 1 - fric * dt);
      pb.vx *= damp;
      pb.vz *= damp;
      const conv = getActiveConveyorVelocity(state, pb.x, pb.z, pb.y);
      pb.x += (pb.vx + conv.vx) * dt;
      pb.z += (pb.vz + conv.vz) * dt;
    }

    // Apply mirror friction
    for (const m of state.mirrors) {
      if (!m.pushable) continue;
      const damp = Math.max(0, 1 - BLOCK_FRICTION * dt);
      m.vx *= damp;
      m.vz *= damp;
      m.x += m.vx * dt;
      m.z += m.vz * dt;
    }

    // 10. Resolve collisions: cube-cube, robot-vs-blocks/mirrors/syncShield, block-vs-block
    resolveCubeCollisions(state, robots);

    for (const r of robots) {
      if (!r.alive || r.falling) continue;
      for (const pb of state.pushBlocks) {
        if (pb.sunk || pb.falling || Math.abs(r.y - pb.y) > 0.52) continue;
        if (pb.passThroughColor && pb.passThroughColor === r.colorId) continue;
        resolvePushableBoxCollision(r, pb, BLOCK_HALF, dt);
      }
      for (const m of state.mirrors) {
        const mY = surfaceYForElevation(m.elevation);
        if (Math.abs(r.y - mY) > 0.52) continue;
        if (m.pushable) {
          resolvePushableBoxCollision(r, m, MIRROR_HALF, dt);
        } else {
          resolveEntityVsFixedBox(r, CUBE_HALF, m.x, m.z, MIRROR_HALF);
        }
      }
      for (const sb of state.syncBlocks) {
        if (sb.role !== "shield") continue;
        const sbY = surfaceYForElevation(sb.elevation);
        if (Math.abs(r.y - sbY) > 0.52) continue;
        resolveEntityVsFixedBox(r, CUBE_HALF, sb.x, sb.z, BLOCK_HALF);
      }
    }

    // PushBlock vs PushBlock, Walls, Turrets, OneWayGates, SyncShields
    for (let i = 0; i < state.pushBlocks.length; i++) {
      const a = state.pushBlocks[i];
      if (a.sunk || a.falling) continue;
      for (let j = i + 1; j < state.pushBlocks.length; j++) {
        const b = state.pushBlocks[j];
        if (b.sunk || b.falling || Math.abs(a.y - b.y) > 0.52) continue;
        const minDist = BLOCK_HALF * 2;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const ox = minDist - Math.abs(dx);
        const oz = minDist - Math.abs(dz);
        if (ox > 0 && oz > 0) {
          if (ox < oz) {
            const sign = dx >= 0 ? 1 : -1;
            a.x -= sign * ox * 0.5;
            b.x += sign * ox * 0.5;
          } else {
            const sign = dz >= 0 ? 1 : -1;
            a.z -= sign * oz * 0.5;
            b.z += sign * oz * 0.5;
          }
        }
      }
      resolveStaticObstacles(state, a, BLOCK_HALF);
      for (const sb of state.syncBlocks) {
        if (sb.role !== "shield" || Math.abs(a.y - surfaceYForElevation(sb.elevation)) > 0.52) continue;
        resolveEntityVsFixedBox(a, BLOCK_HALF, sb.x, sb.z, BLOCK_HALF);
      }
      const prevPb = prevBlockPositions.get(a.id);
      if (prevPb) {
        resolveOneWayGates(state, a, prevPb.x, prevPb.z, BLOCK_HALF);
      }
      const sup = findBlockSupport(state, a);
      if (!sup.supported) {
        const gx = Math.round(a.x);
        const gz = Math.round(a.z);
        const hasTrench = state.tiles.some(
          (t) =>
            t.kind === "trench" &&
            t.x === gx &&
            t.z === gz &&
            (t.elevation ?? 0) === (a.elevation ?? 0)
        );
        const anyTrenchInLevel = state.tiles.some((t) => t.kind === "trench");
        const canLockBridge =
          a.bridgeOnFall &&
          gx >= 0 &&
          gx < state.gridCols &&
          gz >= 0 &&
          gz < state.gridRows &&
          (hasTrench || !anyTrenchInLevel);
        if (canLockBridge) {
          a.x = gx;
          a.z = gz;
          a.y = surfaceYForElevation(a.elevation);
          a.vx = 0;
          a.vz = 0;
          a.vy = 0;
          a.sunk = true;
          bridgeLockEvent = { x: gx, z: gz, colorHex: a.colorHex };
        } else {
          a.falling = true;
          a.vy = -0.35;
        }
      } else if (sup.surfaceY < a.y - 0.18) {
        a.vy -= GRAVITY * dt;
        a.y = Math.max(sup.surfaceY, a.y + a.vy * dt);
        if (a.y <= sup.surfaceY + 0.01) a.vy = 0;
      } else {
        a.y = sup.surfaceY;
        a.vy = 0;
      }
    }

    // Pushable mirrors vs walls
    for (const m of state.mirrors) {
      if (!m.pushable) continue;
      const temp = { x: m.x, z: m.z, y: surfaceYForElevation(m.elevation), vx: m.vx, vz: m.vz };
      resolveStaticObstacles(state, temp, MIRROR_HALF);
      m.x = temp.x;
      m.z = temp.z;
      m.vx = temp.vx;
      m.vz = temp.vz;
    }

    // Resolve walls, one-way gates, elevation snap, drop-offs & void falls for robots
    for (const r of robots) {
      if (!r.alive || r.falling) continue;
      resolveWallCollision(state, r);
      const prevR = prevPositions.get(r.playerId);
      if (prevR) {
        resolveOneWayGates(state, r, prevR.x, prevR.z, CUBE_HALF);
      }
      const sup = findSupport(state, r, robots);
      if (!sup.supported) {
        r.falling = true;
        r.vy = -0.35;
        r.carriedByPlayerId = null;
      } else if (sup.surfaceY < r.y - 0.18) {
        r.vy -= GRAVITY * dt;
        r.y = Math.max(sup.surfaceY, r.y + r.vy * dt);
        if (r.y <= sup.surfaceY + 0.01) r.vy = 0;
      } else {
        r.y = sup.surfaceY;
        r.vy = 0;
      }
    }

    // 11. Teleporters (edge-triggered paired portals with charge delay & neutral default glow)
    for (const r of robots) {
      if (!r.alive || r.falling) continue;
      if (r.insideTeleporterId !== null) {
        r.teleportChargePadId = null;
        r.teleportChargeMs = 0;
        const stillInsideAny = state.teleporters.some((tp) => {
          const tpY = surfaceYForElevation(tp.elevation);
          return (
            Math.abs(r.y - tpY) <= 0.35 &&
            Math.abs(r.x - tp.x) <= TELEPORT_EXIT_RADIUS &&
            Math.abs(r.z - tp.z) <= TELEPORT_EXIT_RADIUS
          );
        });
        if (!stillInsideAny) {
          r.insideTeleporterId = null;
        }
        continue;
      }

      let chargingPad: (typeof state.teleporters)[number] | null = null;
      for (const tp of state.teleporters) {
        const tpY = surfaceYForElevation(tp.elevation);
        if (
          Math.abs(r.y - tpY) <= 0.35 &&
          Math.abs(r.x - tp.x) <= TELEPORT_ENTER_RADIUS &&
          Math.abs(r.z - tp.z) <= TELEPORT_ENTER_RADIUS &&
          (!tp.colorFilter || r.colorId === tp.colorFilter)
        ) {
          chargingPad = tp;
          break;
        }
      }

      if (!chargingPad) {
        r.teleportChargePadId = null;
        r.teleportChargeMs = 0;
        continue;
      }

      if (r.teleportChargePadId === chargingPad.id) {
        r.teleportChargeMs = (r.teleportChargeMs ?? 0) + dt * 1000;
      } else {
        r.teleportChargePadId = chargingPad.id;
        r.teleportChargeMs = dt * 1000;
      }

      if (r.teleportChargeMs >= TELEPORT_CHARGE_MS) {
        const dest = state.teleporters.find((o) => o.pairId === chargingPad.pairId && o.id !== chargingPad.id);
        if (dest) {
          r.x = dest.x;
          r.z = dest.z;
          r.y = surfaceYForElevation(dest.elevation);
          r.vx *= 0.2;
          r.vz *= 0.2;
          r.insideTeleporterId = dest.id;
          r.teleportChargePadId = null;
          r.teleportChargeMs = 0;
          prevPositions.set(r.playerId, { x: dest.x, z: dest.z });
          teleportEvent = {
            x: dest.x,
            z: dest.z,
            colorHex: chargingPad.colorFilter ? CUBE_COLOR_HEX[chargingPad.colorFilter] : "#e2e8f0"
          };
        }
      }
    }

    if (death) break;

    // 12. Update spikes (elevation-aware: instant-lethal proximity with swept check, timed, channel, unmarked zone)
    for (const sp of state.spikes) {
      const spY = surfaceYForElevation(sp.elevation);
      let extended = false;
      if (sp.triggerMode === "timed") {
        const period = sp.periodMs ?? 3200;
        const offset = sp.phaseOffsetMs ?? 0;
        const phase = ((state.chamberElapsedMs + offset) % period) / period;
        extended = phase >= 0.45;
      } else if (sp.triggerMode === "proximity") {
        const rad = Math.min(sp.proximityRadius ?? PROXIMITY_SPIKE_DEFAULT_RADIUS, 0.48);
        for (const r of robots) {
          if (!r.alive || r.falling || Math.abs(r.y - spY) >= 0.42) continue;
          const prev = prevPositions.get(r.playerId);
          const mx = prev ? (prev.x + r.x) * 0.5 : r.x;
          const mz = prev ? (prev.z + r.z) * 0.5 : r.z;
          const hitNow = Math.abs(r.x - sp.x) <= rad && Math.abs(r.z - sp.z) <= rad;
          const hitMid = Math.abs(mx - sp.x) <= rad && Math.abs(mz - sp.z) <= rad;
          if (hitNow || hitMid) {
            sp.active = true;
            sp.extend = 1;
            sp.armedAt = null;
            sp.holdUntil = state.chamberElapsedMs + 1100;
            r.alive = false;
            death = { kind: "spike", robot: r, x: r.x, z: r.z };
            break;
          }
        }
        if (death) break;
        if (sp.holdUntil !== null && sp.holdUntil !== undefined) {
          if (state.chamberElapsedMs < sp.holdUntil) {
            extended = true;
          } else {
            sp.holdUntil = null;
          }
        }
      } else if (sp.triggerMode === "zone") {
        const zones = sp.zoneTiles ?? [];
        const effectiveSlot = sp.zoneSlot !== undefined ? sp.zoneSlot % Math.max(1, state.playerCount) : null;
        extended = robots.some(
          (r) =>
            r.alive &&
            !r.falling &&
            Math.abs(r.y - spY) < 0.45 &&
            (effectiveSlot === null || r.slot === effectiveSlot) &&
            zones.some((zt) => Math.abs(r.x - zt.x) <= 0.48 && Math.abs(r.z - zt.z) <= 0.48)
        );
        if (sp.invert) extended = !extended;
      } else if (sp.channelId && sp.pulseMs && sp.pulseMs > 0) {
        const nowActive = Boolean(chActive[sp.channelId]);
        if (nowActive !== Boolean(sp.lastChannelActive)) {
          sp.lastChannelActive = nowActive;
          sp.holdUntil = state.chamberElapsedMs + sp.pulseMs;
        }
        if (sp.holdUntil !== null && sp.holdUntil !== undefined) {
          if (state.chamberElapsedMs < sp.holdUntil) {
            extended = true;
          } else {
            sp.holdUntil = null;
          }
        }
      } else if (sp.channelId) {
        const ch = Boolean(chActive[sp.channelId]);
        extended = sp.invert ? !ch : ch;
      }

      sp.active = extended;
      const target = extended ? 1 : 0;
      if (sp.extend < target) sp.extend = Math.min(1, sp.extend + dt * SPIKE_SPEED);
      else if (sp.extend > target) sp.extend = Math.max(0, sp.extend - dt * SPIKE_SPEED);

      if (sp.extend > 0.58) {
        for (const r of robots) {
          if (!r.alive || r.falling || Math.abs(r.y - spY) > 0.42) continue;
          if (Math.abs(r.x - sp.x) < 0.42 && Math.abs(r.z - sp.z) < 0.42) {
            r.alive = false;
            death = { kind: "spike", robot: r, x: r.x, z: r.z };
            break;
          }
        }
      }
      if (death) break;
    }

    if (death) break;

    // 13. Update proximity blast mines (with chain-arming)
    for (const mn of state.mines) {
      if (mn.state === "exploded") continue;
      const mY = surfaceYForElevation(mn.elevation);
      if (mn.state === "idle") {
        const triggered = robots.some(
          (r) =>
            r.alive &&
            !r.falling &&
            Math.abs(r.y - mY) <= 0.45 &&
            Math.hypot(r.x - mn.x, r.z - mn.z) <= mn.triggerRadius
        );
        if (triggered) {
          mn.state = "armed";
          mn.fuseRemainingMs = mn.fuseMs;
          mineArmEvent = { x: mn.x, z: mn.z, colorHex: "#ef4444" };
        }
      } else if (mn.state === "armed") {
        mn.fuseRemainingMs -= dt * 1000;
        if (mn.fuseRemainingMs <= 0) {
          mn.state = "exploded";
          mn.fuseRemainingMs = 0;
          explosionEvent = { x: mn.x, z: mn.z, colorHex: "#f97316" };
          for (const other of state.mines) {
            if (other.id === mn.id || other.state !== "idle") continue;
            if (Math.hypot(other.x - mn.x, other.z - mn.z) <= mn.blastRadius) {
              other.state = "armed";
              other.fuseRemainingMs = Math.min(other.fuseMs, 150);
            }
          }
          for (const r of robots) {
            if (
              r.alive &&
              !r.falling &&
              Math.abs(r.y - mY) <= 0.65 &&
              Math.hypot(r.x - mn.x, r.z - mn.z) <= mn.blastRadius
            ) {
              r.alive = false;
              death = { kind: "mine", robot: r, x: r.x, z: r.z };
              break;
            }
          }
          if (death) break;
        }
      }
    }

    if (death) break;

    // 14. Reset laser sensors and update lasers (patrol, tracking, linked_rotate, multi-bounce mirrors)
    for (const ls of state.laserSensors) {
      ls.powered = false;
    }

    for (const laser of state.lasers) {
      // Patrol rail translation
      if (laser.patrolToX !== undefined && laser.patrolToZ !== undefined) {
        const shouldPatrol = !laser.patrolChannelId || Boolean(chActive[laser.patrolChannelId]);
        if (shouldPatrol) {
          const spd = laser.patrolSpeed ?? 0.5;
          let prog = laser.patrolProgress ?? 0;
          let dir: 1 | -1 = laser.patrolDir ?? 1;
          prog += dir * spd * dt;
          if (prog >= 1) { prog = 1; dir = -1; }
          if (prog <= 0) { prog = 0; dir = 1; }
          laser.patrolProgress = prog;
          laser.patrolDir = dir;
          const eased = prog * prog * (3 - 2 * prog);
          const fx = laser.fromX ?? laser.x;
          const fz = laser.fromZ ?? laser.z;
          laser.x = fx + (laser.patrolToX - fx) * eased;
          laser.z = fz + (laser.patrolToZ - fz) * eased;
        }
      }

      if (laser.channelId) {
        const ch = Boolean(chActive[laser.channelId]);
        laser.active = laser.invert ? !ch : ch;
      } else {
        laser.active = true;
      }

      if (laser.active) {
        if (laser.aimMode === "track_nearest" || laser.aimMode === "track_slot") {
          const speed = laser.turnSpeed ?? 14.0;
          const laserY = surfaceYForElevation(laser.elevation);
          let target: CubeRobotState | null = null;
          if (laser.aimMode === "track_slot" && laser.trackSlot !== undefined) {
            const eff = laser.trackSlot % Math.max(1, state.playerCount);
            target = robots.find((r) => r.slot === eff && r.alive && !r.falling && Math.abs(r.y - laserY) <= 0.55) ?? null;
          } else {
            let bestDist = Infinity;
            for (const r of robots) {
              if (!r.alive || r.falling || Math.abs(r.y - laserY) > 0.55) continue;
              if (laser.color !== "all" && r.colorId === laser.color) continue;
              const d = Math.hypot(r.x - laser.x, r.z - laser.z);
              if (d < bestDist) { bestDist = d; target = r; }
            }
          }
          if (target) {
            const desired = Math.atan2(target.z - laser.z, target.x - laser.x);
            const diff = shortestAngleDiff(laser.angleRad, desired);
            const maxStep = speed * dt;
            laser.angleRad += clamp(diff, -maxStep, maxStep);
          }
        } else if (laser.aimMode === "linked_rotate" && laser.linkedSlot !== undefined && laser.linkedAxis) {
          const eff = laser.linkedSlot % Math.max(1, state.playerCount);
          const driver = robots.find((r) => r.slot === eff && r.alive);
          if (driver) {
            const minV = laser.linkedMin ?? 0;
            const maxV = laser.linkedMax ?? 1;
            const coord = laser.linkedAxis === "x" ? driver.x : driver.z;
            const frac = clamp((coord - minV) / Math.max(0.01, maxV - minV), 0, 1);
            const a0 = laser.minAngleRad ?? -1;
            const a1 = laser.maxAngleRad ?? 1;
            const desired = a0 + (a1 - a0) * frac;
            laser.angleRad += shortestAngleDiff(laser.angleRad, desired) * clamp(dt * 8, 0, 1);
          }
        }
      }

      const victim = updateLaserRay(state, laser, robots, prevPositions);
      if (victim) {
        victim.alive = false;
        death = { kind: "laser", robot: victim, x: victim.x, z: victim.z };
        break;
      }
    }

    if (death) break;

    // 15. Check goal occupancy (elevation-aware)
    let occupiedCount = 0;
    for (const r of robots) {
      r.onGoal = false;
    }
    for (const g of state.goals) {
      const gY = surfaceYForElevation(g.elevation);
      const r = robots.find((entry) => entry.slot === g.slot && entry.alive && !entry.falling);
      const occ = Boolean(
        r &&
        Math.abs(r.y - gY) <= 0.35 &&
        Math.abs(r.x - g.x) <= 0.44 &&
        Math.abs(r.z - g.z) <= 0.44
      );
      if (occ && !g.occupied) {
        goalJustLocked = true;
      }
      g.occupied = occ;
      if (occ && r) {
        r.onGoal = true;
        occupiedCount++;
      }
    }

    allGoalsHeld = state.goals.length > 0 && occupiedCount === state.goals.length;
    if (allGoalsHeld) {
      state.goalHoldMs += dt * 1000;
    } else {
      state.goalHoldMs = Math.max(0, state.goalHoldMs - dt * 2000);
    }
  }

  return {
    death,
    buttonPressedEvent,
    teleportEvent,
    crumbleEvent,
    bridgeLockEvent,
    mineArmEvent,
    explosionEvent,
    goalJustLocked,
    allGoalsHeld
  };
}

export function emitEvent(
  state: CubeProtocolState,
  kind: CubeProtocolEvent["kind"],
  extra?: Omit<CubeProtocolEvent, "seq" | "kind">
): void {
  const nextSeq = (state.lastEvent?.seq ?? 0) + 1;
  state.lastEvent = { seq: nextSeq, kind, ...extra };
}

/**
 * Immediately aims all tracking (`track_nearest` / `track_slot`) and
 * movement-rotated (`linked_rotate`) lasers at spawn so players can never
 * cheese chambers by racing a turret's initial idle orientation.
 */
export function snapDynamicLasers(state: CubeProtocolState): void {
  const robots = Object.values(state.robots);
  for (const laser of state.lasers) {
    if (laser.aimMode === "track_nearest" || laser.aimMode === "track_slot") {
      const laserY = surfaceYForElevation(laser.elevation);
      let target: CubeRobotState | null = null;
      if (laser.aimMode === "track_slot" && laser.trackSlot !== undefined) {
        const eff = laser.trackSlot % Math.max(1, state.playerCount);
        target = robots.find((r) => r.slot === eff && r.alive && !r.falling && Math.abs(r.y - laserY) <= 0.55) ?? null;
      } else {
        let bestDist = Infinity;
        for (const r of robots) {
          if (!r.alive || r.falling || Math.abs(r.y - laserY) > 0.55) continue;
          if (laser.color !== "all" && r.colorId === laser.color) continue;
          const d = Math.hypot(r.x - laser.x, r.z - laser.z);
          if (d < bestDist) {
            bestDist = d;
            target = r;
          }
        }
      }
      if (target) {
        laser.angleRad = Math.atan2(target.z - laser.z, target.x - laser.x);
      }
    } else if (laser.aimMode === "linked_rotate" && laser.linkedSlot !== undefined && laser.linkedAxis) {
      const eff = laser.linkedSlot % Math.max(1, state.playerCount);
      const driver = robots.find((r) => r.slot === eff && r.alive);
      if (driver) {
        const minV = laser.linkedMin ?? 0;
        const maxV = laser.linkedMax ?? 1;
        const coord = laser.linkedAxis === "x" ? driver.x : driver.z;
        const frac = clamp((coord - minV) / Math.max(0.01, maxV - minV), 0, 1);
        const a0 = laser.minAngleRad ?? -1;
        const a1 = laser.maxAngleRad ?? 1;
        laser.angleRad = a0 + (a1 - a0) * frac;
      }
    }
  }
}
