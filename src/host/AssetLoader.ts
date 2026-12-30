import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { CubeGraphicsTheme } from "../protocol.js";
import { buildMarshmallowTemplate } from "./MarshmallowAssets.js";
import type { SurfaceTextureSet } from "./SurfaceTextures.js";

export type CubeAssetKey =
  | "cube_bot"
  | "tile_standard"
  | "tile_moving"
  | "goal_pad"
  | "pressure_plate"
  | "spike_trap"
  | "laser_turret"
  | "wall_pillar"
  | "lab_frame"
  | "trench_tile"
  | "crumble_tile"
  | "conveyor_tile"
  | "ice_tile"
  | "push_crate"
  | "phase_crate"
  | "sync_shield"
  | "mirror_unit"
  | "laser_sensor"
  | "one_way_gate"
  | "blast_mine"
  | "teleporter_pad";

const ASSET_KEYS: readonly CubeAssetKey[] = [
  "cube_bot",
  "tile_standard",
  "tile_moving",
  "goal_pad",
  "pressure_plate",
  "spike_trap",
  "laser_turret",
  "wall_pillar",
  "lab_frame",
  "trench_tile",
  "crumble_tile",
  "conveyor_tile",
  "ice_tile",
  "push_crate",
  "phase_crate",
  "sync_shield",
  "mirror_unit",
  "laser_sensor",
  "one_way_gate",
  "blast_mine",
  "teleporter_pad"
];

const MARSHMALLOW_BASE_URL = "/cube-protocol/models/marshmallow/";

function generateBoxUVs(geom: THREE.BufferGeometry): void {
  const pos = geom.getAttribute("position");
  const norm = geom.getAttribute("normal");
  if (!pos || !norm) return;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const ax = Math.abs(norm.getX(i));
    const ay = Math.abs(norm.getY(i));
    const az = Math.abs(norm.getZ(i));
    let u = 0;
    let v = 0;
    if (ay >= ax && ay >= az) {
      u = px + 0.5;
      v = pz + 0.5;
    } else if (ax >= ay && ax >= az) {
      u = pz + 0.5;
      v = py + 0.5;
    } else {
      u = px + 0.5;
      v = py + 0.5;
    }
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
}

function normalizeForMerge(source: THREE.BufferGeometry, matrix: THREE.Matrix4): THREE.BufferGeometry {
  const geom = source.index ? source.toNonIndexed() : source.clone();
  geom.applyMatrix4(matrix);
  if (!geom.getAttribute("normal")) {
    geom.computeVertexNormals();
  }
  // Keep only position + normal + freshly projected box UVs so bump/roughness maps stay crisp & merge cleanly
  for (const attrName of Object.keys(geom.attributes)) {
    if (attrName !== "position" && attrName !== "normal") {
      geom.deleteAttribute(attrName);
    }
  }
  generateBoxUVs(geom);
  return geom;
}

/**
 * Merges static child meshes sharing the same material inside `root` into one mesh per material.
 * Dramatically cuts WebGL draw calls from ~30 per asset down to ~2–6.
 */
function mergeGroupByMaterial(
  root: THREE.Object3D,
  excludeSubtrees: Set<string> = new Set()
): THREE.Group {
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map<string, { material: THREE.Material; geometries: THREE.BufferGeometry[] }>();
  const keptChildren: THREE.Object3D[] = [];
  const tempMat = new THREE.Matrix4();

  function collect(obj: THREE.Object3D): void {
    if (excludeSubtrees.has(obj.name)) {
      // Merge inside the excluded animated subtree independently so it stays animatable
      const subMerged = mergeGroupByMaterial(obj);
      subMerged.name = obj.name;
      subMerged.position.copy(obj.position);
      subMerged.quaternion.copy(obj.quaternion);
      subMerged.scale.copy(obj.scale);
      keptChildren.push(subMerged);
      return;
    }

    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry && !Array.isArray(mesh.material) && mesh.material) {
      tempMat.multiplyMatrices(rootInv, mesh.matrixWorld);
      const key = mesh.material.name || mesh.material.uuid;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { material: mesh.material, geometries: [] };
        buckets.set(key, bucket);
      }
      bucket.geometries.push(normalizeForMerge(mesh.geometry, tempMat));
    }

    for (const child of obj.children) {
      collect(child);
    }
  }

  for (const child of root.children) {
    collect(child);
  }

  const out = new THREE.Group();
  out.name = root.name;
  for (const [key, bucket] of buckets.entries()) {
    const merged = bucket.geometries.length === 1
      ? bucket.geometries[0]
      : mergeGeometries(bucket.geometries, false);
    if (bucket.geometries.length > 1) {
      for (const g of bucket.geometries) g.dispose();
    }
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, bucket.material);
    mesh.name = `Merged_${key}`;
    out.add(mesh);
  }

  for (const kept of keptChildren) {
    out.add(kept);
  }

  return out;
}

