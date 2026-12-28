import type {
  CubeBridgeState,
  CubeButtonState,
  CubeCableState,
  CubeColorId,
  CubeConveyorState,
  CubeCrumbleTileState,
  CubeDirection,
  CubeElevation,
  CubeGoalState,
  CubeIceTileState,
  CubeLaserColor,
  CubeLaserSensorState,
  CubeLaserState,
  CubeLiftState,
  CubeMineState,
  CubeMirrorState,
  CubeMirrorZoneState,
  CubeMoverState,
  CubeOneWayGateState,
  CubePhaseTileState,
  CubePushBlockState,
  CubeSpikeState,
  CubeSyncBlockState,
  CubeTeleporterState,
  CubeTileState
} from "../protocol.js";
import { BARRIER_LASER_HEX, CUBE_COLOR_HEX, CUBE_COLOR_ORDER, ELEVATION_HEIGHT } from "../protocol.js";
import { dirToAngleRad } from "./physics.js";
import { resolveVariantLevel } from "./levelVariants.js";
import { EXPANDED_LEVELS } from "./levelsExpanded.js";
import { MASTER_LEVELS } from "./levelsMaster.js";
import { PARADOX_LEVELS } from "./levelsParadox.js";

export interface LevelSpawnDef {
  slot: 0 | 1 | 2 | 3;
  x: number;
  z: number;
  elevation?: CubeElevation;
}

export interface LevelGoalDef {
  slot: 0 | 1 | 2 | 3;
  x: number;
  z: number;
  elevation?: CubeElevation;
}

export interface LevelBridgeDef {
  id: string;
  x: number;
  z: number;
  channelId: string;
  invert?: boolean;
  linkColor: string;
  elevation?: CubeElevation;
}

export interface LevelMoverDef {
  id: string;
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  channelId: string;
  linkColor: string;
  speed: number;
  auto?: boolean;
  linkedSlot?: 0 | 1 | 2 | 3;
  linkedAxis?: "x" | "z";
  linkedMin?: number;
  linkedMax?: number;
  waypoints?: Array<{ x: number; z: number }>;
  hideRail?: boolean;
  elevation?: CubeElevation;
}

export interface LevelButtonDef {
  id: string;
  x: number;
  z: number;
  channelId: string;
  colorFilter?: CubeColorId | null;
  mode: "hold" | "toggle";
  andGroup?: string;
  linkColor: string;
  elevation?: CubeElevation;
  requiredWeight?: number;
  minPlayers?: number;
}

export interface LevelSpikeDef {
  id: string;
  x: number;
  z: number;
  elevation?: CubeElevation;
  triggerMode: "channel" | "timed" | "proximity" | "zone";
  channelId?: string;
  invert?: boolean;
  periodMs?: number;
  phaseOffsetMs?: number;
  pulseMs?: number;
  hidden?: boolean;
  proximityRadius?: number;
  zoneTiles?: Array<{ x: number; z: number }>;
  zoneSlot?: 0 | 1 | 2 | 3;
}

export interface LevelLaserDef {
  id: string;
  x: number;
  z: number;
  elevation?: CubeElevation;
  dir: CubeDirection;
  color: CubeLaserColor;
  channelId?: string;
  invert?: boolean;
  aimMode?: "fixed" | "track_nearest" | "track_slot" | "linked_rotate";
  trackSlot?: 0 | 1 | 2 | 3;
  linkedSlot?: 0 | 1 | 2 | 3;
  linkedAxis?: "x" | "z";
  linkedMin?: number;
  linkedMax?: number;
  minAngleRad?: number;
  maxAngleRad?: number;
  turnSpeed?: number;
  patrolToX?: number;
  patrolToZ?: number;
  patrolSpeed?: number;
  patrolChannelId?: string;
  minPlayers?: number;
}

export interface LevelPhaseTileDef {
  id: string;
  x: number;
  z: number;
  color: CubeColorId;
  elevation?: CubeElevation;
}

export interface LevelTeleporterDef {
  id: string;
  pairId: string;
  x: number;
  z: number;
  colorHex: string;
  colorFilter?: CubeColorId | null;
  elevation?: CubeElevation;
}

export interface LevelLiftDef {
  id: string;
  x: number;
  z: number;
  channelId: string;
  linkColor: string;
  fromElevation?: CubeElevation;
  toElevation?: CubeElevation;
}

export interface LevelCrumbleTileDef {
  id: string;
  x: number;
  z: number;
  elevation?: CubeElevation;
  crumbleDelayMs?: number;
  respawnMs?: number | null;
}

export interface LevelConveyorDef {
  id: string;
  x: number;
  z: number;
  dir: CubeDirection;
  speed?: number;
  elevation?: CubeElevation;
  channelId?: string;
  reverseOnChannel?: boolean;
  invert?: boolean;
}

export interface LevelIceTileDef {
  id: string;
  x: number;
  z: number;
  elevation?: CubeElevation;
}

export interface LevelPushBlockDef {
  id: string;
  x: number;
  z: number;
  color?: CubeLaserColor | "neutral";
  colorHex?: string;
  passThroughColor?: CubeColorId;
  bridgeOnFall?: boolean;
  elevation?: CubeElevation;
}

export interface LevelSyncBlockDef {
  id: string;
  originX: number;
  originZ: number;
  linkedSlot: 0 | 1 | 2 | 3;
  axis?: "x" | "z" | "xy";
  scaleX?: number;
  scaleZ?: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  role: "platform" | "shield";
  elevation?: CubeElevation;
  linkColor: string;
}

export interface LevelMirrorDef {
  id: string;
  x: number;
  z: number;
  orientation: "ne_sw" | "nw_se";
  pushable?: boolean;
  rotatableChannelId?: string;
  elevation?: CubeElevation;
}

export interface LevelLaserSensorDef {
  id: string;
  x: number;
  z: number;
  channelId: string;
  colorFilter?: CubeLaserColor | null;
  linkColor: string;
  elevation?: CubeElevation;
}

export interface LevelMirrorZoneDef {
  id: string;
  x: number;
  z: number;
  invertX?: boolean;
  invertY?: boolean;
  channelId?: string;
  invert?: boolean;
  elevation?: CubeElevation;
}

export interface LevelOneWayGateDef {
  id: string;
  x: number;
  z: number;
  dir: CubeDirection;
  channelId?: string;
  invert?: boolean;
  colorHex?: string;
  elevation?: CubeElevation;
}

export interface LevelMineDef {
  id: string;
  x: number;
  z: number;
  triggerRadius?: number;
  blastRadius?: number;
  fuseMs?: number;
  elevation?: CubeElevation;
}

