import type { GameManifest } from "@open-party-lab/game-core";
import { cubeProtocolText } from "./catalogText.js";

/** Room-setting keys written by the lobby setup screen. */
export const cubeProtocolRoomSettingKeys = {
  startLevel: "cubeProtocol.startLevel",
  friendlyPush: "cubeProtocol.friendlyPush"
} as const;

export const cubeProtocolManifest = {
  id: "cube-protocol",
  translations: cubeProtocolText,
  displayName: "Cube Protocol",
  description: "3D-Koop-Puzzle für 2–4 Spieler: Steuert Würfel-Roboter über schwebende Testkammern, blockt Laser für eure Partner und erreicht gemeinsam die Zielplatten.",
  minPlayers: 2,
  maxPlayers: 4,
  hostView: "CubeProtocolHostScene",
  controllerView: "cube-protocol",
  controllerLayout: "virtual_joystick",
  supportsTeams: false,
  estimatedRoundDurationMs: 360_000,
  roundCompletionMode: "wait_for_ready",
  lobbySetup: {
    title: "Kammer-Protokoll",
    description: "Wählt die Startkammer (läuft fortlaufend weiter) und Würfel-Schubsen.",
    fields: [
      {
        kind: "number",
        id: "startLevel",
        settingKey: cubeProtocolRoomSettingKeys.startLevel,
        actionKey: "startLevel",
        label: "Startkammer",
        description: "Bei welcher Kammer gestartet wird (danach geht es fortlaufend bis Kammer 50).",
        min: 1,
        max: 50,
        step: 1,
        defaultValue: 1
      },
      {
        kind: "toggle",
        id: "friendlyPush",
        settingKey: cubeProtocolRoomSettingKeys.friendlyPush,
        actionKey: "friendlyPush",
        label: "Würfel-Schubsen",
        description: "Ob ihr eure Teamkollegen mit dem eigenen Würfel wegschieben könnt.",
        onValue: "on",
        offValue: "off",
        defaultValue: "on"
      }
    ]
  },
  phaseDurations: {
    roundIntroMs: 1_800,
    countdownMs: 0,
    lockedMs: 1_400,
    resultMs: 4_000,
    scoreboardMs: 4_000
  },
  ownsScreens: ["round_intro", "result"],
  hostChrome: {
    hud: false,
    roomCode: false,
    joinOverlay: false,
    joinOverlayWhenFinished: false
  },
  controllerChrome: {
    wide: true,
    minimal: true
  },
  visual: {
    accent: "#38bdf8",
    icon: "grid",
    eyebrow: "Koop-Puzzle"
  },
  audio: {
    track: {
      profile: "puzzlePulse",
      bpm: 102,
      rootMidi: 57,
      masterGain: 0.16
    },
    trackByStage: {
      finished: {
        profile: "puzzleVictory",
        bpm: 108,
        rootMidi: 60,
        masterGain: 0.14
      }
    }
  },
  broadcast: {
    hostStateIntervalMs: 25,
    controllerStateIntervalMs: 120,
    deferInputBroadcastToTick: true
  }
} as const satisfies GameManifest;

export const manifest = cubeProtocolManifest;