function disposeObjectTree(obj: THREE.Object3D): void {
  const seenGeoms = new Set<THREE.BufferGeometry>();
  const seenMats = new Set<THREE.Material>();
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry && !seenGeoms.has(mesh.geometry)) {
      seenGeoms.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of mats) {
      if (!seenMats.has(m)) {
        seenMats.add(m);
        m.dispose();
      }
    }
  });
}

function optimizeTemplate(key: CubeAssetKey, raw: THREE.Group): THREE.Group {
  let optimized: THREE.Group;
  if (key === "pressure_plate") {
    optimized = mergeGroupByMaterial(raw, new Set(["PlateCap"]));
  } else if (key === "spike_trap") {
    optimized = mergeGroupByMaterial(raw, new Set(["SpikesMesh"]));
  } else if (key === "mirror_unit") {
    optimized = mergeGroupByMaterial(raw, new Set(["MirrorPrism"]));
  } else if (key === "laser_sensor") {
    optimized = mergeGroupByMaterial(raw, new Set(["SensorOrb", "SensorRing"]));
  } else {
    optimized = mergeGroupByMaterial(raw);
  }
  disposeObjectTree(raw);
  return optimized;
}

function buildFallback(key: CubeAssetKey): THREE.Group {
  const g = new THREE.Group();
  switch (key) {
    case "cube_bot": {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.72, 0.72),
        new THREE.MeshStandardMaterial({ name: "Mat_BotChassis", color: 0xffffff, roughness: 0.25, metalness: 0.18 })
      );
      m.position.y = 0.36;
      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16),
        new THREE.MeshStandardMaterial({ name: "Mat_BotCoreGlow", color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.0 })
      );
      top.position.y = 0.74;
      g.add(m, top);
      break;
    }
    case "tile_standard": {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.42, 0.96),
        new THREE.MeshStandardMaterial({ name: "Mat_TileTop", color: 0xcbd5e1, roughness: 0.4, metalness: 0.1 })
      );
      m.position.y = -0.21;
      g.add(m);
      break;
    }
    case "tile_moving": {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.94, 0.28, 0.94),
        new THREE.MeshStandardMaterial({ name: "Mat_MoverDeck", color: 0x64748b, roughness: 0.35, metalness: 0.6 })
      );
      m.position.y = -0.14;
      g.add(m);
      break;
    }
    case "goal_pad": {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.06, 0.84),
        new THREE.MeshStandardMaterial({ name: "Mat_GoalGlow", color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.5 })
      );
      m.position.y = 0.03;
      g.add(m);
      break;
    }
    case "pressure_plate": {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.44, 0.06, 8),
        new THREE.MeshStandardMaterial({ name: "Mat_SwitchBase", color: 0x334155, metalness: 0.7, roughness: 0.35 })
      );
      base.position.y = 0.03;
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.3, 0.08, 8),
        new THREE.MeshStandardMaterial({ name: "Mat_SwitchGlow", color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.8 })
      );
      cap.name = "PlateCap";
      cap.position.y = 0.1;
      g.add(base, cap);
      break;
    }
    case "spike_trap": {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.05, 0.88),
        new THREE.MeshStandardMaterial({ name: "Mat_TrapBase", color: 0x1e293b, metalness: 0.7, roughness: 0.35 })
      );
      base.position.y = 0.025;
      const spikes = new THREE.Group();
      spikes.name = "SpikesMesh";
      const sMat = new THREE.MeshStandardMaterial({ name: "Mat_SpikeBlade", color: 0xef4444, metalness: 0.8, roughness: 0.25 });
      for (const [ox, oz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 4), sMat);
        cone.position.set(ox, 0.25, oz);
        spikes.add(cone);
      }
      g.add(base, spikes);
      break;
    }
    case "laser_turret": {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.6, 0.45),
        new THREE.MeshStandardMaterial({ name: "Mat_TurretBody", color: 0x334155, metalness: 0.7, roughness: 0.35 })
      );
      body.position.y = 0.3;
      const lens = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 12, 12),
        new THREE.MeshStandardMaterial({ name: "Mat_LaserLens", color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 3.0 })
      );
      lens.position.set(0.36, 0.44, 0);
      g.add(body, lens);
      break;
    }
    case "wall_pillar": {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.94, 1.0, 0.94),
        new THREE.MeshStandardMaterial({ name: "Mat_WallPanel", color: 0xcbd5e1, roughness: 0.38, metalness: 0.14 })
      );
      m.position.y = 0.5;
      g.add(m);
      break;
    }
    case "lab_frame": {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 4.6, 0.8),
        new THREE.MeshStandardMaterial({ name: "Mat_LabSteel", color: 0x1e293b, roughness: 0.4, metalness: 0.75 })
      );
      m.position.y = 2.3;
      g.add(m);
      break;
    }
    case "trench_tile": {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.14, 0.96),
        new THREE.MeshStandardMaterial({ name: "Mat_DarkSteel", color: 0x0f172a, roughness: 0.45, metalness: 0.65 })
      );
      m.position.y = -0.82;
      g.add(m);
      break;
    }
    case "crumble_tile": {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.24, 0.92),
        new THREE.MeshStandardMaterial({ name: "Mat_CrumbleSlab", color: 0x78350f, roughness: 0.72, metalness: 0.12 })
      );
      m.position.y = -0.12;
      g.add(m);
      break;
    }
    case "conveyor_tile": {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.22, 0.95),
        new THREE.MeshStandardMaterial({ name: "Mat_ConveyorBelt", color: 0x1e293b, roughness: 0.55, metalness: 0.45 })
      );
      m.position.y = -0.11;
      g.add(m);
      break;
    }
    case "ice_tile": {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.28, 0.95),
        new THREE.MeshStandardMaterial({ name: "Mat_IceCrystal", color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.14, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.86 })
      );
      m.position.y = -0.14;
      g.add(m);
      break;
    }
    case "push_crate": {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.76, 0.84),
        new THREE.MeshStandardMaterial({ name: "Mat_CrateBody", color: 0x475569, roughness: 0.36, metalness: 0.58 })
      );
      body.position.y = 0.38;
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.08, 0.86),
        new THREE.MeshStandardMaterial({ name: "Mat_CrateTrim", color: 0x94a3b8, emissive: 0x94a3b8, emissiveIntensity: 1.2 })
      );
      trim.position.y = 0.64;
      g.add(body, trim);
      break;
    }
    case "phase_crate": {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.76, 0.84),
        new THREE.MeshStandardMaterial({ name: "Mat_PhaseBody", color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.6, transparent: true, opacity: 0.38 })
      );
      body.position.y = 0.38;
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ name: "Mat_PhaseCore", color: 0x7dd3fc, emissive: 0x7dd3fc, emissiveIntensity: 2.0 })
      );
      core.position.y = 0.38;
      g.add(body, core);
      break;
    }
    case "sync_shield": {
      const core = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.78, 0.84),
        new THREE.MeshStandardMaterial({ name: "Mat_LabSteel", color: 0x1e293b, roughness: 0.35, metalness: 0.7 })
      );
      core.position.y = 0.39;
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.1, 0.88),
        new THREE.MeshStandardMaterial({ name: "Mat_ChannelGlow", color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.8 })
      );
      band.position.y = 0.45;
      g.add(core, band);
      break;
    }
    case "mirror_unit": {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.46, 0.1, 8),
        new THREE.MeshStandardMaterial({ name: "Mat_LabSteel", color: 0x334155, metalness: 0.75, roughness: 0.35 })
      );
      base.position.y = 0.05;
      const prism = new THREE.Group();
      prism.name = "MirrorPrism";
      const pane = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.6, 0.07),
        new THREE.MeshStandardMaterial({ name: "Mat_MirrorGlass", color: 0xe0f2fe, emissive: 0x7dd3fc, emissiveIntensity: 0.45, metalness: 0.96, roughness: 0.05 })
      );
      pane.position.y = 0.49;
      prism.add(pane);
      g.add(base, prism);
      break;
    }
    case "laser_sensor": {
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.44, 0.24, 6),
        new THREE.MeshStandardMaterial({ name: "Mat_LabSteel", color: 0x1e293b, metalness: 0.8, roughness: 0.3 })
      );
      ped.position.y = 0.12;
      const orb = new THREE.Group();
      orb.name = "SensorOrb";
      orb.position.y = 0.52;
      orb.add(new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.21, 0),
        new THREE.MeshStandardMaterial({ name: "Mat_SensorOrb", color: 0x334155, emissive: 0x334155, emissiveIntensity: 0.6 })
      ));
      const ring = new THREE.Group();
      ring.name = "SensorRing";
      ring.position.y = 0.52;
      ring.add(new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.028, 8, 24),
        new THREE.MeshStandardMaterial({ name: "Mat_ChannelGlow", color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.8 })
      ));
      g.add(ped, orb, ring);
      break;
    }
    case "one_way_gate": {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.1, 0.96),
        new THREE.MeshStandardMaterial({ name: "Mat_ChannelGlow", color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.8 })
      );
      bar.position.set(-0.4, 0.88, 0);
      g.add(bar);
      break;
    }
    case "blast_mine": {
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 10),
        new THREE.MeshStandardMaterial({ name: "Mat_LabSteel", color: 0x1e293b, metalness: 0.78, roughness: 0.28 })
      );
      body.position.y = 0.14;
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 10, 10),
        new THREE.MeshStandardMaterial({ name: "Mat_MineBeacon", color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 2.0 })
      );
      beacon.position.y = 0.34;
      g.add(body, beacon);
      break;
    }
    case "teleporter_pad": {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.44, 0.46, 0.075, 24),
        new THREE.MeshStandardMaterial({ name: "Mat_LabSteel", color: 0x334155, metalness: 0.75, roughness: 0.3 })
      );
      base.position.y = 0.0375;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.028, 8, 24),
        new THREE.MeshStandardMaterial({ name: "Mat_ChannelGlow", color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.8 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.075;
      g.add(base, ring);
      break;
    }
  }
  return g;
}