export interface CubeLevelDefinition {
  id: string;
  cols: number;
  rows: number;
  tiles: CubeTileState[];
  spawns: LevelSpawnDef[];
  goals: LevelGoalDef[];
  bridges: LevelBridgeDef[];
  movers: LevelMoverDef[];
  buttons: LevelButtonDef[];
  spikes: LevelSpikeDef[];
  lasers: LevelLaserDef[];
  phaseTiles?: LevelPhaseTileDef[];
  teleporters?: LevelTeleporterDef[];
  lifts?: LevelLiftDef[];
  crumbleTiles?: LevelCrumbleTileDef[];
  conveyors?: LevelConveyorDef[];
  iceTiles?: LevelIceTileDef[];
  pushBlocks?: LevelPushBlockDef[];
  syncBlocks?: LevelSyncBlockDef[];
  mirrors?: LevelMirrorDef[];
  laserSensors?: LevelLaserSensorDef[];
  mirrorZones?: LevelMirrorZoneDef[];
  oneWayGates?: LevelOneWayGateDef[];
  mines?: LevelMineDef[];
  cables: Array<{ id: string; channelId: string; color: string; points: Array<{ x: number; z: number }> }>;
}

function rectTiles(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  kind: "standard" | "wall" = "standard",
  elevation: 0 | 1 = 0
): CubeTileState[] {
  const out: CubeTileState[] = [];
  for (let x = x0; x <= x1; x++) {
    for (let z = z0; z <= z1; z++) {
      out.push(elevation === 1 ? { x, z, kind, elevation } : { x, z, kind });
    }
  }
  return out;
}

function mergeTiles(...groups: CubeTileState[][]): CubeTileState[] {
  const map = new Map<string, CubeTileState>();
  for (const g of groups) {
    for (const t of g) {
      map.set(`${t.x},${t.z}`, t);
    }
  }
  return [...map.values()];
}

function walls(...coords: Array<[number, number]>): CubeTileState[] {
  return coords.map(([x, z]) => ({ x, z, kind: "wall" as const }));
}

const CH_CYAN = "#38bdf8";
const CH_AMBER = "#f59e0b";
const CH_EMERALD = "#22c55e";
const CH_PINK = "#f472b6";
const CH_VIOLET = "#a855f7";

