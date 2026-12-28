import * as THREE from "three";
import type { CubeAssetKey } from "./AssetLoader.js";
import type { BackdropHandle } from "./BackdropBuilder.js";

/**
 * Creates a centered, softly beveled cushion-box geometry (pillowy marshmallow / biscuit profile).
 */
function createRoundedBoxGeo(
  width: number,
  height: number,
  depth: number,
  bevelRadius = 0.08,
  bevelSegments = 3
): THREE.BufferGeometry {
  const r = Math.min(bevelRadius, width * 0.32, depth * 0.32, height * 0.35);
  const innerW = Math.max(0.02, width - r * 2);
  const innerD = Math.max(0.02, depth - r * 2);
  const hw = innerW * 0.5;
  const hd = innerD * 0.5;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const extrudeDepth = Math.max(0.01, height - r * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelSegments,
    steps: 1,
    bevelSize: r,
    bevelThickness: r,
    curveSegments: 8
  });

  // Orient extrusion axis along Y and center around origin
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    const center = new THREE.Vector3();
    geo.boundingBox.getCenter(center);
    geo.translate(-center.x, -center.y, -center.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a plump, puffy marshmallow cylinder with soft bulging waist & pillowy top/bottom rims.
 */
function createPuffyMarshmallowGeo(
  radius = 0.34,
  height = 0.68,
  radialSegments = 24
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const halfH = height * 0.5;
  const bevel = Math.min(radius * 0.32, height * 0.22);

  // Bottom center -> bottom rounded lip -> gently puffed barrel -> top rounded lip -> top center
  pts.push(new THREE.Vector2(0.001, -halfH));
  pts.push(new THREE.Vector2(radius * 0.68, -halfH));
  for (let i = 1; i <= 5; i++) {
    const t = i / 5;
    const ang = -Math.PI / 2 + t * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        radius - bevel + Math.cos(ang) * bevel,
        -halfH + bevel + Math.sin(ang) * bevel
      )
    );
  }
  // Gentle soft waist puff
  pts.push(new THREE.Vector2(radius * 1.045, -height * 0.14));
  pts.push(new THREE.Vector2(radius * 1.055, 0));
  pts.push(new THREE.Vector2(radius * 1.04, height * 0.16));
  for (let i = 0; i <= 5; i++) {
    const t = i / 5;
    const ang = t * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        radius - bevel + Math.cos(ang) * bevel,
        halfH - bevel + Math.sin(ang) * bevel
      )
    );
  }
  pts.push(new THREE.Vector2(radius * 0.62, halfH + 0.015));
  pts.push(new THREE.Vector2(0.001, halfH + 0.02));

  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an unoptimized raw THREE.Group for the Marshmallow graphics set.
 * Uses the exact same semantic material names (`Mat_BotChassis`, `Mat_ChannelGlow`, etc.)
 * and animated child names (`PlateCap`, `SpikesMesh`) expected by the renderer so all
 * animations, color tinting, instancing, and Performance Mode Lambert conversion work seamlessly.
 */