export function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
    }
  });
}

/**
 * Clones materials matching `materialName` on the target object so each instance
 * can hold an independent color/emissive tint without mutating shared cache materials.
 */
export function tintMaterial(
  root: THREE.Object3D,
  materialName: string,
  hexColor: string,
  options?: { emissive?: boolean; emissiveIntensity?: number; colorFactor?: number }
): void {
  const color = new THREE.Color(hexColor);
  if (options?.colorFactor !== undefined && options.colorFactor !== 1) {
    color.multiplyScalar(options.colorFactor);
  }
  const toDispose = new Set<THREE.Material>();
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    let changed = false;
    const nextMats = mats.map((m) => {
      if (m.name === materialName || m.name.startsWith(`${materialName}.`)) {
        const cloned = m.clone() as THREE.MeshStandardMaterial & THREE.MeshLambertMaterial;
        cloned.color.copy(color);
        if (options?.emissive && "emissive" in cloned) {
          cloned.emissive.copy(color);
          cloned.emissiveIntensity = options.emissiveIntensity ?? 1.8;
        }
        changed = true;
        return cloned;
      }
      return m;
    });
    if (changed) {
      if (mesh.userData?.ownedMaterial) {
        for (let i = 0; i < mats.length; i++) {
          if (nextMats[i] !== mats[i]) toDispose.add(mats[i]);
        }
      }
      mesh.material = Array.isArray(mesh.material) ? nextMats : nextMats[0];
      mesh.userData.ownedMaterial = true;
    }
  });
  for (const m of toDispose) m.dispose();
}

