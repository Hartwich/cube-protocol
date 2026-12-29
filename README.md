# Cube Protocol

3D co-op puzzle game for 2–4 players in Open Party Lab. Guide cute Marshmallow cubes across floating test chambers, shield teammates from lasers, coordinate switches, bridges, mirrors, and lifts, and lock onto your goal pads together.

![In-game screenshot](docs/screenshots/host.png)

## Features

- **2–4 players** on a shared host screen using phones as controllers
- **50 handcrafted test chambers** with bespoke **2-, 3-, and 4-player variants** (150 layouts total)
- **Selectable starting chamber** (plays continuously through Chamber 50) and optional **friendly cube pushing**
- **Marshmallow 3D art set** authored in Blender (21 GLB models with high-contrast floors, floating spinning goal markers, and Performance Mode support)
- **Rich co-op mechanics:** color-matched & barrier lasers, tracking & linked-rotation turrets, mirrors & optical sensors, hold/toggle/AND-linked pressure plates, retractable bridges, hidden zone & pulse spikes, crumble tiles, conveyors, ice, edge-triggered teleporters, multi-elevation lifts (4 tiers), pushable & phase crates, synchronized blocks, one-way gates, and mirrored control zones
- **Localization:** full 5-language support (`de`, `en`, `es`, `fr`, `pt-BR`) across catalog, setup, host UI, and chamber AI quips
- **Responsive joystick controls:** adaptive portrait/landscape virtual stick with Ping and majority Reset Vote buttons plus procedural Web Audio SFX

## Run Through Open Party Lab

This repo is not a standalone app. Run it through the Open Party Lab platform:

```text
Open-Party-Lab/
  local-games/
    cube-protocol/
```

From the platform root:

```bash
npm install
npm run games:sync-local
npm run dev:all
```

## Package Entrypoints

- `@open-party-lab/game-cube-protocol/manifest`
- `@open-party-lab/game-cube-protocol/protocol`
- `@open-party-lab/game-cube-protocol/server`
- `@open-party-lab/game-cube-protocol/host`
- `@open-party-lab/game-cube-protocol/controller`

## Development Checks

```bash
npm install
npm run typecheck
npm run build
npm test
```

## Art & License

All 3D models under `public/host/cube-protocol/models/marshmallow/` were created in Blender specifically for this project. No third-party brands, logos, or stock assets are used.

Code is licensed under the Apache License 2.0.
