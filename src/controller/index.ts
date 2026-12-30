import type { ControllerLayoutKey, SupportedLanguage } from "@open-party-lab/game-core";
import { cubeProtocolManifest } from "../manifest.js";
import type { CubeProtocolControllerState } from "../protocol.js";
import { cubeProtocolCopy } from "../server/i18n.js";

interface ReadyLayoutModel {
  currentPlayerReady: boolean;
  readyCount: number;
  playerCount: number;
  label: string;
  description: string;
  language?: SupportedLanguage;
  onToggleReady: () => void;
}

interface ActionButtonModel {
  id: string;
  label: string;
  accentColor?: string;
  disabled?: boolean;
  onPress: () => void;
}

interface VirtualJoystickLayoutModel {
  kind: "virtual_joystick";
  language?: SupportedLanguage;
  title: string;
  subtitle?: string;
  helperText?: string;
  minimal?: boolean;
  cleanChrome?: boolean;
  layoutMode?: "default" | "responsive_pad";
  disabled: boolean;
  accentColor?: string;
  centerLabel?: string;
  resetKey: string;
  stats?: Array<{ label: string; value: string; highlighted?: boolean }>;
  actionButtons?: ActionButtonModel[];
  actionButtonColumns?: 1 | 2 | 3 | 4;
  ready?: ReadyLayoutModel;
  onMoveChange: (moveX: number, moveY: number) => void;
}

interface ControllerGameRenderContext {
  state: {
    preferredLanguage?: SupportedLanguage;
    room?: {
      language?: SupportedLanguage;
      selectedGameId?: string;
      availableGames?: Array<{ id: string; displayName?: string; roundCompletionMode?: string }>;
      players?: Array<{ id: string; name: string; isReady?: boolean }>;
    } | null;
    player?: {
      id: string;
      isReady?: boolean;
    } | null;
    game?: {
      phase?: string;
      message?: string;
      roundNumber?: number;
      state?: unknown;
    } | null;
  };
  onInput(input: unknown): void;
  onSetReady?: (isReady: boolean) => void;
}

function buildReadyModel(
  context: ControllerGameRenderContext,
  language: SupportedLanguage
): ReadyLayoutModel | undefined {
  const { state, onSetReady } = context;
  const gameId = state.room?.selectedGameId;
  const selectedGame = gameId
    ? state.room?.availableGames?.find((entry) => entry.id === gameId)
    : undefined;

  if (
    !selectedGame ||
    selectedGame.roundCompletionMode !== "wait_for_ready" ||
    state.game?.phase !== "finished" ||
    !state.room ||
    !state.player ||
    !onSetReady
  ) {
    return undefined;
  }

  const copy = cubeProtocolCopy[language];
  const playerId = state.player.id;
  const players = state.room.players ?? [];
  const currentPlayerReady = Boolean(
    players.find((p) => p.id === playerId)?.isReady ?? state.player.isReady
  );
  const readyCount = players.filter((p) => p.isReady).length;
  const playerCount = players.length;

  return {
    currentPlayerReady,
    readyCount,
    playerCount,
    label: copy.nextRound,
    description: copy.readyProgress(readyCount, playerCount),
    language,
    onToggleReady: () => onSetReady(!currentPlayerReady)
  };
}

function buildCubeProtocolControllerModel(
  context: ControllerGameRenderContext
): VirtualJoystickLayoutModel {
  const language = (context.state.room?.language ??
    context.state.preferredLanguage ??
    "de") as SupportedLanguage;
  const copy = cubeProtocolCopy[language];
  const playerId = context.state.player?.id ?? "";
  const phase = context.state.game?.phase ?? "idle";
  const gState = (context.state.game?.state ?? {}) as Partial<CubeProtocolControllerState>;
  const own = gState.ownRobot ?? null;
  const colorHex = own?.colorHex ?? "#38bdf8";
  const colorName = own ? copy.colorNames[own.colorId] : "";
  const isPlaying = phase === "playing";
  const canMove = isPlaying && gState.stage === "playing" && Boolean(own?.alive ?? true);

  const chamberInfo =
    typeof gState.levelIndex === "number" && typeof gState.totalLevels === "number"
      ? `${copy.chamberLabel} ${gState.levelIndex + 1}/${gState.totalLevels}`
      : "";
  const subtitleParts = [chamberInfo, gState.levelName ?? ""].filter(Boolean);
  const subtitle = isPlaying ? subtitleParts.join(" · ") || copy.intro : copy.waitingReady;

  const resetVotes = gState.resetVoteCount ?? 0;
  const resetNeeded = gState.resetVoteNeeded ?? 1;
  const resetLabel = gState.hasVotedReset
    ? `${copy.resetVotedBtn} (${resetVotes}/${resetNeeded})`
    : resetVotes > 0
      ? `${copy.resetBtn} (${resetVotes}/${resetNeeded})`
      : copy.resetBtn;

  const helperText =
    gState.stage === "respawning"
      ? copy.waitRespawn
      : gState.stage === "level_clear"
        ? copy.nextChamber
        : own?.onGoal
          ? copy.goalLocked
          : gState.aiQuipText || copy.moveHint;

  return {
    kind: "virtual_joystick",
    language,
    title: colorName ? `Cube Protocol · ${colorName}` : "Cube Protocol",
    subtitle,
    helperText,
    cleanChrome: true,
    layoutMode: "responsive_pad",
    disabled: !canMove,
    accentColor: colorHex,
    centerLabel: own?.onGoal ? "✓" : "MOVE",
    resetKey: `${context.state.game?.roundNumber ?? 0}:${phase}:${gState.levelIndex ?? 0}`,
    stats: [
      {
        label: copy.chamberLabel,
        value: `${(gState.levelIndex ?? 0) + 1}/${gState.totalLevels ?? 50}`,
        highlighted: Boolean(own?.onGoal)
      },
      {
        label: copy.deathsLabel,
        value: String(gState.totalDeaths ?? 0)
      }
    ],
    // Swapped order: Reset tucked safely in top/secondary corner, Ping in convenient primary spot
    actionButtons: [
      {
        id: "reset_vote",
        label: resetLabel,
        accentColor: gState.hasVotedReset ? "#22c55e" : "#f59e0b",
        disabled: !isPlaying || gState.stage !== "playing",
        onPress: () => {
          if (!playerId) return;
          context.onInput({ type: "reset_vote", playerId, sentAt: Date.now() });
        }
      },
      {
        id: "ping",
        label: copy.pingBtn,
        accentColor: colorHex,
        disabled: !isPlaying,
        onPress: () => {
          if (!playerId) return;
          context.onInput({ type: "ping", playerId, sentAt: Date.now() });
        }
      }
    ],
    actionButtonColumns: 2,
    ready: buildReadyModel(context, language),
    onMoveChange: (moveX, moveY) => {
      if (!playerId) return;
      const mag = Math.hypot(moveX, moveY);
      const scale = mag > 1 ? 1 / mag : 1;
      context.onInput({
        type: "move",
        playerId,
        moveX: moveX * scale,
        moveY: moveY * scale,
        sentAt: Date.now()
      });
    }
  };
}

export const controllerGame = {
  id: cubeProtocolManifest.id,
  layoutKey: "virtual_joystick" as ControllerLayoutKey,
  buildLayout(context: ControllerGameRenderContext) {
    return buildCubeProtocolControllerModel(context);
  }
} as const;