export const ALL_LEVELS: CubeLevelDefinition[] = [
  // 1. First Steps — simple hold-button bridge across a central void
  {
    id: "first-steps",
    cols: 9,
    rows: 6,
    tiles: mergeTiles(rectTiles(0, 0, 3, 5), rectTiles(5, 0, 8, 5), walls([1, 0], [7, 0])),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 3 },
      { slot: 2, x: 2, z: 1 }, { slot: 3, x: 2, z: 4 }
    ],
    goals: [
      { slot: 0, x: 7, z: 1 }, { slot: 1, x: 7, z: 2 },
      { slot: 2, x: 7, z: 3 }, { slot: 3, x: 7, z: 4 }
    ],
    bridges: [
      { id: "b1", x: 4, z: 2, channelId: "chA", linkColor: CH_AMBER },
      { id: "b2", x: 4, z: 3, channelId: "chA", linkColor: CH_AMBER }
    ],
    movers: [],
    buttons: [
      { id: "btnL", x: 2, z: 5, channelId: "chA", mode: "hold", linkColor: CH_AMBER },
      { id: "btnR", x: 6, z: 5, channelId: "chA", mode: "hold", linkColor: CH_AMBER }
    ],
    spikes: [],
    lasers: [],
    cables: [
      { id: "c1", channelId: "chA", color: CH_AMBER, points: [{ x: 2, z: 5 }, { x: 4, z: 5 }, { x: 4, z: 3 }] },
      { id: "c2", channelId: "chA", color: CH_AMBER, points: [{ x: 6, z: 5 }, { x: 4, z: 5 }, { x: 4, z: 3 }] }
    ]
  },

  // 2. Trust Bridge — two sequential chasm bridges across 3 islands
  {
    id: "trust-bridge",
    cols: 10,
    rows: 7,
    tiles: mergeTiles(rectTiles(0, 1, 2, 5), rectTiles(4, 1, 5, 5), rectTiles(7, 1, 9, 5), walls([0, 1], [9, 5])),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 3 }, { slot: 3, x: 2, z: 3 }
    ],
    goals: [
      { slot: 0, x: 8, z: 2 }, { slot: 1, x: 8, z: 4 },
      { slot: 2, x: 9, z: 2 }, { slot: 3, x: 9, z: 3 }
    ],
    bridges: [
      { id: "b1a", x: 3, z: 2, channelId: "ch1", linkColor: CH_AMBER },
      { id: "b1b", x: 3, z: 4, channelId: "ch1", linkColor: CH_AMBER },
      { id: "b2a", x: 6, z: 2, channelId: "ch2", linkColor: CH_CYAN },
      { id: "b2b", x: 6, z: 4, channelId: "ch2", linkColor: CH_CYAN }
    ],
    movers: [],
    buttons: [
      { id: "b1L", x: 1, z: 5, channelId: "ch1", mode: "hold", linkColor: CH_AMBER },
      { id: "b1M", x: 4, z: 5, channelId: "ch1", mode: "hold", linkColor: CH_AMBER },
      { id: "b2M", x: 5, z: 1, channelId: "ch2", mode: "hold", linkColor: CH_CYAN },
      { id: "b2R", x: 8, z: 1, channelId: "ch2", mode: "hold", linkColor: CH_CYAN }
    ],
    spikes: [],
    lasers: [],
    cables: [
      { id: "c1", channelId: "ch1", color: CH_AMBER, points: [{ x: 1, z: 5 }, { x: 3, z: 5 }, { x: 3, z: 4 }] },
      { id: "c2", channelId: "ch1", color: CH_AMBER, points: [{ x: 4, z: 5 }, { x: 3, z: 5 }, { x: 3, z: 4 }] },
      { id: "c3", channelId: "ch2", color: CH_CYAN, points: [{ x: 5, z: 1 }, { x: 6, z: 1 }, { x: 6, z: 2 }] },
      { id: "c4", channelId: "ch2", color: CH_CYAN, points: [{ x: 8, z: 1 }, { x: 6, z: 1 }, { x: 6, z: 2 }] }
    ]
  },

  // 3. Laser Shield — vertical color barriers forming a solvable co-op relay (West -> Center -> East)
  {
    id: "laser-shield",
    cols: 9,
    rows: 7,
    tiles: mergeTiles(rectTiles(0, 0, 8, 6), walls([4, 0], [4, 6])),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 2, z: 2 }, { slot: 3, x: 2, z: 4 }
    ],
    goals: [
      { slot: 0, x: 7, z: 1 }, { slot: 1, x: 7, z: 2 },
      { slot: 2, x: 7, z: 4 }, { slot: 3, x: 7, z: 5 }
    ],
    bridges: [],
    movers: [],
    buttons: [],
    spikes: [],
    lasers: [
      { id: "lasRed", x: 3, z: 0, dir: "south", color: "red" },
      { id: "lasBlue", x: 5, z: 6, dir: "north", color: "blue" }
    ],
    cables: []
  },

  // 4. Spike Cadence — FIXED: walls block top/bottom bypass; teammates MUST hold buttons to retract x=6 spikes!
  {
    id: "spike-dance",
    cols: 10,
    rows: 6,
    tiles: mergeTiles(
      rectTiles(0, 0, 9, 5),
      walls([2, 0], [2, 5], [4, 0], [5, 5], [6, 0], [6, 5], [7, 0], [7, 5])
    ),
    spawns: [
      { slot: 0, x: 0, z: 1 }, { slot: 1, x: 0, z: 4 },
      { slot: 2, x: 1, z: 2 }, { slot: 3, x: 1, z: 3 }
    ],
    goals: [
      { slot: 0, x: 9, z: 1 }, { slot: 1, x: 9, z: 2 },
      { slot: 2, x: 9, z: 3 }, { slot: 3, x: 9, z: 4 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      { id: "btnSafeL", x: 0, z: 2, channelId: "chSpike", mode: "hold", linkColor: CH_EMERALD },
      { id: "btnSafeM", x: 4, z: 2, channelId: "chSpike", mode: "hold", linkColor: CH_EMERALD },
      { id: "btnSafeR", x: 8, z: 2, channelId: "chSpike", mode: "hold", linkColor: CH_EMERALD }
    ],
    spikes: [
      { id: "s1", x: 2, z: 1, triggerMode: "timed", periodMs: 3200, phaseOffsetMs: 0 },
      { id: "s2", x: 2, z: 2, triggerMode: "timed", periodMs: 3200, phaseOffsetMs: 1600 },
      { id: "s3", x: 2, z: 3, triggerMode: "timed", periodMs: 3200, phaseOffsetMs: 0 },
      { id: "s4", x: 2, z: 4, triggerMode: "timed", periodMs: 3200, phaseOffsetMs: 1600 },
      { id: "s5", x: 6, z: 1, triggerMode: "channel", channelId: "chSpike", invert: true },
      { id: "s6", x: 6, z: 2, triggerMode: "channel", channelId: "chSpike", invert: true },
      { id: "s7", x: 6, z: 3, triggerMode: "channel", channelId: "chSpike", invert: true },
      { id: "s8", x: 6, z: 4, triggerMode: "channel", channelId: "chSpike", invert: true },
      { id: "s9", x: 7, z: 2, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 7, z: 3 }] },
      { id: "s10", x: 7, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 7, z: 2 }] }
    ],
    lasers: [],
    cables: [
      { id: "cs1", channelId: "chSpike", color: CH_EMERALD, points: [{ x: 4, z: 2 }, { x: 6, z: 2 }, { x: 6, z: 4 }] },
      { id: "cs2", channelId: "chSpike", color: CH_EMERALD, points: [{ x: 8, z: 2 }, { x: 6, z: 2 }] }
    ]
  },

  // 5. Platform Ferry
  {
    id: "ferry-link",
    cols: 10,
    rows: 7,
    tiles: mergeTiles(rectTiles(0, 1, 2, 5), rectTiles(4, 3, 5, 3), rectTiles(7, 1, 9, 5), walls([0, 3], [9, 3])),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 2, z: 2 }, { slot: 3, x: 2, z: 4 }
    ],
    goals: [
      { slot: 0, x: 8, z: 2 }, { slot: 1, x: 8, z: 4 },
      { slot: 2, x: 8, z: 1 }, { slot: 3, x: 8, z: 5 }
    ],
    bridges: [],
    movers: [
      { id: "ferryN", fromX: 3, fromZ: 2, toX: 6, toZ: 2, channelId: "chF1", linkColor: CH_CYAN, speed: 0.48 },
      { id: "ferryS", fromX: 3, fromZ: 4, toX: 6, toZ: 4, channelId: "chF2", linkColor: CH_AMBER, speed: 0.48 }
    ],
    buttons: [
      { id: "f1L", x: 1, z: 1, channelId: "chF1", mode: "hold", linkColor: CH_CYAN },
      { id: "f1R", x: 7, z: 1, channelId: "chF1", mode: "hold", linkColor: CH_CYAN },
      { id: "f2L", x: 1, z: 5, channelId: "chF2", mode: "hold", linkColor: CH_AMBER },
      { id: "f2R", x: 7, z: 5, channelId: "chF2", mode: "hold", linkColor: CH_AMBER }
    ],
    spikes: [],
    lasers: [],
    cables: [
      { id: "cf1", channelId: "chF1", color: CH_CYAN, points: [{ x: 1, z: 1 }, { x: 3, z: 1 }, { x: 3, z: 2 }] },
      { id: "cf2", channelId: "chF2", color: CH_AMBER, points: [{ x: 1, z: 5 }, { x: 3, z: 5 }, { x: 3, z: 4 }] }
    ]
  },

  // 6. Crossfire Vault (v4.6 — real central chasm so center bridges are strictly required!)
  {
    id: "crossfire-vault",
    cols: 10,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 0, 3, 6),
      rectTiles(6, 0, 9, 6),
      walls([2, 2], [2, 4], [7, 2], [7, 4])
    ),
    spawns: [
      { slot: 0, x: 0, z: 2 }, { slot: 1, x: 9, z: 4 },
      { slot: 2, x: 0, z: 4 }, { slot: 3, x: 9, z: 2 }
    ],
    goals: [
      { slot: 0, x: 8, z: 1 }, { slot: 1, x: 1, z: 5 },
      { slot: 2, x: 8, z: 5 }, { slot: 3, x: 1, z: 1 }
    ],
    bridges: [
      { id: "midL", x: 4, z: 3, channelId: "chMid", linkColor: CH_VIOLET },
      { id: "midR", x: 5, z: 3, channelId: "chMid", linkColor: CH_VIOLET }
    ],
    movers: [],
    buttons: [
      { id: "dampRed", x: 1, z: 3, channelId: "chLasR", mode: "toggle", linkColor: CUBE_COLOR_HEX.red },
      { id: "dampBlue", x: 8, z: 3, channelId: "chLasB", mode: "toggle", linkColor: CUBE_COLOR_HEX.blue },
      { id: "midBtnN", x: 3, z: 1, channelId: "chMid", mode: "toggle", linkColor: CH_VIOLET },
      { id: "midBtnS", x: 6, z: 5, channelId: "chMid", mode: "toggle", linkColor: CH_VIOLET }
    ],
    spikes: [
      { id: "cvS1", x: 3, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 6, z: 3 }] },
      { id: "cvS2", x: 6, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 3, z: 3 }] }
    ],
    lasers: [
      { id: "cvLasR", x: 3, z: 0, dir: "south", color: "red", channelId: "chLasR", invert: true },
      { id: "cvLasB", x: 6, z: 6, dir: "north", color: "blue", channelId: "chLasB", invert: true }
    ],
    cables: []
  },

  // 7. Relay Circuit (v4.6 — redundant south bridges removed so rcFerry is the sole east crossing!)
  {
    id: "relay-circuit",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(rectTiles(0, 1, 2, 5), rectTiles(4, 1, 5, 5), rectTiles(8, 1, 10, 5), walls([4, 3])),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 3 }, { slot: 3, x: 2, z: 3 }
    ],
    goals: [
      { slot: 0, x: 9, z: 2 }, { slot: 1, x: 9, z: 4 },
      { slot: 2, x: 10, z: 2 }, { slot: 3, x: 10, z: 4 }
    ],
    bridges: [
      { id: "rcB1", x: 3, z: 2, channelId: "chR1", linkColor: CH_AMBER },
      { id: "rcB2", x: 3, z: 4, channelId: "chR1", linkColor: CH_AMBER }
    ],
    movers: [
      { id: "rcFerry", fromX: 7, fromZ: 2, toX: 6, toZ: 2, channelId: "chR2", linkColor: CH_PINK, speed: 0.7 }
    ],
    buttons: [
      { id: "rc1L", x: 1, z: 5, channelId: "chR1", mode: "hold", linkColor: CH_AMBER },
      { id: "rc1M", x: 4, z: 5, channelId: "chR1", mode: "hold", linkColor: CH_AMBER },
      { id: "rc2M", x: 5, z: 1, channelId: "chR2", mode: "hold", linkColor: CH_PINK },
      { id: "rc2E", x: 8, z: 1, channelId: "chR2", mode: "hold", linkColor: CH_PINK }
    ],
    spikes: [{ id: "rcSp", x: 8, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 7, z: 2 }, { x: 7, z: 4 }] }],
    lasers: [{ id: "rcLasB", x: 5, z: 6, dir: "north", color: "blue", channelId: "chR2", invert: true }],
    cables: []
  },

  // 8. Omega Protocol (v4.6 — omNE bridge removed so omFerryN is required to reach NE!)
  {
    id: "omega-protocol",
    cols: 11,
    rows: 8,
    tiles: mergeTiles(
      rectTiles(0, 0, 2, 2),
      rectTiles(8, 0, 10, 2),
      rectTiles(0, 5, 2, 7),
      rectTiles(8, 5, 10, 7),
      rectTiles(4, 2, 6, 5),
      rectTiles(3, 1, 3, 1),
      rectTiles(7, 1, 7, 1)
    ),
    spawns: [
      { slot: 0, x: 4, z: 3 }, { slot: 1, x: 6, z: 3 },
      { slot: 2, x: 4, z: 4 }, { slot: 3, x: 6, z: 4 }
    ],
    goals: [
      { slot: 0, x: 1, z: 1 }, { slot: 1, x: 9, z: 1 },
      { slot: 2, x: 1, z: 6 }, { slot: 3, x: 9, z: 6 }
    ],
    bridges: [
      { id: "omNW", x: 3, z: 2, channelId: "chNW", linkColor: CH_AMBER },
      { id: "omSW", x: 3, z: 5, channelId: "chS", linkColor: CH_EMERALD },
      { id: "omSE", x: 7, z: 5, channelId: "chS", linkColor: CH_EMERALD }
    ],
    movers: [
      { id: "omFerryN", fromX: 4, fromZ: 1, toX: 6, toZ: 1, channelId: "chNE", linkColor: CH_CYAN, speed: 0.55 }
    ],
    buttons: [
      { id: "omB_nw", x: 5, z: 2, channelId: "chNW", mode: "toggle", linkColor: CH_AMBER },
      { id: "omB_ne", x: 5, z: 3, channelId: "chNE", mode: "toggle", linkColor: CH_CYAN },
      { id: "omB_s1", x: 5, z: 5, channelId: "chS", mode: "toggle", linkColor: CH_EMERALD },
      { id: "omB_lOff", x: 5, z: 4, channelId: "chLas", mode: "toggle", linkColor: CH_PINK }
    ],
    spikes: [
      { id: "omSp1", x: 2, z: 2, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 8, z: 2 }] },
      { id: "omSp2", x: 8, z: 2, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 2, z: 2 }] }
    ],
    lasers: [
      { id: "omLasR", x: 3, z: 0, dir: "south", color: "red", channelId: "chLas", invert: true },
      { id: "omLasB", x: 7, z: 7, dir: "north", color: "blue", channelId: "chLas", invert: true }
    ],
    cables: []
  },

  // 9. Phase Grid — 2P uses ONLY one Blue phase bridge + one East hold button (3P/4P adds Red lane & second bridge)
  {
    id: "phase-walk",
    cols: 10,
    rows: 6,
    tiles: mergeTiles(rectTiles(0, 0, 2, 5), rectTiles(7, 0, 9, 5), walls([1, 0], [8, 5])),
    spawns: [
      { slot: 0, x: 1, z: 1 }, { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 2 }, { slot: 3, x: 0, z: 3 }
    ],
    goals: [
      { slot: 0, x: 8, z: 1 }, { slot: 1, x: 8, z: 4 },
      { slot: 2, x: 9, z: 2 }, { slot: 3, x: 9, z: 3 }
    ],
    bridges: [
      { id: "pwM1", x: 3, z: 2, channelId: "chPW", linkColor: CH_EMERALD },
      { id: "pwM2", x: 4, z: 2, channelId: "chPW", linkColor: CH_EMERALD },
      { id: "pwM3", x: 5, z: 2, channelId: "chPW", linkColor: CH_EMERALD },
      { id: "pwM4", x: 6, z: 2, channelId: "chPW", linkColor: CH_EMERALD }
    ],
    movers: [],
    buttons: [
      { id: "pwBtnR", x: 7, z: 3, channelId: "chPW", mode: "hold", linkColor: CH_EMERALD }
    ],
    spikes: [],
    lasers: [],
    phaseTiles: [
      { id: "ptB1", x: 3, z: 4, color: "blue" },
      { id: "ptB2", x: 4, z: 4, color: "blue" },
      { id: "ptB3", x: 5, z: 4, color: "blue" },
      { id: "ptB4", x: 6, z: 4, color: "blue" }
    ],
    cables: [
      { id: "cpw2", channelId: "chPW", color: CH_EMERALD, points: [{ x: 7, z: 3 }, { x: 5, z: 3 }, { x: 5, z: 2 }] }
    ]
  },

  // 10. Hidden Teeth — unmarked trigger-zone spikes, hidden proximity blades & unblockable barrier laser (color: "all")
  {
    id: "hidden-teeth",
    cols: 10,
    rows: 6,
    tiles: mergeTiles(rectTiles(0, 0, 9, 5), walls([3, 0], [3, 5], [7, 5])),
    spawns: [
      { slot: 0, x: 0, z: 1 }, { slot: 1, x: 0, z: 4 },
      { slot: 2, x: 1, z: 1 }, { slot: 3, x: 1, z: 4 }
    ],
    goals: [
      { slot: 0, x: 9, z: 1 }, { slot: 1, x: 9, z: 2 },
      { slot: 2, x: 9, z: 3 }, { slot: 3, x: 9, z: 4 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      { id: "htHoldL", x: 5, z: 5, channelId: "chHT", mode: "hold", linkColor: BARRIER_LASER_HEX },
      { id: "htHoldR", x: 8, z: 5, channelId: "chHT", mode: "hold", linkColor: BARRIER_LASER_HEX }
    ],
    spikes: [
      { id: "htP1", x: 2, z: 1, triggerMode: "proximity", hidden: true, proximityRadius: 0.46 },
      { id: "htP2", x: 2, z: 4, triggerMode: "proximity", hidden: true, proximityRadius: 0.46 },
      { id: "htZ1", x: 4, z: 2, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 1, z: 2 }, { x: 1, z: 3 }] },
      { id: "htZ2", x: 4, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 1, z: 2 }, { x: 1, z: 3 }] },
      { id: "htP3", x: 5, z: 2, triggerMode: "proximity", hidden: true, proximityRadius: 0.46 },
      { id: "htP4", x: 5, z: 3, triggerMode: "proximity", hidden: true, proximityRadius: 0.46 }
    ],
    lasers: [
      { id: "htLas", x: 7, z: 0, dir: "south", color: "all", channelId: "chHT", invert: true }
    ],
    cables: [
      { id: "cht1", channelId: "chHT", color: BARRIER_LASER_HEX, points: [{ x: 5, z: 5 }, { x: 7, z: 5 }, { x: 7, z: 0 }] },
      { id: "cht2", channelId: "chHT", color: BARRIER_LASER_HEX, points: [{ x: 8, z: 5 }, { x: 7, z: 5 }, { x: 7, z: 0 }] }
    ]
  },

  // 11. Puppet Bridge — movement-linked ferries driven by teammate's North/South position!
  {
    id: "puppet-bridge",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(rectTiles(0, 1, 2, 5), rectTiles(8, 1, 10, 5), walls([0, 3], [10, 3])),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 2, z: 2 }, { slot: 3, x: 2, z: 4 }
    ],
    goals: [
      { slot: 0, x: 9, z: 2 }, { slot: 1, x: 9, z: 4 },
      { slot: 2, x: 9, z: 1 }, { slot: 3, x: 9, z: 5 }
    ],
    bridges: [],
    movers: [
      {
        id: "pbNorth", fromX: 3, fromZ: 2, toX: 7, toZ: 2,
        channelId: "chNone", linkColor: CH_CYAN, speed: 1,
        linkedSlot: 1, linkedAxis: "z", linkedMin: 1, linkedMax: 5
      },
      {
        id: "pbSouth", fromX: 3, fromZ: 4, toX: 7, toZ: 4,
        channelId: "chNone", linkColor: CH_AMBER, speed: 1,
        linkedSlot: 0, linkedAxis: "z", linkedMin: 1, linkedMax: 5
      }
    ],
    buttons: [],
    spikes: [],
    lasers: [],
    cables: []
  },

  // 12. Portal Leap — tight 2P loop where phase bridge, toggle button, bridge & BOTH teleporters are required
  {
    id: "portal-leap",
    cols: 9,
    rows: 8,
    tiles: mergeTiles(
      rectTiles(0, 0, 2, 2),
      rectTiles(6, 0, 8, 2),
      rectTiles(0, 5, 2, 7),
      rectTiles(6, 5, 8, 7)
    ),
    spawns: [
      { slot: 0, x: 0, z: 1 }, { slot: 1, x: 1, z: 2 },
      { slot: 2, x: 2, z: 1 }, { slot: 3, x: 1, z: 1 }
    ],
    goals: [
      { slot: 0, x: 6, z: 6 }, { slot: 1, x: 6, z: 1 },
      { slot: 2, x: 2, z: 6 }, { slot: 3, x: 7, z: 6 }
    ],
    bridges: [
      { id: "plB1", x: 3, z: 6, channelId: "chSW_SE", linkColor: CH_VIOLET },
      { id: "plB2", x: 4, z: 6, channelId: "chSW_SE", linkColor: CH_VIOLET },
      { id: "plB3", x: 5, z: 6, channelId: "chSW_SE", linkColor: CH_VIOLET }
    ],
    movers: [],
    buttons: [
      { id: "plBtnNE", x: 7, z: 2, channelId: "chSW_SE", mode: "toggle", linkColor: CH_VIOLET }
    ],
    spikes: [],
    lasers: [],
    phaseTiles: [
      { id: "plPR1", x: 3, z: 1, color: "red" },
      { id: "plPR2", x: 4, z: 1, color: "red" },
      { id: "plPR3", x: 5, z: 1, color: "red" }
    ],
    teleporters: [
      { id: "tpA1", pairId: "A", x: 0, z: 0, colorHex: CH_CYAN },
      { id: "tpA2", pairId: "A", x: 0, z: 7, colorHex: CH_CYAN },
      { id: "tpB1", pairId: "B", x: 8, z: 0, colorHex: CH_AMBER },
      { id: "tpB2", pairId: "B", x: 8, z: 7, colorHex: CH_AMBER }
    ],
    cables: [
      { id: "cpl1", channelId: "chSW_SE", color: CH_VIOLET, points: [{ x: 7, z: 2 }, { x: 5, z: 2 }, { x: 5, z: 6 }] }
    ]
  },

  // 13. Sentinel Eye — wide 13x7 2-room sentinel relay with generous spacing (3 open cols x=3..5) and fast-locking turrets
  {
    id: "sentinel-eye",
    cols: 13,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 0, 12, 6),
      walls([6, 0], [6, 1], [6, 2], [6, 4], [6, 5], [6, 6], [1, 2], [1, 4], [8, 2], [8, 3], [8, 4], [11, 2])
    ),
    spawns: [
      { slot: 0, x: 0, z: 1 }, { slot: 1, x: 0, z: 5 },
      { slot: 2, x: 0, z: 0 }, { slot: 3, x: 0, z: 6 }
    ],
    goals: [
      { slot: 0, x: 12, z: 1 }, { slot: 1, x: 12, z: 5 },
      { slot: 2, x: 12, z: 2 }, { slot: 3, x: 12, z: 6 }
    ],
    bridges: [],
    movers: [],
    buttons: [],
    spikes: [],
    lasers: [
      { id: "sentRed", x: 2, z: 3, dir: "north", color: "red", aimMode: "track_nearest", turnSpeed: 14 },
      { id: "sentBlue", x: 9, z: 3, dir: "south", color: "blue", aimMode: "track_nearest", turnSpeed: 14 }
    ],
    cables: []
  },

  // 14. Clockwork Beam — Red steers the Red laser safely with Z-position while holding West north/south buttons; cover walls (7,3),(7,4) shield East button (8,3) & goals
  {
    id: "clockwork-beam",
    cols: 10,
    rows: 7,
    tiles: mergeTiles(rectTiles(0, 0, 9, 6), walls([4, 0], [4, 6], [6, 0], [6, 6], [7, 3], [7, 4])),
    spawns: [
      { slot: 0, x: 1, z: 1 }, { slot: 1, x: 1, z: 5 },
      { slot: 2, x: 1, z: 2 }, { slot: 3, x: 1, z: 4 }
    ],
    goals: [
      { slot: 0, x: 8, z: 1 }, { slot: 1, x: 8, z: 5 },
      { slot: 2, x: 8, z: 2 }, { slot: 3, x: 8, z: 4 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      { id: "cbHoldN", x: 2, z: 1, channelId: "chCB", mode: "hold", linkColor: CH_EMERALD },
      { id: "cbHoldS", x: 2, z: 5, channelId: "chCB", mode: "hold", linkColor: CH_EMERALD },
      { id: "cbHoldR", x: 8, z: 3, channelId: "chCB", mode: "hold", linkColor: CH_EMERALD }
    ],
    spikes: [
      { id: "cbS1", x: 6, z: 1, triggerMode: "channel", channelId: "chCB", invert: true },
      { id: "cbS2", x: 6, z: 2, triggerMode: "channel", channelId: "chCB", invert: true },
      { id: "cbS3", x: 6, z: 3, triggerMode: "channel", channelId: "chCB", invert: true },
      { id: "cbS4", x: 6, z: 4, triggerMode: "channel", channelId: "chCB", invert: true },
      { id: "cbS5", x: 6, z: 5, triggerMode: "channel", channelId: "chCB", invert: true }
    ],
    lasers: [
      {
        id: "cbRot", x: 4, z: 3, dir: "east", color: "red",
        aimMode: "linked_rotate", linkedSlot: 0, linkedAxis: "z",
        linkedMin: 1, linkedMax: 5, minAngleRad: -1.05, maxAngleRad: 1.05
      }
    ],
    cables: [
      { id: "ccb1", channelId: "chCB", color: CH_EMERALD, points: [{ x: 2, z: 1 }, { x: 6, z: 1 }, { x: 6, z: 3 }] },
      { id: "ccb2", channelId: "chCB", color: CH_EMERALD, points: [{ x: 2, z: 5 }, { x: 6, z: 5 }, { x: 6, z: 3 }] },
      { id: "ccb3", channelId: "chCB", color: CH_EMERALD, points: [{ x: 8, z: 3 }, { x: 6, z: 3 }] }
    ]
  },

  // 15. Sky Lift — single central elevator lift up to the elevated high deck (no corner posts)
  {
    id: "sky-lift",
    cols: 10,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 2, 5, "standard", 0),
      rectTiles(4, 1, 9, 5, "standard", 1)
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 2, z: 2 }, { slot: 3, x: 2, z: 4 }
    ],
    goals: [
      { slot: 0, x: 8, z: 2, elevation: 1 }, { slot: 1, x: 8, z: 4, elevation: 1 },
      { slot: 2, x: 8, z: 1, elevation: 1 }, { slot: 3, x: 8, z: 5, elevation: 1 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      { id: "slLow", x: 1, z: 5, channelId: "chLift", mode: "hold", linkColor: CH_CYAN, elevation: 0 },
      { id: "slHigh", x: 5, z: 5, channelId: "chLift", mode: "hold", linkColor: CH_CYAN, elevation: 1 }
    ],
    spikes: [],
    lasers: [],
    lifts: [
      { id: "liftMain", x: 3, z: 3, channelId: "chLift", linkColor: CH_CYAN }
    ],
    cables: [
      { id: "csl1", channelId: "chLift", color: CH_CYAN, points: [{ x: 1, z: 5 }, { x: 3, z: 5 }, { x: 3, z: 3 }] },
      { id: "csl2", channelId: "chLift", color: CH_CYAN, points: [{ x: 5, z: 5 }, { x: 3, z: 5 }, { x: 3, z: 3 }] }
    ]
  },

  // 16. Singularity Core — cover wall (5,3) shields West spawns; clean Red-teleporter -> laser-off -> lift sequence
  {
    id: "singularity-core",
    cols: 12,
    rows: 8,
    tiles: mergeTiles(
      rectTiles(0, 1, 2, 6, "standard", 0),
      rectTiles(5, 1, 6, 6, "standard", 0),
      rectTiles(8, 1, 11, 6, "standard", 1),
      walls([5, 3])
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 5 },
      { slot: 2, x: 0, z: 3 }, { slot: 3, x: 0, z: 4 }
    ],
    goals: [
      { slot: 0, x: 10, z: 2, elevation: 1 }, { slot: 1, x: 10, z: 3, elevation: 1 },
      { slot: 2, x: 10, z: 4, elevation: 1 }, { slot: 3, x: 10, z: 5, elevation: 1 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      { id: "scLasBtn", x: 8, z: 2, channelId: "chLasOff", mode: "toggle", linkColor: CUBE_COLOR_HEX.red, elevation: 1 },
      { id: "scHigh", x: 8, z: 5, channelId: "chSCLift", mode: "hold", linkColor: CH_CYAN, elevation: 1 }
    ],
    spikes: [
      { id: "scP1", x: 5, z: 1, triggerMode: "proximity", hidden: true, proximityRadius: 0.46 }
    ],
    lasers: [
      { id: "scTrack", x: 6, z: 3, dir: "north", color: "red", channelId: "chLasOff", invert: true, aimMode: "track_nearest", turnSpeed: 14 }
    ],
    phaseTiles: [
      { id: "scPR1", x: 3, z: 2, color: "red" },
      { id: "scPR2", x: 4, z: 2, color: "red" },
      { id: "scPB1", x: 3, z: 5, color: "blue" },
      { id: "scPB2", x: 4, z: 5, color: "blue" }
    ],
    teleporters: [
      { id: "scTp1", pairId: "S", x: 6, z: 1, colorHex: CH_VIOLET, elevation: 0 },
      { id: "scTp2", pairId: "S", x: 9, z: 5, colorHex: CH_VIOLET, elevation: 1 }
    ],
    lifts: [
      { id: "scLift", x: 7, z: 4, channelId: "chSCLift", linkColor: CH_CYAN }
    ],
    cables: [
      { id: "cscLas", channelId: "chLasOff", color: CUBE_COLOR_HEX.red, points: [{ x: 8, z: 2 }, { x: 6, z: 2 }, { x: 6, z: 3 }] },
      { id: "cscLift", channelId: "chSCLift", color: CH_CYAN, points: [{ x: 8, z: 5 }, { x: 7, z: 5 }, { x: 7, z: 4 }] }
    ]
  },
  ...EXPANDED_LEVELS,
  ...MASTER_LEVELS,
  ...PARADOX_LEVELS
];

