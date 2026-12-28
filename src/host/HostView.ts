import type { HostGameStateSource, SupportedLanguage } from "@open-party-lab/game-core";
import { cubeProtocolManifest } from "../manifest.js";
import type { CubeGraphicsTheme, CubeProtocolState } from "../protocol.js";
import { cubeProtocolCopy } from "../server/i18n.js";
import { CubeProtocolRenderer } from "./CubeProtocolRenderer.js";
import { renderIntroOverlay, renderResultOverlay } from "./Overlays.js";

interface HostAppStateLike {
  preferredLanguage?: SupportedLanguage;
  room?: { language?: SupportedLanguage } | null;
  game?: {
    phase?: string;
    state?: unknown;
  } | null;
}

const INTRO_PHASES = new Set(["round_intro", "countdown"]);
const RESULT_PHASES = new Set(["result", "scoreboard", "finished"]);

function formatTime(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, "0")}`;
}

export function mountCubeProtocolHost(
  rootElement: unknown,
  stateSource: HostGameStateSource
): () => void {
  const root = rootElement as HTMLElement;
  root.replaceChildren();

  const wrapper = document.createElement("div");
  Object.assign(wrapper.style, {
    position: "relative",
    width: "100%",
    height: "100%",
    overflow: "hidden",
    background: "#071022",
    fontFamily: '"Space Grotesk", "Nunito Sans", system-ui, sans-serif'
  } satisfies Partial<CSSStyleDeclaration>);
  root.appendChild(wrapper);

  const renderer = new CubeProtocolRenderer();
  renderer.mount(wrapper);

  // Crisp semi-opaque HUD pills (no expensive backdropFilter blur over live 3D canvas)
  const hudBar = document.createElement("div");
  Object.assign(hudBar.style, {
    position: "absolute",
    top: "14px",
    left: "18px",
    right: "18px",
    zIndex: "15",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    pointerEvents: "none",
    gap: "12px"
  } satisfies Partial<CSSStyleDeclaration>);

  const chamberPill = document.createElement("div");
  Object.assign(chamberPill.style, {
    padding: "9px 18px",
    borderRadius: "999px",
    background: "rgba(8, 15, 30, 0.88)",
    border: "1px solid rgba(56, 189, 248, 0.45)",
    color: "#f1f5f9",
    fontWeight: "800",
    fontSize: "0.95rem",
    boxShadow: "0 6px 20px rgba(0, 0, 0, 0.35)"
  } satisfies Partial<CSSStyleDeclaration>);

  const rightHudCluster = document.createElement("div");
  Object.assign(rightHudCluster.style, {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    pointerEvents: "auto"
  } satisfies Partial<CSSStyleDeclaration>);

  const statsPill = document.createElement("div");
  Object.assign(statsPill.style, {
    display: "flex",
    gap: "14px",
    padding: "9px 18px",
    borderRadius: "999px",
    background: "rgba(255, 250, 244, 0.92)",
    border: "1px solid rgba(234, 179, 119, 0.65)",
    color: "#4a2216",
    fontWeight: "800",
    fontSize: "0.92rem",
    boxShadow: "0 6px 20px rgba(154, 52, 18, 0.16)",
    pointerEvents: "none"
  } satisfies Partial<CSSStyleDeclaration>);
  rightHudCluster.append(statsPill);
  hudBar.append(chamberPill, rightHudCluster);
  wrapper.appendChild(hudBar);

  // Bottom dock: player color badges + witty Lab AI quip
  const bottomDock = document.createElement("div");
  Object.assign(bottomDock.style, {
    position: "absolute",
    left: "18px",
    right: "18px",
    bottom: "16px",
    zIndex: "15",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "10px",
    pointerEvents: "none"
  } satisfies Partial<CSSStyleDeclaration>);

  const mirrorAlertPill = document.createElement("div");
  Object.assign(mirrorAlertPill.style, {
    display: "none",
    padding: "6px 16px",
    borderRadius: "999px",
    background: "rgba(112, 26, 117, 0.92)",
    border: "1px solid rgba(232, 121, 249, 0.85)",
    color: "#fdf4ff",
    fontSize: "0.84rem",
    fontWeight: "850",
    letterSpacing: "0.03em",
    boxShadow: "0 0 22px rgba(217, 70, 239, 0.45)"
  } satisfies Partial<CSSStyleDeclaration>);

  const quipBar = document.createElement("div");
  Object.assign(quipBar.style, {
    padding: "8px 20px",
    borderRadius: "999px",
    background: "rgba(8, 15, 30, 0.90)",
    border: "1px solid rgba(148, 163, 184, 0.34)",
    color: "#f8fafc",
    fontSize: "0.92rem",
    fontWeight: "650",
    maxWidth: "min(760px, 90vw)",
    textAlign: "center",
    boxShadow: "0 6px 20px rgba(0, 0, 0, 0.38)"
  } satisfies Partial<CSSStyleDeclaration>);

  const rosterRow = document.createElement("div");
  Object.assign(rosterRow.style, {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: "8px"
  } satisfies Partial<CSSStyleDeclaration>);
  bottomDock.append(mirrorAlertPill, quipBar, rosterRow);
  wrapper.appendChild(bottomDock);

  // Status banner (respawning / level clear)
  const banner = document.createElement("div");
  Object.assign(banner.style, {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    zIndex: "18",
    padding: "14px 28px",
    borderRadius: "18px",
    background: "rgba(8, 15, 30, 0.92)",
    color: "#f8fafc",
    fontWeight: "900",
    fontSize: "clamp(1.2rem, 2.5vw, 1.8rem)",
    letterSpacing: "0.02em",
    display: "none",
    pointerEvents: "none",
    boxShadow: "0 14px 40px rgba(0, 0, 0, 0.55)"
  } satisfies Partial<CSSStyleDeclaration>);
  wrapper.appendChild(banner);

  // Fullscreen intro & result overlay layers
  const overlayLayer = document.createElement("div");
  Object.assign(overlayLayer.style, {
    position: "absolute",
    inset: "0",
    zIndex: "30",
    display: "none",
    alignItems: "center",
    justifyContent: "center",
    background: "rgba(5, 9, 18, 0.45)"
  } satisfies Partial<CSSStyleDeclaration>);
  wrapper.appendChild(overlayLayer);

  // Memoize HUD strings so unchanged 40Hz snapshots cause zero DOM mutations
  let lastOverlaySignature = "";
  let lastChamberText = "";
  let lastStatsText = "";
  let lastQuipKey = "";
  let lastMirrorText = "";
  let lastRosterKey = "";
  let lastBannerKey = "";
  let lastMode = "";
  let lastThemeKey = "";

  function applyHudTheme(): void {
    wrapper.style.background = "#fde8f2";
    overlayLayer.style.background = "rgba(253, 232, 242, 0.52)";

    const pillBg = "rgba(255, 250, 244, 0.92)";
    const pillInk = "#4a2216";
    const pillShadow = "0 6px 20px rgba(154, 52, 18, 0.16)";
    chamberPill.style.background = pillBg;
    chamberPill.style.borderColor = "rgba(244, 114, 182, 0.58)";
    chamberPill.style.color = pillInk;
    chamberPill.style.boxShadow = pillShadow;

    statsPill.style.background = pillBg;
    statsPill.style.borderColor = "rgba(234, 179, 119, 0.65)";
    statsPill.style.color = pillInk;
    statsPill.style.boxShadow = pillShadow;

    quipBar.style.background = pillBg;
    quipBar.style.color = pillInk;
    quipBar.style.boxShadow = pillShadow;

    banner.style.background = "rgba(255, 250, 244, 0.96)";
    banner.style.color = pillInk;
    banner.style.boxShadow = "0 14px 40px rgba(154, 52, 18, 0.24)";
  }

  function render(appState: HostAppStateLike): void {
    const phase = appState.game?.phase ?? "round_intro";
    const language = (appState.room?.language ?? appState.preferredLanguage ?? "de") as SupportedLanguage;
    const copy = cubeProtocolCopy[language];
    const gameState = (appState.game?.state ?? null) as CubeProtocolState | null;
    const activeTheme: CubeGraphicsTheme = "marshmallow";

    const themeKey = `${activeTheme}:${language}`;
    if (themeKey !== lastThemeKey) {
      lastThemeKey = themeKey;
      applyHudTheme();
      lastRosterKey = "";
    }

    renderer.setState(gameState);

    if (INTRO_PHASES.has(phase)) {
      if (lastMode !== "intro") {
        lastMode = "intro";
        hudBar.style.display = "none";
        bottomDock.style.display = "none";
        banner.style.display = "none";
        overlayLayer.style.display = "flex";
      }
      const sig = `intro:${language}:${gameState?.levelId ?? ""}:${activeTheme}`;
      if (sig !== lastOverlaySignature) {
        lastOverlaySignature = sig;
        renderIntroOverlay(overlayLayer, gameState, language);
      }
      return;
    }

    if (RESULT_PHASES.has(phase) && gameState) {
      if (lastMode !== "result") {
        lastMode = "result";
        hudBar.style.display = "none";
        bottomDock.style.display = "none";
        banner.style.display = "none";
        overlayLayer.style.display = "flex";
      }
      const sig = `result:${language}:${gameState.completedLevels}:${gameState.totalDeaths}:${activeTheme}`;
      if (sig !== lastOverlaySignature) {
        lastOverlaySignature = sig;
        renderResultOverlay(overlayLayer, gameState, language);
      }
      return;
    }

    if (lastMode !== "play") {
      lastMode = "play";
      lastOverlaySignature = "";
      overlayLayer.style.display = "none";
      hudBar.style.display = "flex";
      bottomDock.style.display = "flex";
    }

    if (!gameState) return;

    const chamberText = `${copy.chamberLabel} ${gameState.levelIndex + 1}/${gameState.totalLevels} · ${gameState.levelName}`;
    if (chamberText !== lastChamberText) {
      lastChamberText = chamberText;
      chamberPill.textContent = chamberText;
    }

    const resetSuffix = gameState.resetVotes.length > 0
      ? `  ·  ${copy.resetVoteStatus(gameState.resetVotes.length, Math.max(1, Math.ceil(gameState.playerCount / 2)))}`
      : "";
    const statsText = `☠ ${gameState.totalDeaths}  ·  ${formatTime(gameState.elapsedMs)}${resetSuffix}`;
    if (statsText !== lastStatsText) {
      lastStatsText = statsText;
      statsPill.textContent = statsText;
    }

    const quipKey = `${gameState.aiQuip.id}:${gameState.aiQuip.tone}:${gameState.aiQuip.text}:${activeTheme}`;
    if (quipKey !== lastQuipKey) {
      lastQuipKey = quipKey;
      quipBar.textContent = gameState.aiQuip.text;
      quipBar.style.borderColor =
        gameState.aiQuip.tone === "death"
          ? "rgba(239, 68, 68, 0.58)"
          : gameState.aiQuip.tone === "clear"
            ? "rgba(34, 197, 94, 0.58)"
            : activeTheme === "marshmallow"
              ? "rgba(244, 114, 182, 0.52)"
              : "rgba(148, 163, 184, 0.34)";
    }

    const sortedRobots = Object.values(gameState.robots).sort((a, b) => a.slot - b.slot);
    const mirroredNames = sortedRobots
      .filter((r) => r.alive && r.controlsMirrored)
      .map((r) => r.name);
    const mirrorText = mirroredNames.length > 0
      ? `${copy.controlsMirroredBanner} (${mirroredNames.join(", ")})`
      : "";
    if (mirrorText !== lastMirrorText) {
      lastMirrorText = mirrorText;
      mirrorAlertPill.textContent = mirrorText;
      mirrorAlertPill.style.display = mirrorText ? "block" : "none";
    }

    const rosterKey = sortedRobots
      .map((r) => `${r.playerId}:${r.name}:${r.alive ? 1 : 0}:${r.onGoal ? 1 : 0}:${r.controlsMirrored ? 1 : 0}:${r.colorHex}:${activeTheme}`)
      .join("|");
    if (rosterKey !== lastRosterKey) {
      lastRosterKey = rosterKey;
      rosterRow.replaceChildren();
      const isMarshmallow = activeTheme === "marshmallow";
      for (const r of sortedRobots) {
        const chip = document.createElement("div");
        const baseChipBg = isMarshmallow ? "rgba(255, 250, 244, 0.92)" : "rgba(8, 15, 30, 0.88)";
        Object.assign(chip.style, {
          display: "flex",
          alignItems: "center",
          gap: "7px",
          padding: "5px 12px",
          borderRadius: "999px",
          background: r.onGoal ? `color-mix(in srgb, ${r.colorHex} 28%, ${baseChipBg})` : baseChipBg,
          border: `1px solid ${r.onGoal ? r.colorHex : (isMarshmallow ? "rgba(234, 179, 119, 0.65)" : "rgba(148,163,184,0.3)")}`,
          color: isMarshmallow ? "#4a2216" : "#f1f5f9",
          fontSize: "0.82rem",
          fontWeight: "750",
          opacity: r.alive ? "1" : "0.45"
        } satisfies Partial<CSSStyleDeclaration>);
        const dot = document.createElement("span");
        Object.assign(dot.style, {
          width: "10px",
          height: "10px",
          borderRadius: isMarshmallow ? "999px" : "3px",
          background: r.colorHex
        } satisfies Partial<CSSStyleDeclaration>);
        const label = document.createElement("span");
        label.textContent = r.onGoal
          ? `${r.name} ✓`
          : r.controlsMirrored
            ? `${r.name} ⇄`
            : r.name;
        chip.append(dot, label);
        rosterRow.appendChild(chip);
      }
    }

    const bannerKey = gameState.stage === "respawning"
      ? `respawn:${copy.waitRespawn}`
      : gameState.stage === "level_clear"
        ? `clear:${copy.nextChamber}`
        : "";
    if (bannerKey !== lastBannerKey) {
      lastBannerKey = bannerKey;
      if (gameState.stage === "respawning") {
        banner.style.display = "block";
        banner.style.border = "2px solid #ef4444";
        banner.textContent = copy.waitRespawn;
      } else if (gameState.stage === "level_clear") {
        banner.style.display = "block";
        banner.style.border = "2px solid #22c55e";
        banner.textContent = copy.nextChamber;
      } else {
        banner.style.display = "none";
      }
    }
  }

  const initial = stateSource.getState() as HostAppStateLike | null;
  if (initial) render(initial);
  const unsubscribe = stateSource.subscribe((next) => render(next as HostAppStateLike));

  return () => {
    unsubscribe();
    renderer.dispose();
    wrapper.remove();
  };
}
