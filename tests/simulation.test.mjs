import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { ALL_LEVELS, resolveLevelForPlayerCount } from "../dist/server/levels.js";
import { serverGame } from "../dist/server/index.js";
import { cubeProtocolManifest } from "../dist/manifest.js";
import { ELEVATION_HEIGHT } from "../dist/protocol.js";

function makePlayers(count) {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Player ${i + 1}`,
    color: ["#ef4444", "#38bdf8", "#facc15", "#22c55e"][i],
    score: 0,
    isReady: true,
    connected: true
  }));
}

function makeContext(players, now = 1000, roomSettings = {}, language = "en") {
  return {
    roomCode: "TEST",
    roundNumber: 1,
    players,
    now,
    deltaMs: 33,
    language,
    theme: "dark",
    selectedGame: cubeProtocolManifest,
    previousRound: null,
    roomSettings
  };
}

function isSolidTile(level, x, z, elevation = 0) {
  return level.tiles.some(
    (t) => t.kind === "standard" && t.x === x && t.z === z && (t.elevation ?? 0) === elevation
  );
}

function loadLevelState(levelId, playerCount = 2) {
  const players = makePlayers(playerCount);
  const idx = ALL_LEVELS.findIndex((l) => l.id === levelId);
  const ctx = makeContext(players, 0, { "cubeProtocol.startLevel": idx + 1 });
  let state = serverGame.createInitialState(ctx);
  state = serverGame.startRound(state, ctx);
  return { state, ctx, level: resolveLevelForPlayerCount(levelId, playerCount) };
}

function stepTicks(state, ctx, ticks) {
  for (let i = 0; i < ticks; i++) {
    ctx = { ...ctx, now: ctx.now + 33 };
    state = serverGame.tick(state, 33, ctx);
  }
  return { state, ctx };
}

test("all 50 chambers have valid non-overlapping spawns and goals on matching-elevation tiles for 2, 3, and 4 players", () => {
  assert.equal(ALL_LEVELS.length, 50);
  for (const base of ALL_LEVELS) {
    for (const count of [2, 3, 4]) {
      const level = resolveLevelForPlayerCount(base.id, count);
      const spawns = level.spawns.filter((s) => s.slot < count);
      const goals = level.goals.filter((g) => g.slot < count);
      assert.equal(spawns.length, count, `${level.id} (${count}P): expected ${count} spawns`);
      assert.equal(goals.length, count, `${level.id} (${count}P): expected ${count} goals`);

      const spawnSet = new Set();
      for (const s of spawns) {
        assert.ok(isSolidTile(level, s.x, s.z, s.elevation ?? 0), `${level.id} (${count}P): spawn slot ${s.slot} (${s.x},${s.z}) must be on a matching-elevation standard tile`);
        const k = `${s.x},${s.z}`;
        assert.ok(!spawnSet.has(k), `${level.id} (${count}P): duplicate spawn at ${k}`);
        spawnSet.add(k);
      }

      const goalSet = new Set();
      for (const g of goals) {
        assert.ok(isSolidTile(level, g.x, g.z, g.elevation ?? 0), `${level.id} (${count}P): goal slot ${g.slot} (${g.x},${g.z}) must be on a matching-elevation standard tile`);
        const k = `${g.x},${g.z}`;
        assert.ok(!goalSet.has(k), `${level.id} (${count}P): duplicate goal at ${k}`);
        goalSet.add(k);
      }

      for (const btn of level.buttons) {
        assert.ok(isSolidTile(level, btn.x, btn.z, btn.elevation ?? 0), `${level.id} (${count}P): button ${btn.id} (${btn.x},${btn.z}) must be on matching-elevation standard tile`);
      }
      for (const sp of level.spikes) {
        assert.ok(isSolidTile(level, sp.x, sp.z, sp.elevation ?? 0), `${level.id} (${count}P): spike ${sp.id} (${sp.x},${sp.z}) must be on matching-elevation standard tile`);
      }
      for (const tp of level.teleporters ?? []) {
        assert.ok(isSolidTile(level, tp.x, tp.z, tp.elevation ?? 0), `${level.id} (${count}P): teleporter ${tp.id} (${tp.x},${tp.z}) must be on matching-elevation standard tile`);
      }
    }
  }
});

test("all 50 chambers have zero spawn deaths across 150 idle ticks (5s) for 2, 3, and 4 players", () => {
  for (const count of [2, 3, 4]) {
    for (const level of ALL_LEVELS) {
      let { state, ctx } = loadLevelState(level.id, count);
      for (let t = 0; t < 150; t++) {
        ctx = { ...ctx, now: ctx.now + 33 };
        state = serverGame.tick(state, 33, ctx);
        assert.equal(state.stage, "playing", `${level.id} (${count}P) died at spawn on tick ${t + 1}`);
      }
    }
  }
});

test("resolveLevelForPlayerCount provides bespoke 2P, 3P, and 4P chamber variants", () => {
  // Chamber 1: First Steps — Tri-Bridge Relay (3P) / Twin-Weight Gate (4P)
  const fs2 = resolveLevelForPlayerCount("first-steps", 2);
  const fs3 = resolveLevelForPlayerCount("first-steps", 3);
  const fs4 = resolveLevelForPlayerCount("first-steps", 4);
  assert.ok(fs3.bridges.length > fs2.bridges.length);
  assert.ok(fs4.buttons.some((b) => (b.requiredWeight ?? 1) === 2), "first-steps 4P should use 2-weight plates");

  // Chamber 5: Ferry Link — Harbor Hub (3P: 3 ferries) / Conveyor Ferry Dock (4P: conveyors)
  const fl3 = resolveLevelForPlayerCount("ferry-link", 3);
  const fl4 = resolveLevelForPlayerCount("ferry-link", 4);
  assert.equal(fl3.movers.length, 3);
  assert.ok((fl4.conveyors ?? []).length >= 2);

  // Chamber 9: Phase Walk — Blue only (2P) / 3 color lanes + barrier (3P) / 4 color lanes + bridges (4P)
  const pw2 = resolveLevelForPlayerCount("phase-walk", 2);
  const pw3 = resolveLevelForPlayerCount("phase-walk", 3);
  const pw4 = resolveLevelForPlayerCount("phase-walk", 4);
  assert.equal((pw2.phaseTiles ?? []).every((p) => p.color === "blue"), true, "phase-walk 2P should only have Blue phase lane");
  assert.equal((pw3.phaseTiles ?? []).some((p) => p.color === "red"), true, "phase-walk 3P adds Red phase lane");
  assert.equal((pw3.phaseTiles ?? []).some((p) => p.color === "yellow"), true, "phase-walk 3P adds Yellow phase lane");
  assert.ok(pw3.lasers.some((l) => l.color === "all"), "phase-walk 3P adds barrier laser");
  assert.equal((pw4.phaseTiles ?? []).some((p) => p.color === "green"), true, "phase-walk 4P adds Green phase lane");
  assert.ok(pw4.bridges.length >= 4);

  // Chamber 10: Hidden Teeth — extra trap in 3P/4P
  const ht2 = resolveLevelForPlayerCount("hidden-teeth", 2);
  const ht4 = resolveLevelForPlayerCount("hidden-teeth", 4);
  assert.equal(ht4.spikes.length, ht2.spikes.length + 1);

  // Chamber 11: Puppet Bridge — Sync-Trio (3P) / Mirror Twins (4P)
  const pb3 = resolveLevelForPlayerCount("puppet-bridge", 3);
  const pb4 = resolveLevelForPlayerCount("puppet-bridge", 4);
  assert.equal((pb3.syncBlocks ?? []).length, 1);
  assert.equal((pb4.syncBlocks ?? []).length, 2);

  // Chamber 12: Portal Leap — Prism Nexus (3P: mirror + sensor) / Quad Nexus (4P: 4 teleporter pairs + 2-weight plate)
  const pl3 = resolveLevelForPlayerCount("portal-leap", 3);
  const pl4 = resolveLevelForPlayerCount("portal-leap", 4);
  assert.ok((pl3.mirrors ?? []).length >= 1 && (pl3.laserSensors ?? []).length >= 1);
  assert.ok((pl4.teleporters ?? []).length === 8);
  assert.ok(pl4.buttons.some((b) => (b.requiredWeight ?? 1) === 2));

  // Chamber 13: Sentinel Eye — Yellow-only button (3P) / PushBlock fortress (4P)
  const se3 = resolveLevelForPlayerCount("sentinel-eye", 3);
  const se4 = resolveLevelForPlayerCount("sentinel-eye", 4);
  assert.equal(se3.buttons.find((b) => b.id === "se3Off")?.colorFilter, "yellow");
  assert.ok((se4.pushBlocks ?? []).length >= 1);

  // Chamber 15: Sky Lift — Conveyors (3P) / Dual lifts + PushBlock (4P)
  const sl3 = resolveLevelForPlayerCount("sky-lift", 3);
  const sl4 = resolveLevelForPlayerCount("sky-lift", 4);
  assert.ok((sl3.conveyors ?? []).length >= 2);
  assert.equal((sl4.lifts ?? []).length, 2);
  assert.ok((sl4.pushBlocks ?? []).length >= 1);

  // Chamber 16: Singularity Core — Linked ferry (3P) / Pushable bridge blocks (4P)
  const sc2 = resolveLevelForPlayerCount("singularity-core", 2);
  const sc3 = resolveLevelForPlayerCount("singularity-core", 3);
  const sc4 = resolveLevelForPlayerCount("singularity-core", 4);
  assert.equal(sc2.movers.length, 0);
  assert.equal(sc3.movers.length, 1);
  assert.ok((sc4.pushBlocks ?? []).length >= 2);
});

test("tracking lasers are pre-aimed at tick 0 so chambers cannot be raced before aiming", () => {
  const s13 = loadLevelState("sentinel-eye", 2).state;
  const sentRed = s13.lasers.find((l) => l.id === "sentRed");
  const expected13 = Math.atan2(5 - 3, 0 - 2); // turret (2,3) -> Blue spawn (0,5)
  assert.ok(
    Math.abs(Math.atan2(Math.sin(sentRed.angleRad - expected13), Math.cos(sentRed.angleRad - expected13))) < 0.05,
    `sentRed should start pre-aimed at Blue spawn (0,5), got ${sentRed.angleRad} vs ${expected13}`
  );

  const s16 = loadLevelState("singularity-core", 2).state;
  const scTrack = s16.lasers.find((l) => l.id === "scTrack");
  const expected16 = Math.atan2(5 - 3, 1 - 6); // turret (6,3) -> Blue spawn (1,5)
  assert.ok(
    Math.abs(Math.atan2(Math.sin(scTrack.angleRad - expected16), Math.cos(scTrack.angleRad - expected16))) < 0.05,
    `scTrack should start pre-aimed at Blue spawn (1,5), got ${scTrack.angleRad} vs ${expected16}`
  );
  assert.equal(scTrack.blockedBy, "wall", "Cover wall (5,3) must block pre-aimed scTrack on tick 0");
});

test("startLevel setting begins directly at the chosen chamber and progresses sequentially", () => {
  let { state, ctx } = loadLevelState("portal-leap", 2);
  assert.equal(state.levelId, "portal-leap");
  assert.equal(state.levelIndex, 11);
  assert.equal(state.totalLevels, 50);

  state.robots.p1.x = state.goals[0].x; state.robots.p1.z = state.goals[0].z;
  state.robots.p2.x = state.goals[1].x; state.robots.p2.z = state.goals[1].z;
  ({ state, ctx } = stepTicks(state, ctx, 25));
  assert.equal(state.stage, "level_clear");
  ctx = { ...ctx, now: ctx.now + 2500 };
  state = serverGame.tick(state, 33, ctx);
  assert.equal(state.levelId, "sentinel-eye");
  assert.equal(state.levelIndex, 12);
});

test("Chamber 4 (spike-dance) blocks top/bottom bypass and requires holding chSpike", () => {
  let { state, ctx } = loadLevelState("spike-dance", 2);
  assert.ok(state.tiles.some((t) => t.kind === "wall" && t.x === 6 && t.z === 0));
  assert.ok(state.tiles.some((t) => t.kind === "wall" && t.x === 6 && t.z === 5));
  assert.ok(state.buttons.every((b) => b.mode === "hold"), "spike-dance buttons must require holding");

  ctx = { ...ctx, now: 33 };
  state = serverGame.tick(state, 33, ctx);
  assert.equal(state.spikes.find((s) => s.id === "s5").active, true);

  state.robots.p1.x = 4; state.robots.p1.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 20));
  assert.equal(state.spikes.find((s) => s.id === "s5").active, false);
  assert.ok(state.spikes.find((s) => s.id === "s5").extend < 0.2);
});

test("Chamber 9 (phase-walk) 2P uses only one Blue phase bridge and clears cooperatively", () => {
  let { state, ctx } = loadLevelState("phase-walk", 2);
  assert.equal(state.phaseTiles.length, 4);
  assert.ok(state.phaseTiles.every((p) => p.color === "blue"));

  // Wrong color falls through Blue phase tile
  state.robots.p2.x = 3; state.robots.p2.z = 4;
  state.robots.p1.x = 4; state.robots.p1.z = 4;
  for (let i = 0; i < 45; i++) {
    ctx = { ...ctx, now: ctx.now + 33 };
    state = serverGame.tick(state, 33, ctx);
    if (state.stage === "respawning") break;
  }
  assert.equal(state.stage, "respawning");
  assert.equal(state.robots.p2.alive, true, "Blue must stand safely on Blue phase tile");
  assert.equal(state.robots.p1.alive, false, "Red must fall through Blue phase tile");

  // Full 2P clear walkthrough
  ({ state, ctx } = loadLevelState("phase-walk", 2));
  state.robots.p2.x = 7; state.robots.p2.z = 3; // Blue crosses Blue lane & holds East button
  ({ state, ctx } = stepTicks(state, ctx, 20));
  assert.ok(state.bridges.every((b) => b.progress > 0.9), "Solid bridge should be extended for Red");
  state.robots.p1.x = 8; state.robots.p1.z = 1; // Red crosses solid bridge to goal
  state.robots.p2.x = 8; state.robots.p2.z = 4; // Blue steps to goal
  ({ state, ctx } = stepTicks(state, ctx, 25));
  assert.equal(state.stage, "level_clear");
});

test("Chamber 10 (hidden-teeth) barrier laser kills Red too so hold buttons are required", () => {
  let { state, ctx } = loadLevelState("hidden-teeth", 2);
  const htLas = state.lasers.find((l) => l.id === "htLas");
  assert.equal(htLas.color, "all");

  // Red tries to body-block htLas at (7, 2) -> dies!
  state.robots.p1.x = 7; state.robots.p1.z = 2;
  ctx = { ...ctx, now: 33 };
  state = serverGame.tick(state, 33, ctx);
  assert.equal(state.stage, "respawning");
  assert.equal(state.robots.p1.alive, false, "Barrier laser (color: 'all') must kill Red too");

  // Full 2P walkthrough using both hold buttons
  ({ state, ctx } = loadLevelState("hidden-teeth", 2));
  state.robots.p1.x = 5; state.robots.p1.z = 5; // Red holds htHoldL
  ({ state, ctx } = stepTicks(state, ctx, 5));
  assert.equal(state.lasers.find((l) => l.id === "htLas").active, false);
  state.robots.p2.x = 8; state.robots.p2.z = 5; // Blue crosses safely & holds htHoldR
  ({ state, ctx } = stepTicks(state, ctx, 5));
  state.robots.p1.x = 9; state.robots.p1.z = 1; // Red crosses safely to goal
  state.robots.p2.x = 9; state.robots.p2.z = 2; // Blue steps to goal
  ({ state, ctx } = stepTicks(state, ctx, 25));
  assert.equal(state.stage, "level_clear");
});

test("hidden proximity and unmarked zone spikes trigger properly", () => {
  let { state, ctx } = loadLevelState("hidden-teeth", 2);
  const prox = state.spikes.find((s) => s.id === "htP1");
  const zone = state.spikes.find((s) => s.id === "htZ1");
  assert.equal(prox.hidden, true);
  assert.equal(zone.hidden, true);
  assert.equal(prox.active, false);
  assert.equal(zone.active, false);

  state.robots.p1.x = 1; state.robots.p1.z = 2;
  ctx = { ...ctx, now: 33 };
  state = serverGame.tick(state, 33, ctx);
  assert.equal(state.spikes.find((s) => s.id === "htZ1").active, true);

  state.robots.p2.x = 2; state.robots.p2.z = 4.42;
  ctx = { ...ctx, now: ctx.now + 33 };
  state = serverGame.tick(state, 33, ctx);
  assert.equal(state.stage, "respawning", "Instant-lethal proximity spike must kill immediately on contact");
  assert.equal(state.spikes.find((s) => s.id === "htP2")?.active, true);
  assert.equal(state.robots.p2.alive, false);
});

test("movement-linked movers slide proportionally with linked player movement", () => {
  let { state, ctx } = loadLevelState("puppet-bridge", 2);
  const northStartX = state.movers.find((m) => m.id === "pbNorth").x;
  state.robots.p2.x = 1; state.robots.p2.z = 5;
  ({ state, ctx } = stepTicks(state, ctx, 30));
  const northEndX = state.movers.find((m) => m.id === "pbNorth").x;
  assert.ok(northEndX > northStartX + 3.0, `Expected mover to travel east with p2 z-coord, got ${northEndX}`);
});

test("teleporters are edge-triggered with 420ms charge delay: stay put until leaving pad, then re-arm", () => {
  let { state, ctx } = loadLevelState("portal-leap", 2);
  // Enter tpA1 (0, 0) -> begins charging (no instant warp on tick 1!)
  state.robots.p1.x = 0; state.robots.p1.z = 0;
  ctx = { ...ctx, now: 100 };
  state = serverGame.tick(state, 33, ctx);
  assert.ok(Math.hypot(state.robots.p1.x - 0, state.robots.p1.z - 0) < 0.2, "Robot must not warp instantaneously on tick 1");
  assert.equal(state.robots.p1.teleportChargePadId, "tpA1");
  assert.ok(state.robots.p1.teleportChargeMs > 0);

  // Hold position for ~450ms -> warps to paired teleporter tpA2 (0, 7) with neutral event color!
  ({ state, ctx } = stepTicks(state, ctx, 14));
  assert.ok(Math.hypot(state.robots.p1.x - 0, state.robots.p1.z - 7) < 0.2, "Robot should warp to paired teleporter tpA2 after 420ms");
  assert.equal(state.robots.p1.insideTeleporterId, "tpA2");
  assert.equal(state.robots.p1.teleportChargePadId, null);
  assert.equal(state.lastEvent?.kind, "teleport");
  assert.equal(state.lastEvent?.colorHex, "#e2e8f0");

  // Stay on tpA2 for 100 ticks -> must NOT bounce back!
  ({ state, ctx } = stepTicks(state, ctx, 100));
  assert.ok(Math.hypot(state.robots.p1.x - 0, state.robots.p1.z - 7) < 0.2, "Robot must remain on tpA2 without ping-ponging");
  assert.equal(state.robots.p1.insideTeleporterId, "tpA2");

  // Step off pad (> 0.5 away) -> clears latch
  state.robots.p1.x = 1; state.robots.p1.z = 7;
  ctx = { ...ctx, now: ctx.now + 33 };
  state = serverGame.tick(state, 33, ctx);
  assert.equal(state.robots.p1.insideTeleporterId, null, "Leaving pad must re-arm teleporter");

  // Re-enter tpA2 and hold 450ms -> warps back to tpA1 (0, 0)!
  state.robots.p1.x = 0; state.robots.p1.z = 7;
  ({ state, ctx } = stepTicks(state, ctx, 15));
  assert.ok(Math.hypot(state.robots.p1.x - 0, state.robots.p1.z - 0) < 0.2, "Re-entering tpA2 must warp back to tpA1");
  assert.equal(state.robots.p1.insideTeleporterId, "tpA1");
});

test("Chamber 12 (portal-leap) 2P walkthrough requires phase bridge, toggle button, bridge, and both teleporters", () => {
  let { state, ctx } = loadLevelState("portal-leap", 2);
  // 1. Red crosses Red phase bridge (3..5, 1) to NE and presses toggle button (7, 2)
  state.robots.p1.x = 4; state.robots.p1.z = 1;
  ({ state, ctx } = stepTicks(state, ctx, 3));
  assert.equal(state.stage, "playing");
  state.robots.p1.x = 7; state.robots.p1.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 20));
  assert.ok(state.bridges.every((b) => b.progress > 0.9), "Toggle button must extend SW->SE bridge");

  // 2. Blue warps via Teleporter A (0,0) -> SW (0,7)
  state.robots.p2.x = 0; state.robots.p2.z = 0;
  ({ state, ctx } = stepTicks(state, ctx, 15));
  assert.ok(Math.hypot(state.robots.p2.x - 0, state.robots.p2.z - 7) < 0.2);

  // 3. Red warps via Teleporter B (8,0) -> SE (8,7) -> goal (6,6)
  state.robots.p1.x = 8; state.robots.p1.z = 0;
  ({ state, ctx } = stepTicks(state, ctx, 15));
  assert.ok(Math.hypot(state.robots.p1.x - 8, state.robots.p1.z - 7) < 0.2);
  state.robots.p1.x = 6; state.robots.p1.z = 6;

  // 4. Blue crosses extended bridge (4,6) to SE -> Teleporter B (8,7) -> NE (8,0) -> goal (6,1)
  state.robots.p2.x = 4; state.robots.p2.z = 6;
  ctx = { ...ctx, now: ctx.now + 33 };
  state = serverGame.tick(state, 33, ctx);
  assert.equal(state.stage, "playing");
  state.robots.p2.x = 8; state.robots.p2.z = 7;
  ({ state, ctx } = stepTicks(state, ctx, 15));
  assert.ok(Math.hypot(state.robots.p2.x - 8, state.robots.p2.z - 0) < 0.2);
  state.robots.p2.x = 6; state.robots.p2.z = 1;
  ({ state, ctx } = stepTicks(state, ctx, 25));
  assert.equal(state.stage, "level_clear");
});

test("Chamber 13 (sentinel-eye) is widened 13x7 with fast-locking (14 rad/s) turrets that cannot be outrun", () => {
  let { state, ctx } = loadLevelState("sentinel-eye", 2);
  assert.equal(state.gridCols, 13);
  assert.equal(state.gridRows, 7);
  assert.ok(state.tiles.some((t) => t.kind === "wall" && t.x === 6 && t.z === 2), "Dividing wall x=6 leaves 3 open cols x=3..5");
  assert.ok(state.tiles.some((t) => t.kind === "wall" && t.x === 8 && t.z === 3), "Baffle wall (8,3) shields east foyer");
  assert.ok(state.tiles.some((t) => t.kind === "wall" && t.x === 11 && t.z === 2), "Cover wall (11,2) shields Red goal (12,1)");
  const sentRed = state.lasers.find((l) => l.id === "sentRed");
  assert.ok((sentRed.turnSpeed ?? 0) >= 12, "Tracking laser must lock quickly so players cannot outrun it");

  // Anti-outrun proof: Blue tries to sprint straight east along row 5 WITHOUT Red shielding -> MUST die!
  state = serverGame.handleInput(state, { type: "move", playerId: "p2", moveX: 1, moveY: 0, sentAt: 1 }, ctx);
  let died = false;
  for (let i = 0; i < 60; i++) {
    ctx = { ...ctx, now: ctx.now + 16 };
    state = serverGame.tick(state, 16, ctx);
    if (state.stage === "respawning") {
      died = true;
      break;
    }
  }
  assert.equal(died, true, "Blue trying to run east without Red shielding MUST die to fast-locking sentRed");
  assert.equal(state.robots.p2.alive, false);

  // Full 2P clear: Red goal (12,1) shielded by (11,2), Blue immune at (12,5)
  ({ state, ctx } = loadLevelState("sentinel-eye", 2));
  state.robots.p1.x = 12; state.robots.p1.z = 1;
  state.robots.p2.x = 12; state.robots.p2.z = 5;
  ({ state, ctx } = stepTicks(state, ctx, 40));
  assert.equal(state.stage, "level_clear");
});

test("Chamber 14 (clockwork-beam) Red steers the Red laser safely and clears with Blue", () => {
  let { state, ctx } = loadLevelState("clockwork-beam", 2);
  assert.equal(state.lasers[0].linkedSlot, 0, "Red (slot 0) must drive the Red laser");

  // Red holds West North (2,1) -> laser aims north-east (-1.05 rad) and spikes retract
  state.robots.p1.x = 2; state.robots.p1.z = 1;
  ({ state, ctx } = stepTicks(state, ctx, 20));
  const angUp = state.lasers[0].angleRad;
  assert.ok(angUp < -0.6, `Expected laser aimed north-east when Red is at z=1, got ${angUp}`);
  assert.ok(state.spikes.every((s) => s.extend < 0.2), "Spike wall must retract while Red holds (2,1)");

  // Blue safely traverses open south lane (z=5) -> East Center hold button (8,3)
  state.robots.p2.x = 5; state.robots.p2.z = 5;
  ({ state, ctx } = stepTicks(state, ctx, 5));
  assert.equal(state.stage, "playing");
  state.robots.p2.x = 8; state.robots.p2.z = 3;
  ({ state, ctx } = stepTicks(state, ctx, 5));

  // Verify moving Red south sweeps laser south-east
  state.robots.p1.x = 2; state.robots.p1.z = 5;
  ({ state, ctx } = stepTicks(state, ctx, 15));
  const angDown = state.lasers[0].angleRad;
  assert.ok(angDown > angUp + 1.0, `Expected linked laser to sweep angle (${angUp} -> ${angDown})`);

  // Red crosses safely (immune to Red laser!) to goal (8,1); Blue steps to goal (8,5)
  state.robots.p1.x = 8; state.robots.p1.z = 1;
  state.robots.p2.x = 8; state.robots.p2.z = 5;
  ({ state, ctx } = stepTicks(state, ctx, 25));
  assert.equal(state.stage, "level_clear");
});

test("Chamber 15 (sky-lift) uses a single lift and piggyback carries elevated cube on teammate", () => {
  let { state, ctx } = loadLevelState("sky-lift", 2);
  assert.equal(state.lifts.length, 1, "sky-lift must have exactly one lift");
  assert.equal(state.lifts[0].x, 3);
  assert.equal(state.lifts[0].z, 3);

  state.robots.p2.x = 3; state.robots.p2.z = 3;
  state.robots.p1.x = 1; state.robots.p1.z = 5;
  ({ state, ctx } = stepTicks(state, ctx, 25));
  assert.ok(state.lifts[0].height >= ELEVATION_HEIGHT - 0.02, "Lift should reach elevated deck height");
  assert.ok(state.robots.p2.y >= ELEVATION_HEIGHT - 0.05, "Robot on lift should be raised to high deck");

  // Piggyback test: place elevated p2 above lower p1 and move p1 east
  state.robots.p1.x = 1; state.robots.p1.z = 3; state.robots.p1.y = 0;
  state.robots.p2.x = 1; state.robots.p2.z = 3; state.robots.p2.y = 0.85;
  state = serverGame.handleInput(state, { type: "move", playerId: "p1", moveX: 1, moveY: 0, sentAt: 500 }, ctx);
  const startX = state.robots.p2.x;
  ({ state, ctx } = stepTicks(state, ctx, 15));
  assert.ok(state.robots.p2.x > startX + 0.4, "Elevated cube should ride piggyback on lower teammate");
});

test("Chamber 16 (singularity-core) shields West spawns and completes full 2P walkthrough", () => {
  let { state, ctx } = loadLevelState("singularity-core", 2);
  assert.ok(state.tiles.some((t) => t.kind === "wall" && t.x === 5 && t.z === 3), "Cover wall (5,3) must shield West island");

  // 1. Red crosses Red phase bridge (3..4, 2) -> (6, 2) -> Teleporter S (6, 1) -> warps to (9, 5, elev: 1)
  state.robots.p1.x = 3; state.robots.p1.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 3));
  assert.equal(state.stage, "playing");
  state.robots.p1.x = 6; state.robots.p1.z = 1;
  ({ state, ctx } = stepTicks(state, ctx, 15));
  assert.ok(Math.hypot(state.robots.p1.x - 9, state.robots.p1.z - 5) < 0.2);
  assert.ok(Math.abs(state.robots.p1.y - ELEVATION_HEIGHT) < 0.05);

  // 2. Red hits toggle switch scLasBtn (8, 2, elev: 1) -> turns off tracking laser scTrack!
  state.robots.p1.x = 8; state.robots.p1.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 3));
  assert.equal(state.lasers.find((l) => l.id === "scTrack").active, false);

  // 3. Blue crosses Blue phase bridge (3..4, 5) -> lowered lift scLift (7, 4)
  state.robots.p2.x = 3; state.robots.p2.z = 5;
  ({ state, ctx } = stepTicks(state, ctx, 3));
  state.robots.p2.x = 7; state.robots.p2.z = 4;
  ({ state, ctx } = stepTicks(state, ctx, 3));
  assert.equal(state.stage, "playing");

  // 4. Red holds scHigh (8, 5, elev: 1) -> raises scLift with Blue to high deck!
  state.robots.p1.x = 8; state.robots.p1.z = 5;
  ({ state, ctx } = stepTicks(state, ctx, 25));
  assert.ok(state.robots.p2.y >= ELEVATION_HEIGHT - 0.05);

  // 5. Both step onto elevated goals -> level_clear!
  state.robots.p1.x = 10; state.robots.p1.z = 2;
  state.robots.p2.x = 10; state.robots.p2.z = 3;
  ({ state, ctx } = stepTicks(state, ctx, 25));
  assert.equal(state.stage, "level_clear");
});

test("laser turrets are solid and prevent robots from clipping through", () => {
  let { state, ctx } = loadLevelState("first-steps", 2);
  state.tiles = [
    { x: 0, z: 0, kind: "standard" }, { x: 1, z: 0, kind: "standard" }, { x: 2, z: 0, kind: "standard" }
  ];
  state.bridges = []; state.movers = []; state.buttons = []; state.spikes = []; state.goals = [];
  state.lasers = [
    { id: "turret", x: 1, z: 0, dir: "south", angleRad: Math.PI / 2, color: "red", colorHex: "#ef4444", active: true, endX: 1, endZ: 3, blockedBy: "edge" }
  ];
  state.robots.p1.x = 0.1; state.robots.p1.z = 0; state.robots.p1.alive = true;
  state.robots.p2.x = 2.0; state.robots.p2.z = 0; state.robots.p2.alive = true;
  state = serverGame.handleInput(state, { type: "move", playerId: "p1", moveX: 1, moveY: 0, sentAt: 1 }, ctx);
  ({ state, ctx } = stepTicks(state, ctx, 40));
  assert.ok(state.robots.p1.x < 0.3, `Expected p1 stopped outside turret housing, got x=${state.robots.p1.x}`);
});

test("laser-shield (Chamber 3) is cooperatively solvable end-to-end for 2 players", () => {
  let { state, ctx } = loadLevelState("laser-shield", 2);
  state.robots.p1.x = 3; state.robots.p1.z = 1;
  state.robots.p2.x = 4; state.robots.p2.z = 4;
  ctx = { ...ctx, now: ctx.now + 33 };
  state = serverGame.tick(state, 33, ctx);
  assert.equal(state.stage, "playing");
  assert.equal(state.lasers[0].blockedBy, "cube");

  state.robots.p2.x = 5; state.robots.p2.z = 5;
  state.robots.p1.x = 7; state.robots.p1.z = 1;
  ctx = { ...ctx, now: ctx.now + 33 };
  state = serverGame.tick(state, 33, ctx);
  assert.equal(state.stage, "playing");
  assert.equal(state.lasers[1].blockedBy, "cube");

  state.robots.p2.x = 7; state.robots.p2.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 25));
  assert.equal(state.stage, "level_clear");
});

test("onPause clears held inputs and handleHostAction validates startLevel", () => {
  const players = makePlayers(2);
  const ctx = makeContext(players, 0);
  let state = serverGame.createInitialState(ctx);
  state = serverGame.startRound(state, ctx);
  state = serverGame.handleInput(state, { type: "move", playerId: "p1", moveX: 1, moveY: 0.5, sentAt: 10 }, ctx);
  state.robots.p1.vx = 2.2; state.robots.p1.vz = 1.1;
  const paused = serverGame.onPause(state, ctx);
  assert.equal(paused.robots.p1.inputX, 0);
  assert.equal(paused.robots.p1.inputY, 0);
  assert.equal(paused.robots.p1.vx, 0);
  assert.equal(paused.robots.p1.vz, 0);

  const res = serverGame.handleHostAction(null, {
    type: "configure-lobby",
    startLevel: 12,
    friendlyPush: "off"
  }, ctx);
  assert.equal(res.roomSettings["cubeProtocol.startLevel"], 12);
  assert.equal(res.roomSettings["cubeProtocol.friendlyPush"], "off");
  assert.equal(serverGame.handleHostAction(null, { type: "other" }, ctx), null);
});

// ---------------------------------------------------------------------------
// v2.2 Mechanics Engine Test Suite (all 12 new mechanics + instant spikes)
// ---------------------------------------------------------------------------

function makeSandbox(overrides = {}) {
  const players = makePlayers(overrides.playerCount ?? 2);
  const ctx = makeContext(players, 0);
  let state = serverGame.createInitialState(ctx);
  state = serverGame.startRound(state, ctx);
  state.gridCols = overrides.cols ?? 10;
  state.gridRows = overrides.rows ?? 6;
  state.tiles = overrides.tiles ?? (() => {
    const out = [];
    for (let x = 0; x < state.gridCols; x++) {
      for (let z = 0; z < state.gridRows; z++) {
        out.push({ x, z, kind: "standard" });
      }
    }
    return out;
  })();
  state.bridges = overrides.bridges ?? [];
  state.movers = overrides.movers ?? [];
  state.buttons = overrides.buttons ?? [];
  state.spikes = overrides.spikes ?? [];
  state.lasers = overrides.lasers ?? [];
  state.phaseTiles = overrides.phaseTiles ?? [];
  state.teleporters = overrides.teleporters ?? [];
  state.lifts = overrides.lifts ?? [];
  state.crumbleTiles = overrides.crumbleTiles ?? [];
  state.conveyors = overrides.conveyors ?? [];
  state.iceTiles = overrides.iceTiles ?? [];
  state.pushBlocks = overrides.pushBlocks ?? [];
  state.syncBlocks = overrides.syncBlocks ?? [];
  state.mirrors = overrides.mirrors ?? [];
  state.laserSensors = overrides.laserSensors ?? [];
  state.mirrorZones = overrides.mirrorZones ?? [];
  state.oneWayGates = overrides.oneWayGates ?? [];
  state.mines = overrides.mines ?? [];
  state.goals = overrides.goals ?? [];
  state.cables = overrides.cables ?? [];
  state.channelToggles = {};
  state.robots.p1.x = 0; state.robots.p1.z = 2; state.robots.p1.y = 0; state.robots.p1.vx = 0; state.robots.p1.vz = 0; state.robots.p1.inputX = 0; state.robots.p1.inputY = 0; state.robots.p1.alive = true; state.robots.p1.falling = false; state.robots.p1.controlsMirrored = false;
  if (state.robots.p2) {
    state.robots.p2.x = 0; state.robots.p2.z = 4; state.robots.p2.y = 0; state.robots.p2.vx = 0; state.robots.p2.vz = 0; state.robots.p2.inputX = 0; state.robots.p2.inputY = 0; state.robots.p2.alive = true; state.robots.p2.falling = false; state.robots.p2.controlsMirrored = false;
  }
  return { state, ctx };
}

test("instant-lethal proximity spike kills full-speed runner while adjacent tile stays safe", () => {
  // Full-speed runner right across (3, 2)
  let { state, ctx } = makeSandbox({
    spikes: [{ id: "p1", x: 3, z: 2, triggerMode: "proximity", hidden: true, proximityRadius: 0.46, armedAt: null, holdUntil: null, active: false, extend: 0 }]
  });
  state.robots.p1.x = 1; state.robots.p1.z = 2;
  state = serverGame.handleInput(state, { type: "move", playerId: "p1", moveX: 1, moveY: 0, sentAt: 1 }, ctx);
  let died = false;
  for (let i = 0; i < 60; i++) {
    ctx = { ...ctx, now: ctx.now + 33 };
    state = serverGame.tick(state, 33, ctx);
    if (state.stage === "respawning") {
      died = true;
      break;
    }
  }
  assert.ok(died, "Full-speed robot driving over proximity spike must die immediately");
  assert.equal(state.robots.p1.alive, false);

  // Adjacent-tile runner along z=3 passes safely!
  ({ state, ctx } = makeSandbox({
    spikes: [{ id: "p1", x: 3, z: 2, triggerMode: "proximity", hidden: true, proximityRadius: 0.46, armedAt: null, holdUntil: null, active: false, extend: 0 }]
  }));
  state.robots.p1.x = 1; state.robots.p1.z = 3;
  state = serverGame.handleInput(state, { type: "move", playerId: "p1", moveX: 1, moveY: 0, sentAt: 1 }, ctx);
  ({ state, ctx } = stepTicks(state, ctx, 45));
  assert.equal(state.stage, "playing", "Adjacent lane runner must not trigger proximity spike");
  assert.equal(state.robots.p1.alive, true);
});

test("crumble tile shakes, falls into void, drops robot, and respawns cleanly", () => {
  const tiles = [{ x: 0, z: 2, kind: "standard" }, { x: 2, z: 2, kind: "standard" }, { x: 0, z: 4, kind: "standard" }];
  let { state, ctx } = makeSandbox({
    tiles,
    crumbleTiles: [{ id: "ct1", x: 1, z: 2, crumbleDelayMs: 250, respawnMs: 400, state: "intact", timerMs: 0 }]
  });
  state.robots.p1.x = 1; state.robots.p1.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 2));
  assert.equal(state.crumbleTiles[0].state, "shaking");

  ({ state, ctx } = stepTicks(state, ctx, 10));
  assert.equal(state.crumbleTiles[0].state, "fallen");
  assert.equal(state.robots.p1.falling, true);

  // Continue until tile respawns (advance on a separate instance where player isn't dying)
  ({ state, ctx } = makeSandbox({
    tiles,
    crumbleTiles: [{ id: "ct1", x: 1, z: 2, crumbleDelayMs: 120, respawnMs: 250, state: "intact", timerMs: 0 }]
  }));
  state.robots.p1.x = 1; state.robots.p1.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 2));
  state.robots.p1.x = 0; state.robots.p1.z = 2; // step off safely
  ({ state, ctx } = stepTicks(state, ctx, 5));
  assert.equal(state.crumbleTiles[0].state, "fallen");
  ({ state, ctx } = stepTicks(state, ctx, 10));
  assert.equal(state.crumbleTiles[0].state, "intact", "Crumble tile must respawn after respawnMs");
});

test("conveyor belts push robots & pushBlocks and reverse cleanly on channel toggle", () => {
  let { state, ctx } = makeSandbox({
    conveyors: [
      { id: "cv1", x: 2, z: 2, dir: "east", speed: 2.4, channelId: "chRev", reverseOnChannel: true, active: true, effectiveDir: "east" },
      { id: "cv2", x: 3, z: 2, dir: "east", speed: 2.4, channelId: "chRev", reverseOnChannel: true, active: true, effectiveDir: "east" }
    ],
    pushBlocks: [
      { id: "pb1", x: 2, z: 2, y: 0, vx: 0, vz: 0, vy: 0, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: false, sunk: false, falling: false }
    ],
    buttons: [
      { id: "bRev", x: 0, z: 4, channelId: "chRev", colorFilter: null, mode: "toggle", requiredWeight: 1, currentWeight: 0, pressed: false, wasPressed: false, linkColor: "#38bdf8" }
    ]
  });
  state.robots.p1.x = 2; state.robots.p1.z = 2;
  // Move robot slightly away so pushBlock moves freely
  state.robots.p1.x = 5; state.robots.p1.z = 5;
  state.robots.p2.x = 5; state.robots.p2.z = 4;
  ({ state, ctx } = stepTicks(state, ctx, 15));
  assert.ok(state.pushBlocks[0].x > 2.6, `Conveyor should push block east, got ${state.pushBlocks[0].x}`);

  // Flip reverse channel -> effectiveDir becomes "west" and block rolls back west
  const xBefore = state.pushBlocks[0].x;
  state.robots.p2.x = 0; state.robots.p2.z = 4;
  ({ state, ctx } = stepTicks(state, ctx, 20));
  assert.equal(state.conveyors[0].effectiveDir, "west");
  assert.ok(state.pushBlocks[0].x < xBefore - 0.3, `Reversed conveyor should push block west (${xBefore} -> ${state.pushBlocks[0].x})`);
});

test("ice tiles reduce friction so cubes glide significantly farther after releasing stick", () => {
  const iceStrip = Array.from({ length: 8 }, (_, i) => ({ id: `i${i}`, x: i, z: 2 }));
  let { state: iceState, ctx: iceCtx } = makeSandbox({ iceTiles: iceStrip });
  let { state: normState, ctx: normCtx } = makeSandbox();

  iceState.robots.p1.x = 1; iceState.robots.p1.z = 2; iceState.robots.p1.vx = 3.2;
  normState.robots.p1.x = 1; normState.robots.p1.z = 2; normState.robots.p1.vx = 3.2;

  ({ state: iceState, ctx: iceCtx } = stepTicks(iceState, iceCtx, 25));
  ({ state: normState, ctx: normCtx } = stepTicks(normState, normCtx, 25));
  assert.ok(
    iceState.robots.p1.x > normState.robots.p1.x + 1.0,
    `Expected ice glide (${iceState.robots.p1.x}) much farther than standard floor (${normState.robots.p1.x})`
  );
});

test("pushable blocks can be pushed, block lasers, press buttons, and lock into voids as bridges", () => {
  // 1. Push + block laser + press button
  let { state, ctx } = makeSandbox({
    pushBlocks: [
      { id: "pb1", x: 3, z: 2, y: 0, vx: 0, vz: 0, vy: 0, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: false, sunk: false, falling: false }
    ],
    lasers: [
      { id: "l1", x: 3, z: 0, dir: "south", angleRad: Math.PI / 2, color: "all", colorHex: "#e879f9", active: true, endX: 3, endZ: 6, blockedBy: "edge", segments: [] }
    ],
    buttons: [
      { id: "btn1", x: 4, z: 2, channelId: "chPB", colorFilter: null, mode: "hold", requiredWeight: 1, currentWeight: 0, pressed: false, wasPressed: false, linkColor: "#22c55e" }
    ]
  });
  // Blue stands directly behind pb1 at (3, 4) -> safe because pb1 blocks the barrier laser!
  state.robots.p2.x = 3; state.robots.p2.z = 4;
  state.robots.p1.x = 2.0; state.robots.p1.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 5));
  assert.equal(state.stage, "playing", "Pushable block must shield Blue from barrier laser");
  assert.ok(state.lasers[0].endZ < 2.0, `Laser should stop at pushBlock, got endZ=${state.lasers[0].endZ}`);

  // Verify block pushed east onto button (4, 2) once out of the vertical beam lane
  state.lasers = [];
  state.robots.p2.x = 6; state.robots.p2.z = 4;
  state.robots.p1.x = 2.3; state.robots.p1.z = 2;
  state = serverGame.handleInput(state, { type: "move", playerId: "p1", moveX: 1, moveY: 0, sentAt: 10 }, ctx);
  for (let i = 0; i < 45; i++) {
    ctx = { ...ctx, now: ctx.now + 33 };
    state = serverGame.tick(state, 33, ctx);
    if (state.pushBlocks[0].x >= 3.95) {
      state = serverGame.handleInput(state, { type: "move", playerId: "p1", moveX: 0, moveY: 0, sentAt: 11 + i }, ctx);
      break;
    }
  }
  ({ state, ctx } = stepTicks(state, ctx, 6));
  assert.ok(state.pushBlocks[0].x > 3.6 && state.pushBlocks[0].x < 4.45, `Expected block pushed east onto button, got x=${state.pushBlocks[0].x}`);
  assert.equal(state.buttons[0].pressed, true, "Pushable block must hold down button");

  // 2. Pushable block drops into void gap (4, 2) with bridgeOnFall -> locks flush as bridge!
  const tilesWithGap = [];
  for (let x = 0; x < 7; x++) {
    for (let z = 0; z < 5; z++) {
      if (x === 4 && z === 2) continue; // chasm!
      tilesWithGap.push({ x, z, kind: "standard" });
    }
  }
  ({ state, ctx } = makeSandbox({
    cols: 7,
    rows: 5,
    tiles: tilesWithGap,
    pushBlocks: [
      { id: "pbBridge", x: 3.1, z: 2, y: 0, vx: 0, vz: 0, vy: 0, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: true, sunk: false, falling: false }
    ]
  }));
  state.robots.p1.x = 2.35; state.robots.p1.z = 2;
  state = serverGame.handleInput(state, { type: "move", playerId: "p1", moveX: 1, moveY: 0, sentAt: 20 }, ctx);
  ({ state, ctx } = stepTicks(state, ctx, 35));
  assert.equal(state.pushBlocks[0].sunk, true, "Block pushed into void with bridgeOnFall must lock flush");
  assert.equal(state.pushBlocks[0].x, 4);
  assert.equal(state.pushBlocks[0].z, 2);
  // Robot walks safely over locked block at (4, 2) without falling!
  state.robots.p2.x = 4; state.robots.p2.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 20));
  assert.equal(state.stage, "playing");
  assert.equal(state.robots.p2.falling, false, "Robot must walk safely over sunk bridge block");
});

test("synchronized & mirrored blocks mirror player XY movement, carry teammates, and block lasers", () => {
  const tiles = [];
  for (let x = 0; x < 10; x++) {
    for (let z = 0; z < 6; z++) {
      if (x >= 5 && x <= 7 && z >= 1 && z <= 4) continue; // chasm for sync platform
      tiles.push({ x, z, kind: "standard" });
    }
  }
  let { state, ctx } = makeSandbox({
    tiles,
    syncBlocks: [
      {
        id: "sbPlat", originX: 6, originZ: 2, x: 6, z: 2, prevX: 6, prevZ: 2,
        anchorPlayerX: 1, anchorPlayerZ: 2, linkedSlot: 0, axis: "xy",
        scaleX: -1, scaleZ: -1, minX: 4, maxX: 8, minZ: 1, maxZ: 4,
        role: "platform", linkColor: "#38bdf8"
      },
      {
        id: "sbShield", originX: 4, originZ: 4, x: 4, z: 4, prevX: 4, prevZ: 4,
        anchorPlayerX: 1, anchorPlayerZ: 2, linkedSlot: 0, axis: "z",
        scaleX: 0, scaleZ: 1, minX: 4, maxX: 4, minZ: 1, maxZ: 5,
        role: "shield", linkColor: "#f59e0b"
      }
    ],
    lasers: [
      { id: "lSh", x: 4, z: 0, dir: "south", angleRad: Math.PI / 2, color: "all", colorHex: "#e879f9", active: true, endX: 4, endZ: 6, blockedBy: "edge", segments: [] }
    ]
  });
  state.robots.p1.x = 1; state.robots.p1.z = 2;
  state.robots.p2.x = 6; state.robots.p2.z = 2; // standing on mirrored platform

  // Move p1 (+1, +1) -> mirrored platform shifts (-1, -1) carrying p2! Shield shifts z + 1!
  state.robots.p1.x = 2; state.robots.p1.z = 3;
  ({ state, ctx } = stepTicks(state, ctx, 25));
  assert.ok(state.syncBlocks[0].x < 5.2 && state.syncBlocks[0].z < 1.3, `Expected mirrored XY shift, got (${state.syncBlocks[0].x}, ${state.syncBlocks[0].z})`);
  assert.ok(state.robots.p2.x < 5.3 && state.robots.p2.z < 1.4, "Teammate must ride along on sync platform");
  assert.ok(state.syncBlocks[1].z > 4.6, `Expected shield block Z follow, got ${state.syncBlocks[1].z}`);
  assert.ok(state.lasers[0].endZ < 4.7 && state.lasers[0].blockedBy === "wall", "Sync shield block must stop laser remotely");
});

test("mirrors reflect lasers 90° into laser sensors, rotate on channel, and extend bridges", () => {
  let { state, ctx } = makeSandbox({
    lasers: [
      { id: "lM", x: 1, z: 2, dir: "east", angleRad: 0, color: "red", colorHex: "#ef4444", active: true, endX: 9, endZ: 2, blockedBy: "edge", segments: [] }
    ],
    mirrors: [
      { id: "m1", x: 5, z: 2, orientation: "nw_se", pushable: false, rotatableChannelId: "chFlip", lastChannelActive: false, vx: 0, vz: 0 }
    ],
    laserSensors: [
      { id: "lsS", x: 5, z: 5, channelId: "chGate", colorFilter: "red", linkColor: "#22c55e", powered: false },
      { id: "lsN", x: 5, z: 0, channelId: "chNorth", colorFilter: "red", linkColor: "#38bdf8", powered: false }
    ],
    bridges: [
      { id: "bS", x: 8, z: 4, channelId: "chGate", linkColor: "#22c55e", extended: false, progress: 0 }
    ],
    buttons: [
      { id: "btnFlip", x: 1, z: 4, channelId: "chFlip", colorFilter: null, mode: "toggle", requiredWeight: 1, currentWeight: 0, pressed: false, wasPressed: false, linkColor: "#f59e0b" }
    ]
  });
  ({ state, ctx } = stepTicks(state, ctx, 20));
  assert.equal(state.lasers[0].segments.length, 2, "Laser must bounce into 2 segments");
  assert.equal(state.laserSensors.find((s) => s.id === "lsS").powered, true, "Reflected ray must power south sensor");
  assert.ok(state.bridges[0].progress > 0.9, "Powered laser sensor must extend linked bridge");

  // Flip mirror via toggle button -> now reflects NORTH to lsN!
  state.robots.p2.x = 1; state.robots.p2.z = 4;
  ({ state, ctx } = stepTicks(state, ctx, 5));
  assert.equal(state.mirrors[0].orientation, "ne_sw");
  assert.equal(state.laserSensors.find((s) => s.id === "lsN").powered, true, "Flipped mirror must power north sensor");
  assert.equal(state.laserSensors.find((s) => s.id === "lsS").powered, false);
});

test("multi-weight pressure plate requires 2 entities (2 robots or robot + pushBlock)", () => {
  let { state, ctx } = makeSandbox({
    buttons: [
      { id: "bw2", x: 4, z: 2, channelId: "chW2", colorFilter: null, mode: "hold", requiredWeight: 2, currentWeight: 0, pressed: false, wasPressed: false, linkColor: "#a855f7" }
    ],
    pushBlocks: [
      { id: "pbW", x: 4.3, z: 2, y: 0, vx: 0, vz: 0, vy: 0, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: false, sunk: false, falling: false }
    ]
  });
  // Only 1 pushBlock on plate -> NOT pressed!
  ({ state, ctx } = stepTicks(state, ctx, 5));
  assert.equal(state.buttons[0].currentWeight, 1);
  assert.equal(state.buttons[0].pressed, false);

  // Add 1 robot onto plate -> weight 2 -> PRESSED!
  state.robots.p1.x = 3.6; state.robots.p1.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 5));
  assert.equal(state.buttons[0].currentWeight, 2);
  assert.equal(state.buttons[0].pressed, true);
});

test("mirrored controls zone inverts movement inputs and marks controlsMirrored", () => {
  let { state, ctx } = makeSandbox({
    mirrorZones: [
      { id: "mz1", x: 3, z: 2, invertX: true, invertY: true, active: true }
    ]
  });
  state.robots.p1.x = 3; state.robots.p1.z = 2;
  state = serverGame.handleInput(state, { type: "move", playerId: "p1", moveX: 1, moveY: 0, sentAt: 1 }, ctx);
  ({ state, ctx } = stepTicks(state, ctx, 4));
  assert.equal(state.robots.p1.controlsMirrored, true);
  assert.ok(state.robots.p1.x < 2.95, `Mirrored zone should invert east input to west, got x=${state.robots.p1.x}`);
});

test("one-way energy gate lets robots pass forward (east) but blocks backward (west)", () => {
  let { state, ctx } = makeSandbox({
    oneWayGates: [
      { id: "ow1", x: 4, z: 2, dir: "east", active: true, colorHex: "#38bdf8" }
    ]
  });
  // Forward east pass succeeds
  state.robots.p1.x = 3; state.robots.p1.z = 2;
  state = serverGame.handleInput(state, { type: "move", playerId: "p1", moveX: 1, moveY: 0, sentAt: 1 }, ctx);
  ({ state, ctx } = stepTicks(state, ctx, 30));
  assert.ok(state.robots.p1.x > 4.6, `Expected forward east pass through gate, got x=${state.robots.p1.x}`);

  // Backward west pass is blocked at gate entry
  state.robots.p2.x = 5; state.robots.p2.z = 2;
  state = serverGame.handleInput(state, { type: "move", playerId: "p2", moveX: -1, moveY: 0, sentAt: 2 }, ctx);
  ({ state, ctx } = stepTicks(state, ctx, 35));
  assert.ok(state.robots.p2.x > 4.15, `Expected backward west entry blocked by gate, got x=${state.robots.p2.x}`);
});

test("patrolling laser turret slides along rail while staying solid and active", () => {
  let { state, ctx } = makeSandbox({
    lasers: [
      {
        id: "lPat", x: 3, z: 0, fromX: 3, fromZ: 0, patrolToX: 6, patrolToZ: 0,
        patrolSpeed: 1.0, patrolProgress: 0, patrolDir: 1, dir: "south", angleRad: Math.PI / 2,
        color: "all", colorHex: "#e879f9", active: true, endX: 3, endZ: 6, blockedBy: "edge", segments: []
      }
    ]
  });
  ({ state, ctx } = stepTicks(state, ctx, 20));
  assert.ok(state.lasers[0].x > 4.2, `Expected patrolling laser to move east along rail, got x=${state.lasers[0].x}`);
  assert.ok(state.lasers[0].segments.length === 1);
});

test("proximity blast mines arm, detonate, kill inside blast radius, and chain-arm neighbors", () => {
  let { state, ctx } = makeSandbox({
    mines: [
      { id: "m1", x: 4, z: 2, triggerRadius: 0.65, blastRadius: 1.6, fuseMs: 220, state: "idle", fuseRemainingMs: 0 },
      { id: "m2", x: 5.2, z: 2, triggerRadius: 0.65, blastRadius: 1.6, fuseMs: 500, state: "idle", fuseRemainingMs: 0 }
    ]
  });
  // Arm m1 with p1, step slightly away but still inside blastRadius (dist 1.0 <= 1.6)
  state.robots.p1.x = 4; state.robots.p1.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 2));
  assert.equal(state.mines[0].state, "armed");
  assert.equal(state.mines[1].state, "idle");

  state.robots.p1.x = 3; state.robots.p1.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 10));
  assert.equal(state.mines[0].state, "exploded");
  assert.equal(state.mines[1].state, "armed", "Explosion must chain-arm neighboring mine");
  assert.equal(state.stage, "respawning");
  assert.equal(state.robots.p1.alive, false);
});

// ---------------------------------------------------------------------------
// v4.0 Mechanics Test Suite: Trenches, Phase PushBlocks, Multi-Elevation 0..3, Tightrope Spikes
// ---------------------------------------------------------------------------

test("recessed trench locks bridgeOnFall crates flush while outer void edges drop them into the abyss", () => {
  const tiles = [
    { x: 1, z: 2, kind: "standard" },
    { x: 2, z: 2, kind: "standard" },
    { x: 3, z: 2, kind: "trench" },
    { x: 4, z: 2, kind: "standard" },
    { x: 1, z: 4, kind: "standard" },
    { x: 2, z: 4, kind: "standard" }
  ];
  let { state, ctx } = makeSandbox({
    cols: 6,
    rows: 6,
    tiles,
    pushBlocks: [
      { id: "pbTrench", x: 2.2, z: 2, y: 0, vx: 0, vz: 0, vy: 0, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: true, sunk: false, falling: false },
      { id: "pbAbyss", x: 2.2, z: 4, y: 0, vx: 0, vz: 0, vy: 0, color: "neutral", colorHex: "#94a3b8", bridgeOnFall: true, sunk: false, falling: false }
    ]
  });
  state.robots.p1.x = 1.4; state.robots.p1.z = 2;
  state.robots.p2.x = 1.4; state.robots.p2.z = 4;
  state = serverGame.handleInput(state, { type: "move", playerId: "p1", moveX: 1, moveY: 0, sentAt: 1 }, ctx);
  state = serverGame.handleInput(state, { type: "move", playerId: "p2", moveX: 1, moveY: 0, sentAt: 1 }, ctx);
  ({ state, ctx } = stepTicks(state, ctx, 30));

  const trenchBlk = state.pushBlocks.find((b) => b.id === "pbTrench");
  const abyssBlk = state.pushBlocks.find((b) => b.id === "pbAbyss");
  assert.equal(trenchBlk.sunk, true, "Crate pushed into recessed trench tile must lock flush");
  assert.equal(trenchBlk.x, 3);
  assert.equal(abyssBlk.sunk, false, "Crate pushed off outer map edge must NOT lock as a bridge");
  assert.equal(abyssBlk.falling, true, "Crate pushed off outer map edge must fall into the abyss");
});

test("color-phased pushable block lets matching color pass through while partner pushes it as a bridge", () => {
  const tiles = [
    { x: 0, z: 2, kind: "standard" },
    { x: 1, z: 2, kind: "standard" },
    { x: 2, z: 2, kind: "standard" },
    { x: 3, z: 2, kind: "trench" },
    { x: 4, z: 2, kind: "standard" },
    { x: 0, z: 4, kind: "standard" }
  ];
  let { state, ctx } = makeSandbox({
    cols: 6,
    rows: 6,
    tiles,
    pushBlocks: [
      { id: "pbBlue", x: 2, z: 2, y: 0, vx: 0, vz: 0, vy: 0, color: "neutral", colorHex: "#38bdf8", passThroughColor: "blue", bridgeOnFall: true, sunk: false, falling: false }
    ]
  });
  // 1. Blue drives right THROUGH pbBlue at (2, 2) without moving it!
  state.robots.p1.x = 0; state.robots.p1.z = 4;
  state.robots.p2.x = 1; state.robots.p2.z = 2;
  state = serverGame.handleInput(state, { type: "move", playerId: "p2", moveX: 1, moveY: 0, sentAt: 1 }, ctx);
  ({ state, ctx } = stepTicks(state, ctx, 20));
  assert.ok(state.robots.p2.x > 2.2, `Blue must drive straight through Blue Phase-Block, got x=${state.robots.p2.x}`);
  assert.ok(Math.abs(state.pushBlocks[0].x - 2) < 0.05, "Blue must NOT push a Blue Phase-Block");

  // 2. Red pushes pbBlue east into Trench (3, 2) -> locks flush!
  state.robots.p2.x = 0; state.robots.p2.z = 4;
  state = serverGame.handleInput(state, { type: "move", playerId: "p2", moveX: 0, moveY: 0, sentAt: 2 }, ctx);
  state.robots.p1.x = 1.25; state.robots.p1.z = 2;
  state = serverGame.handleInput(state, { type: "move", playerId: "p1", moveX: 1, moveY: 0, sentAt: 3 }, ctx);
  ({ state, ctx } = stepTicks(state, ctx, 32));
  assert.equal(state.pushBlocks[0].sunk, true, "Red must push Blue Phase-Block into trench as a flush bridge");
  assert.equal(state.pushBlocks[0].x, 3);

  // 3. Red stands safely on sunk pbBlue (3, 2); Blue phases straight through and lands safely on Elevation -1 trench slab!
  state = serverGame.handleInput(state, { type: "move", playerId: "p1", moveX: 0, moveY: 0, sentAt: 4 }, ctx);
  state.robots.p1.x = 3; state.robots.p1.z = 2;
  state.robots.p2.x = 3; state.robots.p2.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 24));
  assert.equal(state.robots.p1.falling, false, "Red must walk safely across sunk Blue Phase-Block");
  assert.ok(Math.abs(state.robots.p1.y) < 0.05, "Red must remain flush at y=0");
  assert.equal(state.robots.p2.alive, true, "Blue must survive landing on Elevation -1 trench floor");
  assert.equal(state.robots.p2.falling, false, "Blue must rest safely on Elevation -1 trench floor");
  assert.ok(Math.abs(state.robots.p2.y + 0.76) < 0.05, `Blue must land at y=-0.76, got ${state.robots.p2.y}`);
});

test("zero chambers contain bombs/mines and hidden betrayal traps replace predictable timed spikes", () => {
  for (const level of ALL_LEVELS) {
    for (const pc of [2, 3, 4]) {
      const variant = resolveLevelForPlayerCount(level.id, pc);
      assert.equal((variant.mines ?? []).length, 0, `${pc}P ${level.id} must have zero mines`);
      const timedSpikes = (variant.spikes ?? []).filter((s) => s.triggerMode === "timed");
      if (level.id === "spike-dance") {
        assert.equal(timedSpikes.length, 4, "spike-dance keeps only s1..s4 as timed rhythm gate");
      } else {
        assert.equal(timedSpikes.length, 0, `${pc}P ${level.id} must not use predictable timed spikes`);
      }
    }
  }
  const tr = resolveLevelForPlayerCount("trap-relay", 2);
  assert.ok(tr.spikes.some((s) => s.id === "trProx" && s.hidden && s.triggerMode === "proximity"));
  assert.ok(tr.spikes.some((s) => s.id === "trBetrayS" && s.hidden && s.triggerMode === "zone"));
  assert.ok(tr.spikes.some((s) => s.id === "trBetrayN" && s.hidden && s.triggerMode === "zone"));
  // Verify #28 ice-foundry solid z=4 divider and #38 prism-cathedral retractable south bridge
  const inf = resolveLevelForPlayerCount("ice-foundry", 2);
  for (const x of [7, 8, 9, 10, 11]) {
    assert.ok(inf.tiles.some((t) => t.x === x && t.z === 4 && t.kind === "wall"), `ice-foundry wall at (${x},4)`);
  }
  const pc = resolveLevelForPlayerCount("prism-cathedral", 2);
  assert.ok(pc.bridges.some((b) => b.id === "pcSouthBr" && b.x === 4 && b.z === 7));
});

test("multi-elevation (0..3) chained lifts reach Tier 3 and isolate hazards by elevation", () => {
  const tiles = [
    { x: 1, z: 2, kind: "standard", elevation: 1 },
    { x: 3, z: 2, kind: "standard", elevation: 2 },
    { x: 5, z: 2, kind: "standard", elevation: 3 },
    { x: 1, z: 4, kind: "standard", elevation: 0 },
    { x: 2, z: 4, kind: "standard", elevation: 0 }
  ];
  let { state, ctx } = makeSandbox({
    cols: 7,
    rows: 6,
    tiles,
    lifts: [
      { id: "l12", x: 2, z: 2, channelId: "chUp", linkColor: "#38bdf8", height: ELEVATION_HEIGHT, fromElevation: 1, toElevation: 2, active: false },
      { id: "l23", x: 4, z: 2, channelId: "chUp", linkColor: "#f472b6", height: ELEVATION_HEIGHT * 2, fromElevation: 2, toElevation: 3, active: false }
    ],
    buttons: [
      { id: "bUp", x: 1, z: 4, channelId: "chUp", colorFilter: null, mode: "hold", requiredWeight: 1, currentWeight: 0, pressed: false, wasPressed: false, linkColor: "#38bdf8", elevation: 0 }
    ],
    spikes: [
      { id: "spElev1", x: 2, z: 4, triggerMode: "channel", hidden: false, active: true, extend: 1, elevation: 1 }
    ]
  });
  // Robot p1 on Tier-2->3 lift at (4, 2, y=2*ELEVATION_HEIGHT); Robot p2 holds (1, 4, elev 0)
  state.robots.p1.x = 4; state.robots.p1.z = 2; state.robots.p1.y = ELEVATION_HEIGHT * 2;
  state.robots.p2.x = 1; state.robots.p2.z = 4; state.robots.p2.y = 0;
  ({ state, ctx } = stepTicks(state, ctx, 30));
  assert.ok(state.lifts.find((l) => l.id === "l23").height >= ELEVATION_HEIGHT * 3 - 0.02, "Tier 2->3 lift must reach 3 * ELEVATION_HEIGHT");
  assert.ok(state.robots.p1.y >= ELEVATION_HEIGHT * 3 - 0.05, "Robot must ride lift to Elevation 3");

  // Standing on (2, 4, elev 0) below an active spike on elevation 1 must NOT kill p2!
  state.robots.p2.x = 2; state.robots.p2.z = 4; state.robots.p2.y = 0;
  ({ state, ctx } = stepTicks(state, ctx, 8));
  assert.equal(state.stage, "playing", "Spike on elevation 1 must not hit robot on elevation 0");
});

test("Chamber 33 (spike-tightrope) kills two cubes crossing coupled zone tiles simultaneously", () => {
  let { state, ctx } = loadLevelState("spike-tightrope", 2);
  // Park stLas off so only zone spikes are tested
  state.channelToggles.chSTLas = true;
  state.robots.p1.x = 4; state.robots.p1.z = 4;
  state.robots.p2.x = 6; state.robots.p2.z = 4;
  ({ state, ctx } = stepTicks(state, ctx, 12));
  assert.equal(state.stage, "respawning", "Occupying coupled tightrope tiles (4,4) and (6,4) together must trigger lethal zone spikes");
});

test("public release ships Marshmallow assets only and exposes no internal setup options", () => {
  const players = makePlayers(2);
  const ctx = makeContext(players, 1000, {}, "de");
  const state = serverGame.startRound(serverGame.createInitialState(ctx), ctx);
  assert.equal(state.graphicsTheme, "marshmallow");
  assert.equal(cubeProtocolManifest.minPlayers, 2);
  assert.equal("minPlayersBySetting" in cubeProtocolManifest, false);

  const fieldIds = cubeProtocolManifest.lobbySetup.fields.map((f) => f.id);
  assert.deepEqual(fieldIds, ["startLevel", "friendlyPush"]);

  const modelsDir = path.resolve(import.meta.dirname, "../public/host/cube-protocol/models");
  const topLevelGlbs = fs.readdirSync(modelsDir, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith(".glb"));
  assert.equal(topLevelGlbs.length, 0, "Expected zero top-level non-Marshmallow GLBs in public main");

  const marshmallowGlbs = fs.readdirSync(path.join(modelsDir, "marshmallow"))
    .filter((name) => name.endsWith(".glb"));
  assert.equal(marshmallowGlbs.length, 21, "Expected all 21 Marshmallow GLB models");
});

test("hintMode checkbox is removed from manifest and cables are permanently disabled", () => {
  const hasHintField = cubeProtocolManifest.lobbySetup.fields.some((f) => f.id === "hintMode");
  assert.equal(hasHintField, false);
  const startField = cubeProtocolManifest.lobbySetup.fields.find((f) => f.id === "startLevel");
  assert.equal(startField.max, 50);

  const players = makePlayers(2);
  const ctx = makeContext(players, 0, { "cubeProtocol.hintMode": "on" }, "de");
  const st = serverGame.startRound(serverGame.createInitialState(ctx), ctx);
  assert.equal(st.hintMode, false);
});

test("neutral switches emit neutral press-event color while colorFilter switches emit player color", () => {
  // #43 blind-switchboard: neutral bsSw5
  let { state: bs, ctx: bsCtx } = loadLevelState("blind-switchboard", 2);
  bs.robots.p1.x = 3;
  bs.robots.p1.z = 5;
  bsCtx = { ...bsCtx, now: bsCtx.now + 33 };
  bs = serverGame.tick(bs, 33, bsCtx);
  assert.equal(bs.lastEvent?.kind, "button");
  assert.equal(bs.lastEvent?.colorHex, "#cbd5e1");

  // #45 trust-exercise: Blue-only teSwBlue
  let { state: te, ctx: teCtx } = loadLevelState("trust-exercise", 2);
  te.robots.p2.x = 2;
  te.robots.p2.z = 5;
  teCtx = { ...teCtx, now: teCtx.now + 33 };
  te = serverGame.tick(te, 33, teCtx);
  assert.equal(te.lastEvent?.kind, "button");
  assert.equal(te.lastEvent?.colorHex, "#38bdf8");
});

test("Paradox traps and decoys snap shut in #43 blind-switchboard and #48 the-echo-room", () => {
  // #43: pressing decoy bsSw1 (3,1) activates hidden trap spikes bsTrapA & bsTrapB
  let { state: bs, ctx: bsCtx } = loadLevelState("blind-switchboard", 2);
  bs.robots.p1.x = 3;
  bs.robots.p1.z = 1;
  bs.robots.p2.x = 1;
  bs.robots.p2.z = 4;
  bsCtx = { ...bsCtx, now: bsCtx.now + 33 };
  bs = serverGame.tick(bs, 33, bsCtx);
  assert.equal(bs.spikes.find((s) => s.id === "bsTrapA")?.active, true);
  assert.equal(bs.spikes.find((s) => s.id === "bsTrapB")?.active, true);

  // #48: toggling ecSw1 (2,1) turns OFF mirrorZones AND wakes dormant sentinel ecSent
  let { state: ec, ctx: ecCtx } = loadLevelState("the-echo-room", 2);
  ecCtx = { ...ecCtx, now: ecCtx.now + 33 };
  ec = serverGame.tick(ec, 33, ecCtx);
  assert.equal(ec.mirrorZones.every((mz) => mz.active), true);
  assert.equal(ec.lasers.find((l) => l.id === "ecSent")?.active, false);
  ec.robots.p1.x = 2;
  ec.robots.p1.z = 1;
  ecCtx = { ...ecCtx, now: ecCtx.now + 33 };
  ec = serverGame.tick(ec, 33, ecCtx);
  assert.equal(ec.mirrorZones.every((mz) => !mz.active), true);
  assert.equal(ec.lasers.find((l) => l.id === "ecSent")?.active, true);

  // #48: toggling ecSw2 (2,3) on a fresh run arms hidden spike ecLiftSpk directly on the lift
  let { state: ec2, ctx: ec2Ctx } = loadLevelState("the-echo-room", 2);
  ec2.robots.p1.x = 2;
  ec2.robots.p1.z = 3;
  ec2Ctx = { ...ec2Ctx, now: ec2Ctx.now + 33 };
  ec2 = serverGame.tick(ec2, 33, ec2Ctx);
  assert.equal(ec2.spikes.find((s) => s.id === "ecLiftSpk")?.active, true);
});

// ---------------------------------------------------------------------------
// v4.6 Mechanics Tests: andGroup, pulseMs bursts, #49 blind orbit, #50 twin shields
// ---------------------------------------------------------------------------

test("andGroup plates require every plate in the group to be pressed simultaneously", () => {
  let { state, ctx } = loadLevelState("weight-lock", 2);
  const wlB1 = () => state.bridges.find((b) => b.id === "wlB1");
  // Pressing only 1 of 2 plates in wlWest keeps bridge retracted
  state.robots.p1.x = 2;
  state.robots.p1.z = 2;
  ({ state, ctx } = stepTicks(state, ctx, 10));
  assert.equal(wlB1().extended, false, "1/2 AND plates must NOT extend bridge");

  // Pressing both wlL1(2,2) and wlL2(2,4) extends bridge
  state.robots.p2.x = 2;
  state.robots.p2.z = 4;
  ({ state, ctx } = stepTicks(state, ctx, 15));
  assert.equal(wlB1().extended, true, "2/2 AND plates must extend bridge");
});

test("pulseMs channel spikes erupt briefly on toggle edge and retract automatically", () => {
  let { state, ctx } = loadLevelState("ice-foundry", 2);
  const burst = () => state.spikes.find((s) => s.id === "ifBurst_9_2");
  assert.equal(burst().active, false);

  // Trigger ifLasBtn (7, 5)
  state.robots.p2.x = 7;
  state.robots.p2.z = 5;
  ({ state, ctx } = stepTicks(state, ctx, 3));
  assert.equal(burst().active, true, "9-tile NE spike burst must fire immediately on toggle");

  // After ~1.4 s (42 ticks @ 33 ms), pulseMs (1250 ms) expires and spikes retract
  ({ state, ctx } = stepTicks(state, ctx, 42));
  assert.equal(burst().active, false, "Momentary burst spike must retract after pulseMs");
});

test("Chamber 49 (blind-orbit) uses invisible square-orbit waypoints around the central wall", () => {
  let { state, ctx } = loadLevelState("blind-orbit", 2);
  const north = () => state.movers.find((m) => m.id === "boNorth");
  assert.equal(north().hideRail, true);
  assert.equal(north().waypoints?.length, 4);

  // Move Blue clear of Red's x=1 rail so robot-robot collision cannot nudge p1.z
  state.robots.p2.x = 0; state.robots.p2.z = 4;
  // Red at z=1 -> dock (3,3)
  state.robots.p1.x = 1; state.robots.p1.z = 1;
  ({ state, ctx } = stepTicks(state, ctx, 10));
  assert.ok(Math.hypot(north().x - 3, north().z - 3) < 0.15);

  // Red walks through z=1+4/3 (t=1/3) -> exact corner (3,1)
  state.robots.p1.z = 1 + 4 / 3;
  ({ state, ctx } = stepTicks(state, ctx, 45));
  assert.ok(Math.hypot(north().x - 3, north().z - 1) < 0.25, `Expected corner (3,1), got (${north().x.toFixed(2)},${north().z.toFixed(2)})`);

  // Red walks through z=1+8/3 (t=2/3) -> exact corner (7,1)
  state.robots.p1.z = 1 + 8 / 3;
  ({ state, ctx } = stepTicks(state, ctx, 45));
  assert.ok(Math.hypot(north().x - 7, north().z - 1) < 0.25, `Expected corner (7,1), got (${north().x.toFixed(2)},${north().z.toFixed(2)})`);

  // Red at z=5 -> dock (7,3)
  state.robots.p1.z = 5;
  ({ state, ctx } = stepTicks(state, ctx, 45));
  assert.ok(Math.hypot(north().x - 7, north().z - 3) < 0.15);
});

test("Chamber 50 (twin-puppets) solid synced shield blocks lasers and knocks careless teammate off bridge", () => {
  let { state, ctx } = loadLevelState("twin-puppets", 2);
  assert.equal(state.syncBlocks.length, 2);

  // Red at spawn (1,2) keeps tpBlkRed blocking tpLasR at (5,5); Blue crosses south to x=3 -> tpBlkBlue blocks tpLasB at (7,1)
  state.robots.p2.x = 3; state.robots.p2.z = 4;
  ({ state, ctx } = stepTicks(state, ctx, 20));
  assert.equal(state.stage, "playing");
  const blkBlue = state.syncBlocks.find((b) => b.id === "tpBlkBlue");
  assert.ok(Math.abs(blkBlue.x - 7) < 0.15, `Expected tpBlkBlue at x=7, got ${blkBlue.x}`);

  // Blue pushes south to z=5 -> tpBlkBlue slides onto z=2 and shoves Red standing at (7,2) into the abyss!
  state.robots.p1.x = 7; state.robots.p1.z = 2;
  state.robots.p2.x = 3; state.robots.p2.z = 5;
  ({ state, ctx } = stepTicks(state, ctx, 30));
  assert.ok(Math.abs(state.syncBlocks.find((b) => b.id === "tpBlkBlue").z - 2) < 0.02);
  assert.equal(state.robots.p1.falling, true, "Solid synced shield sliding onto north walkway must knock Red off");
  assert.ok(state.robots.p1.z > 2.4 && state.robots.p1.y < -0.5, `Expected Red falling south off bridge, got z=${state.robots.p1.z.toFixed(2)} y=${state.robots.p1.y.toFixed(2)}`);
});
