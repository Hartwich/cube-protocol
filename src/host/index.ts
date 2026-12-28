import type { HostGame } from "@open-party-lab/game-core";
import { cubeProtocolManifest } from "../manifest.js";
import { mountCubeProtocolHost } from "./HostView.js";

export const hostGame: HostGame = {
  id: cubeProtocolManifest.id,
  displayName: cubeProtocolManifest.displayName,
  mountDom: mountCubeProtocolHost
};
