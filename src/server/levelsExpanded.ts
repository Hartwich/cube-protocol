import {
  BARRIER_LASER_HEX,
  CUBE_COLOR_HEX,
  type CubeElevation,
  type CubeTileState
} from "../protocol.js";
import type { CubeLevelDefinition } from "./levels.js";

const CH_CYAN = "#38bdf8";
const CH_AMBER = "#f59e0b";
const CH_EMERALD = "#22c55e";
const CH_VIOLET = "#a855f7";
const CH_PINK = "#f472b6";

function rectTiles(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  kind: "standard" | "wall" | "trench" = "standard",
  elevation: CubeElevation = 0
): CubeTileState[] {
  const out: CubeTileState[] = [];
  for (let x = x0; x <= x1; x++) {
    for (let z = z0; z <= z1; z++) {
      out.push(elevation > 0 ? { x, z, kind, elevation } : { x, z, kind });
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

function wallsAt(elevation: CubeElevation, ...coords: Array<[number, number]>): CubeTileState[] {
  return coords.map(([x, z]) =>
    elevation > 0 ? { x, z, kind: "wall" as const, elevation } : { x, z, kind: "wall" as const }
  );
}

/**
 * Chambers 17–36 (v4.0):
 * - Introduces every extended mechanic cleanly (17–27), now with non-linear layouts,
 *   recessed trenches, tall sync shields, and unmistakable Mirror-Mind puzzles.
 * - Escalates into multi-mechanic & multi-elevation (0..3) combinations (28–36),
 *   including Color-Phased Pushable Blocks (32), Single-File Zone-Spike Tightrope (33),
 *   3-Tier Opposite-Corner Tower (34), 4-Quadrant Citadel (35), and 4-Tier Finale (36).
 */
export const EXPANDED_LEVELS: CubeLevelDefinition[] = [
  // 17. Crumble Run — crumble spans with a pulsing center-island timed spike
  {
    id: "crumble-run",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 2, 5),
      rectTiles(5, 2, 5, 4),
      rectTiles(8, 1, 10, 5),
      walls([0, 3], [10, 3])
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 2 }, { slot: 3, x: 0, z: 4 }
    ],
    goals: [
      { slot: 0, x: 9, z: 2 }, { slot: 1, x: 9, z: 4 },
      { slot: 2, x: 10, z: 2 }, { slot: 3, x: 10, z: 4 }
    ],
    bridges: [],
    movers: [],
    buttons: [],
    spikes: [
      { id: "crSp1", x: 5, z: 3, triggerMode: "proximity", hidden: true }
    ],
    lasers: [],
    crumbleTiles: [
      { id: "crN1", x: 3, z: 2, crumbleDelayMs: 900, respawnMs: 2400 },
      { id: "crN2", x: 4, z: 2, crumbleDelayMs: 900, respawnMs: 2400 },
      { id: "crN3", x: 6, z: 2, crumbleDelayMs: 900, respawnMs: 2400 },
      { id: "crN4", x: 7, z: 2, crumbleDelayMs: 900, respawnMs: 2400 },
      { id: "crS1", x: 3, z: 4, crumbleDelayMs: 900, respawnMs: 2400 },
      { id: "crS2", x: 4, z: 4, crumbleDelayMs: 900, respawnMs: 2400 },
      { id: "crS3", x: 6, z: 4, crumbleDelayMs: 900, respawnMs: 2400 },
      { id: "crS4", x: 7, z: 4, crumbleDelayMs: 900, respawnMs: 2400 }
    ],
    cables: []
  },

  // 18. Conveyor Shift (v4.6 — both belts push WEST faster than walking; hold switches must reverse them!)
  {
    id: "conveyor-shift",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 2, 5),
      rectTiles(7, 1, 10, 5),
      walls([1, 3])
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 2 }, { slot: 3, x: 0, z: 4 }
    ],
    goals: [
      { slot: 0, x: 9, z: 2 }, { slot: 1, x: 9, z: 4 },
      { slot: 2, x: 10, z: 2 }, { slot: 3, x: 10, z: 4 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      { id: "csRev", x: 1, z: 5, channelId: "chCS", mode: "hold", linkColor: CH_CYAN },
      { id: "csEast", x: 8, z: 5, channelId: "chCS", mode: "hold", linkColor: CH_CYAN }
    ],
    spikes: [],
    lasers: [],
    conveyors: [
      { id: "cvA1", x: 3, z: 2, dir: "west", speed: 3.8, channelId: "chCS", reverseOnChannel: true },
      { id: "cvA2", x: 4, z: 2, dir: "west", speed: 3.8, channelId: "chCS", reverseOnChannel: true },
      { id: "cvA3", x: 5, z: 2, dir: "west", speed: 3.8, channelId: "chCS", reverseOnChannel: true },
      { id: "cvA4", x: 6, z: 2, dir: "west", speed: 3.8, channelId: "chCS", reverseOnChannel: true },
      { id: "cvB1", x: 3, z: 4, dir: "west", speed: 3.8, channelId: "chCS", reverseOnChannel: true },
      { id: "cvB2", x: 4, z: 4, dir: "west", speed: 3.8, channelId: "chCS", reverseOnChannel: true },
      { id: "cvB3", x: 5, z: 4, dir: "west", speed: 3.8, channelId: "chCS", reverseOnChannel: true },
      { id: "cvB4", x: 6, z: 4, dir: "west", speed: 3.8, channelId: "chCS", reverseOnChannel: true }
    ],
    cables: []
  },

  // 19. Frost Glide — introduces low-friction ice tiles & stopper walls
  {
    id: "frost-glide",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 2, 5),
      rectTiles(8, 1, 10, 5),
      walls([10, 1], [10, 5], [7, 0])
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 2 }, { slot: 3, x: 0, z: 4 }
    ],
    goals: [
      { slot: 0, x: 9, z: 2 }, { slot: 1, x: 9, z: 4 },
      { slot: 2, x: 9, z: 1 }, { slot: 3, x: 9, z: 5 }
    ],
    bridges: [
      { id: "fgB1", x: 7, z: 2, channelId: "chFG", linkColor: CH_EMERALD },
      { id: "fgB2", x: 7, z: 4, channelId: "chFG", linkColor: CH_EMERALD }
    ],
    movers: [],
    buttons: [
      { id: "fgSwL", x: 2, z: 5, channelId: "chFG", mode: "hold", linkColor: CH_EMERALD },
      { id: "fgSwR", x: 8, z: 3, channelId: "chFG", mode: "toggle", linkColor: CH_EMERALD }
    ],
    spikes: [],
    lasers: [],
    iceTiles: [
      { id: "fgI1", x: 3, z: 2 }, { id: "fgI2", x: 4, z: 2 }, { id: "fgI3", x: 5, z: 2 }, { id: "fgI4", x: 6, z: 2 },
      { id: "fgI5", x: 3, z: 3 }, { id: "fgI6", x: 4, z: 3 }, { id: "fgI7", x: 5, z: 3 }, { id: "fgI8", x: 6, z: 3 },
      { id: "fgI9", x: 3, z: 4 }, { id: "fgI10", x: 4, z: 4 }, { id: "fgI11", x: 5, z: 4 }, { id: "fgI12", x: 6, z: 4 }
    ],
    cables: [
      { id: "cfg1", channelId: "chFG", color: CH_EMERALD, points: [{ x: 2, z: 5 }, { x: 7, z: 5 }, { x: 7, z: 4 }] },
      { id: "cfg2", channelId: "chFG", color: CH_EMERALD, points: [{ x: 8, z: 3 }, { x: 7, z: 3 }, { x: 7, z: 2 }] }
    ]
  },

  // 20. Crate Bridge (v4.0 Redesign) — South-to-North non-linear layout, VISIBLE RECESSED TRENCH, ONLY 1 bridge crate + laser hold crate
  {
    id: "crate-bridge",
    cols: 9,
    rows: 9,
    tiles: mergeTiles(
      rectTiles(1, 5, 7, 8, "standard"),
      rectTiles(1, 4, 7, 4, "trench"),
      rectTiles(1, 0, 7, 3, "standard"),
      walls([1, 0], [7, 0])
    ),
    spawns: [
      { slot: 0, x: 3, z: 7 }, { slot: 1, x: 5, z: 7 },
      { slot: 2, x: 2, z: 7 }, { slot: 3, x: 6, z: 7 }
    ],
    goals: [
      { slot: 0, x: 2, z: 0 }, { slot: 1, x: 6, z: 0 },
      { slot: 2, x: 3, z: 0 }, { slot: 3, x: 5, z: 0 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      { id: "cbPlate", x: 6, z: 2, channelId: "chCBLas", mode: "hold", linkColor: BARRIER_LASER_HEX }
    ],
    spikes: [
      { id: "cbSp1", x: 2, z: 2, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 4, z: 2 }] }
    ],
    lasers: [
      { id: "cbLas", x: 1, z: 1, dir: "east", color: "all", channelId: "chCBLas", invert: true }
    ],
    pushBlocks: [
      { id: "cbB1", x: 4, z: 6, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: true },
      { id: "cbB3", x: 5, z: 2, color: "neutral", colorHex: "#94a3b8" }
    ],
    cables: [
      { id: "ccbL", channelId: "chCBLas", color: BARRIER_LASER_HEX, points: [{ x: 6, z: 2 }, { x: 6, z: 1 }, { x: 1, z: 1 }] }
    ]
  },

  // 21. Weight Lock (v4.6 — separate AND-linked plates instead of cramming 2 entities onto 1 tile!)
  {
    id: "weight-lock",
    cols: 10,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 3, 5),
      rectTiles(6, 1, 9, 5),
      walls([9, 1], [9, 5])
    ),
    spawns: [
      { slot: 0, x: 0, z: 2 }, { slot: 1, x: 0, z: 4 },
      { slot: 2, x: 1, z: 4 }, { slot: 3, x: 1, z: 5 }
    ],
    goals: [
      { slot: 0, x: 8, z: 1 }, { slot: 1, x: 8, z: 5 },
      { slot: 2, x: 9, z: 2 }, { slot: 3, x: 9, z: 4 }
    ],
    bridges: [
      { id: "wlB1", x: 4, z: 3, channelId: "chWL", linkColor: CH_VIOLET },
      { id: "wlB2", x: 5, z: 3, channelId: "chWL", linkColor: CH_VIOLET }
    ],
    movers: [],
    buttons: [
      { id: "wlL1", x: 2, z: 2, channelId: "chWL", mode: "hold", andGroup: "wlWest", linkColor: CH_VIOLET },
      { id: "wlL2", x: 2, z: 4, channelId: "chWL", mode: "hold", andGroup: "wlWest", linkColor: CH_VIOLET },
      { id: "wlR1", x: 7, z: 2, channelId: "chWL", mode: "hold", andGroup: "wlEast", linkColor: CH_VIOLET },
      { id: "wlR2", x: 7, z: 4, channelId: "chWL", mode: "hold", andGroup: "wlEast", linkColor: CH_VIOLET }
    ],
    spikes: [],
    lasers: [],
    pushBlocks: [
      { id: "wlC1", x: 1, z: 2, color: "neutral", colorHex: "#94a3b8" },
      { id: "wlC4", x: 8, z: 2, color: "neutral", colorHex: "#94a3b8" }
    ],
    cables: []
  },

  // 22. Shadow Block (v4.0 Upgrade) — showcases BOTH Sync Platform AND Tall Sync Laser-Shield Block!
  {
    id: "shadow-block",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 3, 5),
      rectTiles(7, 1, 10, 5),
      walls([10, 1], [10, 5])
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 2 }, { slot: 3, x: 0, z: 4 }
    ],
    goals: [
      { slot: 0, x: 10, z: 2 }, { slot: 1, x: 10, z: 4 },
      { slot: 2, x: 9, z: 1 }, { slot: 3, x: 9, z: 5 }
    ],
    bridges: [
      { id: "sbBr1", x: 4, z: 2, channelId: "chSB", linkColor: CH_AMBER },
      { id: "sbBr2", x: 5, z: 2, channelId: "chSB", linkColor: CH_AMBER },
      { id: "sbBr3", x: 6, z: 2, channelId: "chSB", linkColor: CH_AMBER }
    ],
    movers: [],
    buttons: [
      { id: "sbBtn", x: 9, z: 4, channelId: "chSB", mode: "toggle", linkColor: CH_AMBER }
    ],
    spikes: [],
    lasers: [
      { id: "sbLas", x: 8, z: 1, dir: "south", color: "all", channelId: "chSB", invert: true }
    ],
    syncBlocks: [
      {
        id: "sbPlat", originX: 4, originZ: 4, linkedSlot: 0,
        axis: "x", scaleX: 1.0, scaleZ: 0, minX: 4, maxX: 6, minZ: 4, maxZ: 4,
        role: "platform", linkColor: CH_CYAN
      },
      {
        id: "sbShield", originX: 7, originZ: 3, linkedSlot: 0,
        axis: "x", scaleX: 1.0, scaleZ: 0, minX: 7, maxX: 9, minZ: 3, maxZ: 3,
        role: "shield", linkColor: CH_AMBER
      }
    ],
    cables: [
      { id: "csb1", channelId: "chSB", color: CH_AMBER, points: [{ x: 9, z: 4 }, { x: 8, z: 4 }, { x: 8, z: 1 }] },
      { id: "csb2", channelId: "chSB", color: CH_AMBER, points: [{ x: 9, z: 4 }, { x: 6, z: 4 }, { x: 6, z: 2 }] }
    ]
  },

  // 23. Prism Beam (v4.0 Redesign) — Expanded 11x9 tall optical arena with dramatic 3-tile north/south reflection, Red-beam shielding & single shared bridge
  {
    id: "prism-beam",
    cols: 11,
    rows: 9,
    tiles: mergeTiles(
      rectTiles(0, 1, 5, 7),
      rectTiles(8, 1, 10, 7),
      walls([10, 4])
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 6 },
      { slot: 2, x: 0, z: 6 }, { slot: 3, x: 1, z: 7 }
    ],
    goals: [
      { slot: 0, x: 9, z: 2 }, { slot: 1, x: 9, z: 6 },
      { slot: 2, x: 10, z: 2 }, { slot: 3, x: 10, z: 6 }
    ],
    bridges: [
      { id: "pbB1", x: 6, z: 2, channelId: "chPB", linkColor: CH_EMERALD },
      { id: "pbB2", x: 7, z: 2, channelId: "chPB", linkColor: CH_EMERALD }
    ],
    movers: [],
    buttons: [
      { id: "pbFlip", x: 2, z: 7, channelId: "chPMir", mode: "toggle", linkColor: CH_AMBER }
    ],
    spikes: [
      { id: "pbSp1", x: 8, z: 4, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 7, z: 2 }] }
    ],
    lasers: [
      { id: "pbLas", x: 0, z: 4, dir: "east", color: "red" }
    ],
    mirrors: [
      { id: "pbM1", x: 4, z: 4, orientation: "ne_sw", rotatableChannelId: "chPMir" }
    ],
    laserSensors: [
      { id: "pbSen", x: 4, z: 7, channelId: "chPB", colorFilter: "red", linkColor: CH_EMERALD }
    ],
    cables: [
      { id: "cpbM", channelId: "chPMir", color: CH_AMBER, points: [{ x: 2, z: 7 }, { x: 3, z: 7 }, { x: 3, z: 4 }, { x: 4, z: 4 }] },
      { id: "cpbS", channelId: "chPB", color: CH_EMERALD, points: [{ x: 4, z: 7 }, { x: 6, z: 7 }, { x: 6, z: 2 }] }
    ]
  },

  // 24. Mirror Mind (v4.0 Redesign) — Unmistakable inverted-controls S-bridge over void + HUD alert + south rescue bridge
  {
    id: "mirror-mind",
    cols: 11,
    rows: 9,
    tiles: mergeTiles(
      rectTiles(0, 3, 2, 6),
      // Narrow 1-tile inverted S-corridor over the void!
      [
        { x: 2, z: 2, kind: "standard" },
        { x: 3, z: 2, kind: "standard" },
        { x: 4, z: 2, kind: "standard" },
        { x: 4, z: 1, kind: "standard" },
        { x: 5, z: 1, kind: "standard" },
        { x: 6, z: 1, kind: "standard" },
        { x: 7, z: 1, kind: "standard" },
        { x: 7, z: 2, kind: "standard" }
      ],
      rectTiles(8, 2, 10, 6)
    ),
    spawns: [
      { slot: 0, x: 1, z: 3 }, { slot: 1, x: 1, z: 5 },
      { slot: 2, x: 0, z: 4 }, { slot: 3, x: 0, z: 6 }
    ],
    goals: [
      { slot: 0, x: 9, z: 3 }, { slot: 1, x: 9, z: 5 },
      { slot: 2, x: 10, z: 3 }, { slot: 3, x: 10, z: 5 }
    ],
    bridges: [
      { id: "mmBr1", x: 3, z: 5, channelId: "chMM", linkColor: CH_VIOLET },
      { id: "mmBr2", x: 4, z: 5, channelId: "chMM", linkColor: CH_VIOLET },
      { id: "mmBr3", x: 5, z: 5, channelId: "chMM", linkColor: CH_VIOLET },
      { id: "mmBr4", x: 6, z: 5, channelId: "chMM", linkColor: CH_VIOLET },
      { id: "mmBr5", x: 7, z: 5, channelId: "chMM", linkColor: CH_VIOLET }
    ],
    movers: [],
    buttons: [
      { id: "mmOff", x: 8, z: 2, channelId: "chMM", mode: "toggle", linkColor: CH_VIOLET }
    ],
    spikes: [
      { id: "mmSp1", x: 8, z: 4, triggerMode: "channel", channelId: "chMM", invert: true }
    ],
    lasers: [],
    mirrorZones: [
      { id: "mz1", x: 3, z: 2, invertX: true, invertY: true, channelId: "chMM", invert: true },
      { id: "mz2", x: 4, z: 2, invertX: true, invertY: true, channelId: "chMM", invert: true },
      { id: "mz3", x: 4, z: 1, invertX: true, invertY: true, channelId: "chMM", invert: true },
      { id: "mz4", x: 5, z: 1, invertX: true, invertY: true, channelId: "chMM", invert: true },
      { id: "mz5", x: 6, z: 1, invertX: true, invertY: true, channelId: "chMM", invert: true },
      { id: "mz6", x: 7, z: 1, invertX: true, invertY: true, channelId: "chMM", invert: true }
    ],
    cables: [
      { id: "cmm1", channelId: "chMM", color: CH_VIOLET, points: [{ x: 8, z: 2 }, { x: 7, z: 2 }, { x: 7, z: 1 }] },
      { id: "cmm2", channelId: "chMM", color: CH_VIOLET, points: [{ x: 8, z: 2 }, { x: 8, z: 5 }, { x: 7, z: 5 }] }
    ]
  },

  // 25. One-Way Vault (v4.0 Redesign) — Non-linear center-start clockwise ring vault with 2 one-way gates, barrier laser, timed spike & south bridge
  {
    id: "one-way-vault",
    cols: 11,
    rows: 9,
    tiles: mergeTiles(
      // Center Courtyard (Start!)
      rectTiles(4, 3, 6, 5),
      // West Wing
      rectTiles(1, 1, 2, 7),
      // North Corridor + One-Way choke
      rectTiles(3, 1, 7, 2),
      // East Wing
      rectTiles(8, 1, 9, 7),
      // West Gate connector tile
      [{ x: 3, z: 4, kind: "standard" }],
      walls([5, 2])
    ),
    spawns: [
      { slot: 0, x: 4, z: 4 }, { slot: 1, x: 5, z: 4 },
      { slot: 2, x: 6, z: 4 }, { slot: 3, x: 5, z: 5 }
    ],
    goals: [
      { slot: 0, x: 9, z: 7 }, { slot: 1, x: 9, z: 1 },
      { slot: 2, x: 8, z: 7 }, { slot: 3, x: 9, z: 2 }
    ],
    bridges: [
      { id: "owBrE", x: 7, z: 4, channelId: "chOWEast", linkColor: CH_CYAN },
      { id: "owBrS1", x: 3, z: 7, channelId: "chOWSouth", linkColor: CH_EMERALD },
      { id: "owBrS2", x: 4, z: 7, channelId: "chOWSouth", linkColor: CH_EMERALD },
      { id: "owBrS3", x: 5, z: 7, channelId: "chOWSouth", linkColor: CH_EMERALD },
      { id: "owBrS4", x: 6, z: 7, channelId: "chOWSouth", linkColor: CH_EMERALD },
      { id: "owBrS5", x: 7, z: 7, channelId: "chOWSouth", linkColor: CH_EMERALD }
    ],
    movers: [],
    buttons: [
      { id: "owLasHold", x: 1, z: 7, channelId: "chOWLas", mode: "hold", linkColor: BARRIER_LASER_HEX },
      { id: "owBrBtn", x: 8, z: 2, channelId: "chOWEast", mode: "toggle", linkColor: CH_CYAN },
      { id: "owSeLock", x: 8, z: 6, channelId: "chOWSouth", mode: "toggle", linkColor: CH_EMERALD },
      { id: "owSeLas", x: 9, z: 7, channelId: "chOWLas", mode: "hold", linkColor: BARRIER_LASER_HEX }
    ],
    spikes: [
      { id: "owSpk", x: 4, z: 1, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 2, z: 4 }] }
    ],
    lasers: [
      { id: "owLas", x: 8, z: 5, dir: "east", color: "all", channelId: "chOWLas", invert: true }
    ],
    oneWayGates: [
      { id: "owW", x: 3, z: 4, dir: "west", colorHex: CH_CYAN },
      { id: "owN", x: 5, z: 1, dir: "east", colorHex: CH_AMBER }
    ],
    cables: [
      { id: "cow1", channelId: "chOWLas", color: BARRIER_LASER_HEX, points: [{ x: 1, z: 7 }, { x: 1, z: 5 }, { x: 8, z: 5 }] },
      { id: "cow2", channelId: "chOWEast", color: CH_CYAN, points: [{ x: 8, z: 2 }, { x: 7, z: 2 }, { x: 7, z: 4 }] },
      { id: "cow3", channelId: "chOWSouth", color: CH_EMERALD, points: [{ x: 8, z: 6 }, { x: 8, z: 7 }, { x: 7, z: 7 }] }
    ]
  },

  // 26. Patrol Corridor (v4.6 — no laser off-switch; weave strictly through cover alcoves!)
  {
    id: "patrol-corridor",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 0, 10, 6),
      walls([3, 2], [3, 4], [6, 2], [6, 4], [8, 2], [8, 4])
    ),
    spawns: [
      { slot: 0, x: 0, z: 2 }, { slot: 1, x: 0, z: 4 },
      { slot: 2, x: 1, z: 2 }, { slot: 3, x: 1, z: 4 }
    ],
    goals: [
      { slot: 0, x: 10, z: 2 }, { slot: 1, x: 10, z: 4 },
      { slot: 2, x: 10, z: 1 }, { slot: 3, x: 10, z: 5 }
    ],
    bridges: [],
    movers: [],
    buttons: [],
    spikes: [],
    lasers: [
      {
        id: "pcPat1", x: 4, z: 0, patrolToX: 7, patrolToZ: 0,
        patrolSpeed: 0.42, dir: "south", color: "all"
      }
    ],
    cables: []
  },

  // 27. Trap Relay (v4.6 — no laser off-switch; Red must steer the linked laser safely south!)
  {
    id: "trap-relay",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 2, 5),
      rectTiles(3, 1, 7, 2),
      rectTiles(4, 3, 6, 3),
      rectTiles(3, 4, 7, 5).filter((t) => !(t.x === 6 && t.z === 5)),
      rectTiles(8, 1, 10, 5),
      walls([6, 4])
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 2 }, { slot: 3, x: 0, z: 4 }
    ],
    goals: [
      { slot: 0, x: 9, z: 2 }, { slot: 1, x: 9, z: 4 },
      { slot: 2, x: 10, z: 2 }, { slot: 3, x: 10, z: 4 }
    ],
    bridges: [
      { id: "trBrS", x: 6, z: 5, channelId: "chTRSouth", linkColor: CH_EMERALD }
    ],
    movers: [],
    buttons: [
      { id: "trBtnN", x: 7, z: 2, channelId: "chTRSouth", mode: "toggle", linkColor: CH_EMERALD }
    ],
    spikes: [
      { id: "trProx", x: 5, z: 3, triggerMode: "proximity", hidden: true },
      { id: "trBetrayS", x: 4, z: 4, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 4, z: 2 }] },
      { id: "trBetrayN", x: 4, z: 2, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 4, z: 4 }] },
      { id: "trExitTrap", x: 7, z: 5, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 7, z: 2 }] }
    ],
    lasers: [
      {
        id: "trLas", x: 5, z: 6, dir: "north", color: "red",
        aimMode: "linked_rotate", linkedSlot: 0, linkedAxis: "x",
        linkedMin: 1, linkedMax: 8, minAngleRad: -Math.PI * 0.50, maxAngleRad: 0
      }
    ],
    cables: []
  },

  // 28. Ice Foundry (v4.4 Bypass Closed) — solid z=4 wall makes BOTH NE push-block plate AND SE trench crate strictly mandatory!
  {
    id: "ice-foundry",
    cols: 12,
    rows: 9,
    tiles: mergeTiles(
      rectTiles(0, 1, 5, 7, "standard"),
      rectTiles(6, 5, 6, 7, "trench"),
      rectTiles(7, 1, 11, 7, "standard"),
      walls([6, 3], [7, 4], [8, 4], [9, 4], [10, 4], [11, 4])
    ),
    spawns: [
      { slot: 0, x: 0, z: 2 }, { slot: 1, x: 0, z: 6 },
      { slot: 2, x: 1, z: 1 }, { slot: 3, x: 1, z: 5 }
    ],
    goals: [
      { slot: 0, x: 10, z: 1 }, { slot: 1, x: 10, z: 7 },
      { slot: 2, x: 10, z: 2 }, { slot: 3, x: 10, z: 6 }
    ],
    bridges: [
      { id: "ifBr", x: 6, z: 2, channelId: "chIFBr", linkColor: CH_AMBER }
    ],
    movers: [],
    buttons: [
      { id: "ifRevBtn", x: 1, z: 7, channelId: "chIFRev", mode: "toggle", linkColor: CH_CYAN },
      { id: "ifPlate", x: 5, z: 3, channelId: "chIFBr", mode: "hold", linkColor: CH_AMBER },
      { id: "ifLasBtn", x: 7, z: 5, channelId: "chIFLas", mode: "toggle", linkColor: BARRIER_LASER_HEX }
    ],
    spikes: [
      { id: "ifSp1", x: 9, z: 2, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 9, z: 6 }] },
      { id: "ifSp2", x: 9, z: 6, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 9, z: 2 }] },
      // 9-tile momentary NE area-spike burst fired whenever ifLasBtn toggles chIFLas!
      ...Array.from({ length: 3 }, (_, ix) =>
        Array.from({ length: 3 }, (_, iz) => ({
          id: `ifBurst_${9 + ix}_${1 + iz}`,
          x: 9 + ix,
          z: 1 + iz,
          triggerMode: "channel" as const,
          channelId: "chIFLas",
          hidden: true,
          pulseMs: 1250
        }))
      ).flat()
    ],
    lasers: [
      { id: "ifLas", x: 8, z: 1, dir: "south", color: "all", channelId: "chIFLas", invert: true }
    ],
    iceTiles: [
      { id: "ifI1", x: 2, z: 3 }, { id: "ifI2", x: 3, z: 3 },
      { id: "ifI3", x: 5, z: 6 }
    ],
    conveyors: [
      { id: "ifC1", x: 4, z: 3, dir: "west", speed: 1.9, channelId: "chIFRev", reverseOnChannel: true }
    ],
    pushBlocks: [
      { id: "ifBlk1", x: 1, z: 3, color: "neutral", colorHex: "#94a3b8" },
      { id: "ifBlk2", x: 4, z: 6, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: true }
    ],
    cables: [
      { id: "cif1", channelId: "chIFRev", color: CH_CYAN, points: [{ x: 1, z: 7 }, { x: 4, z: 7 }, { x: 4, z: 3 }] },
      { id: "cif2", channelId: "chIFBr", color: CH_AMBER, points: [{ x: 5, z: 3 }, { x: 5, z: 2 }, { x: 6, z: 2 }] },
      { id: "cif3", channelId: "chIFLas", color: BARRIER_LASER_HEX, points: [{ x: 7, z: 5 }, { x: 8, z: 5 }, { x: 8, z: 1 }] }
    ]
  },

  // 29. Prism Fortress (v4.0 Redesign) — True TWO-MIRROR Z-bounce (pushable + rotatable) + Timed Spikes + Fortress Bridge + Fast Red Sentinel (14 rad/s)
  {
    id: "prism-fortress",
    cols: 12,
    rows: 9,
    tiles: mergeTiles(
      rectTiles(0, 0, 5, 8),
      rectTiles(7, 0, 11, 8),
      walls([6, 0], [6, 1], [6, 2], [6, 3], [6, 5], [6, 6], [6, 7], [6, 8], [8, 3], [8, 4], [8, 5])
    ),
    spawns: [
      { slot: 0, x: 1, z: 1 }, { slot: 1, x: 1, z: 7 },
      { slot: 2, x: 0, z: 0 }, { slot: 3, x: 0, z: 8 }
    ],
    goals: [
      { slot: 0, x: 10, z: 2 }, { slot: 1, x: 10, z: 7 },
      { slot: 2, x: 11, z: 2 }, { slot: 3, x: 11, z: 7 }
    ],
    bridges: [
      { id: "pfBr", x: 6, z: 4, channelId: "chPFBr", linkColor: CH_EMERALD }
    ],
    movers: [],
    buttons: [
      { id: "pfRotBtn", x: 1, z: 8, channelId: "chPFMir", mode: "toggle", linkColor: CH_AMBER },
      { id: "pfSentBtn", x: 10, z: 1, channelId: "chPFSentOff", mode: "toggle", linkColor: CUBE_COLOR_HEX.red }
    ],
    spikes: [
      { id: "pfSp1", x: 2, z: 4, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 4, z: 4 }] },
      { id: "pfSp2", x: 4, z: 4, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 2, z: 4 }] }
    ],
    lasers: [
      { id: "pfSrc", x: 0, z: 2, dir: "east", color: "red" },
      { id: "pfSent", x: 9, z: 4, dir: "west", color: "red", channelId: "chPFSentOff", invert: true, aimMode: "track_nearest", turnSpeed: 14 }
    ],
    mirrors: [
      { id: "pfM1", x: 3, z: 1, orientation: "nw_se", pushable: true },
      { id: "pfM2", x: 3, z: 6, orientation: "ne_sw", rotatableChannelId: "chPFMir" }
    ],
    laserSensors: [
      { id: "pfSen", x: 4, z: 6, channelId: "chPFBr", colorFilter: "red", linkColor: CH_EMERALD }
    ],
    cables: [
      { id: "cpf1", channelId: "chPFMir", color: CH_AMBER, points: [{ x: 1, z: 8 }, { x: 3, z: 8 }, { x: 3, z: 6 }] },
      { id: "cpf2", channelId: "chPFBr", color: CH_EMERALD, points: [{ x: 4, z: 6 }, { x: 4, z: 4 }, { x: 6, z: 4 }] },
      { id: "cpf3", channelId: "chPFSentOff", color: CUBE_COLOR_HEX.red, points: [{ x: 10, z: 1 }, { x: 9, z: 1 }, { x: 9, z: 4 }] }
    ]
  },

  // 30. Chrono Gauntlet (v4.0 Polish) — Crumble tiles + Patrolling laser + Timed Spike choke + One-way gate
  {
    id: "chrono-gauntlet",
    cols: 12,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 2, 5),
      rectTiles(5, 1, 7, 5),
      rectTiles(9, 1, 11, 5),
      walls([3, 1], [6, 1], [6, 2], [6, 4], [6, 5], [9, 1], [9, 5])
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 2 }, { slot: 3, x: 0, z: 4 }
    ],
    goals: [
      { slot: 0, x: 10, z: 2 }, { slot: 1, x: 10, z: 4 },
      { slot: 2, x: 11, z: 2 }, { slot: 3, x: 11, z: 4 }
    ],
    bridges: [
      { id: "cgB1", x: 8, z: 2, channelId: "chCG", linkColor: CH_PINK },
      { id: "cgB2", x: 8, z: 4, channelId: "chCG", linkColor: CH_PINK }
    ],
    movers: [],
    buttons: [
      { id: "cgBtn", x: 7, z: 1, channelId: "chCG", mode: "toggle", linkColor: CH_PINK }
    ],
    spikes: [
      { id: "cgSp1", x: 5, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 4, z: 2 }, { x: 4, z: 4 }] },
      // Momentary corridor burst whenever cgBtn toggles chCG!
      { id: "cgBurst_5_2", x: 5, z: 2, triggerMode: "channel", channelId: "chCG", hidden: true, pulseMs: 1200 },
      { id: "cgBurst_5_4", x: 5, z: 4, triggerMode: "channel", channelId: "chCG", hidden: true, pulseMs: 1200 }
    ],
    lasers: [
      {
        id: "cgPat", x: 3, z: 0, patrolToX: 4, patrolToZ: 0,
        patrolSpeed: 0.45, dir: "south", color: "all", channelId: "chCG", invert: true
      }
    ],
    crumbleTiles: [
      { id: "cgC1", x: 3, z: 2, crumbleDelayMs: 900, respawnMs: 2400 },
      { id: "cgC2", x: 4, z: 2, crumbleDelayMs: 900, respawnMs: 2400 },
      { id: "cgC3", x: 3, z: 4, crumbleDelayMs: 900, respawnMs: 2400 },
      { id: "cgC4", x: 4, z: 4, crumbleDelayMs: 900, respawnMs: 2400 }
    ],
    oneWayGates: [
      { id: "cgOG", x: 6, z: 3, dir: "east", colorHex: CH_CYAN }
    ],
    cables: [
      { id: "ccg", channelId: "chCG", color: CH_PINK, points: [{ x: 7, z: 1 }, { x: 8, z: 1 }, { x: 8, z: 2 }] }
    ]
  },

  // 31. Quantum Nexus (v4.0 Redesign) — Redundant Blue phase lane REMOVED (must ride Red's sync platform!) + 3 Elevations (0, 1, 2) + Split-tier Goals!
  {
    id: "quantum-nexus",
    cols: 12,
    rows: 8,
    tiles: mergeTiles(
      rectTiles(0, 1, 2, 6, "standard", 0),
      rectTiles(5, 1, 6, 6, "standard", 0),
      rectTiles(8, 1, 11, 3, "standard", 1),
      rectTiles(9, 4, 11, 6, "standard", 2),
      rectTiles(8, 5, 8, 6, "standard", 2)
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 }, { slot: 1, x: 2, z: 4 },
      { slot: 2, x: 1, z: 4 }, { slot: 3, x: 1, z: 5 }
    ],
    goals: [
      { slot: 0, x: 10, z: 5, elevation: 2 },
      { slot: 1, x: 10, z: 1, elevation: 1 },
      { slot: 2, x: 10, z: 6, elevation: 2 },
      { slot: 3, x: 11, z: 2, elevation: 1 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      { id: "qnBtn1", x: 10, z: 3, channelId: "chQNL1", mode: "toggle", linkColor: CH_CYAN, elevation: 1 },
      { id: "qnBtn2", x: 10, z: 2, channelId: "chQNL2", mode: "toggle", linkColor: CH_VIOLET, elevation: 1 }
    ],
    spikes: [],
    lasers: [],
    phaseTiles: [
      { id: "qnPR1", x: 3, z: 2, color: "red" },
      { id: "qnPR2", x: 4, z: 2, color: "red" }
    ],
    teleporters: [
      { id: "qnTp1", pairId: "Q", x: 6, z: 1, colorHex: CH_VIOLET, elevation: 0 },
      { id: "qnTp2", pairId: "Q", x: 9, z: 1, colorHex: CH_VIOLET, elevation: 1 }
    ],
    lifts: [
      { id: "qnLift1", x: 7, z: 2, channelId: "chQNL1", linkColor: CH_CYAN, fromElevation: 0, toElevation: 1 },
      { id: "qnLift2", x: 8, z: 4, channelId: "chQNL2", linkColor: CH_VIOLET, fromElevation: 1, toElevation: 2 }
    ],
    syncBlocks: [
      {
        id: "qnSync", originX: 3, originZ: 4, linkedSlot: 0,
        axis: "x", scaleX: 1.0, scaleZ: 0, minX: 3, maxX: 4, minZ: 4, maxZ: 4,
        role: "platform", linkColor: CH_AMBER
      }
    ],
    cables: [
      { id: "cqn1", channelId: "chQNL1", color: CH_CYAN, points: [{ x: 10, z: 3 }, { x: 7, z: 3 }, { x: 7, z: 2 }] },
      { id: "cqn2", channelId: "chQNL2", color: CH_VIOLET, points: [{ x: 10, z: 2 }, { x: 8, z: 2 }, { x: 8, z: 4 }] }
    ]
  },

  // 32. Phase-Block Lab (NEW v4.0) — Introduces Color-Phased Pushable Blocks (Blue phases through; Red pushes into trench & walks across!)
  {
    id: "phase-block-lab",
    cols: 11,
    rows: 8,
    tiles: mergeTiles(
      rectTiles(0, 1, 4, 6, "standard"),
      rectTiles(5, 5, 5, 6, "trench"),
      rectTiles(6, 1, 10, 6, "standard"),
      walls([3, 1], [4, 1], [3, 3], [4, 3])
    ),
    spawns: [
      { slot: 0, x: 1, z: 5 }, { slot: 1, x: 1, z: 2 },
      { slot: 2, x: 0, z: 4 }, { slot: 3, x: 0, z: 6 }
    ],
    goals: [
      { slot: 0, x: 9, z: 2 }, { slot: 1, x: 9, z: 5 },
      { slot: 2, x: 10, z: 2 }, { slot: 3, x: 10, z: 5 }
    ],
    bridges: [
      { id: "pblBr", x: 5, z: 2, channelId: "chPBLBr", linkColor: CH_EMERALD }
    ],
    movers: [],
    buttons: [
      { id: "pblSw", x: 4, z: 2, channelId: "chPBLLas", colorFilter: "blue", mode: "toggle", linkColor: CUBE_COLOR_HEX.blue },
      { id: "pblEastBtn", x: 7, z: 5, channelId: "chPBLBr", mode: "toggle", linkColor: CH_EMERALD }
    ],
    spikes: [
      { id: "pblSp1", x: 8, z: 4, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 6, z: 2 }] }
    ],
    lasers: [
      { id: "pblLas", x: 8, z: 1, dir: "south", color: "all", channelId: "chPBLLas", invert: true }
    ],
    pushBlocks: [
      // Blue drives right THROUGH pblGate into alcove (4,2) to hit the Blue-only laser switch!
      { id: "pblGate", x: 3, z: 2, color: "neutral", colorHex: CUBE_COLOR_HEX.blue, passThroughColor: "blue", bridgeOnFall: false },
      // Red pushes pblBridge east into Trench (5,5) & walks over it (while Blue would phase through!)
      { id: "pblBridge", x: 3, z: 5, color: "neutral", colorHex: CUBE_COLOR_HEX.blue, passThroughColor: "blue", bridgeOnFall: true }
    ],
    cables: [
      { id: "cpbl1", channelId: "chPBLLas", color: CUBE_COLOR_HEX.blue, points: [{ x: 4, z: 2 }, { x: 4, z: 1 }, { x: 8, z: 1 }] },
      { id: "cpbl2", channelId: "chPBLBr", color: CH_EMERALD, points: [{ x: 7, z: 5 }, { x: 7, z: 2 }, { x: 5, z: 2 }] }
    ]
  },

  // 33. Spike Tightrope (NEW v4.0) — Narrow 1-tile single-file corridor with coupled zone-triggered spikes + Tall Sync Shield Block
  {
    id: "spike-tightrope",
    cols: 12,
    rows: 8,
    tiles: mergeTiles(
      rectTiles(0, 2, 2, 5),
      // Narrow 1-tile-wide tightrope + 2 passing alcoves
      rectTiles(3, 4, 8, 4),
      [{ x: 5, z: 3, kind: "standard" }, { x: 7, z: 5, kind: "standard" }],
      rectTiles(9, 1, 11, 6)
    ),
    spawns: [
      { slot: 0, x: 1, z: 4 }, { slot: 1, x: 1, z: 5 },
      { slot: 2, x: 0, z: 3 }, { slot: 3, x: 0, z: 5 }
    ],
    goals: [
      { slot: 0, x: 10, z: 1 }, { slot: 1, x: 10, z: 6 },
      { slot: 2, x: 11, z: 2 }, { slot: 3, x: 11, z: 5 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      { id: "stOffBtn", x: 10, z: 2, channelId: "chSTLas", mode: "toggle", linkColor: CH_AMBER }
    ],
    spikes: [
      // Stepping on (4,4) pops (6,4), and vice-versa — impossible to cross simultaneously!
      { id: "stSpkA", x: 6, z: 4, triggerMode: "zone", hidden: false, zoneTiles: [{ x: 4, z: 4 }] },
      { id: "stSpkB", x: 4, z: 4, triggerMode: "zone", hidden: false, zoneTiles: [{ x: 6, z: 4 }] },
      { id: "stSpkC", x: 8, z: 4, triggerMode: "zone", hidden: false, zoneTiles: [{ x: 5, z: 4 }] }
    ],
    lasers: [
      { id: "stLas", x: 7, z: 1, dir: "south", color: "all", channelId: "chSTLas", invert: true }
    ],
    syncBlocks: [
      // Blue slides to (2,5) -> moves tall Sync Shield into (7,2), blocking stLas across the tightrope!
      {
        id: "stShield", originX: 6, originZ: 2, linkedSlot: 1,
        axis: "x", scaleX: 1.0, scaleZ: 0, minX: 6, maxX: 8, minZ: 2, maxZ: 2,
        role: "shield", linkColor: CH_AMBER
      }
    ],
    cables: [
      { id: "cst1", channelId: "chSTLas", color: CH_AMBER, points: [{ x: 10, z: 2 }, { x: 10, z: 1 }, { x: 7, z: 1 }] }
    ]
  },

  // 34. Mirror Tower (NEW v4.0) — 3-Elevation (0, 1, 2) non-linear tower: center-bottom start -> opposite-corner goals on Elev 1 (SE) & Elev 2 (NW)!
  {
    id: "mirror-tower",
    cols: 11,
    rows: 9,
    tiles: mergeTiles(
      // Bottom-Center Plaza (Elevation 0)
      rectTiles(4, 6, 6, 8, "standard", 0),
      // East Mid Terrace (Elevation 1 — Bottom-Right!)
      rectTiles(8, 4, 10, 8, "standard", 1),
      // North Mid Terrace (Elevation 1)
      rectTiles(4, 1, 10, 3, "standard", 1),
      // West Sky Spire (Elevation 2 — Top-Left!)
      rectTiles(0, 0, 2, 3, "standard", 2)
    ),
    spawns: [
      { slot: 0, x: 4, z: 7 }, { slot: 1, x: 6, z: 7 },
      { slot: 2, x: 5, z: 8 }, { slot: 3, x: 5, z: 7 }
    ],
    goals: [
      { slot: 0, x: 1, z: 1, elevation: 2 }, // Top-Left, Elevation 2!
      { slot: 1, x: 9, z: 7, elevation: 1 }, // Bottom-Right, Elevation 1!
      { slot: 2, x: 1, z: 2, elevation: 2 },
      { slot: 3, x: 9, z: 8, elevation: 1 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      { id: "mtBtn1L", x: 4, z: 6, channelId: "chMTL1", mode: "hold", linkColor: CH_CYAN, elevation: 0 },
      { id: "mtBtn1H", x: 8, z: 5, channelId: "chMTL1", mode: "hold", linkColor: CH_CYAN, elevation: 1 },
      { id: "mtPlate", x: 10, z: 6, channelId: "chMTLas", mode: "hold", linkColor: BARRIER_LASER_HEX, elevation: 1 },
      { id: "mtBtn2", x: 5, z: 3, channelId: "chMTL2", mode: "hold", linkColor: CH_VIOLET, elevation: 1 }
    ],
    spikes: [
      { id: "mtSpk1", x: 8, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 9, z: 5 }], elevation: 1 }
    ],
    lasers: [
      { id: "mtLas1", x: 6, z: 1, dir: "south", color: "all", channelId: "chMTLas", invert: true, elevation: 1 }
    ],
    pushBlocks: [
      { id: "mtBlk", x: 9, z: 6, color: "neutral", colorHex: "#94a3b8", elevation: 1 }
    ],
    lifts: [
      { id: "mtL1", x: 7, z: 7, channelId: "chMTL1", linkColor: CH_CYAN, fromElevation: 0, toElevation: 1 },
      { id: "mtL2", x: 3, z: 2, channelId: "chMTL2", linkColor: CH_VIOLET, fromElevation: 1, toElevation: 2 }
    ],
    cables: [
      { id: "cmt1", channelId: "chMTL1", color: CH_CYAN, points: [{ x: 4, z: 6 }, { x: 7, z: 6 }, { x: 7, z: 7 }] },
      { id: "cmt2", channelId: "chMTL1", color: CH_CYAN, points: [{ x: 8, z: 5 }, { x: 7, z: 5 }, { x: 7, z: 7 }] },
      { id: "cmt3", channelId: "chMTLas", color: BARRIER_LASER_HEX, points: [{ x: 10, z: 6 }, { x: 10, z: 1 }, { x: 6, z: 1 }] },
      { id: "cmt4", channelId: "chMTL2", color: CH_VIOLET, points: [{ x: 5, z: 3 }, { x: 3, z: 3 }, { x: 3, z: 2 }] }
    ]
  },

  // 35. Phase-Prism Citadel (NEW v4.0) — Center-Start 4-Quadrant Master Combo: Phase PushBlock + Trench + Mirror/Sensor + One-Way Gate + 3 Elevations (0, 1, 2)
  {
    id: "phase-prism-citadel",
    cols: 12,
    rows: 9,
    tiles: mergeTiles(
      // Center Hub (Elevation 0 — Start!)
      rectTiles(4, 3, 7, 5, "standard", 0),
      // Recessed Trench west of center
      rectTiles(3, 4, 3, 4, "trench", 0),
      // West Optical Wing (Elevation 0)
      rectTiles(0, 1, 2, 7, "standard", 0),
      // South-East & North-East Mid Deck (Elevation 1)
      rectTiles(9, 1, 11, 7, "standard", 1),
      // North-Center Sky Citadel (Elevation 2)
      rectTiles(4, 0, 7, 2, "standard", 2),
      wallsAt(1, [9, 4], [11, 4])
    ),
    spawns: [
      { slot: 0, x: 5, z: 4 }, { slot: 1, x: 6, z: 4 },
      { slot: 2, x: 5, z: 5 }, { slot: 3, x: 6, z: 5 }
    ],
    goals: [
      { slot: 0, x: 11, z: 2, elevation: 1 },
      { slot: 1, x: 5, z: 1, elevation: 2 },
      { slot: 2, x: 6, z: 1, elevation: 2 },
      { slot: 3, x: 11, z: 1, elevation: 1 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      { id: "ppcMirBtn", x: 1, z: 2, channelId: "chPPCMir", mode: "toggle", linkColor: CH_AMBER, elevation: 0 },
      { id: "ppcBtn2", x: 10, z: 1, channelId: "chPPCL2", mode: "hold", linkColor: CH_VIOLET, elevation: 1 }
    ],
    spikes: [
      { id: "ppcSp1", x: 1, z: 4, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 2, z: 4 }], elevation: 0 },
      { id: "ppcSp2", x: 10, z: 5, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 9, z: 7 }], elevation: 1 }
    ],
    lasers: [
      { id: "ppcLas", x: 0, z: 1, dir: "south", color: "red", elevation: 0 }
    ],
    mirrors: [
      { id: "ppcM1", x: 0, z: 6, orientation: "ne_sw", rotatableChannelId: "chPPCMir", elevation: 0 }
    ],
    laserSensors: [
      { id: "ppcSen", x: 2, z: 6, channelId: "chPPCL1", colorFilter: "red", linkColor: CH_CYAN, elevation: 0 }
    ],
    pushBlocks: [
      // Blue phases through; Red pushes west into Trench (3,4) to cross to West Optical Wing!
      { id: "ppcBlk", x: 4, z: 4, color: "neutral", colorHex: CUBE_COLOR_HEX.blue, passThroughColor: "blue", bridgeOnFall: true, elevation: 0 }
    ],
    oneWayGates: [
      { id: "ppcOG", x: 10, z: 4, dir: "north", colorHex: CH_EMERALD, elevation: 1 }
    ],
    teleporters: [
      { id: "ppcTp1", pairId: "P", x: 2, z: 7, colorHex: CH_PINK, elevation: 0 },
      { id: "ppcTp2", pairId: "P", x: 9, z: 7, colorHex: CH_PINK, elevation: 1 }
    ],
    lifts: [
      { id: "ppcL1", x: 8, z: 5, channelId: "chPPCL1", linkColor: CH_CYAN, fromElevation: 0, toElevation: 1 },
      { id: "ppcL2", x: 8, z: 2, channelId: "chPPCL2", linkColor: CH_VIOLET, fromElevation: 1, toElevation: 2 }
    ],
    cables: [
      { id: "cppc1", channelId: "chPPCMir", color: CH_AMBER, points: [{ x: 1, z: 2 }, { x: 1, z: 6 }, { x: 0, z: 6 }] },
      { id: "cppc2", channelId: "chPPCL1", color: CH_CYAN, points: [{ x: 2, z: 6 }, { x: 8, z: 6 }, { x: 8, z: 5 }] },
      { id: "cppc3", channelId: "chPPCL2", color: CH_VIOLET, points: [{ x: 10, z: 1 }, { x: 8, z: 1 }, { x: 8, z: 2 }] }
    ]
  },

  // 36. Grand Protocol (v4.0 4-ELEVATION FINALE!) — 4 Tiers (0, 1, 2, 3), Phase Lanes, Mirror/Sensor, Fast Sentinel (14 rad/s), Teleporter, Timed Spike & Chained Sky Lifts up to Tier 3!
  {
    id: "grand-protocol",
    cols: 13,
    rows: 9,
    tiles: mergeTiles(
      // Tier 0: West Plaza & Center Courtyard
      rectTiles(0, 2, 2, 7, "standard", 0),
      rectTiles(5, 2, 7, 7, "standard", 0),
      walls([5, 4], [5, 5]),
      // Tier 1: South-East Mid Terrace
      rectTiles(9, 4, 12, 7, "standard", 1),
      // Tier 2: North-East Upper Deck
      rectTiles(9, 0, 12, 2, "standard", 2),
      // Tier 3: North-Center Crown Summit (ELEVATION 3!)
      rectTiles(4, 0, 7, 1, "standard", 3)
    ),
    spawns: [
      { slot: 0, x: 1, z: 3 }, { slot: 1, x: 1, z: 6 },
      { slot: 2, x: 0, z: 4 }, { slot: 3, x: 0, z: 5 }
    ],
    goals: [
      { slot: 0, x: 5, z: 0, elevation: 3 },  // TIER 3 CROWN SUMMIT!
      { slot: 1, x: 11, z: 1, elevation: 2 }, // TIER 2 UPPER DECK!
      { slot: 2, x: 11, z: 6, elevation: 1 }, // TIER 1 MID TERRACE!
      { slot: 3, x: 6, z: 0, elevation: 3 }   // TIER 3 CROWN SUMMIT!
    ],
    bridges: [
      { id: "gpBr1", x: 3, z: 2, channelId: "chGPBr", linkColor: CH_EMERALD },
      { id: "gpBr2", x: 4, z: 2, channelId: "chGPBr", linkColor: CH_EMERALD }
    ],
    movers: [],
    buttons: [
      { id: "gpMir", x: 6, z: 2, channelId: "chGPMir", mode: "toggle", linkColor: CH_AMBER, elevation: 0 },
      { id: "gpBtn1", x: 9, z: 7, channelId: "chGPL1", mode: "hold", linkColor: CH_CYAN, elevation: 1 },
      { id: "gpLasBtn", x: 12, z: 5, channelId: "chGPLas", mode: "toggle", linkColor: CUBE_COLOR_HEX.red, elevation: 1 },
      { id: "gpBtn2L", x: 11, z: 4, channelId: "chGPL2", mode: "hold", linkColor: CH_VIOLET, elevation: 1 },
      { id: "gpBtn2H", x: 11, z: 2, channelId: "chGPL2", mode: "hold", linkColor: CH_VIOLET, elevation: 2 },
      { id: "gpBtn3", x: 9, z: 2, channelId: "chGPL3", mode: "hold", linkColor: CH_PINK, elevation: 2 }
    ],
    spikes: [
      { id: "gpSp1", x: 11, z: 5, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 10, z: 7 }], elevation: 1 }
    ],
    lasers: [
      { id: "gpBeam", x: 7, z: 6, dir: "south", color: "red", elevation: 0 },
      { id: "gpSent", x: 7, z: 4, dir: "west", color: "red", channelId: "chGPLas", invert: true, aimMode: "track_nearest", turnSpeed: 14, elevation: 0 }
    ],
    mirrors: [
      { id: "gpM1", x: 7, z: 7, orientation: "nw_se", rotatableChannelId: "chGPMir", elevation: 0 }
    ],
    laserSensors: [
      { id: "gpSen", x: 5, z: 7, channelId: "chGPBr", colorFilter: "red", linkColor: CH_EMERALD, elevation: 0 }
    ],
    phaseTiles: [
      { id: "gpPR1", x: 3, z: 3, color: "red" },
      { id: "gpPR2", x: 4, z: 3, color: "red" },
      { id: "gpPB1", x: 3, z: 6, color: "blue" },
      { id: "gpPB2", x: 4, z: 6, color: "blue" }
    ],
    teleporters: [
      { id: "gpTp1", pairId: "G", x: 6, z: 3, colorHex: CH_VIOLET, elevation: 0 },
      { id: "gpTp2", pairId: "G", x: 10, z: 7, colorHex: CH_VIOLET, elevation: 1 }
    ],
    lifts: [
      { id: "gpLift1", x: 8, z: 5, channelId: "chGPL1", linkColor: CH_CYAN, fromElevation: 0, toElevation: 1 },
      { id: "gpLift2", x: 10, z: 3, channelId: "chGPL2", linkColor: CH_VIOLET, fromElevation: 1, toElevation: 2 },
      { id: "gpLift3", x: 8, z: 1, channelId: "chGPL3", linkColor: CH_PINK, fromElevation: 2, toElevation: 3 }
    ],
    cables: [
      { id: "cgp1", channelId: "chGPMir", color: CH_AMBER, points: [{ x: 6, z: 2 }, { x: 6, z: 7 }, { x: 7, z: 7 }] },
      { id: "cgp2", channelId: "chGPBr", color: CH_EMERALD, points: [{ x: 5, z: 7 }, { x: 4, z: 7 }, { x: 4, z: 2 }] },
      { id: "cgp3", channelId: "chGPL1", color: CH_CYAN, points: [{ x: 9, z: 7 }, { x: 8, z: 7 }, { x: 8, z: 5 }] },
      { id: "cgp4", channelId: "chGPLas", color: CUBE_COLOR_HEX.red, points: [{ x: 12, z: 5 }, { x: 12, z: 4 }, { x: 7, z: 4 }] },
      { id: "cgp5", channelId: "chGPL2", color: CH_VIOLET, points: [{ x: 11, z: 4 }, { x: 10, z: 4 }, { x: 10, z: 3 }] },
      { id: "cgp6", channelId: "chGPL3", color: CH_PINK, points: [{ x: 9, z: 2 }, { x: 8, z: 2 }, { x: 8, z: 1 }] }
    ]
  }
];