export function selectAllLevelIds(): string[] {
  return ALL_LEVELS.map((l) => l.id);
}

export function getLevelById(levelId: string): CubeLevelDefinition {
  return ALL_LEVELS.find((l) => l.id === levelId) ?? ALL_LEVELS[0];
}

/**
 * Resolves a player-count-specific chamber definition (2, 3, or 4 players)
 * so 2P chambers stay tight with zero redundant mechanics while 3P/4P add
 * extra teamwork lanes, triggers, and cover.
 */
export function resolveLevelForPlayerCount(levelId: string, playerCount: number): CubeLevelDefinition {
  const pc = Math.max(2, Math.min(4, Math.round(playerCount))) as 2 | 3 | 4;
  const base = getLevelById(levelId);
  return resolveVariantLevel(base, pc);
}

export function instantiateLevel(level: CubeLevelDefinition, playerCount: number): {
  tiles: CubeTileState[];
  bridges: CubeBridgeState[];
  movers: CubeMoverState[];
  buttons: CubeButtonState[];
  spikes: CubeSpikeState[];
  lasers: CubeLaserState[];
  phaseTiles: CubePhaseTileState[];
  teleporters: CubeTeleporterState[];
  lifts: CubeLiftState[];
  crumbleTiles: CubeCrumbleTileState[];
  conveyors: CubeConveyorState[];
  iceTiles: CubeIceTileState[];
  pushBlocks: CubePushBlockState[];
  syncBlocks: CubeSyncBlockState[];
  mirrors: CubeMirrorState[];
  laserSensors: CubeLaserSensorState[];
  mirrorZones: CubeMirrorZoneState[];
  oneWayGates: CubeOneWayGateState[];
  mines: CubeMineState[];
  goals: CubeGoalState[];
  cables: CubeCableState[];
} {
  const bridges: CubeBridgeState[] = level.bridges.map((b) => ({
    id: b.id,
    x: b.x,
    z: b.z,
    channelId: b.channelId,
    invert: b.invert,
    linkColor: b.linkColor,
    elevation: b.elevation,
    extended: Boolean(b.invert),
    progress: b.invert ? 1 : 0
  }));

  const movers: CubeMoverState[] = level.movers.map((m) => ({
    id: m.id,
    fromX: m.fromX,
    fromZ: m.fromZ,
    toX: m.toX,
    toZ: m.toZ,
    x: m.fromX,
    z: m.fromZ,
    prevX: m.fromX,
    prevZ: m.fromZ,
    channelId: m.channelId,
    linkColor: m.linkColor,
    speed: m.speed,
    auto: m.auto,
    linkedSlot: m.linkedSlot,
    linkedAxis: m.linkedAxis,
    linkedMin: m.linkedMin,
    linkedMax: m.linkedMax,
    waypoints: m.waypoints ? m.waypoints.map((wp) => ({ ...wp })) : undefined,
    hideRail: m.hideRail,
    elevation: m.elevation,
    progress: 0,
    direction: 1
  }));

  const buttons: CubeButtonState[] = level.buttons
    .filter((b) => !b.minPlayers || playerCount >= b.minPlayers)
    .map((b) => ({
      id: b.id,
      x: b.x,
      z: b.z,
      channelId: b.channelId,
      colorFilter: b.colorFilter ?? null,
      mode: b.mode,
      andGroup: b.andGroup,
      elevation: b.elevation,
      requiredWeight: b.requiredWeight ?? 1,
      currentWeight: 0,
      pressed: false,
      wasPressed: false,
      linkColor: b.linkColor
    }));

  const spikes: CubeSpikeState[] = level.spikes.map((s) => ({
    id: s.id,
    x: s.x,
    z: s.z,
    elevation: s.elevation,
    triggerMode: s.triggerMode,
    channelId: s.channelId,
    invert: s.invert,
    periodMs: s.periodMs,
    phaseOffsetMs: s.phaseOffsetMs,
    pulseMs: s.pulseMs,
    lastChannelActive: false,
    hidden: s.hidden,
    proximityRadius: s.proximityRadius,
    zoneTiles: s.zoneTiles,
    zoneSlot: s.zoneSlot,
    armedAt: null,
    holdUntil: null,
    active: Boolean(s.invert),
    extend: s.invert ? 1 : 0
  }));

  const lasers: CubeLaserState[] = level.lasers
    .filter((l) => !l.minPlayers || playerCount >= l.minPlayers)
    .map((l) => ({
      id: l.id,
      x: l.x,
      z: l.z,
      elevation: l.elevation,
      fromX: l.x,
      fromZ: l.z,
      patrolToX: l.patrolToX,
      patrolToZ: l.patrolToZ,
      patrolSpeed: l.patrolSpeed,
      patrolChannelId: l.patrolChannelId,
      patrolProgress: 0,
      patrolDir: 1,
      dir: l.dir,
      angleRad: dirToAngleRad(l.dir),
      aimMode: l.aimMode ?? "fixed",
      trackSlot: l.trackSlot,
      linkedSlot: l.linkedSlot,
      linkedAxis: l.linkedAxis,
      linkedMin: l.linkedMin,
      linkedMax: l.linkedMax,
      minAngleRad: l.minAngleRad,
      maxAngleRad: l.maxAngleRad,
      turnSpeed: l.turnSpeed,
      color: l.color,
      colorHex: l.color === "all" ? BARRIER_LASER_HEX : CUBE_COLOR_HEX[l.color],
      channelId: l.channelId,
      invert: l.invert,
      active: true,
      endX: l.x,
      endZ: l.z,
      blockedBy: "edge",
      segments: []
    }));

  const phaseTiles: CubePhaseTileState[] = (level.phaseTiles ?? []).map((p) => ({
    id: p.id,
    x: p.x,
    z: p.z,
    color: p.color,
    colorHex: CUBE_COLOR_HEX[p.color],
    elevation: p.elevation
  }));

  const teleporters: CubeTeleporterState[] = (level.teleporters ?? []).map((t) => ({
    id: t.id,
    pairId: t.pairId,
    x: t.x,
    z: t.z,
    colorHex: t.colorHex,
    colorFilter: t.colorFilter ?? null,
    elevation: t.elevation
  }));

  const lifts: CubeLiftState[] = (level.lifts ?? []).map((lf) => {
    const fromElev = lf.fromElevation ?? 0;
    const toElev = lf.toElevation ?? 1;
    return {
      id: lf.id,
      x: lf.x,
      z: lf.z,
      channelId: lf.channelId,
      linkColor: lf.linkColor,
      fromElevation: fromElev,
      toElevation: toElev,
      raised: false,
      height: fromElev * ELEVATION_HEIGHT
    };
  });

  const crumbleTiles: CubeCrumbleTileState[] = (level.crumbleTiles ?? []).map((ct) => ({
    id: ct.id,
    x: ct.x,
    z: ct.z,
    elevation: ct.elevation,
    crumbleDelayMs: ct.crumbleDelayMs ?? 800,
    respawnMs: ct.respawnMs === undefined ? null : ct.respawnMs,
    state: "intact",
    timerMs: 0
  }));

  const conveyors: CubeConveyorState[] = (level.conveyors ?? []).map((cv) => ({
    id: cv.id,
    x: cv.x,
    z: cv.z,
    dir: cv.dir,
    speed: cv.speed ?? 1.85,
    elevation: cv.elevation,
    channelId: cv.channelId,
    reverseOnChannel: cv.reverseOnChannel,
    invert: cv.invert,
    active: !cv.channelId || Boolean(cv.invert),
    effectiveDir: cv.dir
  }));

  const iceTiles: CubeIceTileState[] = (level.iceTiles ?? []).map((it) => ({
    id: it.id,
    x: it.x,
    z: it.z,
    elevation: it.elevation
  }));

  const pushBlocks: CubePushBlockState[] = (level.pushBlocks ?? []).map((pb) => {
    const color = pb.color ?? "neutral";
    const colorHex =
      pb.colorHex ??
      (pb.passThroughColor
        ? CUBE_COLOR_HEX[pb.passThroughColor]
        : color === "neutral"
          ? "#94a3b8"
          : color === "all"
            ? BARRIER_LASER_HEX
            : CUBE_COLOR_HEX[color]);
    return {
      id: pb.id,
      x: pb.x,
      z: pb.z,
      y: (pb.elevation ?? 0) * ELEVATION_HEIGHT,
      vx: 0,
      vz: 0,
      vy: 0,
      color,
      colorHex,
      passThroughColor: pb.passThroughColor,
      bridgeOnFall: Boolean(pb.bridgeOnFall),
      sunk: false,
      falling: false,
      elevation: pb.elevation
    };
  });

  const syncBlocks: CubeSyncBlockState[] = (level.syncBlocks ?? []).map((sb) => {
    const effSlot = sb.linkedSlot % Math.max(1, playerCount);
    const spawn = level.spawns[effSlot] ?? level.spawns[0] ?? { x: 0, z: 0 };
    return {
      id: sb.id,
      originX: sb.originX,
      originZ: sb.originZ,
      x: sb.originX,
      z: sb.originZ,
      prevX: sb.originX,
      prevZ: sb.originZ,
      anchorPlayerX: spawn.x,
      anchorPlayerZ: spawn.z,
      linkedSlot: sb.linkedSlot,
      axis: sb.axis ?? "xy",
      scaleX: sb.scaleX ?? 1,
      scaleZ: sb.scaleZ ?? 1,
      minX: sb.minX,
      maxX: sb.maxX,
      minZ: sb.minZ,
      maxZ: sb.maxZ,
      role: sb.role,
      elevation: sb.elevation,
      linkColor: sb.linkColor
    };
  });

  const mirrors: CubeMirrorState[] = (level.mirrors ?? []).map((m) => ({
    id: m.id,
    x: m.x,
    z: m.z,
    orientation: m.orientation,
    pushable: Boolean(m.pushable),
    rotatableChannelId: m.rotatableChannelId,
    lastChannelActive: false,
    elevation: m.elevation,
    vx: 0,
    vz: 0
  }));

  const laserSensors: CubeLaserSensorState[] = (level.laserSensors ?? []).map((ls) => ({
    id: ls.id,
    x: ls.x,
    z: ls.z,
    channelId: ls.channelId,
    colorFilter: ls.colorFilter ?? null,
    linkColor: ls.linkColor,
    powered: false,
    elevation: ls.elevation
  }));

  const mirrorZones: CubeMirrorZoneState[] = (level.mirrorZones ?? []).map((mz) => ({
    id: mz.id,
    x: mz.x,
    z: mz.z,
    invertX: mz.invertX ?? true,
    invertY: mz.invertY ?? true,
    channelId: mz.channelId,
    invert: mz.invert,
    active: !mz.channelId || Boolean(mz.invert),
    elevation: mz.elevation
  }));

  const oneWayGates: CubeOneWayGateState[] = (level.oneWayGates ?? []).map((ow) => ({
    id: ow.id,
    x: ow.x,
    z: ow.z,
    dir: ow.dir,
    channelId: ow.channelId,
    invert: ow.invert,
    active: !ow.channelId || Boolean(ow.invert),
    colorHex: ow.colorHex ?? CH_CYAN,
    elevation: ow.elevation
  }));

  const mines: CubeMineState[] = (level.mines ?? []).map((mn) => ({
    id: mn.id,
    x: mn.x,
    z: mn.z,
    triggerRadius: mn.triggerRadius ?? 0.68,
    blastRadius: mn.blastRadius ?? 1.55,
    fuseMs: mn.fuseMs ?? 900,
    state: "idle",
    fuseRemainingMs: 0,
    elevation: mn.elevation
  }));

  const goals: CubeGoalState[] = level.goals
    .filter((g) => g.slot < playerCount)
    .map((g) => {
      const color = CUBE_COLOR_ORDER[g.slot];
      return {
        slot: g.slot,
        color,
        colorHex: CUBE_COLOR_HEX[color],
        x: g.x,
        z: g.z,
        elevation: g.elevation,
        occupied: false
      };
    });

  const cables: CubeCableState[] = level.cables.map((c) => ({
    id: c.id,
    color: c.color,
    active: false,
    points: c.points.map((p) => ({ x: p.x, z: p.z }))
  }));

  return {
    tiles: level.tiles.map((t) => ({ ...t })),
    bridges,
    movers,
    buttons,
    spikes,
    lasers,
    phaseTiles,
    teleporters,
    lifts,
    crumbleTiles,
    conveyors,
    iceTiles,
    pushBlocks,
    syncBlocks,
    mirrors,
    laserSensors,
    mirrorZones,
    oneWayGates,
    mines,
    goals,
    cables
  };
}
