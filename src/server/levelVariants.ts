import type { CubeElevation, CubeTileState } from "../protocol.js";
import type { CubeLevelDefinition } from "./levels.js";

const CH_CYAN = "#38bdf8";
const CH_AMBER = "#f59e0b";
const CH_EMERALD = "#22c55e";
const CH_VIOLET = "#a855f7";
const BARRIER_HEX = "#e879f9";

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
 * Provides bespoke, custom-architected 3P and 4P chambers so multi-player runs
 * feel genuinely built for their team size rather than minor 2P padding.
 */
export function resolveVariantLevel(
  base: CubeLevelDefinition,
  playerCount: 2 | 3 | 4
): CubeLevelDefinition {
  if (playerCount <= 2) {
    return base;
  }

  switch (base.id) {
    // 1. First Steps — 3P Tri-Bridge Relay / 4P Twin-Weight Gate
    case "first-steps": {
      if (playerCount === 3) {
        return {
          id: "first-steps",
          cols: 10,
          rows: 6,
          tiles: mergeTiles(
            rectTiles(0, 0, 2, 5),
            rectTiles(4, 0, 5, 5),
            rectTiles(7, 0, 9, 5),
            walls([0, 0], [9, 5])
          ),
          spawns: [
            { slot: 0, x: 1, z: 1 },
            { slot: 1, x: 1, z: 2 },
            { slot: 2, x: 1, z: 4 }
          ],
          goals: [
            { slot: 0, x: 8, z: 1 },
            { slot: 1, x: 8, z: 2 },
            { slot: 2, x: 8, z: 4 }
          ],
          bridges: [
            { id: "fs3A1", x: 3, z: 1, channelId: "chA", linkColor: CH_AMBER },
            { id: "fs3A2", x: 3, z: 2, channelId: "chA", linkColor: CH_AMBER },
            { id: "fs3B1", x: 6, z: 1, channelId: "chB", linkColor: CH_CYAN },
            { id: "fs3B2", x: 6, z: 2, channelId: "chB", linkColor: CH_CYAN },
            { id: "fs3B3", x: 6, z: 4, channelId: "chB", linkColor: CH_CYAN }
          ],
          movers: [],
          buttons: [
            { id: "fs3BtnL", x: 1, z: 5, channelId: "chA", mode: "hold", linkColor: CH_AMBER },
            { id: "fs3BtnM1", x: 4, z: 5, channelId: "chA", mode: "hold", linkColor: CH_AMBER },
            { id: "fs3BtnM2", x: 5, z: 0, channelId: "chB", mode: "hold", linkColor: CH_CYAN },
            { id: "fs3BtnR", x: 8, z: 0, channelId: "chB", mode: "hold", linkColor: CH_CYAN }
          ],
          spikes: [],
          lasers: [],
          cables: [
            { id: "cfs3A", channelId: "chA", color: CH_AMBER, points: [{ x: 1, z: 5 }, { x: 3, z: 5 }, { x: 3, z: 2 }] },
            { id: "cfs3B", channelId: "chB", color: CH_CYAN, points: [{ x: 5, z: 0 }, { x: 6, z: 0 }, { x: 6, z: 2 }] }
          ]
        };
      }
      return {
        id: "first-steps",
        cols: 10,
        rows: 6,
        tiles: mergeTiles(rectTiles(0, 0, 3, 5), rectTiles(6, 0, 9, 5), walls([0, 0], [9, 0])),
        spawns: [
          { slot: 0, x: 1, z: 1 },
          { slot: 1, x: 1, z: 2 },
          { slot: 2, x: 1, z: 3 },
          { slot: 3, x: 2, z: 3 }
        ],
        goals: [
          { slot: 0, x: 8, z: 1 },
          { slot: 1, x: 8, z: 2 },
          { slot: 2, x: 8, z: 3 },
          { slot: 3, x: 8, z: 4 }
        ],
        bridges: [
          { id: "fs4A1", x: 4, z: 1, channelId: "chW", linkColor: CH_VIOLET },
          { id: "fs4A2", x: 5, z: 1, channelId: "chW", linkColor: CH_VIOLET },
          { id: "fs4A3", x: 4, z: 2, channelId: "chW", linkColor: CH_VIOLET },
          { id: "fs4A4", x: 5, z: 2, channelId: "chW", linkColor: CH_VIOLET }
        ],
        movers: [],
        buttons: [
          { id: "fs4WL", x: 2, z: 5, channelId: "chW", mode: "hold", linkColor: CH_VIOLET, requiredWeight: 2 },
          { id: "fs4ER", x: 7, z: 5, channelId: "chW", mode: "hold", linkColor: CH_VIOLET, requiredWeight: 2 }
        ],
        spikes: [],
        lasers: [],
        cables: [
          { id: "cfs4W", channelId: "chW", color: CH_VIOLET, points: [{ x: 2, z: 5 }, { x: 4, z: 5 }, { x: 4, z: 2 }] },
          { id: "cfs4E", channelId: "chW", color: CH_VIOLET, points: [{ x: 7, z: 5 }, { x: 5, z: 5 }, { x: 5, z: 2 }] }
        ]
      };
    }

    // 5. Ferry Link — 3P Harbor Hub / 4P Conveyor Ferry Dock
    case "ferry-link": {
      if (playerCount === 3) {
        return {
          id: "ferry-link",
          cols: 11,
          rows: 7,
          tiles: mergeTiles(
            rectTiles(0, 1, 2, 5),
            rectTiles(5, 1, 6, 5),
            rectTiles(9, 1, 10, 5)
          ),
          spawns: [
            { slot: 0, x: 1, z: 2 },
            { slot: 1, x: 1, z: 4 },
            { slot: 2, x: 0, z: 3 }
          ],
          goals: [
            { slot: 0, x: 9, z: 2 },
            { slot: 1, x: 9, z: 4 },
            { slot: 2, x: 10, z: 3 }
          ],
          bridges: [],
          movers: [
            { id: "ferryW", fromX: 3, fromZ: 3, toX: 4, toZ: 3, channelId: "chFW", linkColor: CH_EMERALD, speed: 0.72 },
            { id: "ferryNE", fromX: 7, fromZ: 2, toX: 8, toZ: 2, channelId: "chFNE", linkColor: CH_CYAN, speed: 0.72 },
            { id: "ferrySE", fromX: 7, fromZ: 4, toX: 8, toZ: 4, channelId: "chFSE", linkColor: CH_AMBER, speed: 0.72 }
          ],
          buttons: [
            { id: "fl3W1", x: 1, z: 1, channelId: "chFW", mode: "hold", linkColor: CH_EMERALD },
            { id: "fl3W2", x: 5, z: 1, channelId: "chFW", mode: "hold", linkColor: CH_EMERALD },
            { id: "fl3N1", x: 6, z: 1, channelId: "chFNE", mode: "hold", linkColor: CH_CYAN },
            { id: "fl3N2", x: 10, z: 1, channelId: "chFNE", mode: "hold", linkColor: CH_CYAN },
            { id: "fl3S1", x: 5, z: 5, channelId: "chFSE", mode: "hold", linkColor: CH_AMBER },
            { id: "fl3S2", x: 10, z: 5, channelId: "chFSE", mode: "hold", linkColor: CH_AMBER }
          ],
          spikes: [],
          lasers: [],
          cables: [
            { id: "cfl3W", channelId: "chFW", color: CH_EMERALD, points: [{ x: 1, z: 1 }, { x: 3, z: 1 }, { x: 3, z: 3 }] },
            { id: "cfl3N", channelId: "chFNE", color: CH_CYAN, points: [{ x: 6, z: 1 }, { x: 7, z: 1 }, { x: 7, z: 2 }] },
            { id: "cfl3S", channelId: "chFSE", color: CH_AMBER, points: [{ x: 5, z: 5 }, { x: 7, z: 5 }, { x: 7, z: 4 }] }
          ]
        };
      }
      return {
        id: "ferry-link",
        cols: 11,
        rows: 7,
        tiles: mergeTiles(
          rectTiles(0, 1, 2, 5),
          rectTiles(7, 1, 10, 5),
          walls([0, 3], [10, 3])
        ),
        spawns: [
          { slot: 0, x: 0, z: 2 },
          { slot: 1, x: 0, z: 4 },
          { slot: 2, x: 1, z: 2 },
          { slot: 3, x: 1, z: 4 }
        ],
        goals: [
          { slot: 0, x: 9, z: 2 },
          { slot: 1, x: 9, z: 4 },
          { slot: 2, x: 10, z: 2 },
          { slot: 3, x: 10, z: 4 }
        ],
        bridges: [],
        movers: [
          { id: "ferryN", fromX: 3, fromZ: 2, toX: 6, toZ: 2, channelId: "chF1", linkColor: CH_CYAN, speed: 0.52 },
          { id: "ferryS", fromX: 3, fromZ: 4, toX: 6, toZ: 4, channelId: "chF2", linkColor: CH_AMBER, speed: 0.52 }
        ],
        buttons: [
          { id: "f1L", x: 1, z: 1, channelId: "chF1", mode: "hold", linkColor: CH_CYAN },
          { id: "f1R", x: 8, z: 1, channelId: "chF1", mode: "hold", linkColor: CH_CYAN },
          { id: "f2L", x: 1, z: 5, channelId: "chF2", mode: "hold", linkColor: CH_AMBER },
          { id: "f2R", x: 8, z: 5, channelId: "chF2", mode: "hold", linkColor: CH_AMBER }
        ],
        conveyors: [
          { id: "cvN", x: 8, z: 2, dir: "east", speed: 1.9 },
          { id: "cvS", x: 8, z: 4, dir: "east", speed: 1.9 }
        ],
        spikes: [],
        lasers: [],
        cables: [
          { id: "cf1", channelId: "chF1", color: CH_CYAN, points: [{ x: 1, z: 1 }, { x: 3, z: 1 }, { x: 3, z: 2 }] },
          { id: "cf2", channelId: "chF2", color: CH_AMBER, points: [{ x: 1, z: 5 }, { x: 3, z: 5 }, { x: 3, z: 4 }] }
        ]
      };
    }

    // 9. Phase Walk — 3P Prism Span (3 color lanes + yellow switch barrier) / 4P Rainbow Chasm
    case "phase-walk": {
      if (playerCount === 3) {
        return {
          id: "phase-walk",
          cols: 10,
          rows: 7,
          tiles: mergeTiles(rectTiles(0, 0, 2, 6), rectTiles(7, 0, 9, 6), walls([8, 6])),
          spawns: [
            { slot: 0, x: 1, z: 1 },
            { slot: 1, x: 1, z: 3 },
            { slot: 2, x: 1, z: 5 }
          ],
          goals: [
            { slot: 0, x: 9, z: 1 },
            { slot: 1, x: 9, z: 3 },
            { slot: 2, x: 9, z: 5 }
          ],
          bridges: [],
          movers: [],
          buttons: [
            { id: "pw3Y", x: 7, z: 5, channelId: "chPW3Las", colorFilter: "yellow", mode: "hold", linkColor: "#facc15" },
            { id: "pw3E", x: 9, z: 2, channelId: "chPW3Las", mode: "hold", linkColor: BARRIER_HEX }
          ],
          spikes: [],
          lasers: [
            { id: "pw3Las", x: 8, z: 0, dir: "south", color: "all", channelId: "chPW3Las", invert: true }
          ],
          phaseTiles: [
            { id: "ptR1", x: 3, z: 1, color: "red" },
            { id: "ptR2", x: 4, z: 1, color: "red" },
            { id: "ptR3", x: 5, z: 1, color: "red" },
            { id: "ptR4", x: 6, z: 1, color: "red" },
            { id: "ptB1", x: 3, z: 3, color: "blue" },
            { id: "ptB2", x: 4, z: 3, color: "blue" },
            { id: "ptB3", x: 5, z: 3, color: "blue" },
            { id: "ptB4", x: 6, z: 3, color: "blue" },
            { id: "ptY1", x: 3, z: 5, color: "yellow" },
            { id: "ptY2", x: 4, z: 5, color: "yellow" },
            { id: "ptY3", x: 5, z: 5, color: "yellow" },
            { id: "ptY4", x: 6, z: 5, color: "yellow" }
          ],
          cables: [
            { id: "cpw3Y", channelId: "chPW3Las", color: "#facc15", points: [{ x: 7, z: 5 }, { x: 8, z: 5 }, { x: 8, z: 0 }] }
          ]
        };
      }
      return {
        id: "phase-walk",
        cols: 11,
        rows: 7,
        tiles: mergeTiles(
          rectTiles(0, 0, 2, 6),
          rectTiles(5, 0, 5, 6),
          rectTiles(8, 0, 10, 6)
        ),
        spawns: [
          { slot: 0, x: 1, z: 1 },
          { slot: 1, x: 1, z: 2 },
          { slot: 2, x: 1, z: 4 },
          { slot: 3, x: 1, z: 5 }
        ],
        goals: [
          { slot: 0, x: 9, z: 1 },
          { slot: 1, x: 9, z: 2 },
          { slot: 2, x: 9, z: 4 },
          { slot: 3, x: 9, z: 5 }
        ],
        bridges: [
          { id: "pw4N1", x: 6, z: 1, channelId: "chPW4", linkColor: CH_EMERALD },
          { id: "pw4N2", x: 7, z: 1, channelId: "chPW4", linkColor: CH_EMERALD },
          { id: "pw4S1", x: 6, z: 5, channelId: "chPW4", linkColor: CH_EMERALD },
          { id: "pw4S2", x: 7, z: 5, channelId: "chPW4", linkColor: CH_EMERALD }
        ],
        movers: [],
        buttons: [
          { id: "pw4M", x: 5, z: 3, channelId: "chPW4", mode: "hold", linkColor: CH_EMERALD },
          { id: "pw4E", x: 8, z: 3, channelId: "chPW4", mode: "hold", linkColor: CH_EMERALD }
        ],
        spikes: [],
        lasers: [],
        phaseTiles: [
          { id: "p4R1", x: 3, z: 1, color: "red" }, { id: "p4R2", x: 4, z: 1, color: "red" },
          { id: "p4B1", x: 3, z: 2, color: "blue" }, { id: "p4B2", x: 4, z: 2, color: "blue" },
          { id: "p4Y1", x: 3, z: 4, color: "yellow" }, { id: "p4Y2", x: 4, z: 4, color: "yellow" },
          { id: "p4G1", x: 3, z: 5, color: "green" }, { id: "p4G2", x: 4, z: 5, color: "green" }
        ],
        cables: [
          { id: "cpw4M", channelId: "chPW4", color: CH_EMERALD, points: [{ x: 5, z: 3 }, { x: 6, z: 3 }, { x: 6, z: 1 }] },
          { id: "cpw4E", channelId: "chPW4", color: CH_EMERALD, points: [{ x: 8, z: 3 }, { x: 7, z: 3 }, { x: 7, z: 5 }] }
        ]
      };
    }

    // 10. Hidden Teeth — tailored 3P/4P with extra hidden zone trap
    case "hidden-teeth":
      return {
        ...base,
        spikes: [
          ...base.spikes,
          { id: "htZ3", x: 4, z: 1, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 2, z: 2 }] }
        ]
      };

    // 11. Puppet Bridge — 3P Sync-Trio / 4P Mirror Twins
    case "puppet-bridge": {
      if (playerCount === 3) {
        return {
          id: "puppet-bridge",
          cols: 12,
          rows: 8,
          tiles: mergeTiles(rectTiles(0, 1, 3, 6), rectTiles(9, 1, 11, 6)),
          spawns: [
            { slot: 0, x: 1, z: 2 },
            { slot: 1, x: 1, z: 4 },
            { slot: 2, x: 2, z: 6 }
          ],
          goals: [
            { slot: 0, x: 10, z: 2 },
            { slot: 1, x: 10, z: 4 },
            { slot: 2, x: 10, z: 6 }
          ],
          bridges: [],
          movers: [
            {
              id: "pbNorth", fromX: 4, fromZ: 2, toX: 8, toZ: 2,
              channelId: "chNone", linkColor: CH_CYAN, speed: 1,
              linkedSlot: 1, linkedAxis: "z", linkedMin: 1, linkedMax: 5
            },
            {
              id: "pbSouth", fromX: 4, fromZ: 4, toX: 8, toZ: 4,
              channelId: "chNone", linkColor: CH_AMBER, speed: 1,
              linkedSlot: 0, linkedAxis: "z", linkedMin: 1, linkedMax: 5
            }
          ],
          syncBlocks: [
            {
              id: "sbYellow", originX: 4, originZ: 6, linkedSlot: 0,
              axis: "x", scaleX: 2.0, scaleZ: 0, minX: 4, maxX: 8, minZ: 6, maxZ: 6,
              role: "platform", linkColor: "#facc15"
            }
          ],
          buttons: [],
          spikes: [],
          lasers: [],
          cables: []
        };
      }
      return {
        id: "puppet-bridge",
        cols: 12,
        rows: 8,
        tiles: mergeTiles(rectTiles(0, 1, 3, 6), rectTiles(8, 1, 11, 6)),
        spawns: [
          { slot: 0, x: 1, z: 2 },
          { slot: 1, x: 1, z: 4 },
          { slot: 2, x: 2, z: 1 },
          { slot: 3, x: 2, z: 6 }
        ],
        goals: [
          { slot: 0, x: 10, z: 2 },
          { slot: 1, x: 10, z: 4 },
          { slot: 2, x: 10, z: 1 },
          { slot: 3, x: 10, z: 6 }
        ],
        bridges: [],
        movers: [
          {
            id: "pbNorth", fromX: 4, fromZ: 2, toX: 7, toZ: 2,
            channelId: "chNone", linkColor: CH_CYAN, speed: 1,
            linkedSlot: 1, linkedAxis: "z", linkedMin: 1, linkedMax: 5
          },
          {
            id: "pbSouth", fromX: 4, fromZ: 4, toX: 7, toZ: 4,
            channelId: "chNone", linkColor: CH_AMBER, speed: 1,
            linkedSlot: 0, linkedAxis: "z", linkedMin: 1, linkedMax: 5
          }
        ],
        syncBlocks: [
          {
            id: "sbMirrorN", originX: 7, originZ: 1, linkedSlot: 0,
            axis: "x", scaleX: -1.5, scaleZ: 0, minX: 4, maxX: 7, minZ: 1, maxZ: 1,
            role: "platform", linkColor: "#facc15"
          },
          {
            id: "sbMirrorS", originX: 7, originZ: 6, linkedSlot: 1,
            axis: "x", scaleX: -1.5, scaleZ: 0, minX: 4, maxX: 7, minZ: 6, maxZ: 6,
            role: "platform", linkColor: CH_EMERALD
          }
        ],
        buttons: [],
        spikes: [],
        lasers: [],
        cables: []
      };
    }

    // 12. Portal Leap — 3P Prism Nexus (Mirror + Laser Sensor!) / 4P Quad Nexus (Central Core + 2-Weight Plate!)
    case "portal-leap": {
      if (playerCount === 3) {
        return {
          id: "portal-leap",
          cols: 10,
          rows: 8,
          tiles: mergeTiles(
            rectTiles(0, 0, 2, 7),
            rectTiles(6, 0, 9, 3),
            rectTiles(6, 5, 9, 7)
          ),
          spawns: [
            { slot: 0, x: 1, z: 1 },
            { slot: 1, x: 1, z: 3 },
            { slot: 2, x: 1, z: 6 }
          ],
          goals: [
            { slot: 0, x: 8, z: 1 },
            { slot: 1, x: 7, z: 6 },
            { slot: 2, x: 8, z: 6 }
          ],
          bridges: [
            { id: "pl3B1", x: 3, z: 6, channelId: "chSE_Br", linkColor: CH_EMERALD },
            { id: "pl3B2", x: 4, z: 6, channelId: "chSE_Br", linkColor: CH_EMERALD },
            { id: "pl3B3", x: 5, z: 6, channelId: "chSE_Br", linkColor: CH_EMERALD }
          ],
          movers: [],
          buttons: [
            { id: "pl3Mir", x: 7, z: 2, channelId: "chMirFlip", mode: "toggle", linkColor: CH_AMBER }
          ],
          spikes: [],
          lasers: [
            { id: "pl3Las", x: 6, z: 3, dir: "east", color: "red" }
          ],
          mirrors: [
            { id: "pl3M1", x: 9, z: 3, orientation: "ne_sw", rotatableChannelId: "chMirFlip" }
          ],
          laserSensors: [
            { id: "pl3Sen", x: 9, z: 6, channelId: "chSE_Br", colorFilter: "red", linkColor: CH_EMERALD }
          ],
          teleporters: [
            { id: "tpA1", pairId: "A", x: 0, z: 0, colorHex: CH_CYAN },
            { id: "tpA2", pairId: "A", x: 7, z: 0, colorHex: CH_CYAN }
          ],
          cables: [
            { id: "cpl3M", channelId: "chMirFlip", color: CH_AMBER, points: [{ x: 7, z: 2 }, { x: 9, z: 2 }, { x: 9, z: 3 }] },
            { id: "cpl3S", channelId: "chSE_Br", color: CH_EMERALD, points: [{ x: 9, z: 6 }, { x: 5, z: 6 }] }
          ]
        };
      }
      return {
        id: "portal-leap",
        cols: 10,
        rows: 8,
        tiles: mergeTiles(
          rectTiles(0, 0, 2, 2),
          rectTiles(7, 0, 9, 2),
          rectTiles(0, 5, 2, 7),
          rectTiles(7, 5, 9, 7),
          rectTiles(4, 3, 5, 4)
        ),
        spawns: [
          { slot: 0, x: 0, z: 1 },
          { slot: 1, x: 1, z: 2 },
          { slot: 2, x: 0, z: 6 },
          { slot: 3, x: 1, z: 5 }
        ],
        goals: [
          { slot: 0, x: 8, z: 1 },
          { slot: 1, x: 8, z: 6 },
          { slot: 2, x: 9, z: 1 },
          { slot: 3, x: 9, z: 6 }
        ],
        bridges: [
          { id: "pl4SW1", x: 3, z: 6, channelId: "chQuad", linkColor: CH_VIOLET },
          { id: "pl4SW2", x: 4, z: 6, channelId: "chQuad", linkColor: CH_VIOLET },
          { id: "pl4SW3", x: 5, z: 6, channelId: "chQuad", linkColor: CH_VIOLET },
          { id: "pl4SW4", x: 6, z: 6, channelId: "chQuad", linkColor: CH_VIOLET }
        ],
        movers: [],
        buttons: [
          { id: "pl4Core", x: 5, z: 3, channelId: "chQuad", mode: "toggle", linkColor: CH_VIOLET, requiredWeight: 2 }
        ],
        spikes: [],
        lasers: [],
        phaseTiles: [
          { id: "pl4R1", x: 3, z: 1, color: "red" },
          { id: "pl4R2", x: 4, z: 1, color: "red" },
          { id: "pl4R3", x: 5, z: 1, color: "red" },
          { id: "pl4R4", x: 6, z: 1, color: "red" }
        ],
        teleporters: [
          { id: "qA1", pairId: "A", x: 0, z: 0, colorHex: CH_CYAN },
          { id: "qA2", pairId: "A", x: 4, z: 3, colorHex: CH_CYAN },
          { id: "qB1", pairId: "B", x: 0, z: 7, colorHex: CH_AMBER },
          { id: "qB2", pairId: "B", x: 4, z: 4, colorHex: CH_AMBER },
          { id: "qC1", pairId: "C", x: 5, z: 4, colorHex: CH_EMERALD },
          { id: "qC2", pairId: "C", x: 8, z: 7, colorHex: CH_EMERALD },
          { id: "qD1", pairId: "D", x: 7, z: 0, colorHex: CH_VIOLET },
          { id: "qD2", pairId: "D", x: 7, z: 5, colorHex: CH_VIOLET }
        ],
        cables: [
          { id: "cq1", channelId: "chQuad", color: CH_VIOLET, points: [{ x: 5, z: 3 }, { x: 5, z: 6 }] }
        ]
      };
    }

    // 13. Sentinel Eye — wide 13x7 3P Tri-Sentinel Bunker (Yellow-only shutdown) / 4P Shield Push Fortress
    case "sentinel-eye": {
      if (playerCount === 3) {
        return {
          id: "sentinel-eye",
          cols: 13,
          rows: 7,
          tiles: mergeTiles(
            rectTiles(0, 0, 12, 6),
            walls([6, 0], [6, 1], [6, 2], [6, 4], [6, 5], [6, 6], [1, 2], [1, 4], [8, 2], [8, 3], [8, 4], [11, 2])
          ),
          spawns: [
            { slot: 0, x: 0, z: 1 },
            { slot: 1, x: 0, z: 5 },
            { slot: 2, x: 0, z: 0 }
          ],
          goals: [
            { slot: 0, x: 12, z: 1 },
            { slot: 1, x: 12, z: 5 },
            { slot: 2, x: 12, z: 3 }
          ],
          bridges: [],
          movers: [],
          buttons: [
            { id: "se3Off", x: 7, z: 1, channelId: "chEastOff", colorFilter: "yellow", mode: "toggle", linkColor: "#facc15" }
          ],
          spikes: [],
          lasers: [
            { id: "sentRed", x: 2, z: 3, dir: "north", color: "red", aimMode: "track_nearest", turnSpeed: 14 },
            { id: "sentBlue", x: 9, z: 3, dir: "south", color: "blue", channelId: "chEastOff", invert: true, aimMode: "track_nearest", turnSpeed: 14 }
          ],
          cables: [
            { id: "cse3", channelId: "chEastOff", color: "#facc15", points: [{ x: 7, z: 1 }, { x: 9, z: 1 }, { x: 9, z: 3 }] }
          ]
        };
      }
      return {
        id: "sentinel-eye",
        cols: 13,
        rows: 7,
        tiles: mergeTiles(
          rectTiles(0, 0, 12, 6),
          walls([6, 0], [6, 1], [6, 2], [6, 4], [6, 5], [6, 6], [1, 2], [1, 4], [8, 2], [8, 3], [8, 4], [11, 2])
        ),
        spawns: [
          { slot: 0, x: 0, z: 1 },
          { slot: 1, x: 0, z: 5 },
          { slot: 2, x: 0, z: 0 },
          { slot: 3, x: 0, z: 6 }
        ],
        goals: [
          { slot: 0, x: 12, z: 1 },
          { slot: 1, x: 12, z: 5 },
          { slot: 2, x: 12, z: 2 },
          { slot: 3, x: 12, z: 6 }
        ],
        bridges: [],
        movers: [],
        buttons: [
          { id: "se4Off", x: 7, z: 1, channelId: "chEastOff", mode: "toggle", linkColor: CH_CYAN }
        ],
        spikes: [],
        lasers: [
          { id: "sentRed", x: 2, z: 3, dir: "north", color: "red", aimMode: "track_nearest", turnSpeed: 14 },
          { id: "sentBlue", x: 9, z: 3, dir: "south", color: "blue", channelId: "chEastOff", invert: true, aimMode: "track_nearest", turnSpeed: 14 }
        ],
        pushBlocks: [
          { id: "se4Blk", x: 4, z: 0, color: "neutral", colorHex: "#94a3b8" }
        ],
        cables: [
          { id: "cse4", channelId: "chEastOff", color: CH_CYAN, points: [{ x: 7, z: 1 }, { x: 9, z: 1 }, { x: 9, z: 3 }] }
        ]
      };
    }

    // 15. Sky Lift — 3P Triple Deck Lift (with conveyor!) / 4P Weight-Locked Foundry (push block locks dual lifts!)
    case "sky-lift": {
      if (playerCount === 3) {
        return {
          id: "sky-lift",
          cols: 11,
          rows: 7,
          tiles: mergeTiles(
            rectTiles(0, 1, 2, 5, "standard", 0),
            rectTiles(4, 1, 10, 5, "standard", 1)
          ),
          spawns: [
            { slot: 0, x: 1, z: 2 },
            { slot: 1, x: 1, z: 4 },
            { slot: 2, x: 2, z: 3 }
          ],
          goals: [
            { slot: 0, x: 9, z: 2, elevation: 1 },
            { slot: 1, x: 9, z: 4, elevation: 1 },
            { slot: 2, x: 9, z: 1, elevation: 1 }
          ],
          bridges: [],
          movers: [],
          buttons: [
            { id: "slLow", x: 1, z: 5, channelId: "chLift", mode: "hold", linkColor: CH_CYAN, elevation: 0 },
            { id: "slHigh", x: 5, z: 5, channelId: "chLift", mode: "hold", linkColor: CH_CYAN, elevation: 1 }
          ],
          conveyors: [
            { id: "sl3C1", x: 6, z: 2, dir: "east", speed: 1.8, elevation: 1 },
            { id: "sl3C2", x: 7, z: 2, dir: "east", speed: 1.8, elevation: 1 }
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
        };
      }
      return {
        id: "sky-lift",
        cols: 11,
        rows: 7,
        tiles: mergeTiles(
          rectTiles(0, 1, 2, 5, "standard", 0),
          rectTiles(4, 1, 10, 5, "standard", 1)
        ),
        spawns: [
          { slot: 0, x: 1, z: 2 },
          { slot: 1, x: 1, z: 4 },
          { slot: 2, x: 2, z: 2 },
          { slot: 3, x: 2, z: 4 }
        ],
        goals: [
          { slot: 0, x: 9, z: 1, elevation: 1 },
          { slot: 1, x: 9, z: 2, elevation: 1 },
          { slot: 2, x: 9, z: 4, elevation: 1 },
          { slot: 3, x: 9, z: 5, elevation: 1 }
        ],
        bridges: [],
        movers: [],
        buttons: [
          { id: "slLow", x: 1, z: 5, channelId: "chLift", mode: "hold", linkColor: CH_CYAN, elevation: 0 },
          { id: "slHigh", x: 5, z: 5, channelId: "chLift", mode: "hold", linkColor: CH_CYAN, elevation: 1 }
        ],
        pushBlocks: [
          { id: "sl4Blk", x: 5, z: 4, color: "neutral", colorHex: "#94a3b8", elevation: 1 }
        ],
        spikes: [],
        lasers: [],
        lifts: [
          { id: "liftN", x: 3, z: 2, channelId: "chLift", linkColor: CH_CYAN },
          { id: "liftS", x: 3, z: 4, channelId: "chLift", linkColor: CH_CYAN }
        ],
        cables: [
          { id: "cslN", channelId: "chLift", color: CH_CYAN, points: [{ x: 1, z: 5 }, { x: 3, z: 5 }, { x: 3, z: 2 }] },
          { id: "cslH", channelId: "chLift", color: CH_CYAN, points: [{ x: 5, z: 5 }, { x: 3, z: 5 }, { x: 3, z: 4 }] }
        ]
      };
    }

    // 16. Singularity Core — 3P Tri-Core Reactor / 4P Omega Singularity (pushable bridge blocks!)
    case "singularity-core": {
      if (playerCount === 3) {
        return {
          ...base,
          movers: [
            {
              id: "scFerry", fromX: 3, fromZ: 4, toX: 4, toZ: 4,
              channelId: "chNone", linkColor: CH_AMBER, speed: 1,
              linkedSlot: 0, linkedAxis: "z", linkedMin: 2, linkedMax: 5
            }
          ]
        };
      }
      return {
        ...base,
        tiles: mergeTiles(base.tiles, [
          { x: 3, z: 3, kind: "trench" },
          { x: 3, z: 4, kind: "trench" }
        ]),
        pushBlocks: [
          { id: "sc4B1", x: 2, z: 3, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: true },
          { id: "sc4B2", x: 2, z: 4, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: true }
        ],
        bridges: [
          { id: "sc4Br", x: 4, z: 4, channelId: "chLasOff", linkColor: CH_EMERALD }
        ]
      };
    }

    // 17. Crumble Run — 3P adds center crumble lane / 4P adds wider stagger grid
    case "crumble-run": {
      if (playerCount === 3) {
        return {
          ...base,
          tiles: mergeTiles(
            rectTiles(0, 1, 2, 5),
            rectTiles(5, 1, 5, 5),
            rectTiles(8, 1, 10, 5)
          ),
          spawns: [
            { slot: 0, x: 1, z: 2 },
            { slot: 1, x: 1, z: 4 },
            { slot: 2, x: 1, z: 3 }
          ],
          goals: [
            { slot: 0, x: 9, z: 2 },
            { slot: 1, x: 9, z: 4 },
            { slot: 2, x: 9, z: 3 }
          ],
          crumbleTiles: [
            ...(base.crumbleTiles ?? []),
            { id: "crM1", x: 3, z: 3, crumbleDelayMs: 900, respawnMs: 2400 },
            { id: "crM2", x: 4, z: 3, crumbleDelayMs: 900, respawnMs: 2400 },
            { id: "crM3", x: 6, z: 3, crumbleDelayMs: 900, respawnMs: 2400 },
            { id: "crM4", x: 7, z: 3, crumbleDelayMs: 900, respawnMs: 2400 }
          ]
        };
      }
      return {
        ...base,
        tiles: mergeTiles(
          rectTiles(0, 1, 2, 5),
          rectTiles(5, 1, 5, 5),
          rectTiles(8, 1, 10, 5)
        ),
        crumbleTiles: [
          ...(base.crumbleTiles ?? []),
          { id: "crM1", x: 3, z: 3, crumbleDelayMs: 900, respawnMs: 2400 },
          { id: "crM2", x: 4, z: 3, crumbleDelayMs: 900, respawnMs: 2400 },
          { id: "crM3", x: 6, z: 3, crumbleDelayMs: 900, respawnMs: 2400 },
          { id: "crM4", x: 7, z: 3, crumbleDelayMs: 900, respawnMs: 2400 }
        ]
      };
    }

    // 20. Crate Bridge (v4.0) — 4P upgrades the north laser hold plate to a 2-weight toggle lock
    case "crate-bridge": {
      if (playerCount === 3) {
        return {
          ...base,
          spikes: [
            ...base.spikes,
            { id: "cbSp2", x: 3, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 5, z: 3 }] }
          ]
        };
      }
      return {
        ...base,
        buttons: [
          { id: "cbPlate", x: 6, z: 2, channelId: "chCBLas", mode: "toggle", linkColor: BARRIER_HEX, requiredWeight: 2 }
        ],
        spikes: [
          ...base.spikes,
          { id: "cbSp2", x: 3, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 5, z: 3 }] }
        ]
      };
    }

    // 23. Prism Beam (v4.0) — 3P/4P adds a hidden east-island partner-triggered spike
    case "prism-beam": {
      return {
        ...base,
        spikes: [
          ...base.spikes,
          { id: "pbSp2", x: 9, z: 4, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 8, z: 2 }] }
        ]
      };
    }

    // 25. One-Way Vault (v4.0) — 4P adds a second hidden partner spike in the east wing
    case "one-way-vault": {
      if (playerCount === 4) {
        return {
          ...base,
          spikes: [
            ...base.spikes,
            { id: "owSpk2", x: 8, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 7, z: 4 }] }
          ]
        };
      }
      return base;
    }

    // 32. Phase-Block Lab — 3P/4P adds a second hidden east partner spike
    case "phase-block-lab": {
      return {
        ...base,
        spikes: [
          ...base.spikes,
          { id: "pblSp2", x: 7, z: 3, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 6, z: 5 }] }
        ]
      };
    }

    // 33. Spike Tightrope — 3P/4P adds a 4th coupled zone spike on (5,4) triggered by (7,4)
    case "spike-tightrope": {
      return {
        ...base,
        spikes: [
          ...base.spikes,
          { id: "stSpkD", x: 5, z: 4, triggerMode: "zone", hidden: false, zoneTiles: [{ x: 7, z: 4 }] }
        ]
      };
    }

    // 36. Grand Protocol (v4.0) — 3P/4P adds a Tier-2 hidden partner spike on the upper deck
    case "grand-protocol": {
      return {
        ...base,
        spikes: [
          ...base.spikes,
          { id: "gpSp2", x: 10, z: 1, triggerMode: "zone", hidden: true, zoneTiles: [{ x: 9, z: 2 }], elevation: 2 }
        ]
      };
    }

    default:
      return base;
  }
}