export function buildMarshmallowTemplate(key: CubeAssetKey): THREE.Group {
  const g = new THREE.Group();
  g.name = `Marshmallow_${key}`;

  switch (key) {
    case "cube_bot": {
      // Soft velvety vanilla marshmallow body
      const mallowWhiteMat = new THREE.MeshStandardMaterial({
        name: "Mat_MallowWhite",
        color: "#fffbf5",
        roughness: 0.78,
        metalness: 0.02
      });
      // Colored candy-frosting dip & collar (tinted per player color!)
      const frostingMat = new THREE.MeshStandardMaterial({
        name: "Mat_BotChassis",
        color: "#ffffff",
        roughness: 0.28,
        metalness: 0.04
      });
      // Glowing sugar pearl crown (tinted + emissive per player color)
      const crownGlowMat = new THREE.MeshStandardMaterial({
        name: "Mat_BotCoreGlow",
        color: "#ffffff",
        emissive: "#ffffff",
        emissiveIntensity: 1.9,
        roughness: 0.2,
        metalness: 0.05
      });
      const eyeDarkMat = new THREE.MeshStandardMaterial({
        name: "Mat_MallowEyeDark",
        color: "#2b1914",
        roughness: 0.14,
        metalness: 0.12
      });
      const eyeShineMat = new THREE.MeshBasicMaterial({
        name: "Mat_MallowEyeShine",
        color: "#ffffff"
      });
      const cheekMat = new THREE.MeshStandardMaterial({
        name: "Mat_MallowCheek",
        color: "#fda4af",
        roughness: 0.65,
        metalness: 0.0
      });
      const footMat = new THREE.MeshStandardMaterial({
        name: "Mat_MallowFoot",
        color: "#f3c693",
        roughness: 0.68,
        metalness: 0.02
      });

      // Plump marshmallow torso
      const body = new THREE.Mesh(createPuffyMarshmallowGeo(0.32, 0.64, 24), mallowWhiteMat);
      body.position.y = 0.37;
      g.add(body);

      // Colored candy-glaze dipping cap over the top of the marshmallow
      const glazeCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.335, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
        frostingMat
      );
      glazeCap.scale.set(1, 0.52, 1);
      glazeCap.position.y = 0.56;
      g.add(glazeCap);

      // Playful glossy frosting drips around the top rim (leaving the +X face clear!)
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * Math.PI * 2 + 0.35;
        // Keep drips shorter over the front eyes (+X)
        const isFront = Math.cos(ang) > 0.55;
        const dripR = isFront ? 0.055 : 0.072;
        const dripLen = isFront ? 1.05 : 1.45 + (i % 2) * 0.35;
        const drip = new THREE.Mesh(new THREE.SphereGeometry(dripR, 10, 8), frostingMat);
        drip.scale.set(0.9, dripLen, 0.9);
        drip.position.set(
          Math.cos(ang) * 0.315,
          isFront ? 0.56 : 0.52 - (i % 2) * 0.03,
          Math.sin(ang) * 0.315
        );
        g.add(drip);
      }

      // Colored candy ribbon collar around lower waist for crisp overhead color readability
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.058, 10, 24), frostingMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.16;
      g.add(collar);

      // Glowing sugar pearl bobble crown on top
      const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.034, 8, 18), crownGlowMat);
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.y = 0.72;
      const crownPearl = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), crownGlowMat);
      crownPearl.position.y = 0.78;
      g.add(crownRing, crownPearl);

      // Cute glossy cocoa-drop eyes on the +X face
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), eyeDarkMat);
        eye.scale.set(0.65, 1.15, 0.95);
        eye.position.set(0.325, 0.41, side * 0.115);
        g.add(eye);

        const shine = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeShineMat);
        shine.position.set(0.352, 0.435, side * 0.115 - 0.018);
        g.add(shine);

        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), cheekMat);
        cheek.scale.set(0.55, 0.65, 1.15);
        cheek.position.set(0.322, 0.335, side * 0.178);
        g.add(cheek);
      }

      // Tiny happy cocoa smile curve
      const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.052, 0.014, 6, 12, Math.PI),
        eyeDarkMat
      );
      smile.rotation.y = Math.PI / 2;
      smile.rotation.z = Math.PI;
      smile.position.set(0.338, 0.345, 0);
      g.add(smile);

      // Two chubby biscuit feet peeking beneath
      for (const side of [-1, 1]) {
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), footMat);
        foot.scale.set(1.2, 0.65, 0.95);
        foot.position.set(0.05, 0.055, side * 0.155);
        g.add(foot);
      }
      break;
    }

    case "tile_standard": {
      // Warm toasted golden graham-biscuit top + dark cocoa rim so white marshmallow buddies pop!
      const cushionMat = new THREE.MeshStandardMaterial({
        name: "Mat_TileTop",
        color: "#c4854f",
        roughness: 0.72,
        metalness: 0.02
      });
      const creamRimMat = new THREE.MeshStandardMaterial({
        name: "Mat_MallowTileRim",
        color: "#f3c693",
        roughness: 0.6,
        metalness: 0.02
      });
      const biscuitBaseMat = new THREE.MeshStandardMaterial({
        name: "Mat_BiscuitBase",
        color: "#5c3322",
        roughness: 0.74,
        metalness: 0.02
      });

      const topCushion = new THREE.Mesh(createRoundedBoxGeo(0.95, 0.18, 0.95, 0.075, 2), cushionMat);
      topCushion.position.y = -0.09;
      const fillingBand = new THREE.Mesh(createRoundedBoxGeo(0.91, 0.08, 0.91, 0.035, 2), creamRimMat);
      fillingBand.position.y = -0.2;
      const biscuitBase = new THREE.Mesh(createRoundedBoxGeo(0.94, 0.18, 0.94, 0.055, 2), biscuitBaseMat);
      biscuitBase.position.y = -0.32;
      g.add(topCushion, fillingBand, biscuitBase);
      break;
    }

    case "wall_pillar": {
      // Stacked chocolate-wafer, toasted-ivory marshmallow, and deep berry icing block!
      const cocoaWaferMat = new THREE.MeshStandardMaterial({
        name: "Mat_CocoaWafer",
        color: "#542d1e",
        roughness: 0.7,
        metalness: 0.04
      });
      const wallMallowMat = new THREE.MeshStandardMaterial({
        name: "Mat_WallPanel",
        color: "#f2dec6",
        roughness: 0.74,
        metalness: 0.02
      });
      const berryCapMat = new THREE.MeshStandardMaterial({
        name: "Mat_BerryIcing",
        color: "#e11d48",
        roughness: 0.24,
        metalness: 0.04
      });

      const bottomWafer = new THREE.Mesh(createRoundedBoxGeo(0.94, 0.24, 0.94, 0.06, 2), cocoaWaferMat);
      bottomWafer.position.y = 0.12;
      const mallowMid = new THREE.Mesh(createRoundedBoxGeo(0.92, 0.56, 0.92, 0.12, 3), wallMallowMat);
      mallowMid.position.y = 0.5;
      const icingTop = new THREE.Mesh(createRoundedBoxGeo(0.95, 0.22, 0.95, 0.09, 2), berryCapMat);
      icingTop.position.y = 0.88;
      // Cute cream dollop peak on top
      const dollop = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), wallMallowMat);
      dollop.scale.set(1.2, 0.55, 1.2);
      dollop.position.y = 1.01;
      g.add(bottomWafer, mallowMid, icingTop, dollop);
      break;
    }

    case "tile_moving": {
      // Floating warm honey-caramel biscuit pad with glowing icing channel band
      const waferDeckMat = new THREE.MeshStandardMaterial({
        name: "Mat_MoverDeck",
        color: "#b06d38",
        roughness: 0.66,
        metalness: 0.04
      });
      const mallowTrimMat = new THREE.MeshStandardMaterial({
        name: "Mat_MoverMallow",
        color: "#fff8f0",
        roughness: 0.7,
        metalness: 0.02
      });
      const channelMat = new THREE.MeshStandardMaterial({
        name: "Mat_ChannelGlow",
        color: "#ffffff",
        emissive: "#ffffff",
        emissiveIntensity: 1.8,
        roughness: 0.25,
        metalness: 0.05
      });

      const deck = new THREE.Mesh(createRoundedBoxGeo(0.93, 0.22, 0.93, 0.08, 2), waferDeckMat);
      deck.position.y = -0.14;
      const topPad = new THREE.Mesh(createRoundedBoxGeo(0.76, 0.06, 0.76, 0.03, 2), mallowTrimMat);
      topPad.position.y = -0.02;
      const glowBand = new THREE.Mesh(createRoundedBoxGeo(0.96, 0.07, 0.96, 0.035, 2), channelMat);
      glowBand.position.y = -0.13;
      g.add(deck, topPad, glowBand);
      break;
    }

    case "goal_pad": {
      // Scalloped frosted sugar-cookie target pad with luminous jelly star center
      const cookieMat = new THREE.MeshStandardMaterial({
        name: "Mat_GoalCookie",
        color: "#eab377",
        roughness: 0.72,
        metalness: 0.02
      });
      const pearlMat = new THREE.MeshStandardMaterial({
        name: "Mat_GoalPearl",
        color: "#fffbf5",
        roughness: 0.35,
        metalness: 0.04
      });
      const jellyMat = new THREE.MeshStandardMaterial({
        name: "Mat_GoalGlow",
        color: "#ffffff",
        emissive: "#ffffff",
        emissiveIntensity: 1.9,
        roughness: 0.22,
        metalness: 0.05
      });

      const cookieBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.47, 0.05, 20), cookieMat);
      cookieBase.position.y = 0.025;
      g.add(cookieBase);

      // 10 cute frosting pearls forming a scalloped edge
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), pearlMat);
        pearl.scale.set(1, 0.65, 1);
        pearl.position.set(Math.cos(ang) * 0.41, 0.055, Math.sin(ang) * 0.41);
        g.add(pearl);
      }

      const jellyCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.045, 20), jellyMat);
      jellyCenter.position.y = 0.045;
      g.add(jellyCenter);
      break;
    }

    case "pressure_plate": {
      // Golden biscuit tart base + bouncy glossy gumdrop candy cap (`PlateCap`)
      const baseMat = new THREE.MeshStandardMaterial({
        name: "Mat_SwitchBase",
        color: "#d99b66",
        roughness: 0.68,
        metalness: 0.03
      });
      const capMat = new THREE.MeshStandardMaterial({
        name: "Mat_SwitchGlow",
        color: "#ffffff",
        emissive: "#ffffff",
        emissiveIntensity: 1.7,
        roughness: 0.2,
        metalness: 0.05
      });
      const icingRingMat = new THREE.MeshStandardMaterial({
        name: "Mat_SwitchIcing",
        color: "#fff7ed",
        roughness: 0.45,
        metalness: 0.02
      });

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.44, 0.065, 18), baseMat);
      base.position.y = 0.032;
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 20), icingRingMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.065;

      const capGroup = new THREE.Group();
      capGroup.name = "PlateCap";
      capGroup.position.y = 0.095;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
        capMat
      );
      dome.scale.set(1, 0.62, 1);
      dome.position.y = -0.02;
      capGroup.add(dome);
      g.add(base, trim, capGroup);
      break;
    }

    case "spike_trap": {
      // Cocoa caramel tray + 4 glossy candy-cane / sour-crystal spikes (`SpikesMesh`)
      const trayMat = new THREE.MeshStandardMaterial({
        name: "Mat_TrapBase",
        color: "#7c4a32",
        roughness: 0.62,
        metalness: 0.05
      });
      const rimMat = new THREE.MeshStandardMaterial({
        name: "Mat_TrapRim",
        color: "#fbbf24",
        roughness: 0.5,
        metalness: 0.06
      });
      const spikeMat = new THREE.MeshStandardMaterial({
        name: "Mat_SpikeBlade",
        color: "#f43f5e",
        emissive: "#be123c",
        emissiveIntensity: 0.25,
        roughness: 0.22,
        metalness: 0.1
      });
      const stripeMat = new THREE.MeshStandardMaterial({
        name: "Mat_SpikeStripe",
        color: "#fff1f2",
        roughness: 0.3,
        metalness: 0.04
      });

      const tray = new THREE.Mesh(createRoundedBoxGeo(0.88, 0.06, 0.88, 0.03, 2), trayMat);
      tray.position.y = 0.03;
      const border = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.024, 6, 4), rimMat);
      border.rotation.x = Math.PI / 2;
      border.rotation.z = Math.PI / 4;
      border.position.y = 0.062;

      const spikes = new THREE.Group();
      spikes.name = "SpikesMesh";
      for (const [ox, oz] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.52, 12), spikeMat);
        cone.position.set(ox, 0.26, oz);
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 6, 12), stripeMat);
        stripe.rotation.x = Math.PI / 2;
        stripe.position.set(ox, 0.19, oz);
        const stripe2 = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.015, 6, 12), stripeMat);
        stripe2.rotation.x = Math.PI / 2;
        stripe2.position.set(ox, 0.34, oz);
        spikes.add(cone, stripe, stripe2);
      }
      g.add(tray, border, spikes);
      break;
    }

    case "laser_turret": {
      // Cute pastel marshmallow-cannon turret on a caramel swivel pedestal
      const pedMat = new THREE.MeshStandardMaterial({
        name: "Mat_TurretPed",
        color: "#d99b66",
        roughness: 0.65,
        metalness: 0.04
      });
      const bodyMat = new THREE.MeshStandardMaterial({
        name: "Mat_TurretBody",
        color: "#f5e6ff",
        roughness: 0.42,
        metalness: 0.06
      });
      const barrelMat = new THREE.MeshStandardMaterial({
        name: "Mat_TurretBarrel",
        color: "#fbcfe8",
        roughness: 0.35,
        metalness: 0.08
      });
      const lensMat = new THREE.MeshStandardMaterial({
        name: "Mat_LaserLens",
        color: "#ffffff",
        emissive: "#ffffff",
        emissiveIntensity: 3.0,
        roughness: 0.15,
        metalness: 0.05
      });

      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.14, 18), pedMat);
      ped.position.y = 0.07;

      const dome = new THREE.Mesh(createPuffyMarshmallowGeo(0.28, 0.48, 20), bodyMat);
      dome.position.y = 0.38;

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.32, 16), barrelMat);
      barrel.rotation.z = -Math.PI / 2;
      barrel.position.set(0.22, 0.44, 0);

      const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.028, 8, 16), bodyMat);
      muzzleRing.rotation.y = Math.PI / 2;
      muzzleRing.position.set(0.36, 0.44, 0);

      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), lensMat);
      lens.position.set(0.37, 0.44, 0);

      g.add(ped, dome, barrel, muzzleRing, lens);
      break;
    }

    case "lab_frame": {
      const m = new THREE.Mesh(
        createPuffyMarshmallowGeo(0.45, 4.4, 16),
        new THREE.MeshStandardMaterial({
          name: "Mat_MallowPillar",
          color: "#fce7f3",
          roughness: 0.78,
          metalness: 0.02
        })
      );
      m.position.y = 2.2;
      g.add(m);
      break;
    }

    case "trench_tile": {
      const m = new THREE.Mesh(
        createRoundedBoxGeo(0.96, 0.14, 0.96, 0.04, 2),
        new THREE.MeshStandardMaterial({ name: "Mat_CocoaFudge", color: "#5c3322", roughness: 0.65 })
      );
      m.position.y = -0.82;
      g.add(m);
      break;
    }
    case "crumble_tile": {
      const m = new THREE.Mesh(
        createRoundedBoxGeo(0.92, 0.24, 0.92, 0.05, 2),
        new THREE.MeshStandardMaterial({ name: "Mat_CrumbleSlab", color: "#9a5324", roughness: 0.7 })
      );
      m.position.y = -0.12;
      g.add(m);
      break;
    }
    case "conveyor_tile": {
      const m = new THREE.Mesh(
        createRoundedBoxGeo(0.95, 0.22, 0.95, 0.04, 2),
        new THREE.MeshStandardMaterial({ name: "Mat_StrawberryBelt", color: "#9d174d", roughness: 0.38 })
      );
      m.position.y = -0.11;
      g.add(m);
      break;
    }
    case "ice_tile": {
      const m = new THREE.Mesh(
        createRoundedBoxGeo(0.95, 0.28, 0.95, 0.06, 2),
        new THREE.MeshStandardMaterial({ name: "Mat_IceCrystal", color: "#38bdf8", roughness: 0.08, transparent: true, opacity: 0.84 })
      );
      m.position.y = -0.14;
      g.add(m);
      break;
    }
    case "push_crate": {
      const body = new THREE.Mesh(
        createRoundedBoxGeo(0.84, 0.76, 0.84, 0.08, 2),
        new THREE.MeshStandardMaterial({ name: "Mat_CaramelWafer", color: "#d98f4e", roughness: 0.62 })
      );
      body.position.y = 0.38;
      const trim = new THREE.Mesh(
        createRoundedBoxGeo(0.86, 0.08, 0.86, 0.03, 1),
        new THREE.MeshStandardMaterial({ name: "Mat_CrateTrim", color: "#fde68a", emissive: "#fde68a", emissiveIntensity: 1.0 })
      );
      trim.position.y = 0.62;
      g.add(body, trim);
      break;
    }
    case "phase_crate": {
      const body = new THREE.Mesh(
        createRoundedBoxGeo(0.82, 0.74, 0.82, 0.1, 2),
        new THREE.MeshStandardMaterial({ name: "Mat_PhaseBody", color: "#60a5fa", transparent: true, opacity: 0.5 })
      );
      body.position.y = 0.38;
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ name: "Mat_PhaseCore", color: "#bfdbfe", emissive: "#93c5fd", emissiveIntensity: 2.0 })
      );
      core.position.y = 0.38;
      g.add(body, core);
      break;
    }
    case "sync_shield": {
      const body = new THREE.Mesh(
        createRoundedBoxGeo(0.84, 0.78, 0.84, 0.08, 2),
        new THREE.MeshStandardMaterial({ name: "Mat_Gingerbread", color: "#b97042", roughness: 0.7 })
      );
      body.position.y = 0.39;
      const band = new THREE.Mesh(
        createRoundedBoxGeo(0.86, 0.1, 0.86, 0.03, 1),
        new THREE.MeshStandardMaterial({ name: "Mat_ChannelGlow", color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 1.8 })
      );
      band.position.y = 0.45;
      g.add(body, band);
      break;
    }
    case "mirror_unit": {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.46, 0.1, 16),
        new THREE.MeshStandardMaterial({ name: "Mat_CaramelWafer", color: "#d98f4e", roughness: 0.6 })
      );
      base.position.y = 0.05;
      const prism = new THREE.Group();
      prism.name = "MirrorPrism";
      const pane = new THREE.Mesh(
        createRoundedBoxGeo(0.76, 0.6, 0.075, 0.02, 1),
        new THREE.MeshStandardMaterial({ name: "Mat_MirrorGlass", color: "#fff1f2", emissive: "#f9a8d4", emissiveIntensity: 0.45, metalness: 0.7, roughness: 0.06 })
      );
      pane.position.y = 0.49;
      prism.add(pane);
      g.add(base, prism);
      break;
    }
    case "laser_sensor": {
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.44, 0.24, 16),
        new THREE.MeshStandardMaterial({ name: "Mat_CocoaWafer", color: "#6e3f28", roughness: 0.65 })
      );
      ped.position.y = 0.12;
      const orb = new THREE.Group();
      orb.name = "SensorOrb";
      orb.position.y = 0.52;
      orb.add(new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.21, 0),
        new THREE.MeshStandardMaterial({ name: "Mat_SensorOrb", color: "#fbcfe8", emissive: "#f472b6", emissiveIntensity: 0.7 })
      ));
      const ring = new THREE.Group();
      ring.name = "SensorRing";
      ring.position.y = 0.52;
      ring.add(new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.032, 8, 24),
        new THREE.MeshStandardMaterial({ name: "Mat_ChannelGlow", color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 1.8 })
      ));
      g.add(ped, orb, ring);
      break;
    }
    case "one_way_gate": {
      const bar = new THREE.Mesh(
        createRoundedBoxGeo(0.16, 0.12, 0.98, 0.04, 1),
        new THREE.MeshStandardMaterial({ name: "Mat_CaramelWafer", color: "#d98f4e", roughness: 0.58 })
      );
      bar.position.set(-0.4, 0.88, 0);
      g.add(bar);
      break;
    }
    case "blast_mine": {
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 16, 12),
        new THREE.MeshStandardMaterial({ name: "Mat_CocoaFudge", color: "#4a2719", roughness: 0.48 })
      );
      body.position.y = 0.14;
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 12, 10),
        new THREE.MeshStandardMaterial({ name: "Mat_MineBeacon", color: "#ef4444", emissive: "#ef4444", emissiveIntensity: 2.0 })
      );
      beacon.position.y = 0.35;
      g.add(body, beacon);
      break;
    }
    case "teleporter_pad": {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.44, 0.46, 0.07, 24),
        new THREE.MeshStandardMaterial({ name: "Mat_MallowWhite", color: "#fffbf5", roughness: 0.72 })
      );
      base.position.y = 0.035;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.3, 0.026, 8, 24),
        new THREE.MeshStandardMaterial({ name: "Mat_ChannelGlow", color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 1.8 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.07;
      g.add(base, ring);
      break;
    }
  }

  return g;
}

function createPastelCloudSeaTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#fce7f3";
  ctx.fillRect(0, 0, size, size);

  // Soft overlapping cotton-candy circles
  const palette = [
    "rgba(255, 251, 245, 0.55)",
    "rgba(254, 215, 170, 0.35)",
    "rgba(224, 242, 254, 0.42)",
    "rgba(245, 208, 254, 0.38)"
  ];
  for (let i = 0; i < 42; i++) {
    const x = ((i * 97) % size);
    const y = ((i * 151) % size);
    const r = 42 + (i % 5) * 22;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0, palette[i % palette.length]);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSugarSparkleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.4, "rgba(254, 240, 138, 0.75)");
  grad.addColorStop(1, "rgba(251, 207, 232, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Dreamy Cotton-Candy & Giant Floating Marshmallow Sky Backdrop.
 */
export function buildMarshmallowBackdrop(
  centerX: number,
  centerZ: number,
  gridCols: number,
  gridRows: number,
  performanceMode = false
): BackdropHandle {
  const group = new THREE.Group();
  const ownedGeoms: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTex: THREE.Texture[] = [];

  const track = <G extends THREE.BufferGeometry, M extends THREE.Material>(mesh: THREE.Mesh<G, M>) => {
    ownedGeoms.push(mesh.geometry);
    ownedMats.push(mesh.material);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    return mesh;
  };

  const span = Math.max(gridCols, gridRows * 1.2);

  // 1. Bright Pastel Cotton-Candy Sky Dome
  const skyGeo = new THREE.SphereGeometry(72, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color("#93c5fd") },
      uMidColor: { value: new THREE.Color("#e9d5ff") },
      uHorizonColor: { value: new THREE.Color("#fbcfe8") },
      uBottomColor: { value: new THREE.Color("#fdba74") },
      uSunColor: { value: new THREE.Color("#fffbeb") }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform vec3 uSunColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = dir.y;
        vec3 col;
        if (h >= 0.0) {
          vec3 upper = mix(uMidColor, uTopColor, smoothstep(0.18, 0.78, h));
          col = mix(uHorizonColor, upper, smoothstep(0.0, 0.35, h));
        } else {
          col = mix(uHorizonColor, uBottomColor, smoothstep(0.0, -0.52, h));
        }
        float sunGlow = pow(max(0.0, dot(dir, normalize(vec3(0.35, 0.78, -0.35)))), 6.0) * 0.32;
        col = mix(col, uSunColor, clamp(sunGlow, 0.0, 0.55));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = track(new THREE.Mesh(skyGeo, skyMat));
  skyDome.position.set(centerX, 0, centerZ);
  group.add(skyDome);

  // 2. Soft Cotton-Candy Cloud Sea far below
  const seaTex = createPastelCloudSeaTexture();
  ownedTex.push(seaTex);
  const seaGeo = new THREE.PlaneGeometry(86, 86);
  const seaMat = new THREE.MeshBasicMaterial({ map: seaTex, color: "#fff5f7" });
  const sea = track(new THREE.Mesh(seaGeo, seaMat));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(centerX, -6.8, centerZ);
  group.add(sea);

  // 3. Fluffy Cloud Cushion supporting the floating chamber from underneath
  const cloudMat = performanceMode
    ? new THREE.MeshLambertMaterial({ color: "#fffbf5" })
    : new THREE.MeshStandardMaterial({ color: "#fffbf5", roughness: 0.86, metalness: 0.0 });
  const blushCloudMat = performanceMode
    ? new THREE.MeshLambertMaterial({ color: "#ffe4e6" })
    : new THREE.MeshStandardMaterial({ color: "#ffe4e6", roughness: 0.85, metalness: 0.0 });
  const mintRingMat = new THREE.MeshBasicMaterial({
    color: "#6ee7b7",
    transparent: true,
    opacity: 0.52
  });
  const pinkRingMat = new THREE.MeshBasicMaterial({
    color: "#f9a8d4",
    transparent: true,
    opacity: 0.58
  });
  ownedMats.push(cloudMat, blushCloudMat, mintRingMat, pinkRingMat);

  const puffGeo = new THREE.SphereGeometry(1, 14, 10);
  ownedGeoms.push(puffGeo);

  const underCloudGroup = new THREE.Group();
  underCloudGroup.position.set(centerX, -3.35, centerZ);
  const underPuffs: Array<[number, number, number, number]> = [
    [0, -0.25, 0, span * 0.34],
    [-span * 0.24, -0.45, -span * 0.12, span * 0.24],
    [span * 0.26, -0.42, -span * 0.1, span * 0.24],
    [-span * 0.16, -0.5, span * 0.2, span * 0.22],
    [span * 0.18, -0.48, span * 0.22, span * 0.22]
  ];
  for (let i = 0; i < underPuffs.length; i++) {
    const [px, py, pz, r] = underPuffs[i];
    const puff = new THREE.Mesh(puffGeo, i % 2 === 0 ? cloudMat : blushCloudMat);
    puff.position.set(px, py, pz);
    const scaleY = Math.min(r * 0.34, 1.15);
    puff.scale.set(r, scaleY, r);
    underCloudGroup.add(puff);
  }
  group.add(underCloudGroup);

  // Gentle pastel sugar-icing rings slowly orbiting below the cloud
  const outerRingGroup = new THREE.Group();
  outerRingGroup.position.set(centerX, -3.5, centerZ);
  const outerGeo = new THREE.TorusGeometry(span * 0.72, 0.14, 10, 56);
  ownedGeoms.push(outerGeo);
  const outerRing = new THREE.Mesh(outerGeo, pinkRingMat);
  outerRing.rotation.x = Math.PI / 2;
  outerRingGroup.add(outerRing);
  group.add(outerRingGroup);

  const innerRingGroup = new THREE.Group();
  innerRingGroup.position.set(centerX, -2.85, centerZ);
  const innerGeo = new THREE.TorusGeometry(span * 0.48, 0.1, 10, 48);
  ownedGeoms.push(innerGeo);
  const innerRing = new THREE.Mesh(innerGeo, mintRingMat);
  innerRing.rotation.x = Math.PI / 2;
  innerRingGroup.add(innerRing);
  group.add(innerRingGroup);

  // 4. Drifting Fluffy Clouds around the sky horizon
  const clouds: Array<{ obj: THREE.Group; baseX: number; baseY: number; phase: number; speed: number }> = [];
  const cloudPlacements: Array<[number, number, number, number]> = [
    [-span * 1.1, 2.2, -span * 0.95, 1.35],
    [span * 1.15, 2.8, -span * 0.85, 1.45],
    [-span * 0.25, 4.1, -span * 1.45, 1.75],
    [span * 0.6, 3.6, -span * 1.35, 1.5],
    [-span * 1.55, -2.2, 0.2, 1.25],
    [span * 1.55, -2.0, 0.4, 1.3]
  ];
  for (let i = 0; i < cloudPlacements.length; i++) {
    const [ox, oy, oz, sc] = cloudPlacements[i];
    const cGroup = new THREE.Group();
    const parts: Array<[number, number, number, number]> = [
      [0, 0, 0, 1.0],
      [-0.85, -0.14, 0.12, 0.74],
      [0.88, -0.1, -0.08, 0.78],
      [0.18, 0.28, -0.18, 0.68]
    ];
    for (const [cx, cy, cz, r] of parts) {
      const m = new THREE.Mesh(puffGeo, i % 3 === 0 ? blushCloudMat : cloudMat);
      m.position.set(cx * sc, cy * sc, cz * sc);
      m.scale.set(r * sc, r * sc * 0.62, r * sc * 0.84);
      cGroup.add(m);
    }
    cGroup.position.set(centerX + ox, oy, centerZ + oz);
    group.add(cGroup);
    clouds.push({
      obj: cGroup,
      baseX: centerX + ox,
      baseY: oy,
      phase: i * 1.3,
      speed: 0.28 + (i % 3) * 0.08
    });
  }

  // 5. Giant Floating Pastel Marshmallows in the distance for cozy parallax
  const giantGeo = createPuffyMarshmallowGeo(0.75, 1.45, 18);
  ownedGeoms.push(giantGeo);
  const pastelColors = ["#fbcfe8", "#fef08a", "#bbf7d0", "#bae6fd", "#fff7ed", "#e9d5ff"];
  const giantMats = pastelColors.map((hex) =>
    performanceMode
      ? new THREE.MeshLambertMaterial({ color: hex })
      : new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78, metalness: 0.02 })
  );
  ownedMats.push(...giantMats);

  const floatMallos: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; rotSpd: number }> = [];
  const giantSpecs: Array<[number, number, number, number, number, number]> = [
    [-span * 0.95, -2.2, -span * 0.95, 1.35, 0.32, 0.25],
    [span * 0.98, -1.8, -span * 0.92, 1.25, -0.28, -0.2],
    [-span * 1.22, 0.6, -span * 0.25, 1.05, 0.45, -0.35],
    [span * 1.24, 0.9, -span * 0.2, 1.1, -0.4, 0.3],
    [-span * 0.52, -3.2, -span * 1.25, 1.5, 0.2, 0.4],
    [span * 0.56, -2.9, -span * 1.2, 1.45, -0.25, -0.32]
  ];
  for (let i = 0; i < giantSpecs.length; i++) {
    const [ox, oy, oz, sc, rx, rz] = giantSpecs[i];
    const m = new THREE.Mesh(giantGeo, giantMats[i % giantMats.length]);
    m.position.set(centerX + ox, oy, centerZ + oz);
    m.scale.setScalar(sc);
    m.rotation.set(rx, i * 0.9, rz);
    group.add(m);
    floatMallos.push({ mesh: m, baseY: oy, phase: i * 1.15, rotSpd: (i % 2 === 0 ? 1 : -1) * 0.16 });
  }

  // 6. Three Cute Orbiting Mini-Marshmallow Fairies around the perimeter
  const fairies: Array<{ pivot: THREE.Group; radiusX: number; radiusZ: number; speed: number; phase: number; height: number }> = [];
  const miniGeo = createPuffyMarshmallowGeo(0.22, 0.36, 14);
  const wingGeo = new THREE.SphereGeometry(0.11, 8, 8);
  ownedGeoms.push(miniGeo, wingGeo);
  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    const body = new THREE.Mesh(miniGeo, giantMats[i % giantMats.length]);
    const wingL = new THREE.Mesh(wingGeo, cloudMat);
    wingL.scale.set(0.45, 0.7, 1.1);
    wingL.position.set(-0.24, 0.04, -0.05);
    const wingR = new THREE.Mesh(wingGeo, cloudMat);
    wingR.scale.set(0.45, 0.7, 1.1);
    wingR.position.set(0.24, 0.04, -0.05);
    pivot.add(body, wingL, wingR);
    group.add(pivot);
    fairies.push({
      pivot,
      radiusX: span * (0.82 + i * 0.14),
      radiusZ: span * (0.68 + i * 0.12),
      speed: 0.16 + i * 0.05,
      phase: (i * Math.PI * 2) / 3,
      height: 1.75 + i * 0.95
    });
  }

  // 7. Soft Sugar-Dust Sparkle Motes (skipped in Performance Mode)
  const moteCount = performanceMode ? 0 : 75;
  const motePositions = new Float32Array(Math.max(3, moteCount * 3));
  const moteBaseY = new Float32Array(Math.max(1, moteCount));
  const motePhases = new Float32Array(Math.max(1, moteCount));
  let motePosAttr: THREE.BufferAttribute | null = null;
  if (!performanceMode) {
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = centerX + (Math.random() - 0.5) * span * 2.8;
      const by = Math.random() * 10 - 3.5;
      moteBaseY[i] = by;
      motePositions[i * 3 + 1] = by;
      motePositions[i * 3 + 2] = centerZ + (Math.random() - 0.5) * span * 2.4;
      motePhases[i] = Math.random() * Math.PI * 2;
    }
    const sparkleTex = createSugarSparkleTexture();
    ownedTex.push(sparkleTex);
    const moteGeo = new THREE.BufferGeometry();
    motePosAttr = new THREE.BufferAttribute(motePositions, 3);
    moteGeo.setAttribute("position", motePosAttr);
    const moteMat = new THREE.PointsMaterial({
      color: "#fffbeb",
      map: sparkleTex,
      size: 0.36,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    ownedGeoms.push(moteGeo);
    ownedMats.push(moteMat);
    group.add(new THREE.Points(moteGeo, moteMat));
  }

  const lookTarget = new THREE.Vector3(centerX, 0.25, centerZ);

  return {
    group,
    update(elapsedSec: number): void {
      outerRingGroup.rotation.y = elapsedSec * 0.06;
      innerRingGroup.rotation.y = -elapsedSec * 0.1;
      underCloudGroup.position.y = -3.35 + Math.sin(elapsedSec * 0.85) * 0.08;

      for (const c of clouds) {
        c.obj.position.x = c.baseX + Math.sin(elapsedSec * c.speed + c.phase) * 0.55;
        c.obj.position.y = c.baseY + Math.cos(elapsedSec * c.speed * 0.8 + c.phase) * 0.18;
      }

      for (const fm of floatMallos) {
        fm.mesh.position.y = fm.baseY + Math.sin(elapsedSec * 0.65 + fm.phase) * 0.38;
        fm.mesh.rotation.y += fm.rotSpd * 0.004;
      }

      for (const f of fairies) {
        const ang = elapsedSec * f.speed + f.phase;
        f.pivot.position.set(
          centerX + Math.cos(ang) * f.radiusX,
          f.height + Math.sin(elapsedSec * 1.6 + f.phase) * 0.34,
          centerZ + Math.sin(ang) * f.radiusZ
        );
        f.pivot.lookAt(lookTarget);
      }

      if (motePosAttr) {
        for (let i = 0; i < moteCount; i++) {
          motePositions[i * 3 + 1] = moteBaseY[i] + Math.sin(elapsedSec * 0.55 + motePhases[i]) * 0.5;
        }
        motePosAttr.needsUpdate = true;
      }
    },
    dispose(): void {
      for (const g of ownedGeoms) g.dispose();
      for (const m of ownedMats) m.dispose();
      for (const t of ownedTex) t.dispose();
    }
  };
}
