import type { SupportedLanguage } from "@open-party-lab/game-core";
import type { CubeProtocolState } from "../protocol.js";
import { cubeProtocolCopy } from "../server/i18n.js";

function formatTime(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function computeGrade(cleared: number, total: number, deaths: number): { grade: string; color: string } {
  if (cleared < total) return { grade: "C", color: "#f59e0b" };
  if (deaths <= 1) return { grade: "S", color: "#38bdf8" };
  if (deaths <= 5) return { grade: "A", color: "#22c55e" };
  if (deaths <= 12) return { grade: "B", color: "#facc15" };
  return { grade: "C", color: "#f97316" };
}

export function renderIntroOverlay(
  container: HTMLElement,
  state: CubeProtocolState | null,
  language: SupportedLanguage
): void {
  const copy = cubeProtocolCopy[language];
  const isMarshmallow = state?.graphicsTheme !== undefined ? state.graphicsTheme === "marshmallow" : true;
  container.replaceChildren();

  const card = document.createElement("div");
  Object.assign(card.style, {
    padding: "26px 42px",
    borderRadius: isMarshmallow ? "30px" : "24px",
    background: isMarshmallow
      ? "rgba(255, 250, 244, 0.94)"
      : "color-mix(in srgb, var(--surface, #0f172a) 92%, transparent)",
    border: isMarshmallow ? "2px solid #f472b6" : "2px solid #38bdf8",
    color: isMarshmallow ? "#4a2216" : "var(--ink, #f8fafc)",
    textAlign: "center",
    boxShadow: isMarshmallow
      ? "0 24px 64px rgba(154, 52, 18, 0.2)"
      : "0 24px 64px rgba(0, 0, 0, 0.55)",
    backdropFilter: "blur(12px)",
    maxWidth: "560px"
  } satisfies Partial<CSSStyleDeclaration>);

  const eyebrow = document.createElement("div");
  eyebrow.textContent = isMarshmallow ? "🍡 CUBE PROTOCOL · MARSHMALLOW" : "CUBE PROTOCOL";
  Object.assign(eyebrow.style, {
    fontSize: "0.82rem",
    fontWeight: "900",
    letterSpacing: "0.22em",
    color: isMarshmallow ? "#ec4899" : "#38bdf8",
    marginBottom: "6px"
  } satisfies Partial<CSSStyleDeclaration>);

  const title = document.createElement("div");
  title.textContent = state?.levelName ?? copy.levelNames["first-steps"];
  Object.assign(title.style, {
    fontSize: "clamp(1.8rem, 4vw, 2.8rem)",
    fontWeight: "900",
    letterSpacing: "-0.02em",
    lineHeight: "1.1"
  } satisfies Partial<CSSStyleDeclaration>);

  const sub = document.createElement("div");
  sub.textContent = copy.intro;
  Object.assign(sub.style, {
    marginTop: "10px",
    fontSize: "1rem",
    opacity: "0.84"
  } satisfies Partial<CSSStyleDeclaration>);

  card.append(eyebrow, title, sub);
  container.appendChild(card);
}

export function renderResultOverlay(
  container: HTMLElement,
  state: CubeProtocolState,
  language: SupportedLanguage
): void {
  const copy = cubeProtocolCopy[language];
  const isMarshmallow = state.graphicsTheme === "marshmallow" || true;
  const { grade, color } = computeGrade(state.completedLevels, state.totalLevels, state.totalDeaths);
  container.replaceChildren();

  const card = document.createElement("div");
  Object.assign(card.style, {
    width: "min(680px, 92vw)",
    padding: "28px 34px",
    borderRadius: isMarshmallow ? "30px" : "24px",
    background: isMarshmallow
      ? "rgba(255, 250, 244, 0.96)"
      : "color-mix(in srgb, var(--surface, #0f172a) 95%, transparent)",
    border: `2px solid ${color}`,
    color: isMarshmallow ? "#4a2216" : "var(--ink, #f8fafc)",
    boxShadow: isMarshmallow
      ? "0 28px 72px rgba(154, 52, 18, 0.22)"
      : "0 28px 72px rgba(0, 0, 0, 0.65)",
    backdropFilter: "blur(14px)",
    fontFamily: '"Space Grotesk", "Nunito Sans", system-ui, sans-serif'
  } satisfies Partial<CSSStyleDeclaration>);

  const header = document.createElement("div");
  Object.assign(header.style, {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    marginBottom: "18px"
  } satisfies Partial<CSSStyleDeclaration>);

  const left = document.createElement("div");
  const title = document.createElement("div");
  title.textContent = copy.campaignComplete;
  Object.assign(title.style, {
    fontSize: "clamp(1.35rem, 2.8vw, 2rem)",
    fontWeight: "900",
    lineHeight: "1.15"
  } satisfies Partial<CSSStyleDeclaration>);
  const quip = document.createElement("div");
  quip.textContent = state.aiQuip.text;
  Object.assign(quip.style, {
    marginTop: "6px",
    fontSize: "0.95rem",
    opacity: "0.78"
  } satisfies Partial<CSSStyleDeclaration>);
  left.append(title, quip);

  const badge = document.createElement("div");
  badge.textContent = grade;
  Object.assign(badge.style, {
    width: "78px",
    height: "78px",
    borderRadius: "20px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "2.8rem",
    fontWeight: "950",
    background: `color-mix(in srgb, ${color} 18%, transparent)`,
    border: `2px solid ${color}`,
    color,
    flexShrink: "0"
  } satisfies Partial<CSSStyleDeclaration>);
  header.append(left, badge);

  const statsRow = document.createElement("div");
  Object.assign(statsRow.style, {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "12px",
    marginBottom: "18px"
  } satisfies Partial<CSSStyleDeclaration>);

  const statItems = [
    { label: copy.chambersCleared, value: `${state.completedLevels}/${state.totalLevels}` },
    { label: copy.deathsLabel, value: String(state.totalDeaths) },
    { label: copy.timeLabel, value: formatTime(state.elapsedMs) }
  ];
  for (const item of statItems) {
    const box = document.createElement("div");
    Object.assign(box.style, {
      padding: "12px 14px",
      borderRadius: "14px",
      background: "rgba(148, 163, 184, 0.12)",
      textAlign: "center"
    } satisfies Partial<CSSStyleDeclaration>);
    const val = document.createElement("div");
    val.textContent = item.value;
    Object.assign(val.style, { fontSize: "1.5rem", fontWeight: "900" } satisfies Partial<CSSStyleDeclaration>);
    const lbl = document.createElement("div");
    lbl.textContent = item.label;
    Object.assign(lbl.style, { fontSize: "0.78rem", opacity: "0.72", fontWeight: "700", textTransform: "uppercase" } satisfies Partial<CSSStyleDeclaration>);
    box.append(val, lbl);
    statsRow.appendChild(box);
  }

  const playersGrid = document.createElement("div");
  Object.assign(playersGrid.style, {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
    gap: "10px"
  } satisfies Partial<CSSStyleDeclaration>);
  for (const r of Object.values(state.robots).sort((a, b) => a.slot - b.slot)) {
    const pCard = document.createElement("div");
    Object.assign(pCard.style, {
      padding: "10px 12px",
      borderRadius: "12px",
      border: `1px solid color-mix(in srgb, ${r.colorHex} 55%, transparent)`,
      background: `color-mix(in srgb, ${r.colorHex} 10%, transparent)`,
      display: "flex",
      alignItems: "center",
      gap: "10px"
    } satisfies Partial<CSSStyleDeclaration>);
    const dot = document.createElement("span");
    Object.assign(dot.style, {
      width: "14px",
      height: "14px",
      borderRadius: "4px",
      background: r.colorHex,
      flexShrink: "0"
    } satisfies Partial<CSSStyleDeclaration>);
    const meta = document.createElement("div");
    const name = document.createElement("div");
    name.textContent = r.name;
    Object.assign(name.style, { fontWeight: "800", fontSize: "0.95rem" } satisfies Partial<CSSStyleDeclaration>);
    const info = document.createElement("div");
    info.textContent = `☠ ${r.deaths}`;
    Object.assign(info.style, { fontSize: "0.8rem", opacity: "0.78" } satisfies Partial<CSSStyleDeclaration>);
    meta.append(name, info);
    pCard.append(dot, meta);
    playersGrid.appendChild(pCard);
  }

  card.append(header, statsRow, playersGrid);
  container.appendChild(card);
}
