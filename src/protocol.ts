import type { BaseRoundState } from "@open-party-lab/game-core";

export type CubeColorId = "red" | "blue" | "yellow" | "green";
export type CubeLaserColor = CubeColorId | "all";
export type CubeDirection = "east" | "south" | "west" | "north";
export type CubeElevation = 0 | 1 | 2 | 3;
export type CubeProtocolStage = "playing" | "respawning" | "level_clear" | "campaign_complete";
export type CubeGraphicsTheme = "marshmallow";

export const CUBE_COLOR_ORDER: readonly CubeColorId[] = ["red", "blue", "yellow", "green"];

export const CUBE_COLOR_HEX: Readonly<Record<CubeColorId, string>> = {
  red: "#ef4444",
  blue: "#38bdf8",
  yellow: "#facc15",
  green: "#22c55e"
};

export const BARRIER_LASER_HEX = "#e879f9";

export const ELEVATION_HEIGHT = 0.85;

export interface CubeMoveInput {
  type: "move";
  playerId: string;
  moveX: number;
  moveY: number;
  sentAt: number;
}

export interface CubePingInput {
  type: "ping";
  playerId: string;
  sentAt: number;
}

export interface CubeResetVoteInput {
  type: "reset_vote";
  playerId: string;
  sentAt: number;
}

export type CubeProtocolInput = CubeMoveInput | CubePingInput | CubeResetVoteInput;

export interface CubeTileState {
  x: number;
  z: number;
  kind: "standard" | "wall" | "trench";
  elevation?: CubeElevation;
}

export interface CubeBridgeState {
  id: string;
  x: number;
  z: number;
  channelId: string;
  invert?: boolean;
  linkColor: string;
  elevation?: CubeElevation;
  extended: boolean;
  /** 0 = retracted/open gap, 1 = solid bridge */
  progress: number;
}

export interface CubeMoverState {
  id: string;
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  x: number;
  z: number;
  prevX: number;
  prevZ: number;
  channelId: string;
  linkColor: string;
  speed: number;
  auto?: boolean;
  /** Optional movement link: mover tracks the linked player's coordinate along `linkedAxis`. */
  linkedSlot?: 0 | 1 | 2 | 3;
  linkedAxis?: "x" | "z";
  linkedMin?: number;
  linkedMax?: number;
  /** Optional piecewise-linear multi-waypoint path (e.g. blind square orbit around a central wall). */
  waypoints?: Array<{ x: number; z: number }>;
  /** Hides the guide rail mesh so the mover's route stays secret. */
  hideRail?: boolean;
  elevation?: CubeElevation;
  progress: number;
  direction: 1 | -1;
}

export interface CubeButtonState {
  id: string;
  x: number;
  z: number;
  channelId: string;
  colorFilter: CubeColorId | null;
  mode: "hold" | "toggle";
  /** Optional AND-group: every hold button sharing `andGroup` must be pressed simultaneously to activate `channelId`. */
  andGroup?: string;
  elevation?: CubeElevation;
  requiredWeight?: number;
  currentWeight: number;
  pressed: boolean;
  wasPressed: boolean;
  linkColor: string;
}

export interface CubeSpikeState {
  id: string;
  x: number;
  z: number;
  elevation?: CubeElevation;
  triggerMode: "channel" | "timed" | "proximity" | "zone";
  channelId?: string;
  invert?: boolean;
  periodMs?: number;
  phaseOffsetMs?: number;
  hidden?: boolean;
  proximityRadius?: number;
  zoneTiles?: Array<{ x: number; z: number }>;
  zoneSlot?: 0 | 1 | 2 | 3;
  armedAt?: number | null;
  holdUntil?: number | null;
  /** Optional momentary burst duration (ms) triggered whenever the linked channel flips state. */
  pulseMs?: number;
  lastChannelActive?: boolean;
  active: boolean;
  /** 0 = retracted safe, 1 = fully extended lethal */
  extend: number;
}

