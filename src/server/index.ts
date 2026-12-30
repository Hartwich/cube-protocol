import {
  createBaseRoundState,
  resolveRoundPhaseTimings,
  transitionRoundState,
  type GamePlayerSummary,
  type ScoreEntry,
  type ServerGame,
  type ServerGameContext
} from "@open-party-lab/game-core";
import { cubeProtocolManifest, cubeProtocolRoomSettingKeys } from "../manifest.js";
import {
  CUBE_COLOR_HEX,
  CUBE_COLOR_ORDER,
  ELEVATION_HEIGHT,
  type CubeProtocolControllerState,
  type CubeProtocolInput,
  type CubeProtocolState,
  type CubeRobotState
} from "../protocol.js";
import { cubeProtocolCopy, pickQuip } from "./i18n.js";
import { ALL_LEVELS, instantiateLevel, resolveLevelForPlayerCount, selectAllLevelIds } from "./levels.js";
import { emitEvent, snapDynamicLasers, stepChamberPhysics, updateLaserRay } from "./physics.js";

const phaseTimings = resolveRoundPhaseTimings(cubeProtocolManifest.phaseDurations);
const GOAL_REQUIRED_MS = 650;
const RESPAWN_DURATION_MS = 1_350;
const LEVEL_CLEAR_DURATION_MS = 2_100;
const PING_DURATION_MS = 1_200;

interface CubeProtocolSettings {
  startLevel: number;
  friendlyPush: boolean;
}

function clampStartLevel(raw: unknown): number {
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num)) return 1;
  return Math.max(1, Math.min(ALL_LEVELS.length, Math.round(num)));
}

function readSettings(context: ServerGameContext): CubeProtocolSettings {
  const settings = context.roomSettings ?? {};
  const startLevel = clampStartLevel(settings[cubeProtocolRoomSettingKeys.startLevel]);
  const rawPush = settings[cubeProtocolRoomSettingKeys.friendlyPush];
  const friendlyPush = rawPush !== "off" && rawPush !== false;
  return { startLevel, friendlyPush };
}

function normalizeMove(moveX: number, moveY: number): { x: number; y: number } {
  const mag = Math.hypot(moveX, moveY);
  if (!Number.isFinite(mag) || mag < 0.01) return { x: 0, y: 0 };
  if (mag <= 1) return { x: moveX, y: moveY };
  return { x: moveX / mag, y: moveY / mag };
}

function buildRobotsForLevel(
  players: GamePlayerSummary[],
  levelId: string,
  previousRobots?: Record<string, CubeRobotState>
): Record<string, CubeRobotState> {
  const level = resolveLevelForPlayerCount(levelId, players.length);
  const robots: Record<string, CubeRobotState> = {};
  const activePlayers = players.slice(0, 4);
  for (let i = 0; i < activePlayers.length; i++) {
    const p = activePlayers[i];
    const slot = i as 0 | 1 | 2 | 3;
    const colorId = CUBE_COLOR_ORDER[slot];
    const spawn = level.spawns[slot] ?? level.spawns[0];
    const prev = previousRobots?.[p.id];
    robots[p.id] = {
      playerId: p.id,
      slot,
      name: p.name,
      colorId,
      colorHex: CUBE_COLOR_HEX[colorId],
      x: spawn.x,
      z: spawn.z,
      y: (spawn.elevation ?? 0) * ELEVATION_HEIGHT,
      vx: 0,
      vz: 0,
      vy: 0,
      facingRad: 0,
      inputX: 0,
      inputY: 0,
      alive: true,
      falling: false,
      onGoal: false,
      pingUntil: 0,
      insideTeleporterId: null,
      teleportChargePadId: null,
      teleportChargeMs: 0,
      carriedByPlayerId: null,
      controlsMirrored: false,
      deaths: prev?.deaths ?? 0,
      switchesPressed: prev?.switchesPressed ?? 0
    };
  }
  return robots;
}

