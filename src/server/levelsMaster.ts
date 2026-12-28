import { BARRIER_LASER_HEX, CUBE_COLOR_HEX, type CubeElevation, type CubeTileState } from "../protocol.js";
import type { CubeLevelDefinition } from "./levels.js";

const CH_CYAN = "#38bdf8";
const CH_AMBER = "#f59e0b";
const CH_EMERALD = "#22c55e";
const CH_VIOLET = "#a855f7";
const CH_PINK = "#ec4899";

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
  return coords.map(([x, z]) => ({ x, z, kind: "wall" as const, elevation }));
}

/**
 * Chambers 37–42: Six high-complexity, non-linear, multi-mechanic Master Chambers.
 * Every chamber supports 2P, 3P, and 4P with full cooperative interdependence.
 */
export const MASTER_LEVELS: readonly CubeLevelDefinition[] = [
  // 37. Clockwork Labyrinth — 360° Spiral 3-Elevation Fortress:
  // Reversible Conveyor + Ice + Recessed Trench Crate -> Mirror/Sensor -> Red Body-Shield ->
  // Coupled Single-File Zone-Spike Tightrope -> PushBlock Hold-Plate -> Chained Lifts (0->1->2) -> Split Spiral Goals!
  {
    id: "clockwork-labyrinth",
    cols: 13,
    rows: 9,
    tiles: mergeTiles(
      // North-Center Start Hub (Elev 0)
      rectTiles(4, 0, 7, 2, "standard", 0),
      // West Conveyor Chute (Elev 0 — enclosed so clBlk1 MUST ride the reversed conveyor!)
      rectTiles(0, 0, 3, 4, "standard", 0),
      wallsAt(0, [1, 2], [1, 3], [1, 4], [3, 2], [3, 3], [3, 4]),
      // Recessed Trench into SW Optical Vault (Elev 0)
      rectTiles(2, 5, 2, 5, "trench", 0),
      // SW Optical Vault (Elev 0)
      rectTiles(0, 6, 3, 8, "standard", 0),
      // Narrow 1-Tile Coupled Zone-Spike Tightrope (Elev 0)
      rectTiles(6, 7, 8, 7, "standard", 0),
      // SE Barrier & Crate Plaza (Elev 0)
      rectTiles(9, 6, 12, 8, "standard", 0),
      walls([9, 6]),
      // NE Terrace (Elev 1)
      rectTiles(10, 0, 12, 4, "standard", 1),
      // Elevated Center Sky Crown (Elev 2)
      rectTiles(6, 3, 8, 5, "standard", 2)
    ),
    spawns: [
      { slot: 0, x: 5, z: 1 },
      { slot: 1, x: 6, z: 1 },
      { slot: 2, x: 4, z: 1 },
      { slot: 3, x: 7, z: 1 }
    ],
    goals: [
      { slot: 0, x: 7, z: 4, elevation: 2 },
      { slot: 1, x: 11, z: 1, elevation: 1 },
      { slot: 2, x: 6, z: 4, elevation: 2 },
      { slot: 3, x: 12, z: 1, elevation: 1 }
    ],
    bridges: [
      { id: "clBr1", x: 4, z: 7, channelId: "chCLSouthBr", linkColor: CH_EMERALD },
      { id: "clBr2", x: 5, z: 7, channelId: "chCLSouthBr", linkColor: CH_EMERALD }
    ],
    movers: [],
    buttons: [
      // Flip west conveyors south to deliver crate into Trench (2,5)
      { id: "clConvBtn", x: 6, z: 2, channelId: "chCLConv", mode: "toggle", linkColor: CH_CYAN, elevation: 0 },
      // Rotate SW Mirror (0,6) to bounce red beam into Sensor (3,6)
      { id: "clMirBtn", x: 1, z: 8, channelId: "chCLMir", mode: "toggle", linkColor: CH_AMBER, elevation: 0 },
      // Hold plate in SE Plaza: push crate onto (11,8) to shut down barrier laser (12,6)
      { id: "clBarPlate", x: 11, z: 8, channelId: "chCLBar", mode: "hold", linkColor: BARRIER_LASER_HEX, elevation: 0 },
      // Lift 1 (0->1) hold buttons on Elev 0 & Elev 1
      { id: "clL1BtnL", x: 10, z: 6, channelId: "chCLL1", mode: "hold", linkColor: CH_CYAN, elevation: 0 },
      { id: "clL1BtnH", x: 10, z: 4, channelId: "chCLL1", mode: "hold", linkColor: CH_CYAN, elevation: 1 },
      // Lift 2 (1->2) hold button on Elev 1
      { id: "clL2Btn", x: 12, z: 3, channelId: "chCLL2", mode: "hold", linkColor: CH_VIOLET, elevation: 1 }
    ],
    spikes: [
      // Hidden partner-triggered spike guarding SW mirror switch (1,8)
      { id: "clSpkW", x: 1, z: 7, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 2, z: 6 }], elevation: 0 },
      // Coupled single-file tightrope spikes (stepping on 6,7 pops 8,7 and vice versa!)
      { id: "clSpkA", x: 8, z: 7, triggerMode: "zone", hidden: false, zoneTiles: [{ x: 6, z: 7 }], elevation: 0 },
      { id: "clSpkB", x: 6, z: 7, triggerMode: "zone", hidden: false, zoneTiles: [{ x: 8, z: 7 }], elevation: 0 },
      // Hidden partner-triggered spike on NE Terrace (Elev 1): clear Lift 2 switch (12,3)!
      { id: "clSpkE", x: 11, z: 2, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 12, z: 3 }], elevation: 1 }
    ],
    lasers: [
      // SW Red Optical Beam (north into mirror 0,6)
      { id: "clLas1", x: 0, z: 8, dir: "north", color: "red", elevation: 0 },
      // SE Barrier Laser blocking access to Lift 1 until crate rests on (11,7)
      { id: "clBar", x: 12, z: 6, dir: "west", color: "all", channelId: "chCLBar", invert: true, elevation: 0 }
    ],
    conveyors: [
      { id: "clCv1", x: 2, z: 2, dir: "north", speed: 3.8, channelId: "chCLConv", reverseOnChannel: true, elevation: 0 },
      { id: "clCv2", x: 2, z: 3, dir: "north", speed: 3.8, channelId: "chCLConv", reverseOnChannel: true, elevation: 0 },
      { id: "clCv3", x: 2, z: 4, dir: "north", speed: 3.8, channelId: "chCLConv", reverseOnChannel: true, elevation: 0 }
    ],
    iceTiles: [],
    pushBlocks: [
      { id: "clBlk1", x: 2, z: 1, color: "neutral", colorHex: CH_CYAN, bridgeOnFall: true, elevation: 0 },
      { id: "clBlk2", x: 10, z: 8, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: false, elevation: 0 }
    ],
    mirrors: [
      { id: "clMir1", x: 0, z: 6, orientation: "nw_se", rotatableChannelId: "chCLMir", elevation: 0 }
    ],
    laserSensors: [
      { id: "clSen1", x: 3, z: 6, channelId: "chCLSouthBr", colorFilter: "red", linkColor: CH_EMERALD, elevation: 0 }
    ],
    lifts: [
      { id: "clLift1", x: 11, z: 5, channelId: "chCLL1", linkColor: CH_CYAN, fromElevation: 0, toElevation: 1 },
      { id: "clLift2", x: 9, z: 3, channelId: "chCLL2", linkColor: CH_VIOLET, fromElevation: 1, toElevation: 2 }
    ],
    cables: [
      { id: "ccl1", channelId: "chCLConv", color: CH_CYAN, points: [{ x: 6, z: 2 }, { x: 2, z: 2 }] },
      { id: "ccl2", channelId: "chCLMir", color: CH_AMBER, points: [{ x: 1, z: 8 }, { x: 0, z: 6 }] },
      { id: "ccl3", channelId: "chCLSouthBr", color: CH_EMERALD, points: [{ x: 3, z: 6 }, { x: 4, z: 6 }, { x: 4, z: 7 }] },
      { id: "ccl4", channelId: "chCLBar", color: BARRIER_LASER_HEX, points: [{ x: 11, z: 8 }, { x: 12, z: 8 }, { x: 12, z: 6 }] },
      { id: "ccl5", channelId: "chCLL1", color: CH_CYAN, points: [{ x: 10, z: 6 }, { x: 11, z: 6 }, { x: 11, z: 5 }] },
      { id: "ccl6", channelId: "chCLL2", color: CH_VIOLET, points: [{ x: 12, z: 3 }, { x: 9, z: 3 }] }
    ]
  },

  // 38. Prism Cathedral — Triple-Bounce Optical Chain + Phase PushBlock Trench + Mirror-Mind Cloister + Fast Sentinel Shielding!
  {
    id: "prism-cathedral",
    cols: 14,
    rows: 9,
    tiles: mergeTiles(
      // West Nave (Elev 0)
      rectTiles(0, 1, 3, 7, "standard", 0),
      // North Optical Gallery (Elev 0)
      rectTiles(4, 0, 7, 2, "standard", 0),
      // Recessed Trench from West Nave to Center Sanctuary
      rectTiles(4, 4, 4, 4, "trench", 0),
      // Center Prism Sanctuary (Elev 0)
      rectTiles(5, 3, 7, 5, "standard", 0),
      // Narrow 1-Tile South Mirror-Mind Cloister Bridge + Shrine (tile (4,7) is retractable so pcBlk trench is mandatory!)
      rectTiles(5, 7, 7, 7, "standard", 0),
      rectTiles(8, 6, 8, 8, "standard", 0),
      // East Cathedral Apse (Elev 0) + Wide Sentinel Sanctum Alcove (x=13, z=4..7)
      rectTiles(10, 0, 12, 7, "standard", 0),
      rectTiles(13, 4, 13, 7, "standard", 0),
      // Shield walls completely isolating pcSent(11,7) from West Nave, Center & North Apse!
      walls([10, 5], [10, 6], [10, 7], [11, 5])
    ),
    spawns: [
      { slot: 0, x: 1, z: 3 },
      { slot: 1, x: 1, z: 6 },
      { slot: 2, x: 0, z: 4 },
      { slot: 3, x: 0, z: 5 }
    ],
    goals: [
      { slot: 0, x: 10, z: 2 },
      { slot: 1, x: 10, z: 4 },
      { slot: 2, x: 11, z: 0 },
      { slot: 3, x: 12, z: 5 }
    ],
    bridges: [
      { id: "pcBr1", x: 8, z: 1, channelId: "chPCApse", linkColor: CH_EMERALD },
      { id: "pcBr2", x: 9, z: 1, channelId: "chPCApse", linkColor: CH_EMERALD },
      { id: "pcSouthBr", x: 4, z: 7, channelId: "chPCMindOff", linkColor: CH_VIOLET }
    ],
    movers: [],
    buttons: [
      // South Mirror-Mind Shrine button flips Center Mirror (6,4)
      { id: "pcMirBtn", x: 8, z: 7, channelId: "chPCMir", mode: "toggle", linkColor: CH_AMBER },
      // East Apse shutdown button disables Fast Sentinel (11,7)
      { id: "pcSentBtn", x: 13, z: 7, channelId: "chPCSent", mode: "toggle", linkColor: CUBE_COLOR_HEX.red },
      // Center Sanctuary switch disables South Mirror-Mind inversion
      { id: "pcMindOff", x: 5, z: 5, channelId: "chPCMindOff", mode: "toggle", linkColor: CH_VIOLET }
    ],
    spikes: [
      { id: "pcSpk1", x: 11, z: 2, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 10, z: 1 }] }
    ],
    lasers: [
      // Blue Optical Beam: (0,2) east -> pcM1(6,2, nw_se) south -> pcM2(6,3, nw_se) east -> pcM3(12,3, ne_sw) north -> pcSen(12,0)!
      { id: "pcLas", x: 0, z: 2, dir: "east", color: "blue" },
      // Fast Red Tracking Sentinel in East Apse (100% shielded from z<5 by walls [10,5],[10,6],[11,5]!)
      { id: "pcSent", x: 11, z: 7, dir: "east", color: "red", channelId: "chPCSent", invert: true, aimMode: "track_nearest", turnSpeed: 14 }
    ],
    mirrors: [
      // Pushable Mirror 1 starts north of beam at (6,1); stand at (6,0) and push south to (6,2)!
      { id: "pcM1", x: 6, z: 1, orientation: "nw_se", pushable: true },
      // Rotatable Mirror 2 in Center Sanctuary: starts ne_sw, flips to nw_se via Mirror-Mind Shrine (8,7)
      { id: "pcM2", x: 6, z: 3, orientation: "ne_sw", rotatableChannelId: "chPCMir" },
      // Fixed Mirror 3 on East Apse rim reflects east beam north along x=12 into Sensor (12,0)
      { id: "pcM3", x: 12, z: 3, orientation: "ne_sw" }
    ],
    laserSensors: [
      { id: "pcSen", x: 12, z: 0, channelId: "chPCApse", colorFilter: "blue", linkColor: CH_EMERALD }
    ],
    pushBlocks: [
      // Color-phased bridge crate: Blue passes through, Red pushes east into Trench (4,4) to reach Center Sanctuary & turn off Mirror-Mind!
      { id: "pcBlk", x: 2, z: 4, color: "neutral", colorHex: CUBE_COLOR_HEX.blue, passThroughColor: "blue", bridgeOnFall: true }
    ],
    mirrorZones: [
      { id: "pcMZ1", x: 5, z: 7, invertX: true, invertY: true, channelId: "chPCMindOff", invert: true },
      { id: "pcMZ2", x: 6, z: 7, invertX: true, invertY: true, channelId: "chPCMindOff", invert: true },
      { id: "pcMZ3", x: 7, z: 7, invertX: true, invertY: true, channelId: "chPCMindOff", invert: true }
    ],
    cables: [
      { id: "cpc1", channelId: "chPCMir", color: CH_AMBER, points: [{ x: 8, z: 7 }, { x: 8, z: 4 }, { x: 6, z: 4 }] },
      { id: "cpc2", channelId: "chPCApse", color: CH_EMERALD, points: [{ x: 11, z: 0 }, { x: 9, z: 0 }, { x: 9, z: 1 }] },
      { id: "cpc3", channelId: "chPCSent", color: CUBE_COLOR_HEX.red, points: [{ x: 13, z: 7 }, { x: 11, z: 7 }, { x: 11, z: 6 }] },
      { id: "cpc4", channelId: "chPCMindOff", color: CH_VIOLET, points: [{ x: 5, z: 5 }, { x: 5, z: 7 }] }
    ]
  },

  // 39. Quantum Foundry — Dual Sync-Blocks (Platform + Shield) + Patrolling Barrier Laser +
  // One-Way Gate Drop + 2-Weight Crate Lock + Chain Mines + Twin Teleporter Loop!
  {
    id: "quantum-foundry",
    cols: 13,
    rows: 9,
    tiles: mergeTiles(
      // West Control Deck (Elev 0)
      rectTiles(0, 1, 3, 7, "standard", 0),
      // NE Foundry (Elev 0)
      rectTiles(7, 0, 12, 3, "standard", 0),
      // SE Vault (Elev 0)
      rectTiles(7, 4, 12, 8, "standard", 0),
      // Wall separating NE Foundry & SE Vault except One-Way Drop (10,3)->(10,4) + Cover Pylon (9,1)
      walls([7, 3], [8, 3], [9, 3], [11, 3], [12, 3], [9, 4], [9, 5])
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 },
      { slot: 1, x: 1, z: 6 },
      { slot: 2, x: 0, z: 3 },
      { slot: 3, x: 0, z: 5 }
    ],
    goals: [
      { slot: 0, x: 12, z: 1 },
      { slot: 1, x: 12, z: 7 },
      { slot: 2, x: 11, z: 1 },
      { slot: 3, x: 11, z: 7 }
    ],
    bridges: [
      { id: "qfBr1", x: 4, z: 6, channelId: "chQFSBr", linkColor: CH_VIOLET },
      { id: "qfBr2", x: 5, z: 6, channelId: "chQFSBr", linkColor: CH_VIOLET },
      { id: "qfBr3", x: 6, z: 6, channelId: "chQFSBr", linkColor: CH_VIOLET }
    ],
    movers: [],
    buttons: [
      // Shut down patrolling barrier laser in NE Foundry (north corner, away from return lane)
      { id: "qfPatBtn", x: 12, z: 0, channelId: "chQFPat", mode: "toggle", linkColor: BARRIER_LASER_HEX },
      // Two separate AND-linked plates in SE Vault: crate on (8,7) + teammate on (8,5)!
      { id: "qfW1", x: 8, z: 7, channelId: "chQFSBr", mode: "hold", andGroup: "qfVault", linkColor: CH_VIOLET },
      { id: "qfW2", x: 8, z: 5, channelId: "chQFSBr", mode: "hold", andGroup: "qfVault", linkColor: CH_VIOLET }
    ],
    spikes: [
      { id: "qfSpk1", x: 11, z: 2, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 9, z: 2 }] },
      // Hidden surprise trap in the SE Vault center — route around (10,6)!
      { id: "qfProx", x: 10, z: 6, triggerMode: "proximity", hidden: true },
      // Partner-triggered trap before Teleporter (12,5): never linger on plate (8,5)!
      { id: "qfTrap", x: 11, z: 5, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 8, z: 5 }] }
    ],
    lasers: [
      // Patrolling Barrier Laser sweeping NE Foundry (x=8..11, z=0 firing south)
      {
        id: "qfPat",
        x: 8,
        z: 0,
        dir: "south",
        color: "all",
        channelId: "chQFPat",
        invert: true,
        patrolToX: 10,
        patrolToZ: 0,
        patrolSpeed: 0.65
      }
    ],
    syncBlocks: [
      // Driven by Blue (slot 1, spawn x=1): moving Blue to x=3 slides Sync Platform from (4,2) to (6,2)!
      {
        id: "qfPlat",
        originX: 4,
        originZ: 2,
        linkedSlot: 1,
        axis: "x",
        scaleX: 1.0,
        scaleZ: 0,
        minX: 4,
        maxX: 6,
        minZ: 2,
        maxZ: 2,
        role: "platform",
        linkColor: CH_CYAN
      },
      // Driven by Blue too: Blue walking x=1..3 slides Sync Shield (8..10, 1) blocking the patrolling laser!
      {
        id: "qfShield",
        originX: 8,
        originZ: 1,
        linkedSlot: 1,
        axis: "x",
        scaleX: 1.0,
        scaleZ: 0,
        minX: 8,
        maxX: 10,
        minZ: 1,
        maxZ: 1,
        role: "shield",
        linkColor: CH_AMBER
      }
    ],
    oneWayGates: [
      // One-way south drop from NE Foundry (10,2) into SE Vault (10,4)
      { id: "qfGate", x: 10, z: 3, dir: "south", colorHex: CH_EMERALD }
    ],
    pushBlocks: [
      // SE Vault crate: push west from (10,7) -> (8,7) onto 2-weight plate!
      { id: "qfCrate", x: 10, z: 7, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: false }
    ],
    teleporters: [
      // Return portal from SE Vault (12,5) back up to NE Foundry (7,1)!
      { id: "qfTp1", pairId: "F", x: 12, z: 5, colorHex: CH_PINK },
      { id: "qfTp2", pairId: "F", x: 7, z: 1, colorHex: CH_PINK }
    ],
    cables: [
      { id: "cqf1", channelId: "chQFPat", color: BARRIER_LASER_HEX, points: [{ x: 12, z: 0 }, { x: 11, z: 0 }] },
      { id: "cqf2", channelId: "chQFSBr", color: CH_VIOLET, points: [{ x: 8, z: 7 }, { x: 6, z: 7 }, { x: 6, z: 6 }] }
    ]
  },

  // 40. Obsidian Spire — 4-Elevation Vertical Megatower (Elev 0 -> 1 -> 2 -> 3):
  // Hidden Zone Spikes (Elev 0) -> Blue Laser Body-Shielding (Elev 1) -> Ice & Crate Hold-Plate vs Barrier Laser (Elev 2) ->
  // Timed Spike + Mirror-Mind Crown Summit (Elev 3) with Split Goals across Elevations 2 & 3!
  {
    id: "obsidian-spire",
    cols: 12,
    rows: 9,
    tiles: mergeTiles(
      // Floor 0: SW Base (Elev 0)
      rectTiles(0, 5, 4, 8, "standard", 0),
      // Floor 1: SE Terrace (Elev 1)
      rectTiles(6, 5, 11, 8, "standard", 1),
      // Floor 2: NE Upper Deck (Elev 2)
      rectTiles(6, 0, 11, 3, "standard", 2),
      // Floor 3: NW Sky Summit (Elev 3!)
      rectTiles(0, 0, 4, 3, "standard", 3)
    ),
    spawns: [
      { slot: 0, x: 1, z: 6 },
      { slot: 1, x: 1, z: 7 },
      { slot: 2, x: 0, z: 6 },
      { slot: 3, x: 0, z: 7 }
    ],
    goals: [
      { slot: 0, x: 1, z: 1, elevation: 3 },
      { slot: 1, x: 10, z: 1, elevation: 2 },
      { slot: 2, x: 1, z: 2, elevation: 3 },
      { slot: 3, x: 10, z: 3, elevation: 2 }
    ],
    bridges: [],
    movers: [],
    buttons: [
      // Lift 1 (0 -> 1)
      { id: "osBtn1L", x: 3, z: 8, channelId: "chOSL1", mode: "hold", linkColor: CH_CYAN, elevation: 0 },
      { id: "osBtn1H", x: 6, z: 8, channelId: "chOSL1", mode: "hold", linkColor: CH_CYAN, elevation: 1 },
      // Floor 1 Blue Laser shutdown
      { id: "osLas1Btn", x: 10, z: 5, channelId: "chOSLas1", mode: "toggle", linkColor: CUBE_COLOR_HEX.blue, elevation: 1 },
      // Lift 2 (1 -> 2)
      { id: "osBtn2L", x: 7, z: 6, channelId: "chOSL2", mode: "hold", linkColor: CH_EMERALD, elevation: 1 },
      { id: "osBtn2H", x: 7, z: 3, channelId: "chOSL2", mode: "hold", linkColor: CH_EMERALD, elevation: 2 },
      // Floor 2 Hold Plate (crate pushes across ice to hold Barrier Laser OFF)
      { id: "osPlate2", x: 10, z: 2, channelId: "chOSBar2", mode: "hold", linkColor: BARRIER_LASER_HEX, elevation: 2 },
      // Lift 3 (2 -> 3)
      { id: "osBtn3", x: 6, z: 3, channelId: "chOSL3", mode: "hold", linkColor: CH_VIOLET, elevation: 2 }
    ],
    spikes: [
      // Floor 0 hidden zone trap: stepping on (2,5) pops (3,6)
      { id: "osSpk0", x: 3, z: 6, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 2, z: 5 }], elevation: 0 },
      // Floor 3 timed spike guarding the Crown Summit
      { id: "osSpk3", x: 3, z: 2, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 4, z: 2 }], elevation: 3 }
    ],
    lasers: [
      // Floor 1 Blue Laser firing west across z=6 (Blue shields Red north to flip osLas1Btn!)
      { id: "osLas1", x: 11, z: 6, dir: "west", color: "blue", channelId: "chOSLas1", invert: true, elevation: 1 },
      // Floor 2 Barrier Laser firing south from (6,0) blocking Lift 3 (5,2) until crate sits on (10,2)!
      { id: "osBar2", x: 6, z: 0, dir: "south", color: "all", channelId: "chOSBar2", invert: true, elevation: 2 }
    ],
    iceTiles: [
      { id: "osIce1", x: 8, z: 1, elevation: 2 },
      { id: "osIce2", x: 9, z: 1, elevation: 2 }
    ],
    pushBlocks: [
      // Floor 2 crate: push east from (8,2) onto Hold Plate (10,2)
      { id: "osBlk2", x: 8, z: 2, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: false, elevation: 2 }
    ],
    mirrorZones: [
      // Inverted controls tile on Floor 3 Crown right past the timed spike!
      { id: "osMZ3", x: 2, z: 2, invertX: true, invertY: true, elevation: 3 }
    ],
    lifts: [
      { id: "osL1", x: 5, z: 7, channelId: "chOSL1", linkColor: CH_CYAN, fromElevation: 0, toElevation: 1 },
      { id: "osL2", x: 9, z: 4, channelId: "chOSL2", linkColor: CH_EMERALD, fromElevation: 1, toElevation: 2 },
      { id: "osL3", x: 5, z: 2, channelId: "chOSL3", linkColor: CH_VIOLET, fromElevation: 2, toElevation: 3 }
    ],
    cables: [
      { id: "cos1", channelId: "chOSL1", color: CH_CYAN, points: [{ x: 3, z: 8 }, { x: 5, z: 8 }, { x: 5, z: 7 }] },
      { id: "cos2", channelId: "chOSLas1", color: CUBE_COLOR_HEX.blue, points: [{ x: 10, z: 5 }, { x: 11, z: 5 }, { x: 11, z: 6 }] },
      { id: "cos3", channelId: "chOSL2", color: CH_EMERALD, points: [{ x: 7, z: 5 }, { x: 9, z: 5 }, { x: 9, z: 4 }] },
      { id: "cos4", channelId: "chOSBar2", color: BARRIER_LASER_HEX, points: [{ x: 10, z: 2 }, { x: 10, z: 0 }, { x: 6, z: 0 }] },
      { id: "cos5", channelId: "chOSL3", color: CH_VIOLET, points: [{ x: 6, z: 3 }, { x: 5, z: 3 }, { x: 5, z: 2 }] }
    ]
  },

  // 41. Chrono Nexus — South-to-North Timing & Steering Gauntlet:
  // Dual Crumble Spans -> Linked-Rotate Red Clockwork Laser steered by Red -> Chain Mines ->
  // Color-Phase Tiles + Moving Ferry + Channel Bridge -> Timed Spike North Sanctuary!
  {
    id: "chrono-nexus",
    cols: 13,
    rows: 9,
    tiles: mergeTiles(
      // South Staging Deck (Elev 0)
      rectTiles(1, 6, 11, 8, "standard", 0),
      // Center Clockwork Island (Elev 0)
      rectTiles(1, 3, 11, 4, "standard", 0),
      // North Sanctuary (Elev 0)
      rectTiles(1, 0, 11, 1, "standard", 0),
      // Choke walls around mine corridor on East Center Island
      walls([9, 4], [10, 4])
    ),
    spawns: [
      { slot: 0, x: 3, z: 7 },
      { slot: 1, x: 9, z: 7 },
      { slot: 2, x: 5, z: 7 },
      { slot: 3, x: 7, z: 7 }
    ],
    goals: [
      { slot: 0, x: 2, z: 0 },
      { slot: 1, x: 10, z: 0 },
      { slot: 2, x: 5, z: 0 },
      { slot: 3, x: 7, z: 0 }
    ],
    bridges: [
      { id: "cnBrC", x: 5, z: 2, channelId: "chCNClk", linkColor: CH_EMERALD }
    ],
    movers: [
      // Auto shuttle ferry patrolling west-east in chasm (x=6..8, z=2) once channel activates!
      { id: "cnFerry", fromX: 6, fromZ: 2, toX: 8, toZ: 2, channelId: "chCNClk", linkColor: CH_CYAN, speed: 1.5, auto: true }
    ],
    buttons: [
      // East Center switch past the chain mines disables Clockwork Laser & opens Center Bridge + Ferry!
      { id: "cnClkBtn", x: 11, z: 3, channelId: "chCNClk", mode: "toggle", linkColor: CH_EMERALD }
    ],
    spikes: [
      { id: "cnSpkN1", x: 3, z: 0, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 9, z: 0 }] },
      { id: "cnSpkN2", x: 9, z: 0, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 3, z: 0 }] },
      // Hidden partner-triggered corridor spikes replacing mines: Red must stay west on x<=2!
      { id: "cnZ1", x: 9, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 3, z: 3 }, { x: 4, z: 3 }, { x: 5, z: 3 }, { x: 3, z: 4 }, { x: 4, z: 4 }, { x: 5, z: 4 }] },
      { id: "cnZ2", x: 10, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 3, z: 3 }, { x: 4, z: 3 }, { x: 5, z: 3 }, { x: 3, z: 4 }, { x: 4, z: 4 }, { x: 5, z: 4 }] }
    ],
    lasers: [
      // Linked-Rotate Red Clockwork Laser at (6,4): Red moving x=1..5 rotates beam from West (-PI) to East (0)!
      // When Red stands on x=1..2, beam points safely WEST/NW so Blue can detonate East Mines & hit (11,3)!
      {
        id: "cnClock",
        x: 6,
        z: 4,
        dir: "west",
        color: "red",
        channelId: "chCNClk",
        invert: true,
        aimMode: "linked_rotate",
        linkedSlot: 0,
        linkedAxis: "x",
        linkedMin: 1,
        linkedMax: 5,
        minAngleRad: -Math.PI,
        maxAngleRad: 0
      }
    ],
    crumbleTiles: [
      { id: "cnCrW1", x: 2, z: 5, crumbleDelayMs: 1150, respawnMs: 2800 },
      { id: "cnCrE1", x: 8, z: 5, crumbleDelayMs: 1150, respawnMs: 2800 },
      { id: "cnCrM1", x: 5, z: 5, crumbleDelayMs: 1150, respawnMs: 2800 }
    ],
    phaseTiles: [
      { id: "cnPR", x: 3, z: 2, color: "red" },
      { id: "cnPB", x: 9, z: 2, color: "blue" }
    ],
    cables: [
      { id: "ccn1", channelId: "chCNClk", color: CH_EMERALD, points: [{ x: 11, z: 3 }, { x: 11, z: 2 }, { x: 6, z: 2 }, { x: 6, z: 4 }] }
    ]
  },

  // 42. Omega Singularity — THE ULTIMATE 4-ELEVATION MASTERPIECE FINALE!
  // Phase PushBlock + Recessed Trench + Teleporter Bypass + Two-Mirror Optical Z-Bounce (Pushable + Rotatable) ->
  // Optical Sensor disables Tier-1 Fast Sentinel -> Conveyor + Timed Spike (Tier 1) ->
  // Coupled Zone-Spike Tightrope (Tier 2) -> Mirror-Mind Crown Summit (Tier 3) + Split Goals across Tiers 1, 2 & 3!
  {
    id: "omega-singularity",
    cols: 13,
    rows: 9,
    tiles: mergeTiles(
      // Tier 0: West Courtyard (Elev 0) + shield wall [3,6] blocking omBeam(7,6) from West Courtyard!
      rectTiles(0, 1, 3, 7, "standard", 0),
      walls([3, 6]),
      // Recessed Trench into Center Optical Island (Elev 0)
      rectTiles(4, 4, 4, 4, "trench", 0),
      // Tier 0: Center Optical Island (Elev 0)
      rectTiles(5, 2, 7, 6, "standard", 0),
      // Tier 1: SE Industrial Deck (Elev 1)
      rectTiles(9, 4, 12, 8, "standard", 1),
      // Tier 2: NE Sky Deck (Elev 2)
      rectTiles(9, 0, 12, 2, "standard", 2),
      // Tier 3: North-Center Apex Crown (Elev 3!)
      rectTiles(4, 0, 7, 1, "standard", 3)
    ),
    spawns: [
      { slot: 0, x: 1, z: 2 },
      { slot: 1, x: 1, z: 6 },
      { slot: 2, x: 0, z: 3 },
      { slot: 3, x: 0, z: 5 }
    ],
    goals: [
      { slot: 0, x: 5, z: 0, elevation: 3 },  // TIER 3 APEX CROWN!
      { slot: 1, x: 11, z: 0, elevation: 2 }, // TIER 2 SKY DECK!
      { slot: 2, x: 6, z: 0, elevation: 3 },  // TIER 3 APEX CROWN!
      { slot: 3, x: 12, z: 7, elevation: 1 }  // TIER 1 INDUSTRIAL DECK!
    ],
    bridges: [],
    movers: [],
    buttons: [
      // West Courtyard switch rotates Center Mirror 2 (7,6) from nw_se -> ne_sw!
      { id: "omMirBtn", x: 1, z: 7, channelId: "chOMMir", mode: "toggle", linkColor: CH_AMBER, elevation: 0 },
      // Lift 1 (0 -> 1) hold buttons
      { id: "omL1Btn0", x: 6, z: 4, channelId: "chOML1", mode: "hold", linkColor: CH_CYAN, elevation: 0 },
      { id: "omL1Btn1", x: 9, z: 5, channelId: "chOML1", mode: "hold", linkColor: CH_CYAN, elevation: 1 },
      // Lift 2 (1 -> 2) hold buttons
      { id: "omL2Btn1", x: 10, z: 4, channelId: "chOML2", mode: "hold", linkColor: CH_EMERALD, elevation: 1 },
      { id: "omL2Btn2", x: 10, z: 2, channelId: "chOML2", mode: "hold", linkColor: CH_EMERALD, elevation: 2 },
      // Lift 3 (2 -> 3) hold button
      { id: "omL3Btn", x: 9, z: 2, channelId: "chOML3", mode: "hold", linkColor: CH_VIOLET, elevation: 2 }
    ],
    spikes: [
      // Tier 1 hidden partner-triggered spike guarding East Conveyor lane
      { id: "omSpk1", x: 11, z: 6, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 10, z: 5 }], elevation: 1 },
      // Tier 2 coupled zone spikes: stepping on (11,1) pops (9,1) and vice versa!
      { id: "omSpk2A", x: 9, z: 1, triggerMode: "zone", hidden: false, zoneTiles: [{ x: 11, z: 1 }], elevation: 2 },
      { id: "omSpk2B", x: 11, z: 1, triggerMode: "zone", hidden: false, zoneTiles: [{ x: 9, z: 1 }], elevation: 2 }
    ],
    lasers: [
      // Perimeter Red Optical Z-Bounce: (7,6) west -> omM1(5,6, nw_se) north -> omM2(5,2, ne_sw) east -> omSen(7,2)!
      // Keeps Center Interior (6..7, 3..5) 100% laser-free for Portal exit & Lift 1!
      { id: "omBeam", x: 7, z: 6, dir: "west", color: "red", elevation: 0 },
      // Tier 1 Fast Tracking Barrier Sentinel (disabled once Z-bounce powers omSen(7,2)!)
      {
        id: "omSent",
        x: 12,
        z: 5,
        dir: "west",
        color: "all",
        channelId: "chOMSent",
        invert: true,
        aimMode: "track_nearest",
        turnSpeed: 14,
        elevation: 1
      }
    ],
    mirrors: [
      // Pushable Mirror 1 starts at (5,5); Red pushes south to (5,6)
      { id: "omM1", x: 5, z: 5, orientation: "nw_se", pushable: true, elevation: 0 },
      // Rotatable Mirror 2 at (5,2) flips nw_se -> ne_sw via omMirBtn (1,7)
      { id: "omM2", x: 5, z: 2, orientation: "nw_se", rotatableChannelId: "chOMMir", elevation: 0 }
    ],
    laserSensors: [
      // Powered by the completed Z-bounce -> shuts down Tier-1 Sentinel!
      { id: "omSen", x: 7, z: 2, channelId: "chOMSent", colorFilter: "red", linkColor: CH_AMBER, elevation: 0 }
    ],
    pushBlocks: [
      // Color-phased bridge crate: Blue passes through; Red pushes east into Trench (4,4) to cross & push omM1!
      { id: "omBlk", x: 2, z: 4, color: "neutral", colorHex: CUBE_COLOR_HEX.blue, passThroughColor: "blue", bridgeOnFall: true, elevation: 0 }
    ],
    teleporters: [
      // Portal bypassing both the blue-phased trench and the Red optical beam onto Center Island (6,3)!
      { id: "omTp1", pairId: "O", x: 2, z: 7, colorHex: CH_PINK, elevation: 0 },
      { id: "omTp2", pairId: "O", x: 6, z: 3, colorHex: CH_PINK, elevation: 0 }
    ],
    conveyors: [
      // Tier 1 north conveyor feeding Lift 2 (11,3)
      { id: "omConv1", x: 11, z: 5, dir: "north", speed: 2.2, elevation: 1 },
      { id: "omConv2", x: 11, z: 4, dir: "north", speed: 2.2, elevation: 1 }
    ],
    mirrorZones: [
      // Tier 3 Apex Crown Mirror-Mind vestibule!
      { id: "omMZ3", x: 6, z: 1, invertX: true, invertY: true, elevation: 3 }
    ],
    lifts: [
      { id: "omL1", x: 8, z: 4, channelId: "chOML1", linkColor: CH_CYAN, fromElevation: 0, toElevation: 1 },
      { id: "omL2", x: 11, z: 3, channelId: "chOML2", linkColor: CH_EMERALD, fromElevation: 1, toElevation: 2 },
      { id: "omL3", x: 8, z: 1, channelId: "chOML3", linkColor: CH_VIOLET, fromElevation: 2, toElevation: 3 }
    ],
    cables: [
      { id: "com1", channelId: "chOMMir", color: CH_AMBER, points: [{ x: 1, z: 7 }, { x: 7, z: 7 }, { x: 7, z: 6 }] },
      { id: "com2", channelId: "chOMSent", color: CH_AMBER, points: [{ x: 7, z: 2 }, { x: 12, z: 2 }, { x: 12, z: 5 }] },
      { id: "com3", channelId: "chOML1", color: CH_CYAN, points: [{ x: 6, z: 4 }, { x: 8, z: 4 }] },
      { id: "com4", channelId: "chOML2", color: CH_EMERALD, points: [{ x: 10, z: 4 }, { x: 11, z: 4 }, { x: 11, z: 3 }] },
      { id: "com5", channelId: "chOML3", color: CH_VIOLET, points: [{ x: 9, z: 2 }, { x: 8, z: 2 }, { x: 8, z: 1 }] }
    ]
  }
];
