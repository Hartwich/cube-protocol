import * as THREE from "three";
import type { CubeAssetLibrary } from "./AssetLoader.js";

export interface BackdropHandle {
  group: THREE.Group;
  update(elapsedSec: number): void;
  dispose(): void;
}

function createAbyssFloorTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#081224";
  ctx.fillRect(0, 0, size, size);

  // Architectural beveled slate plates
  const cells = 4;
  const step = size / cells;
  for (let gx = 0; gx < cells; gx++) {
    for (let gy = 0; gy < cells; gy++) {
      const shade = 12 + ((gx + gy) % 2) * 5;
      ctx.fillStyle = `rgb(${shade}, ${shade + 12}, ${shade + 30})`;
      ctx.fillRect(gx * step + 4, gy * step + 4, step - 8, step - 8);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 2;
      ctx.strokeRect(gx * step + 8, gy * step + 8, step - 16, step - 16);
    }
  }

  // Fine technical crosshairs
  ctx.strokeStyle = "rgba(125, 211, 252, 0.22)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= cells; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Subtle corner bolts
  ctx.fillStyle = "rgba(148, 163, 184, 0.24)";
  for (let gx = 0; gx < cells; gx++) {
    for (let gy = 0; gy < cells; gy++) {
      const bx = gx * step;
      const by = gy * step;
      ctx.fillRect(bx + 12, by + 12, 4, 4);
      ctx.fillRect(bx + step - 16, by + 12, 4, 4);
      ctx.fillRect(bx + 12, by + step - 16, 4, 4);
      ctx.fillRect(bx + step - 16, by + step - 16, 4, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBokehTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.35, "rgba(186, 230, 253, 0.65)");
  grad.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export function buildAtriumBackdrop(
  centerX: number,
  centerZ: number,
  gridCols: number,
  gridRows: number,
  assets: CubeAssetLibrary,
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

  // 1. Atmospheric Vault Sky Dome (smooth gradient + luminous cyan horizon + skylight bloom)
  const skyGeo = new THREE.SphereGeometry(72, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color("#0c1c38") },
      uHorizonColor: { value: new THREE.Color("#164a70") },
      uBottomColor: { value: new THREE.Color("#040914") },
      uAccentColor: { value: new THREE.Color("#38bdf8") }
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
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform vec3 uAccentColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = dir.y;
        vec3 col = h >= 0.0
          ? mix(uHorizonColor, uTopColor, smoothstep(0.0, 0.72, h))
          : mix(uHorizonColor, uBottomColor, smoothstep(0.0, -0.58, h));
        float band = exp(-abs(h + 0.02) * 8.0) * 0.28;
        float skylight = pow(max(0.0, dot(dir, normalize(vec3(0.18, 0.92, -0.25)))), 8.0) * 0.35;
        col += uAccentColor * (band + skylight);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = track(new THREE.Mesh(skyGeo, skyMat));
  skyDome.position.set(centerX, 0, centerZ);
  group.add(skyDome);

  // 2. Textured Architectural Abyss Floor fading smoothly into fog
  const floorTex = createAbyssFloorTexture();
  ownedTex.push(floorTex);
  const floorGeo = new THREE.PlaneGeometry(82, 82);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    color: "#8ab8d8",
    roughness: 0.65,
    metalness: 0.35,
    transparent: false
  });
  const floor = track(new THREE.Mesh(floorGeo, floorMat));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(centerX, -6.6, centerZ);
  group.add(floor);

  // 3. Under-island Levitation Stabilizer Core + glowing pulse ring
  const coreGroup = new THREE.Group();
  coreGroup.position.set(centerX, -1.15, centerZ);
  const corePodMat = new THREE.MeshStandardMaterial({ color: "#1c283d", metalness: 0.8, roughness: 0.3 });
  ownedMats.push(corePodMat);
  const podGeo = new THREE.CylinderGeometry(span * 0.24, span * 0.14, 0.7, 24);
  ownedGeoms.push(podGeo);
  const pod = new THREE.Mesh(podGeo, corePodMat);
  pod.position.y = -0.35;
  coreGroup.add(pod);

  const coreRingGeo = new THREE.TorusGeometry(span * 0.26, 0.06, 10, 48);
  const coreRingMat = new THREE.MeshBasicMaterial({
    color: "#38bdf8",
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const coreRing = track(new THREE.Mesh(coreRingGeo, coreRingMat));
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.y = -0.58;
  coreGroup.add(coreRing);

  const downBeamGeo = new THREE.ConeGeometry(span * 0.22, 4.8, 24, 1, true);
  const downBeamMat = new THREE.MeshBasicMaterial({
    color: "#0ea5e9",
    transparent: true,
    opacity: 0.11,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const downBeam = track(new THREE.Mesh(downBeamGeo, downBeamMat));
  downBeam.position.y = -3.1;
  coreGroup.add(downBeam);
  group.add(coreGroup);

  // 4. Two Colossal Counter-Rotating Calibration Rings beneath the chamber
  const ringMatSteel = new THREE.MeshStandardMaterial({ color: "#23354f", metalness: 0.78, roughness: 0.36 });
  const ringMatCyan = new THREE.MeshBasicMaterial({
    color: "#38bdf8",
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const ringMatAmber = new THREE.MeshBasicMaterial({
    color: "#f59e0b",
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  ownedMats.push(ringMatSteel, ringMatCyan, ringMatAmber);

  const outerRingGroup = new THREE.Group();
  outerRingGroup.position.set(centerX, -3.9, centerZ);
  const outerGeo = new THREE.TorusGeometry(span * 0.78, 0.16, 12, 64);
  const outerTrimGeo = new THREE.TorusGeometry(span * 0.76, 0.045, 8, 64, Math.PI * 1.15);
  ownedGeoms.push(outerGeo, outerTrimGeo);
  const outerMesh = new THREE.Mesh(outerGeo, ringMatSteel);
  outerMesh.rotation.x = Math.PI / 2;
  const outerTrim = new THREE.Mesh(outerTrimGeo, ringMatCyan);
  outerTrim.rotation.x = Math.PI / 2;
  outerTrim.position.y = 0.14;
  outerRingGroup.add(outerMesh, outerTrim);
  group.add(outerRingGroup);

  const innerRingGroup = new THREE.Group();
  innerRingGroup.position.set(centerX, -3.1, centerZ);
  const innerGeo = new THREE.TorusGeometry(span * 0.54, 0.11, 10, 56);
  const innerTrimGeo = new THREE.TorusGeometry(span * 0.52, 0.04, 8, 56, Math.PI * 0.85);
  ownedGeoms.push(innerGeo, innerTrimGeo);
  const innerMesh = new THREE.Mesh(innerGeo, ringMatSteel);
  innerMesh.rotation.x = Math.PI / 2;
  const innerTrim = new THREE.Mesh(innerTrimGeo, ringMatAmber);
  innerTrim.rotation.x = Math.PI / 2;
  innerTrim.position.y = 0.1;
  innerRingGroup.add(innerMesh, innerTrim);
  group.add(innerRingGroup);

  // 5. Distant Architectural Facility Monoliths (parallax framing pylons using merged GLB)
  const monolithOffsets: Array<[number, number, number, number]> = [
    [-span * 0.92, -6.6, -span * 0.85, 1.35],
    [span * 0.92, -6.6, -span * 0.85, 1.35],
    [-span * 1.18, -6.6, -span * 0.1, 1.6],
    [span * 1.18, -6.6, -span * 0.1, 1.6],
    [-span * 0.48, -6.6, -span * 1.25, 1.8],
    [span * 0.48, -6.6, -span * 1.25, 1.8]
  ];
  for (const [ox, py, oz, sc] of monolithOffsets) {
    const pylon = assets.clone("lab_frame");
    pylon.position.set(centerX + ox, py, centerZ + oz);
    pylon.scale.set(sc, sc * 2.1, sc);
    pylon.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = false;
        m.receiveShadow = false;
      }
    });
    group.add(pylon);
  }

  // Framing rear gantry arch spanning across the far horizon behind the island
  const archMat = new THREE.MeshStandardMaterial({ color: "#192942", metalness: 0.72, roughness: 0.38 });
  const archGlowMat = new THREE.MeshBasicMaterial({
    color: "#38bdf8",
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  ownedMats.push(archMat, archGlowMat);
  const archBarGeo = new THREE.BoxGeometry(span * 2.2, 0.52, 0.7);
  const archGlowGeo = new THREE.BoxGeometry(span * 1.9, 0.08, 0.76);
  ownedGeoms.push(archBarGeo, archGlowGeo);
  const archBar = new THREE.Mesh(archBarGeo, archMat);
  archBar.position.set(centerX, 3.8, centerZ - span * 0.96);
  const archGlow = new THREE.Mesh(archGlowGeo, archGlowMat);
  archGlow.position.set(centerX, 3.55, centerZ - span * 0.96);
  group.add(archBar, archGlow);

  // 6. Soft Volumetric Skylight Shafts (skipped in Performance Mode)
  if (!performanceMode) {
    const shaftGeo = new THREE.ConeGeometry(4.2, 20, 20, 1, true);
    const shaftMat = new THREE.MeshBasicMaterial({
      color: "#7dd3fc",
      transparent: true,
      opacity: 0.045,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    ownedGeoms.push(shaftGeo);
    ownedMats.push(shaftMat);
    const shaftConfigs: Array<[number, number, number, number]> = [
      [-span * 0.55, 6.2, -span * 0.75, -0.22],
      [0.0, 7.0, -span * 1.0, -0.08],
      [span * 0.58, 6.2, -span * 0.72, 0.2]
    ];
    for (const [sx, sy, sz, rotZ] of shaftConfigs) {
      const shaft = new THREE.Mesh(shaftGeo, shaftMat);
      shaft.position.set(centerX + sx, sy, centerZ + sz);
      shaft.rotation.z = rotZ;
      shaft.rotation.x = 0.14;
      group.add(shaft);
    }
  }

  // 7. Three Orbiting Lab Observer Drones around the chamber perimeter
  const drones: Array<{ pivot: THREE.Group; radiusX: number; radiusZ: number; speed: number; phase: number; height: number }> = [];
  const droneBodyGeo = new THREE.OctahedronGeometry(0.28, 1);
  const droneEyeGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const droneBodyMat = new THREE.MeshStandardMaterial({ color: "#cbd5e1", metalness: 0.65, roughness: 0.28 });
  const droneEyeMat = new THREE.MeshBasicMaterial({ color: "#38bdf8" });
  ownedGeoms.push(droneBodyGeo, droneEyeGeo);
  ownedMats.push(droneBodyMat, droneEyeMat);

  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    const body = new THREE.Mesh(droneBodyGeo, droneBodyMat);
    body.scale.set(1.0, 0.86, 1.2);
    const eye = new THREE.Mesh(droneEyeGeo, droneEyeMat);
    eye.position.set(0, 0, 0.26);
    pivot.add(body, eye);
    group.add(pivot);
    drones.push({
      pivot,
      radiusX: span * (0.8 + i * 0.14),
      radiusZ: span * (0.68 + i * 0.12),
      speed: 0.18 + i * 0.055,
      phase: (i * Math.PI * 2) / 3,
      height: 1.6 + i * 1.1
    });
  }

  // 8. Soft Bokeh Floating Dust Motes (skipped in Performance Mode)
  const moteCount = performanceMode ? 0 : 85;
  const motePositions = new Float32Array(Math.max(3, moteCount * 3));
  const moteBaseY = new Float32Array(Math.max(1, moteCount));
  const motePhases = new Float32Array(Math.max(1, moteCount));
  let motePosAttr: THREE.BufferAttribute | null = null;
  if (!performanceMode) {
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = centerX + (Math.random() - 0.5) * span * 2.8;
      const by = Math.random() * 11 - 4.5;
      moteBaseY[i] = by;
      motePositions[i * 3 + 1] = by;
      motePositions[i * 3 + 2] = centerZ + (Math.random() - 0.5) * span * 2.4;
      motePhases[i] = Math.random() * Math.PI * 2;
    }
    const bokehTex = createBokehTexture();
    ownedTex.push(bokehTex);
    const moteGeo = new THREE.BufferGeometry();
    motePosAttr = new THREE.BufferAttribute(motePositions, 3);
    moteGeo.setAttribute("position", motePosAttr);
    const moteMat = new THREE.PointsMaterial({
      color: "#bae6fd",
      map: bokehTex,
      size: 0.34,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    ownedGeoms.push(moteGeo);
    ownedMats.push(moteMat);
    const motes = new THREE.Points(moteGeo, moteMat);
    group.add(motes);
  }

  const lookTarget = new THREE.Vector3(centerX, 0.2, centerZ);

  return {
    group,
    update(elapsedSec: number): void {
      outerRingGroup.rotation.y = elapsedSec * 0.08;
      innerRingGroup.rotation.y = -elapsedSec * 0.14;
      coreRingMat.opacity = 0.58 + Math.sin(elapsedSec * 2.1) * 0.18;
      coreRing.scale.setScalar(1 + Math.sin(elapsedSec * 2.1) * 0.03);

      for (const d of drones) {
        const ang = elapsedSec * d.speed + d.phase;
        d.pivot.position.set(
          centerX + Math.cos(ang) * d.radiusX,
          d.height + Math.sin(elapsedSec * 1.4 + d.phase) * 0.38,
          centerZ + Math.sin(ang) * d.radiusZ
        );
        d.pivot.lookAt(lookTarget);
      }

      if (motePosAttr) {
        for (let i = 0; i < moteCount; i++) {
          motePositions[i * 3 + 1] = moteBaseY[i] + Math.sin(elapsedSec * 0.5 + motePhases[i]) * 0.55;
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