function applyLevelToState(
  state: CubeProtocolState,
  levelIndex: number,
  players: GamePlayerSummary[],
  language: ServerGameContext["language"],
  preserveDeaths: boolean
): void {
  const levelId = state.levelIds[levelIndex] ?? state.levelIds[0];
  const playerCount = Math.max(1, Math.min(4, players.length));
  const level = resolveLevelForPlayerCount(levelId, playerCount);
  const inst = instantiateLevel(level, playerCount);
  const copy = cubeProtocolCopy[language];

  state.levelIndex = levelIndex;
  state.levelId = level.id;
  state.levelName = copy.levelNames[level.id] ?? level.id;
  state.gridCols = level.cols;
  state.gridRows = level.rows;
  state.playerCount = playerCount;
  state.tiles = inst.tiles;
  state.bridges = inst.bridges;
  state.movers = inst.movers;
  state.buttons = inst.buttons;
  state.spikes = inst.spikes;
  state.lasers = inst.lasers;
  state.phaseTiles = inst.phaseTiles;
  state.teleporters = inst.teleporters;
  state.lifts = inst.lifts;
  state.crumbleTiles = inst.crumbleTiles;
  state.conveyors = inst.conveyors;
  state.iceTiles = inst.iceTiles;
  state.pushBlocks = inst.pushBlocks;
  state.syncBlocks = inst.syncBlocks;
  state.mirrors = inst.mirrors;
  state.laserSensors = inst.laserSensors;
  state.mirrorZones = inst.mirrorZones;
  state.oneWayGates = inst.oneWayGates;
  state.mines = inst.mines;
  state.goals = inst.goals;
  state.cables = inst.cables;
  state.channelToggles = {};
  state.robots = buildRobotsForLevel(players, level.id, state.robots);
  state.goalHoldMs = 0;
  state.respawnEndsAt = null;
  state.levelClearEndsAt = null;
  state.chamberElapsedMs = 0;
  state.resetVotes = [];
  if (!preserveDeaths) {
    state.levelDeaths = 0;
  }
  state.stage = "playing";

  const robotList = Object.values(state.robots);
  for (const s of state.laserSensors) {
    s.powered = false;
  }
  snapDynamicLasers(state);
  for (const l of state.lasers) {
    updateLaserRay(state, l, robotList);
  }
}

export const serverGame: ServerGame<
  CubeProtocolState,
  CubeProtocolInput,
  CubeProtocolState