export function cloneTintedMaterial(
  root: THREE.Object3D,
  materialName: string,
  hexColor?: string,
  options?: { emissive?: boolean; emissiveIntensity?: number }
): (THREE.MeshStandardMaterial & THREE.MeshLambertMaterial) | null {
  let result: (THREE.MeshStandardMaterial & THREE.MeshLambertMaterial) | null = null;
  const color = hexColor ? new THREE.Color(hexColor) : null;
  const toDispose = new Set<THREE.Material>();
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    let changed = false;
    const nextMats = mats.map((m) => {
      if (m.name === materialName || m.name.startsWith(`${materialName}.`)) {
        if (!result) {
          result = m.clone() as THREE.MeshStandardMaterial & THREE.MeshLambertMaterial;
          if (color) {
            result.color.copy(color);
            if (options?.emissive && "emissive" in result) {
              result.emissive.copy(color);
              result.emissiveIntensity = options.emissiveIntensity ?? 1.8;
            }
          }
        }
        changed = true;
        return result;
      }
      return m;
    });
    if (changed) {
      if (mesh.userData?.ownedMaterial) {
        for (let i = 0; i < mats.length; i++) {
          if (nextMats[i] !== mats[i]) toDispose.add(mats[i]);
        }
      }
      mesh.material = Array.isArray(mesh.material) ? nextMats : nextMats[0];
      mesh.userData.ownedMaterial = true;
    }
  });
  for (const m of toDispose) m.dispose();
  return result;
}