export interface CubeLaserSegment {
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
}

export interface CubeLaserState {
  id: string;
  x: number;
  z: number;
  elevation?: CubeElevation;
  fromX?: number;
  fromZ?: number;
  patrolToX?: number;
  patrolToZ?: number;
  patrolSpeed?: number;
  patrolChannelId?: string;
  patrolProgress?: number;
  patrolDir?: 1 | -1;
  dir: CubeDirection;
  angleRad: number;
  aimMode?: "fixed" | "track_nearest" | "track_slot" | "linked_rotate";
  trackSlot?: 0 | 1 | 2 | 3;
  linkedSlot?: 0 | 1 | 2 | 3;
  linkedAxis?: "x" | "z";
  linkedMin?: number;
  linkedMax?: number;
  minAngleRad?: number;
  maxAngleRad?: number;
  turnSpeed?: number;
  color: CubeLaserColor;
  colorHex: string;
  channelId?: string;
  invert?: boolean;
  active: boolean;
  endX: number;
  endZ: number;
  blockedBy: "wall" | "cube" | "edge";
  segments: CubeLaserSegment[];
}

export interface CubePhaseTileState {
  id: string;
  x: number;
  z: number;
  color: CubeColorId;
  colorHex: string;
  elevation?: CubeElevation;
}

export interface CubeTeleporterState {
  id: string;
  pairId: string;
  x: number;
  z: number;
  colorHex: string;
  /** Optional color filter; only tinted when restricted to one player color. */
  colorFilter?: CubeColorId | null;
  elevation?: CubeElevation;
}

export interface CubeLiftState {
  id: string;
  x: number;
  z: number;
  channelId: string;
  linkColor: string;
  fromElevation?: CubeElevation;
  toElevation?: CubeElevation;
  raised: boolean;
  height: number;
}

export interface CubeCrumbleTileState {
  id: string;
  x: number;
  z: number;
  elevation?: CubeElevation;
  crumbleDelayMs: number;
  respawnMs: number | null;
  state: "intact" | "shaking" | "fallen";
  timerMs: number;
}

export interface CubeConveyorState {
  id: string;
  x: number;
  z: number;
  dir: CubeDirection;
  speed: number;
  elevation?: CubeElevation;
  channelId?: string;
  reverseOnChannel?: boolean;
  invert?: boolean;
  active: boolean;
  effectiveDir: CubeDirection;
}

export interface CubeIceTileState {
  id: string;
  x: number;
  z: number;
  elevation?: CubeElevation;
}

export interface CubePushBlockState {
  id: string;
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  vy: number;
  color: CubeLaserColor | "neutral";
  colorHex: string;
  /** Optional color that phases straight through this block (cannot push it and falls through if sunk as a bridge). */
  passThroughColor?: CubeColorId;
  bridgeOnFall: boolean;
  sunk: boolean;
  falling: boolean;
  elevation?: CubeElevation;
}

export interface CubeSyncBlockState {
  id: string;
  originX: number;
  originZ: number;
  x: number;
  z: number;
  prevX: number;
  prevZ: number;
  anchorPlayerX: number;
  anchorPlayerZ: number;
  linkedSlot: 0 | 1 | 2 | 3;
  axis: "x" | "z" | "xy";
  scaleX: number;
  scaleZ: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  role: "platform" | "shield";
  elevation?: CubeElevation;
  linkColor: string;
}

export interface CubeMirrorState {
  id: string;
  x: number;
  z: number;
  orientation: "ne_sw" | "nw_se";
  pushable: boolean;
  rotatableChannelId?: string;
  lastChannelActive: boolean;
  elevation?: CubeElevation;
  vx: number;
  vz: number;
}

export interface CubeLaserSensorState {
  id: string;
  x: number;
  z: number;
  channelId: string;
  colorFilter: CubeLaserColor | null;
  linkColor: string;
  powered: boolean;
  elevation?: CubeElevation;
}