> = {
  manifest: cubeProtocolManifest,

  createInitialState(context) {
    const settings = readSettings(context);
    const levelIds = selectAllLevelIds();
    const startIndex = Math.max(0, Math.min(levelIds.length - 1, settings.startLevel - 1));
    const copy = cubeProtocolCopy[context.language];
    const effectivePlayers = context.players;
    const playerCount = Math.max(1, Math.min(4, effectivePlayers.length));
    const startDef = resolveLevelForPlayerCount(levelIds[startIndex], playerCount);
    const inst = instantiateLevel(startDef, playerCount);
    const robots = buildRobotsForLevel(effectivePlayers, startDef.id);

    const state: CubeProtocolState = {
      ...createBaseRoundState("round_intro", context.now, {
        durationMs: phaseTimings.roundIntroMs,
        message: copy.intro
      }),
      tick: 0,
      startLevel: settings.startLevel,
      levelIds,
      levelIndex: startIndex,
      totalLevels: levelIds.length,
      levelId: startDef.id,
      levelName: copy.levelNames[startDef.id] ?? startDef.id,
      gridCols: startDef.cols,
      gridRows: startDef.rows,
      graphicsTheme: "marshmallow",
      friendlyPush: settings.friendlyPush,
      hintMode: false,
      stage: "playing",
      playerCount,
      tiles: inst.tiles,
      bridges: inst.bridges,
      movers: inst.movers,
      buttons: inst.buttons,
      spikes: inst.spikes,
      lasers: inst.lasers,
      phaseTiles: inst.phaseTiles,
      teleporters: inst.teleporters,
      lifts: inst.lifts,
      crumbleTiles: inst.crumbleTiles,
      conveyors: inst.conveyors,
      iceTiles: inst.iceTiles,
      pushBlocks: inst.pushBlocks,
      syncBlocks: inst.syncBlocks,
      mirrors: inst.mirrors,
      laserSensors: inst.laserSensors,
      mirrorZones: inst.mirrorZones,
      oneWayGates: inst.oneWayGates,
      mines: inst.mines,
      goals: inst.goals,
      cables: inst.cables,
      channelToggles: {},
      robots,
      goalHoldMs: 0,
      goalRequiredMs: GOAL_REQUIRED_MS,
      respawnEndsAt: null,
      levelClearEndsAt: null,
      totalDeaths: 0,
      levelDeaths: 0,
      startedAt: context.now,
      elapsedMs: 0,
      chamberElapsedMs: 0,
      resetVotes: [],
      aiQuip: { id: 1, text: pickQuip(copy.aiStart, context.roundNumber + startIndex), tone: "neutral" },
      lastEvent: null,
      completedLevels: 0
    };

    const robotList = Object.values(state.robots);
    snapDynamicLasers(state);
    for (const l of state.lasers) {
      updateLaserRay(state, l, robotList);
    }
    return state;
  },

  startRound(state, context) {
    const settings = readSettings(context);
    const levelIds = selectAllLevelIds();
    const startIndex = Math.max(0, Math.min(levelIds.length - 1, settings.startLevel - 1));
    const copy = cubeProtocolCopy[context.language];

    const next: CubeProtocolState = {
      ...transitionRoundState(state, "playing", context.now, {
        startedAt: context.now,
        message: copy.intro
      }),
      tick: 0,
      startLevel: settings.startLevel,
      levelIds,
      totalLevels: levelIds.length,
      graphicsTheme: "marshmallow",
      friendlyPush: settings.friendlyPush,
      hintMode: false,
      totalDeaths: 0,
      levelDeaths: 0,
      completedLevels: 0,
      startedAt: context.now,
      elapsedMs: 0,
      robots: {},
      aiQuip: { id: state.aiQuip.id + 1, text: pickQuip(copy.aiStart, context.roundNumber + startIndex), tone: "neutral" },
      lastEvent: null
    };
    applyLevelToState(next, startIndex, context.players, context.language, false);
    return next;
  },

  handleHostAction(_state, action, context) {
    if (!action || typeof action !== "object") return null;
    const rec = action as Record<string, unknown>;
    if (rec.type !== "configure-lobby") return null;

    const updates: Record<string, unknown> = {};
    if (rec.startLevel !== undefined) {
      updates[cubeProtocolRoomSettingKeys.startLevel] = clampStartLevel(rec.startLevel);
    }
    if (rec.friendlyPush === "on" || rec.friendlyPush === "off") {
      updates[cubeProtocolRoomSettingKeys.friendlyPush] = rec.friendlyPush;
    } else if (typeof rec.friendlyPush === "boolean") {
      updates[cubeProtocolRoomSettingKeys.friendlyPush] = rec.friendlyPush ? "on" : "off";
    }
    if (Object.keys(updates).length === 0) return null;
    return {
      roomSettings: {
        ...context.roomSettings,
        ...updates
      }
    };
  },

  onPause(state) {
    const robots: Record<string, CubeRobotState> = {};
    for (const [id, r] of Object.entries(state.robots)) {
      robots[id] = { ...r, inputX: 0, inputY: 0, vx: 0, vz: 0 };
    }
    return { ...state, robots };
  },

  handleInput(state, input, context) {
    if (state.phase !== "playing") return state;
    const robot = state.robots[input.playerId];
    if (!robot) return state;

    if (input.type === "move") {
      const norm = normalizeMove(input.moveX, input.moveY);
      return {
        ...state,
        robots: {
          ...state.robots,
          [input.playerId]: { ...robot, inputX: norm.x, inputY: norm.y }
        },
        updatedAt: context.now
      };
    }

    if (input.type === "ping") {
      const next: CubeProtocolState = {
        ...state,
        robots: {
          ...state.robots,
          [input.playerId]: { ...robot, pingUntil: context.now + PING_DURATION_MS }
        },
        updatedAt: context.now
      };
      emitEvent(next, "ping", { x: robot.x, z: robot.z, colorHex: robot.colorHex });
      return next;
    }

    if (input.type === "reset_vote" && state.stage === "playing") {
      const hasVoted = state.resetVotes.includes(input.playerId);
      const nextVotes = hasVoted
        ? state.resetVotes.filter((id) => id !== input.playerId)
        : [...state.resetVotes, input.playerId];
      const needed = Math.max(1, Math.ceil(state.playerCount / 2));
      if (nextVotes.length >= needed) {
        const copy = cubeProtocolCopy[context.language];
        const next: CubeProtocolState = {
          ...state,
          robots: { ...state.robots },
          aiQuip: { id: state.aiQuip.id + 1, text: copy.aiReset, tone: "neutral" },
          updatedAt: context.now
        };
        applyLevelToState(next, state.levelIndex, context.players, context.language, true);
        emitEvent(next, "reset");
        return next;
      }
      return {
        ...state,
        resetVotes: nextVotes,
        updatedAt: context.now
      };
    }

    return state;
  },

  tick(state, deltaMs, context) {
    if (state.phase !== "playing" || !Number.isFinite(deltaMs) || deltaMs <= 0) {
      return state;
    }

    if (state.stage === "respawning") {
      if (state.respawnEndsAt === null || context.now < state.respawnEndsAt) {
        return state;
      }
    } else if (state.stage === "level_clear") {
      if (state.levelClearEndsAt === null || context.now < state.levelClearEndsAt) {
        return state;
      }
    } else if (state.stage !== "playing") {
      return state;
    }

    const effectivePlayers = context.players;
    const effectiveDeltaMs = deltaMs;
    const copy = cubeProtocolCopy[context.language];
    const next: CubeProtocolState = {
      ...state,
      tick: state.tick + 1,
      elapsedMs: state.elapsedMs + effectiveDeltaMs,
      tiles: state.tiles,
      bridges: state.bridges.map((b) => ({ ...b })),
      movers: state.movers.map((m) => ({ ...m })),
      buttons: state.buttons.map((b) => ({ ...b })),
      spikes: state.spikes.map((s) => ({ ...s })),
      lasers: state.lasers.map((l) => ({ ...l })),
      phaseTiles: state.phaseTiles,
      teleporters: state.teleporters,
      lifts: state.lifts.map((lf) => ({ ...lf })),
      crumbleTiles: state.crumbleTiles.map((ct) => ({ ...ct })),
      conveyors: state.conveyors.map((cv) => ({ ...cv })),
      iceTiles: state.iceTiles,
      pushBlocks: state.pushBlocks.map((pb) => ({ ...pb })),
      syncBlocks: state.syncBlocks.map((sb) => ({ ...sb })),
      mirrors: state.mirrors.map((m) => ({ ...m })),
      laserSensors: state.laserSensors.map((ls) => ({ ...ls })),
      mirrorZones: state.mirrorZones.map((mz) => ({ ...mz })),
      oneWayGates: state.oneWayGates.map((ow) => ({ ...ow })),
      mines: state.mines.map((mn) => ({ ...mn })),
      goals: state.goals.map((g) => ({ ...g })),
      cables: state.cables.map((c) => ({ id: c.id, color: c.color, active: c.active, points: c.points })),
      channelToggles: { ...state.channelToggles },
      robots: Object.fromEntries(Object.entries(state.robots).map(([id, r]) => [id, { ...r }])),
      updatedAt: context.now
    };

    if (next.stage === "respawning") {
      applyLevelToState(next, state.levelIndex, effectivePlayers, context.language, true);
      return next;
    }

    if (next.stage === "level_clear") {
      const nextIndex = next.levelIndex + 1;
      if (nextIndex >= next.totalLevels) {
        next.stage = "campaign_complete";
        next.aiQuip = { id: next.aiQuip.id + 1, text: copy.aiComplete, tone: "clear" };
        return transitionRoundState(next, "locked", context.now, {
          durationMs: phaseTimings.lockedMs,
          message: copy.campaignComplete
        });
      }
      applyLevelToState(next, nextIndex, effectivePlayers, context.language, false);
      next.aiQuip = {
        id: next.aiQuip.id + 1,
        text: pickQuip(copy.aiStart, nextIndex + context.roundNumber),
        tone: "neutral"
      };
      return next;
    }

    const outcome = stepChamberPhysics(next, effectiveDeltaMs, context.now);

    if (outcome.buttonPressedEvent) {
      emitEvent(next, "button", outcome.buttonPressedEvent);
    }
    if (outcome.teleportEvent) {
      emitEvent(next, "teleport", outcome.teleportEvent);
    }
    if (outcome.crumbleEvent) {
      emitEvent(next, "crumble", outcome.crumbleEvent);
    }
    if (outcome.bridgeLockEvent) {
      emitEvent(next, "bridge_lock", outcome.bridgeLockEvent);
    }
    if (outcome.mineArmEvent) {
      emitEvent(next, "mine_arm", outcome.mineArmEvent);
    }
    if (outcome.explosionEvent) {
      emitEvent(next, "explosion", outcome.explosionEvent);
    }
    if (outcome.goalJustLocked) {
      emitEvent(next, "goal_lock");
    }

    if (outcome.death) {
      const { kind, robot, x, z } = outcome.death;
      robot.deaths += 1;
      next.totalDeaths += 1;
      next.levelDeaths += 1;
      next.stage = "respawning";
      next.respawnEndsAt = context.now + RESPAWN_DURATION_MS;
      next.goalHoldMs = 0;
      const pool =
        kind === "laser"
          ? copy.aiDeathLaser
          : kind === "spike"
            ? copy.aiDeathSpike
            : kind === "mine"
              ? copy.aiDeathMine
              : copy.aiDeathFall;
      next.aiQuip = { id: next.aiQuip.id + 1, text: pickQuip(pool, next.totalDeaths), tone: "death" };
      emitEvent(next, "death", { x, z, colorHex: robot.colorHex });
      return next;
    }

    if (next.goalHoldMs >= next.goalRequiredMs) {
      next.completedLevels = Math.max(next.completedLevels, next.levelIndex + 1);
      next.stage = "level_clear";
      next.levelClearEndsAt = context.now + LEVEL_CLEAR_DURATION_MS;
      next.aiQuip = {
        id: next.aiQuip.id + 1,
        text: pickQuip(copy.aiClear, next.levelIndex),
        tone: "clear"
      };
      emitEvent(next, "level_clear");
      return next;
    }

    return next;
  },

  isRoundFinished(state) {
    return state.phase === "locked";
  },

  buildScore(state, context): ScoreEntry[] {
    if (context.players.length === 0) {
      return [];
    }
    const base = state.completedLevels * 100;
    const efficiency = Math.max(0, 100 - state.totalDeaths * 10);
    const total = base + (state.completedLevels > 0 ? efficiency : 0);
    const reason = cubeProtocolCopy[context.language].scoreReason;
    return context.players.map((p) => ({
      playerId: p.id,
      delta: total,
      reason
    }));
  },

  toControllerStateForPlayer(state, _context, playerId): CubeProtocolState {
    const robot = state.robots[playerId];
    const controllerState: CubeProtocolControllerState = {
      phase: state.phase,
      stage: state.stage,
      levelIndex: state.levelIndex,
      totalLevels: state.totalLevels,
      levelName: state.levelName,
      totalDeaths: state.totalDeaths,
      completedLevels: state.completedLevels,
      resetVoteCount: state.resetVotes.length,
      resetVoteNeeded: Math.max(1, Math.ceil(state.playerCount / 2)),
      hasVotedReset: state.resetVotes.includes(playerId),
      aiQuipText: state.aiQuip.text,
      ownRobot: robot
        ? {
            slot: robot.slot,
            colorId: robot.colorId,
            colorHex: robot.colorHex,
            alive: robot.alive,
            onGoal: robot.onGoal,
            deaths: robot.deaths
          }
        : null,
      message: state.message
    };
    return controllerState as unknown as CubeProtocolState;
  }
};