function toStylizedLambert(source: THREE.Material): THREE.Material {
  if ((source as THREE.MeshBasicMaterial).isMeshBasicMaterial) {
    return source.clone();
  }
  const std = source as THREE.MeshStandardMaterial;
  const mat = new THREE.MeshLambertMaterial({
    name: std.name,
    color: std.color ? std.color.clone() : new THREE.Color(0xffffff),
    emissive: std.emissive ? std.emissive.clone() : new THREE.Color(0x000000),
    emissiveIntensity: std.emissiveIntensity ?? 0,
    transparent: std.transparent,
    opacity: std.opacity
  });
  return mat;
}

export class CubeAssetLibrary {
  private templates = new Map<CubeAssetKey, THREE.Group>();
  private marshmallowTemplates = new Map<CubeAssetKey, THREE.Group>();
  private loadingPromise: Promise<void> | null = null;
  private surfaceMaps: SurfaceTextureSet | null = null;
  private theme: CubeGraphicsTheme = "marshmallow";
  private stylizedMode = false;
  private disposed = false;

  setTheme(theme: CubeGraphicsTheme): void {
    this.theme = theme;
  }

  getTheme(): CubeGraphicsTheme {
    return this.theme;
  }

  setStylizedMode(enabled: boolean): void {
    this.stylizedMode = enabled;
  }

  setSurfaceMaps(maps: SurfaceTextureSet): void {
    this.surfaceMaps = maps;
    for (const group of this.templates.values()) {
      this.applySurfaceMapsToObject(group);
    }
  }

