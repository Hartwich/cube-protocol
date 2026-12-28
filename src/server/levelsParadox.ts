import { BARRIER_LASER_HEX, CUBE_COLOR_HEX, type CubeElevation, type CubeTileState } from "../protocol.js";
import type { CubeLevelDefinition } from "./levels.js";

const NEUTRAL_SW = "#cbd5e1";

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

/**
 * Chambers 43–48: Six clean, compact Paradox Mind-Bender Chambers.
 * Zero floor cables, zero mines, neutral switches (colored ONLY when color-filtered),
 * non-obvious coupled effects, decoy traps, and genuine trial-and-error betrayal!
 */
export const PARADOX_LEVELS: readonly CubeLevelDefinition[] = [
  // 43. Blind Switchboard — 5 identical neutral switches, zero cables, coupled swap & deadly decoys
  {
    id: "blind-switchboard",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 4, 5),
      rectTiles(6, 1, 10, 5),
      walls([7, 3], [8, 3], [9, 3])
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 },
      { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 2 },
      { slot: 3, x: 0, z: 4 }
    ],
    goals: [
      { slot: 0, x: 10, z: 1 },
      { slot: 1, x: 10, z: 5 },
      { slot: 2, x: 10, z: 2 },
      { slot: 3, x: 10, z: 4 }
    ],
    bridges: [
      { id: "bsBrN", x: 5, z: 2, channelId: "chBSSwap", invert: false, linkColor: NEUTRAL_SW },
      { id: "bsBrS", x: 5, z: 4, channelId: "chBSSwap", invert: true, linkColor: NEUTRAL_SW }
    ],
    movers: [],
    buttons: [
      // Pure decoy trap: impales partner on the south lane!
      { id: "bsSw1", x: 3, z: 1, channelId: "chBSTrap", mode: "toggle", linkColor: NEUTRAL_SW },
      // Coupled swap: opens north bridge, retracts south bridge, AND wakes East North barrier laser!
      { id: "bsSw2", x: 3, z: 2, channelId: "chBSSwap", mode: "toggle", linkColor: NEUTRAL_SW },
      // Decoy west hold: drops bsGateLas from west, luring players north into bsLasN dead-end
      { id: "bsSw3", x: 3, z: 3, channelId: "chBSGate", mode: "hold", linkColor: NEUTRAL_SW },
      // Betrayal trap: impales partner right before north bridge!
      { id: "bsSw4", x: 3, z: 4, channelId: "chBSTrap2", mode: "toggle", linkColor: NEUTRAL_SW },
      // Real helper: drops south barrier laser so south team can reach East South switches
      { id: "bsSw5", x: 3, z: 5, channelId: "chBSSouth", mode: "hold", linkColor: NEUTRAL_SW },
      // East South partner switches (also completely neutral!)
      { id: "bsEastGate", x: 9, z: 5, channelId: "chBSGate", mode: "hold", linkColor: NEUTRAL_SW },
      { id: "bsEastSwap", x: 9, z: 4, channelId: "chBSSwap", mode: "toggle", linkColor: NEUTRAL_SW }
    ],
    spikes: [
      { id: "bsTrapA", x: 2, z: 4, triggerMode: "channel", hidden: true, channelId: "chBSTrap" },
      { id: "bsTrapB", x: 3, z: 4, triggerMode: "channel", hidden: true, channelId: "chBSTrap" },
      { id: "bsTrapC", x: 4, z: 2, triggerMode: "channel", hidden: true, channelId: "chBSTrap2" },
      // Momentary area burst when bridge swap chBSSwap flips!
      { id: "bsBurst_6_2", x: 6, z: 2, triggerMode: "channel", hidden: true, channelId: "chBSSwap", pulseMs: 1200 },
      { id: "bsBurst_6_4", x: 6, z: 4, triggerMode: "channel", hidden: true, channelId: "chBSSwap", pulseMs: 1200 }
    ],
    lasers: [
      { id: "bsGateLas", x: 7, z: 0, dir: "south", color: "all", channelId: "chBSGate", invert: true },
      { id: "bsLasN", x: 9, z: 0, dir: "south", color: "all", channelId: "chBSSwap", invert: false },
      { id: "bsSouthLas", x: 8, z: 6, dir: "north", color: "all", channelId: "chBSSouth", invert: true }
    ],
    cables: []
  },

  // 44. The Decoy Crate — tempting trench right in front of the crate is a trap; keep it for the hold plate!
  {
    id: "the-decoy-crate",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 5, 5),
      rectTiles(6, 2, 6, 2, "trench"),
      rectTiles(7, 2, 10, 2),
      rectTiles(8, 1, 10, 5),
      rectTiles(6, 4, 7, 5),
      rectTiles(7, 3, 7, 3),
      walls([6, 1], [6, 3], [7, 1])
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 },
      { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 2 },
      { slot: 3, x: 0, z: 4 }
    ],
    goals: [
      { slot: 0, x: 10, z: 1 },
      { slot: 1, x: 10, z: 5 },
      { slot: 2, x: 10, z: 2 },
      { slot: 3, x: 10, z: 4 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      { id: "dcHoldPlate", x: 8, z: 5, channelId: "chDCBar", mode: "hold", linkColor: NEUTRAL_SW }
    ],
    spikes: [
      // Punishes peeking at the decoy trench while partner crosses south lane (7,4)!
      { id: "dcBetray", x: 7, z: 4, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 5, z: 2 }, { x: 6, z: 2 }] }
    ],
    lasers: [
      { id: "dcRedLas", x: 6, z: 6, dir: "north", color: "red" },
      { id: "dcBarLas", x: 9, z: 0, dir: "south", color: "all", channelId: "chDCBar", invert: true }
    ],
    pushBlocks: [
      { id: "dcBlk", x: 4, z: 2, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: true }
    ],
    cables: []
  },

  // 45. Trust Exercise — Red's Z coordinate sweeps a barrier laser on Blue's island; hidden cross-island spikes
  {
    id: "trust-exercise",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 4, 5),
      rectTiles(6, 1, 10, 5)
    ),
    spawns: [
      { slot: 0, x: 1, z: 3 },
      { slot: 1, x: 9, z: 3 },
      { slot: 2, x: 9, z: 2 },
      { slot: 3, x: 9, z: 4 }
    ],
    goals: [
      { slot: 0, x: 10, z: 2 },
      { slot: 1, x: 0, z: 4 },
      { slot: 2, x: 0, z: 3 },
      { slot: 3, x: 0, z: 2 }
    ],
    bridges: [
      { id: "teBrN", x: 5, z: 2, channelId: "chTESwap", invert: false, linkColor: NEUTRAL_SW },
      { id: "teBrS", x: 5, z: 4, channelId: "chTESouth", invert: false, linkColor: NEUTRAL_SW }
    ],
    movers: [],
    buttons: [
      { id: "teSwW", x: 3, z: 1, channelId: "chTESwap", mode: "toggle", linkColor: NEUTRAL_SW },
      // Holding (1,5) swings teLas clear AND extends teBrS (zero bypass, no one-way gate needed!)
      { id: "teHoldS", x: 1, z: 5, channelId: "chTESouth", mode: "hold", linkColor: NEUTRAL_SW },
      // Blue-only plate (colored Blue because only Blue can press it!)
      { id: "teSwBlue", x: 2, z: 5, channelId: "chTELasOff", colorFilter: "blue", mode: "toggle", linkColor: CUBE_COLOR_HEX.blue }
    ],
    spikes: [
      // Kills Red if Red rushes (3,1) before Blue steps off spawn (9,3)!
      { id: "teSpkW", x: 3, z: 1, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 9, z: 3 }] },
      // Kills Blue crossing (4,4) if Red lingers on (3,1)!
      { id: "teSpkCross", x: 4, z: 4, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 3, z: 1 }] }
    ],
    lasers: [
      {
        id: "teLas",
        x: 7,
        z: 0,
        dir: "south",
        color: "red",
        channelId: "chTELasOff",
        invert: true,
        aimMode: "linked_rotate",
        linkedSlot: 0,
        linkedAxis: "z",
        linkedMin: 1,
        linkedMax: 5,
        minAngleRad: Math.PI * 0.22,
        maxAngleRad: Math.PI * 0.90
      }
    ],
    cables: []
  },

  // 46. Mirror Paradox — two lasers share one rotatable mirror; Blue acts as an optical valve!
  {
    id: "mirror-paradox",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 6, 5),
      rectTiles(8, 1, 10, 5)
    ),
    spawns: [
      { slot: 0, x: 1, z: 3 },
      { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 3 },
      { slot: 3, x: 0, z: 4 }
    ],
    goals: [
      { slot: 0, x: 10, z: 2 },
      { slot: 1, x: 10, z: 4 },
      { slot: 2, x: 10, z: 1 },
      { slot: 3, x: 10, z: 5 }
    ],
    bridges: [
      { id: "mpBr", x: 7, z: 3, channelId: "chMPBr", linkColor: NEUTRAL_SW }
    ],
    movers: [],
    buttons: [
      { id: "mpSwMir", x: 1, z: 5, channelId: "chMPMir", mode: "toggle", linkColor: NEUTRAL_SW }
    ],
    spikes: [],
    lasers: [
      { id: "mpLasRed", x: 0, z: 1, dir: "east", color: "red" },
      { id: "mpLasBlue", x: 3, z: 0, dir: "south", color: "blue" },
      { id: "mpBarLas", x: 9, z: 0, dir: "south", color: "all", channelId: "chMPBarOff", invert: true }
    ],
    mirrors: [
      // Starts '/' (deflects Red north, Blue west). Flipped to '\' reflects Red south down x=3 AND Blue east along z=1!
      { id: "mpMirRot", x: 3, z: 1, orientation: "ne_sw", rotatableChannelId: "chMPMir" },
      // Push west 1 tile onto (3,4) to send Red beam east into mpSenRed(6,4)
      { id: "mpMirPush", x: 4, z: 4, orientation: "nw_se", pushable: true },
      // Reflects Blue beam south down x=5 straight into mpSenBlue(5,5)
      { id: "mpMirFixed", x: 5, z: 1, orientation: "nw_se" }
    ],
    laserSensors: [
      { id: "mpSenRed", x: 6, z: 4, channelId: "chMPBr", colorFilter: "red", linkColor: CUBE_COLOR_HEX.red },
      { id: "mpSenBlue", x: 5, z: 5, channelId: "chMPBarOff", colorFilter: "blue", linkColor: CUBE_COLOR_HEX.blue }
    ],
    cables: []
  },

  // 47. Step by Step — inverted X sync platform + one-way gates + crumble exit + hidden overshoot traps!
  {
    id: "step-by-step",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 7, 2),
      rectTiles(9, 1, 10, 2),
      rectTiles(0, 4, 2, 5),
      rectTiles(8, 4, 10, 5)
    ),
    spawns: [
      { slot: 0, x: 6, z: 2 },
      { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 5, z: 1 },
      { slot: 3, x: 1, z: 5 }
    ],
    goals: [
      { slot: 0, x: 10, z: 1 },
      { slot: 1, x: 10, z: 4 },
      { slot: 2, x: 10, z: 2 },
      { slot: 3, x: 10, z: 5 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      { id: "ssLasBtn", x: 8, z: 5, channelId: "chSSLas", mode: "toggle", linkColor: NEUTRAL_SW }
    ],
    spikes: [
      // Impales Red on z=2 if Blue lingers on (2,4)!
      { id: "ssSpkN", x: 4, z: 2, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 2, z: 4 }] },
      // Impales Blue on landing (8,4) if Red overshoots west to x=1!
      { id: "ssSpkE", x: 8, z: 4, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 1, z: 1 }, { x: 1, z: 2 }] }
    ],
    lasers: [
      { id: "ssLas", x: 9, z: 0, dir: "south", color: "all", channelId: "chSSLas", invert: true }
    ],
    syncBlocks: [
      // Inverted X: Red walks WEST (6 -> 2) to ferry Blue EAST (3 -> 7)!
      {
        id: "ssSync",
        originX: 3,
        originZ: 4,
        linkedSlot: 0,
        axis: "x",
        scaleX: -1,
        minX: 3,
        maxX: 7,
        minZ: 4,
        maxZ: 4,
        role: "platform",
        linkColor: BARRIER_LASER_HEX
      }
    ],
    crumbleTiles: [
      { id: "ssCr1", x: 8, z: 1, crumbleDelayMs: 650, respawnMs: 2600 },
      { id: "ssCr2", x: 8, z: 2, crumbleDelayMs: 650, respawnMs: 2600 }
    ],
    oneWayGates: [
      { id: "ssOG1", x: 7, z: 1, dir: "east", colorHex: NEUTRAL_SW },
      { id: "ssOG2", x: 7, z: 2, dir: "east", colorHex: NEUTRAL_SW }
    ],
    cables: []
  },

  // 48. The Echo Room — 3 identical neutral switches: "fixing" Mirror-Mind wakes a lethal sentinel, another spikes the lift!
  {
    id: "the-echo-room",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 6, 5, "standard", 0),
      rectTiles(7, 3, 7, 3, "trench", 0),
      rectTiles(8, 2, 8, 4, "standard", 0),
      rectTiles(9, 1, 10, 5, "standard", 1)
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 },
      { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 2 },
      { slot: 3, x: 0, z: 4 }
    ],
    goals: [
      { slot: 0, x: 10, z: 2, elevation: 1 },
      { slot: 1, x: 10, z: 4, elevation: 1 },
      { slot: 2, x: 9, z: 1, elevation: 1 },
      { slot: 3, x: 9, z: 5, elevation: 1 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      // Tempting trap: turns OFF Mirror-Mind, but WAKES dormant fast sentinel ecSent(6,1)!
      { id: "ecSw1", x: 2, z: 1, channelId: "chEcho", mode: "toggle", linkColor: NEUTRAL_SW },
      // Hidden lift trap: arms spike directly on the lift!
      { id: "ecSw2", x: 2, z: 3, channelId: "chECTrap", mode: "toggle", linkColor: NEUTRAL_SW },
      // Real lift switch (also fires partner spike ecZSpk if held too early!)
      { id: "ecSw3", x: 2, z: 5, channelId: "chECLift", mode: "hold", linkColor: NEUTRAL_SW },
      // Tier-1 return hold plate
      { id: "ecTopHold", x: 9, z: 3, channelId: "chECLift", mode: "hold", linkColor: NEUTRAL_SW, elevation: 1 }
    ],
    spikes: [
      { id: "ecLiftSpk", x: 8, z: 3, triggerMode: "channel", hidden: true, channelId: "chECTrap", elevation: 0 },
      { id: "ecZSpk", x: 6, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 2, z: 5 }], elevation: 0 }
    ],
    lasers: [
      // Dormant unless someone "helpfully" toggles off Mirror-Mind at ecSw1!
      { id: "ecSent", x: 6, z: 1, dir: "west", color: "red", channelId: "chEcho", invert: false, aimMode: "track_nearest", turnSpeed: 12, elevation: 0 }
    ],
    phaseTiles: [
      { id: "ecBluePhase", x: 7, z: 2, color: "blue", elevation: 0 }
    ],
    pushBlocks: [
      { id: "ecBlk", x: 5, z: 3, color: "neutral", colorHex: CUBE_COLOR_HEX.blue, passThroughColor: "blue", bridgeOnFall: true, elevation: 0 }
    ],
    lifts: [
      { id: "ecLift", x: 8, z: 3, channelId: "chECLift", linkColor: NEUTRAL_SW, fromElevation: 0, toElevation: 1 }
    ],
    mirrorZones: Array.from({ length: 3 }, (_, ix) =>
      Array.from({ length: 5 }, (_, iz) => ({
        id: `ecMZ_${4 + ix}_${1 + iz}`,
        x: 4 + ix,
        z: 1 + iz,
        invertX: true,
        invertY: true,
        channelId: "chEcho",
        invert: true,
        elevation: 0 as CubeElevation
      }))
    ).flat(),
    cables: []
  },

  // 49. Blind Orbit (v4.6) — two invisible-track square-orbit puppet ferries around a central wall!
  {
    id: "blind-orbit",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 2, 5),
      rectTiles(4, 2, 6, 4, "wall"),
      rectTiles(8, 1, 10, 5)
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 },
      { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 2 },
      { slot: 3, x: 0, z: 4 }
    ],
    goals: [
      { slot: 0, x: 10, z: 2 },
      { slot: 1, x: 10, z: 4 },
      { slot: 2, x: 10, z: 1 },
      { slot: 3, x: 10, z: 5 }
    ],
    bridges: [],
    movers: [
      {
        id: "boNorth",
        fromX: 3, fromZ: 3, toX: 7, toZ: 3,
        channelId: "chNone", linkColor: NEUTRAL_SW, speed: 1,
        linkedSlot: 0, linkedAxis: "z", linkedMin: 1, linkedMax: 5,
        hideRail: true,
        waypoints: [{ x: 3, z: 3 }, { x: 3, z: 1 }, { x: 7, z: 1 }, { x: 7, z: 3 }]
      },
      {
        id: "boSouth",
        fromX: 3, fromZ: 3, toX: 7, toZ: 3,
        channelId: "chNone", linkColor: NEUTRAL_SW, speed: 1,
        linkedSlot: 1, linkedAxis: "z", linkedMin: 1, linkedMax: 5,
        hideRail: true,
        waypoints: [{ x: 3, z: 3 }, { x: 3, z: 5 }, { x: 7, z: 5 }, { x: 7, z: 3 }]
      }
    ],
    buttons: [
      { id: "boEastSw", x: 9, z: 3, channelId: "chBOLas", mode: "toggle", linkColor: NEUTRAL_SW }
    ],
    spikes: [
      // Momentary burst flanking the landing switch!
      { id: "boBurstN", x: 8, z: 2, triggerMode: "channel", channelId: "chBOLas", hidden: true, pulseMs: 1200 },
      { id: "boBurstS", x: 8, z: 4, triggerMode: "channel", channelId: "chBOLas", hidden: true, pulseMs: 1200 }
    ],
    lasers: [
      { id: "boLas", x: 9, z: 0, dir: "south", color: "all", channelId: "chBOLas", invert: true }
    ],
    cables: []
  },

  // 50. Twin Puppets (v4.6) — two player-synced solid shield blocks that can knock teammates into the abyss!
  {
    id: "twin-puppets",
    cols: 11,
    rows: 7,
    tiles: mergeTiles(
      rectTiles(0, 1, 2, 5),
      rectTiles(3, 2, 7, 2),
      rectTiles(3, 4, 7, 4),
      rectTiles(8, 1, 10, 5)
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 },
      { slot: 1, x: 1, z: 4 },
      { slot: 2, x: 0, z: 2 },
      { slot: 3, x: 0, z: 4 }
    ],
    goals: [
      { slot: 0, x: 10, z: 2 },
      { slot: 1, x: 10, z: 4 },
      { slot: 2, x: 10, z: 1 },
      { slot: 3, x: 10, z: 5 }
    ],
    bridges: [],
    movers: [],
    buttons: [],
    spikes: [],
    lasers: [
      { id: "tpLasB", x: 7, z: 0, dir: "south", color: "blue" },
      { id: "tpLasR", x: 5, z: 6, dir: "north", color: "red" }
    ],
    syncBlocks: [
      // Driven by Blue: moving Blue to x>=3 slides shield to x=7 blocking tpLasB; moving Blue to z=5 pushes Red off z=2!
      {
        id: "tpBlkBlue",
        originX: 5, originZ: 1,
        linkedSlot: 1, axis: "xy",
        scaleX: 1, scaleZ: 1,
        minX: 4, maxX: 7, minZ: 1, maxZ: 2,
        role: "shield", linkColor: CUBE_COLOR_HEX.blue
      },
      // Driven by Red: at Red spawn (1,2) blocks tpLasR at (5,5); moving Red north to z=1 pushes Blue off z=4!
      {
        id: "tpBlkRed",
        originX: 5, originZ: 5,
        linkedSlot: 0, axis: "xy",
        scaleX: 1, scaleZ: 1,
        minX: 4, maxX: 7, minZ: 4, maxZ: 5,
        role: "shield", linkColor: CUBE_COLOR_HEX.red
      }
    ],
    cables: []
  }
];