export interface CubeMirrorZoneState {
  id: string;
  x: number;
  z: number;
  invertX: boolean;
  invertY: boolean;
  channelId?: string;
  invert?: boolean;
  active: boolean;
  elevation?: CubeElevation;
}

export interface CubeOneWayGateState {
  id: string;
  x: number;
  z: number;
  dir: CubeDirection;
  channelId?: string;
  invert?: boolean;
  active: boolean;
  colorHex: string;
  elevation?: CubeElevation;
}

export interface CubeMineState {
  id: string;
  x: number;
  z: number;
  triggerRadius: number;
  blastRadius: number;
  fuseMs: number;
  state: "idle" | "armed" | "exploded";
  fuseRemainingMs: number;
  elevation?: CubeElevation;
}

export interface CubeGoalState {
  slot: 0 | 1 | 2 | 3;
  color: CubeColorId;
  colorHex: string;
  x: number;
  z: number;
  elevation?: CubeElevation;
  occupied: boolean;
}

export interface CubeCableState {
  id: string;
  color: string;
  active: boolean;
  points: Array<{ x: number; z: number }>;
}

export interface CubeRobotState {
  playerId: string;
  slot: 0 | 1 | 2 | 3;
  name: string;
  colorId: CubeColorId;
  colorHex: string;
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  vy: number;
  facingRad: number;
  inputX: number;
  inputY: number;
  alive: boolean;
  falling: boolean;
  onGoal: boolean;
  pingUntil: number;
  insideTeleporterId: string | null;
  teleportChargePadId?: string | null;
  teleportChargeMs?: number;
  carriedByPlayerId: string | null;
  controlsMirrored: boolean;
  deaths: number;
  switchesPressed: number;
}

export interface CubeAiQuip {
  id: number;
  text: string;
  tone: "neutral" | "death" | "clear";
}

export interface CubeProtocolEvent {
  seq: number;
  kind:
    | "death"
    | "button"
    | "goal_lock"
    | "level_clear"
    | "ping"
    | "reset"
    | "teleport"
    | "crumble"
    | "bridge_lock"
    | "mine_arm"
    | "explosion";
  x?: number;
  z?: number;
  colorHex?: string;
}

export interface CubeProtocolState extends BaseRoundState {
  tick: number;
  startLevel: number;
  levelIds: string[];
  levelIndex: number;
  totalLevels: number;
  levelId: string;
  levelName: string;
  gridCols: number;
  gridRows: number;
  graphicsTheme: CubeGraphicsTheme;
  friendlyPush: boolean;
  hintMode: boolean;
  stage: CubeProtocolStage;
  playerCount: number;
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
  channelToggles: Record<string, boolean>;
  robots: Record<string, CubeRobotState>;
  goalHoldMs: number;
  goalRequiredMs: number;
  respawnEndsAt: number | null;
  levelClearEndsAt: number | null;
  totalDeaths: number;
  levelDeaths: number;
  startedAt: number;
  elapsedMs: number;
  chamberElapsedMs: number;
  resetVotes: string[];
  aiQuip: CubeAiQuip;
  lastEvent: CubeProtocolEvent | null;
  completedLevels: number;
}

export interface CubeProtocolControllerState {
  phase: BaseRoundState["phase"];
  stage: CubeProtocolStage;
  levelIndex: number;
  totalLevels: number;
  levelName: string;
  totalDeaths: number;
  completedLevels: number;
  resetVoteCount: number;
  resetVoteNeeded: number;
  hasVotedReset: boolean;
  aiQuipText: string;
  ownRobot: {
    slot: 0 | 1 | 2 | 3;
    colorId: CubeColorId;
    colorHex: string;
    alive: boolean;
    onGoal: boolean;
    deaths: number;
  } | null;
  message?: string;
}