  private applySurfaceMapsToObject(root: THREE.Object3D): void {
    const maps = this.surfaceMaps;
    if (!maps) return;
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial;
        if (!std.isMeshStandardMaterial) continue;
        const name = std.name || "";
        if (name.startsWith("Mat_TileTop") || name.startsWith("Mat_WallPanel")) {
          std.bumpMap = maps.ceramicBump;
          std.bumpScale = 0.016;
          std.roughnessMap = maps.ceramicRoughness;
          std.needsUpdate = true;
        } else if (
          name.startsWith("Mat_BotChassis") ||
          name.startsWith("Mat_MoverDeck") ||
          name.startsWith("Mat_TurretBody")
        ) {
          std.bumpMap = maps.metalBump;
          std.bumpScale = 0.01;
          std.roughnessMap = maps.metalRoughness;
          std.needsUpdate = true;
        }
      }
    });
  }

  loadAll(): Promise<void> {
    if (this.loadingPromise) return this.loadingPromise;
    const loader = new GLTFLoader();
    const marshmallowTask = Promise.all(
      ASSET_KEYS.map(async (key) => {
        try {
          const gltf = await loader.loadAsync(`${MARSHMALLOW_BASE_URL}${key}.glb`);
          if (this.disposed) {
            disposeObjectTree(gltf.scene);
            return;
          }
          const opt = optimizeTemplate(key, gltf.scene);
          const prev = this.marshmallowTemplates.get(key);
          if (prev) disposeObjectTree(prev);
          this.marshmallowTemplates.set(key, opt);
        } catch {
          if (this.disposed) return;
          const fb = optimizeTemplate(key, buildMarshmallowTemplate(key));
          const prev = this.marshmallowTemplates.get(key);
          if (prev) disposeObjectTree(prev);
          this.marshmallowTemplates.set(key, fb);
        }
      })
    );
    this.loadingPromise = marshmallowTask.then(() => undefined);
    return this.loadingPromise;
  }

  has(_key: CubeAssetKey): boolean {
    return true;
  }

  private getTemplate(key: CubeAssetKey): THREE.Group {
    let tpl = this.marshmallowTemplates.get(key);
    if (!tpl) {
      tpl = optimizeTemplate(key, buildMarshmallowTemplate(key));
      this.marshmallowTemplates.set(key, tpl);
    }
    return tpl;
  }

  clone(key: CubeAssetKey): THREE.Group {
    const tpl = this.getTemplate(key);
    const cloned = tpl.clone(true);
    cloned.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.userData.sharedAsset = true;
      mesh.userData.sharedGeometry = true;
      if (this.stylizedMode && mesh.material) {
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map(toStylizedLambert)
          : toStylizedLambert(mesh.material);
        mesh.userData.ownedMaterial = true;
      }
    });
    return cloned;
  }

  /**
   * Renders many copies of a static merged template as one InstancedMesh per material.
   * Shares template geometries/materials cleanly — mark `userData.sharedAsset = true` so
   * callers don't dispose cached template buffers when rebuilding levels.
   */
  createInstancedBatch(
    key: CubeAssetKey,
    matrices: THREE.Matrix4[],
    castShadow: boolean,
    receiveShadow: boolean
  ): THREE.Group {
    const batch = new THREE.Group();
    if (matrices.length === 0) return batch;
    const tpl = this.getTemplate(key);
    tpl.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry || Array.isArray(mesh.material)) return;
      const mat = this.stylizedMode ? toStylizedLambert(mesh.material) : mesh.material;
      const inst = new THREE.InstancedMesh(mesh.geometry, mat, matrices.length);
      inst.userData.sharedAsset = true;
      inst.userData.ownedMaterial = this.stylizedMode;
      inst.castShadow = castShadow;
      inst.receiveShadow = receiveShadow;
      for (let i = 0; i < matrices.length; i++) {
        inst.setMatrixAt(i, matrices[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      batch.add(inst);
    });
    return batch;
  }

  dispose(): void {
    this.disposed = true;
    for (const group of this.templates.values()) {
      disposeObjectTree(group);
    }
    this.templates.clear();
    for (const group of this.marshmallowTemplates.values()) {
      disposeObjectTree(group);
    }
    this.marshmallowTemplates.clear();
  }
}
