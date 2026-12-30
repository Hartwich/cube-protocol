import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  CUBE_COLOR_HEX,
  ELEVATION_HEIGHT,
  type CubeButtonState,
  type CubeElevation,
  type CubeGraphicsTheme,
  type CubeProtocolState
} from "../protocol.js";

const NEUTRAL_SWITCH_DEFAULT_HEX = "#cbd5e1";
const NEUTRAL_SWITCH_MARSHMALLOW_HEX = "#f5ebe0";

function resolveButtonColor(btn: CubeButtonState, isMarshmallow: boolean): string {
  if (btn.colorFilter) return CUBE_COLOR_HEX[btn.colorFilter];
  return isMarshmallow ? NEUTRAL_SWITCH_MARSHMALLOW_HEX : NEUTRAL_SWITCH_DEFAULT_HEX;
}
import { CubeAssetLibrary, cloneTintedMaterial, enableShadows, tintMaterial } from "./AssetLoader.js";
import { CubeAudioEngine } from "./AudioEngine.js";
import { buildAtriumBackdrop, type BackdropHandle } from "./BackdropBuilder.js";
import { buildMarshmallowBackdrop } from "./MarshmallowAssets.js";
import { createSurfaceTextures, type SurfaceTextureSet } from "./SurfaceTextures.js";

const CUBE_HALF = 0.35;
const LASER_MUZZLE = 0.28;
const PERF_ATTR = "data-opl-performance-mode";
const PERF_EVENT = "opl:performance-mode-change";

function readPerfMode(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.getAttribute(PERF_ATTR) === "1";
}

function shortestAngleDelta(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function elevY(elev: CubeElevation | undefined): number {
  return (elev ?? 0) * ELEVATION_HEIGHT;
}

function disposeHierarchy(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.userData?.sharedAsset) {
      if (mesh.userData?.ownedMaterial) {
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        for (const m of mats) m.dispose();
      }
      return;
    }
    if (mesh.geometry && !mesh.userData?.sharedGeometry) {
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of mats) m.dispose();
  });
}

/** Exact 2D ray-vs-AABB slab intersection matching server laser raycast. */
function rayAABB2D(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  cx: number,
  cz: number,
  half: number,
  maxDist: number
): number | null {
  let tMin = 0;
  let tMax = maxDist;
  if (Math.abs(dx) < 1e-8) {
    if (ox < cx - half || ox > cx + half) return null;
  } else {
    let t1 = (cx - half - ox) / dx;
    let t2 = (cx + half - ox) / dx;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }
  if (Math.abs(dz) < 1e-8) {
    if (oz < cz - half || oz > cz + half) return null;
  } else {
    let t1 = (cz - half - oz) / dz;
    let t2 = (cz + half - oz) / dz;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }
  return tMin >= 0 && tMin <= maxDist ? tMin : null;
}

interface RobotView {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  pingRing: THREE.Mesh;
  goalBeacon: THREE.Mesh;
  mirrorHalo: THREE.Mesh;
  contactShadow: THREE.Mesh;
  floorGlow: THREE.Mesh;
  targetX: number;
  targetY: number;
  targetZ: number;
  vx: number;
  vz: number;
  targetYaw: number;
  alive: boolean;
  falling: boolean;
  onGoal: boolean;
  controlsMirrored: boolean;
  pingUntil: number;
  colorHex: string;
}

interface LaserSegMesh {
  core: THREE.Mesh;
  glow: THREE.Mesh;
  floorStrip: THREE.Mesh;
}

interface LaserVisual {
  turret: THREE.Group;
  turretFloorGlow: THREE.Mesh;
  segments: LaserSegMesh[];
  bounceSparks: THREE.Mesh[];
  spark: THREE.Mesh;
  shieldDisc: THREE.Mesh;
  colorHex: string;
  baseY: number;
  currentAngle: number;
}

interface ButtonVisual {
  root: THREE.Group;
  cap: THREE.Object3D | null;
  glowDisc: THREE.Mesh;
  pips: THREE.Mesh[];
  baseCapY: number;
  baseY: number;
  switchColor: string;
}

interface SpikeVisual {
  root: THREE.Group;
  spikes: THREE.Object3D | null;
  baseSpikesY: number;
  hidden: boolean;
}

interface CrumbleVisual {
  group: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
}

interface ConveyorVisual {
  chevrons: THREE.Mesh[];
  cx: number;
  cz: number;
  baseY: number;
}

interface PushBlockVisual {
  group: THREE.Group;
  trimMat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial | THREE.MeshBasicMaterial | null;
  baseY: number;
}

interface MirrorVisual {
  group: THREE.Group;
  prism: THREE.Object3D;
  currentYaw: number;
}

interface SensorVisual {
  orbMat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial | THREE.MeshBasicMaterial | null;
  orb: THREE.Object3D;
  halo: THREE.Mesh;
  outerRing: THREE.Object3D;
  beamCol: THREE.Mesh;
}

interface MirrorZoneVisual {
  group: THREE.Group;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
}

interface OneWayGateVisual {
  group: THREE.Group;
  chevrons: THREE.Mesh[];
}

interface MineVisual {
  group: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial | THREE.MeshBasicMaterial | null;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  blastSphere: THREE.Mesh;
  blastMat: THREE.MeshBasicMaterial;
  blastProgress: number;
  blastRadius: number;
}

interface TeleporterVisual {
  id: string;
  innerRing: THREE.Mesh;
  outerHalo: THREE.Mesh;
}

interface GoalVisual {
  beacon: THREE.Mesh;
  marker: THREE.Group;
  inlayMat: THREE.MeshBasicMaterial;
  baseY: number;
}

interface ShatterParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
  maxLife: number;
}

const MAX_LASER_SEG_POOL = 8;

function dirToThreeYaw(dir: string): number {
  switch (dir) {
    case "east": return 0;
    case "south": return -Math.PI / 2;
    case "west": return Math.PI;
    case "north": return Math.PI / 2;
    default: return 0;
  }
}

export class CubeProtocolRenderer {
  private container?: HTMLElement;
  private renderer?: THREE.WebGLRenderer;
  private scene?: THREE.Scene;
  private camera?: THREE.PerspectiveCamera;
  private pmrem?: THREE.PMREMGenerator;
  private envRT?: THREE.WebGLRenderTarget;
  private hemiLight?: THREE.HemisphereLight;
  private keyLight?: THREE.DirectionalLight;
  private rimLight?: THREE.DirectionalLight;
  private fillLight?: THREE.DirectionalLight;
  private underCoreLight?: THREE.PointLight;
  private fxLight?: THREE.PointLight;
  private fxLightIntensity = 0;
  private surfaceTextures?: SurfaceTextureSet;
  private graphicsTheme: CubeGraphicsTheme = "marshmallow";
  private performanceMode = false;
  private perfListener?: (event: Event) => void;

  private levelGroup = new THREE.Group();
  private dynamicGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private backdrop: BackdropHandle | null = null;

  private assets = new CubeAssetLibrary();
  private audio = new CubeAudioEngine();
  private assetsReady = false;
  private shatterGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);

  private currentLevelKey = "";
  private lastEventSeq = 0;
  private state: CubeProtocolState | null = null;

  private robotViews = new Map<string, RobotView>();
  private bridgeMeshes = new Map<string, { group: THREE.Group; baseY: number }>();
  private moverMeshes = new Map<string, { group: THREE.Group; baseY: number }>();
  private liftMeshes = new Map<string, THREE.Group>();
  private crumbleVisuals = new Map<string, CrumbleVisual>();
  private conveyorVisuals = new Map<string, ConveyorVisual>();
  private pushBlockVisuals = new Map<string, PushBlockVisual>();
  private syncBlockVisuals = new Map<string, { group: THREE.Group; baseY: number }>();
  private mirrorVisuals = new Map<string, MirrorVisual>();
  private sensorVisuals = new Map<string, SensorVisual>();
  private mirrorZoneVisuals = new Map<string, MirrorZoneVisual>();
  private oneWayGateVisuals = new Map<string, OneWayGateVisual>();
  private mineVisuals = new Map<string, MineVisual>();
  private buttonVisuals = new Map<string, ButtonVisual>();
  private spikeVisuals = new Map<string, SpikeVisual>();
  private laserVisuals = new Map<string, LaserVisual>();
  private teleporterVisuals: TeleporterVisual[] = [];
  private phaseMeshes: THREE.Mesh[] = [];
  private goalBeacons = new Map<number, GoalVisual>();
  private particles: ShatterParticle[] = [];

  private camTarget = new THREE.Vector3(4, 0, 3);
  private camPos = new THREE.Vector3(4, 12, 13);
  private tmpDesiredPos = new THREE.Vector3();
  private camShake = 0;
  private clockTime = 0;
  private lastFrameMs = 0;
  private rafId: number | null = null;
  private resizeObserver?: ResizeObserver;
  private disposed = false;

  mount(container: HTMLElement): void {
    this.container = container;
    this.performanceMode = readPerfMode();
    this.assets.setStylizedMode(this.performanceMode);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !this.performanceMode,
      powerPreference: "high-performance",
      alpha: false
    });
    renderer.setPixelRatio(this.performanceMode ? 0.75 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !this.performanceMode;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = this.performanceMode ? 1.12 : 1.22;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#071022");
    scene.fog = new THREE.FogExp2("#0c1c36", 0.017);
    this.scene = scene;

    // RoomEnvironment IBL (kept ready, unbound in Performance Mode)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.pmrem = pmrem;
    this.envRT = envTex;
    scene.environment = this.performanceMode ? null : envTex.texture;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 160);
    camera.position.copy(this.camPos);
    camera.lookAt(this.camTarget);
    this.camera = camera;

    // Lighting rig
    const hemi = new THREE.HemisphereLight("#72b8ff", "#0b162a", this.performanceMode ? 1.15 : 0.95);
    scene.add(hemi);
    this.hemiLight = hemi;

    const key = new THREE.DirectionalLight("#fff5e8", 2.65);
    key.position.set(10, 16, 8);
    key.castShadow = !this.performanceMode;
    key.shadow.mapSize.set(1536, 1536);
    key.shadow.radius = 2.4;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 42;
    key.shadow.camera.left = -10;
    key.shadow.camera.right = 10;
    key.shadow.camera.top = 10;
    key.shadow.camera.bottom = -10;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.022;
    scene.add(key);
    scene.add(key.target);
    this.keyLight = key;

    const rim = new THREE.DirectionalLight("#38bdf8", 1.45);
    rim.position.set(-11, 9, -10);
    scene.add(rim);
    this.rimLight = rim;

    const fill = new THREE.DirectionalLight("#fb923c", 0.42);
    fill.position.set(6, 4, -8);
    scene.add(fill);
    this.fillLight = fill;

    const underCoreLight = new THREE.PointLight("#38bdf8", this.performanceMode ? 0 : 4.5, 11, 1.4);
    underCoreLight.position.set(4, -1.6, 3);
    scene.add(underCoreLight);
    this.underCoreLight = underCoreLight;

    const fxLight = new THREE.PointLight("#ffffff", 0, 8, 1.8);
    scene.add(fxLight);
    this.fxLight = fxLight;

    scene.add(this.levelGroup, this.dynamicGroup, this.fxGroup);

    this.surfaceTextures = createSurfaceTextures();
    this.assets.setSurfaceMaps(this.surfaceTextures);

    this.assets.loadAll().then(() => {
      if (this.disposed) return;
      this.assetsReady = true;
      this.currentLevelKey = "";
      if (this.state) this.rebuildLevelIfNeeded(this.state);
    });

    // Listen to live Host Settings Performance Mode toggle
    this.perfListener = (event: Event) => {
      const enabled = Boolean((event as CustomEvent<{ enabled?: boolean }>).detail?.enabled);
      this.applyPerformanceMode(enabled);
    };
    window.addEventListener(PERF_EVENT, this.perfListener);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastFrameMs = performance.now();
    const loop = (now: number) => {
      if (this.disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
      this.lastFrameMs = now;
      this.animate(dt);
      renderer.render(scene, camera);
      this.rafId = requestAnimationFrame(loop);
    };
    this.applyThemeLighting(this.graphicsTheme);
    this.rafId = requestAnimationFrame(loop);
  }

  private applyThemeLighting(theme: CubeGraphicsTheme): void {
    if (!this.scene || !this.renderer) return;
    const isMarshmallow = theme === "marshmallow";
    if (isMarshmallow) {
      this.scene.background = new THREE.Color("#f5d6e8");
      this.scene.fog = new THREE.FogExp2("#f3d1e6", 0.013);
      if (this.hemiLight) {
        this.hemiLight.color.set("#fff9f0");
        this.hemiLight.groundColor.set("#e9b8d4");
        this.hemiLight.intensity = this.performanceMode ? 1.02 : 0.86;
      }
      if (this.keyLight) {
        this.keyLight.color.set("#fff7e6");
        this.keyLight.intensity = 1.78;
      }
      if (this.rimLight) {
        this.rimLight.color.set("#f472b6");
        this.rimLight.intensity = 0.88;
      }
      if (this.fillLight) {
        this.fillLight.color.set("#93c5fd");
        this.fillLight.intensity = 0.56;
      }
      if (this.underCoreLight) {
        this.underCoreLight.color.set("#f9a8d4");
        this.underCoreLight.intensity = this.performanceMode ? 0 : 1.9;
      }
      this.renderer.toneMappingExposure = this.performanceMode ? 0.96 : 1.0;
    } else {
      this.scene.background = new THREE.Color("#071022");
      this.scene.fog = new THREE.FogExp2("#0c1c36", 0.017);
      if (this.hemiLight) {
        this.hemiLight.color.set("#72b8ff");
        this.hemiLight.groundColor.set("#0b162a");
        this.hemiLight.intensity = this.performanceMode ? 1.15 : 0.95;
      }
      if (this.keyLight) {
        this.keyLight.color.set("#fff5e8");
        this.keyLight.intensity = 2.65;
      }
      if (this.rimLight) {
        this.rimLight.color.set("#38bdf8");
        this.rimLight.intensity = 1.45;
      }
      if (this.fillLight) {
        this.fillLight.color.set("#fb923c");
        this.fillLight.intensity = 0.42;
      }
      if (this.underCoreLight) {
        this.underCoreLight.color.set("#38bdf8");
        this.underCoreLight.intensity = this.performanceMode ? 0 : 4.5;
      }
      this.renderer.toneMappingExposure = this.performanceMode ? 1.12 : 1.22;
    }
  }

  private applyPerformanceMode(enabled: boolean): void {
    if (this.performanceMode === enabled || !this.renderer || !this.scene) return;
    this.performanceMode = enabled;
    this.assets.setStylizedMode(enabled);
    // 3.1 Render resolution cap
    this.renderer.setPixelRatio(enabled ? 0.75 : Math.min(window.devicePixelRatio || 1, 1.5));
    this.handleResize();
    // 3.2 Dynamic shadow maps off in Performance Mode
    this.renderer.shadowMap.enabled = !enabled;
    this.renderer.shadowMap.needsUpdate = true;
    if (this.keyLight) this.keyLight.castShadow = !enabled;
    // 3.3 Stylized Lambert shaders without RoomEnvironment IBL
    this.scene.environment = enabled ? null : (this.envRT?.texture ?? null);
    this.applyThemeLighting(this.graphicsTheme);
    if (this.fxLight && enabled) this.fxLight.intensity = 0;

    // Force rebuild so meshes pick up Lambert vs PBR materials cleanly
    this.currentLevelKey = "";
    if (this.state) this.rebuildLevelIfNeeded(this.state);
  }

  setState(state: CubeProtocolState | null): void {
    this.state = state;
    if (!state) return;

    const nextTheme: CubeGraphicsTheme = "marshmallow";
    if (nextTheme !== this.graphicsTheme) {
      this.graphicsTheme = nextTheme;
      this.assets.setTheme(nextTheme);
      this.applyThemeLighting(nextTheme);
    }

    this.rebuildLevelIfNeeded(state);

    if (state.lastEvent && state.lastEvent.seq > this.lastEventSeq) {
      this.lastEventSeq = state.lastEvent.seq;
      switch (state.lastEvent.kind) {
        case "button":
          this.audio.playButton();
          break;
        case "goal_lock":
          this.audio.playGoalLock();
          break;
        case "ping":
          this.audio.playPing();
          break;
        case "reset":
          this.audio.playReset();
          break;
        case "teleport":
          this.audio.playTeleport();
          if (!this.performanceMode && this.fxLight) {
            this.fxLight.color.set(state.lastEvent.colorHex ?? "#a855f7");
            this.fxLight.position.set(state.lastEvent.x ?? 4, 0.8, state.lastEvent.z ?? 3);
            this.fxLightIntensity = 6.5;
          }
          break;
        case "crumble":
          this.audio.playCrumble();
          this.camShake = Math.max(this.camShake, 0.14);
          this.spawnShatter(
            state.lastEvent.x ?? 4,
            0.05,
            state.lastEvent.z ?? 3,
            state.lastEvent.colorHex ?? "#f59e0b"
          );
          break;
        case "bridge_lock":
          this.audio.playBridgeLock();
          if (!this.performanceMode && this.fxLight) {
            this.fxLight.color.set(state.lastEvent.colorHex ?? "#38bdf8");
            this.fxLight.position.set(state.lastEvent.x ?? 4, 0.3, state.lastEvent.z ?? 3);
            this.fxLightIntensity = 5.0;
          }
          break;
        case "mine_arm":
          this.audio.playMineArm();
          break;
        case "explosion":
          this.audio.playExplosion();
          this.camShake = 0.52;
          if (!this.performanceMode && this.fxLight) {
            this.fxLight.color.set("#f97316");
            this.fxLight.position.set(state.lastEvent.x ?? 4, 1.1, state.lastEvent.z ?? 3);
            this.fxLightIntensity = 12.0;
          }
          this.spawnShatter(
            state.lastEvent.x ?? 4,
            0.4,
            state.lastEvent.z ?? 3,
            "#f97316"
          );
          break;
        case "level_clear":
          this.audio.playLevelClear();
          break;
        case "death":
          this.audio.playDeath(this.graphicsTheme);
          this.camShake = 0.38;
          if (!this.performanceMode && this.fxLight) {
            this.fxLight.color.set(state.lastEvent.colorHex ?? "#ef4444");
            this.fxLight.position.set(state.lastEvent.x ?? 4, 0.9, state.lastEvent.z ?? 3);
            this.fxLightIntensity = 9.0;
          }
          this.spawnShatter(
            state.lastEvent.x ?? 4,
            0.35,
            state.lastEvent.z ?? 3,
            state.lastEvent.colorHex ?? "#ef4444"
          );
          break;
      }
    }

    const seen = new Set<string>();
    for (const r of Object.values(state.robots)) {
      seen.add(r.playerId);
      let view = this.robotViews.get(r.playerId);
      if (!view) {
        view = this.createRobotView(r.colorHex);
        view.group.position.set(r.x, r.y, r.z);
        this.robotViews.set(r.playerId, view);
        this.dynamicGroup.add(view.group);
      }
      view.targetX = r.x;
      view.targetY = r.y;
      view.targetZ = r.z;
      view.vx = r.vx;
      view.vz = r.vz;
      view.targetYaw = r.facingRad;
      view.alive = r.alive;
      view.falling = r.falling;
      view.onGoal = r.onGoal;
      view.controlsMirrored = Boolean(r.controlsMirrored);
      view.pingUntil = r.pingUntil;
      view.colorHex = r.colorHex;
      view.group.visible = r.alive;
    }
    for (const [id, view] of this.robotViews.entries()) {
      if (!seen.has(id)) {
        this.dynamicGroup.remove(view.group);
        disposeHierarchy(view.group);
        this.robotViews.delete(id);
      }
    }
  }

  private createRobotView(colorHex: string): RobotView {
    const group = new THREE.Group();
    const bodyPivot = new THREE.Group();
    const model = this.assets.clone("cube_bot");
    enableShadows(model, !this.performanceMode, !this.performanceMode);
    tintMaterial(model, "Mat_BotChassis", colorHex);
    tintMaterial(model, "Mat_BotCoreGlow", colorHex, { emissive: true, emissiveIntensity: 2.2 });
    bodyPivot.add(model);
    group.add(bodyPivot);

    const pingRing = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.58, 28),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    pingRing.rotation.x = -Math.PI / 2;
    pingRing.position.y = 0.04;
    group.add(pingRing);

    const goalBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.44, 2.2, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    goalBeacon.position.y = 1.1;
    group.add(goalBeacon);

    const mirrorHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.032, 6, 16),
      new THREE.MeshBasicMaterial({
        color: "#e879f9",
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    mirrorHalo.rotation.x = Math.PI / 2;
    mirrorHalo.position.y = 0.96;
    group.add(mirrorHalo);

    // Cheap contact AO shadow disc (essential in Performance Mode too!)
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 1.12),
      new THREE.MeshBasicMaterial({
        map: this.surfaceTextures?.softShadowDisc,
        transparent: true,
        opacity: this.performanceMode ? 0.85 : 0.72,
        depthWrite: false
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.008;
    group.add(contactShadow);

    const floorGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.38, 1.38),
      new THREE.MeshBasicMaterial({
        map: this.surfaceTextures?.softGlowDisc,
        color: colorHex,
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.y = 0.012;
    group.add(floorGlow);

    return {
      group,
      bodyPivot,
      pingRing,
      goalBeacon,
      mirrorHalo,
      contactShadow,
      floorGlow,
      targetX: 0,
      targetY: 0,
      targetZ: 0,
      vx: 0,
      vz: 0,
      targetYaw: 0,
      alive: true,
      falling: false,
      onGoal: false,
      controlsMirrored: false,
      pingUntil: 0,
      colorHex
    };
  }

  private rebuildLevelIfNeeded(state: CubeProtocolState): void {
    const isMarshmallow = this.graphicsTheme === "marshmallow";
    const key = `${state.levelId}:${state.playerCount}:${this.assetsReady}:${this.performanceMode ? 1 : 0}:${this.graphicsTheme}`;
    if (key === this.currentLevelKey) return;
    this.currentLevelKey = key;

    this.clearGroup(this.levelGroup);
    if (this.backdrop) {
      this.scene?.remove(this.backdrop.group);
      this.backdrop.dispose();
      this.backdrop = null;
    }

    this.bridgeMeshes.clear();
    this.moverMeshes.clear();
    this.liftMeshes.clear();
    this.crumbleVisuals.clear();
    this.conveyorVisuals.clear();
    this.pushBlockVisuals.clear();
    this.syncBlockVisuals.clear();
    this.mirrorVisuals.clear();
    this.sensorVisuals.clear();
    this.mirrorZoneVisuals.clear();
    this.oneWayGateVisuals.clear();
    this.mineVisuals.clear();
    this.buttonVisuals.clear();
    this.spikeVisuals.clear();
    this.laserVisuals.clear();
    this.teleporterVisuals = [];
    this.phaseMeshes = [];
    this.goalBeacons.clear();

    for (const v of this.robotViews.values()) {
      this.dynamicGroup.remove(v.group);
      disposeHierarchy(v.group);
    }
    this.robotViews.clear();

    const cx = (state.gridCols - 1) * 0.5;
    const cz = (state.gridRows - 1) * 0.5;
    let maxElev = 0;
    for (const t of state.tiles) {
      if ((t.elevation ?? 0) > maxElev) maxElev = t.elevation ?? 0;
    }
    const elevLift = maxElev * ELEVATION_HEIGHT;
    this.camTarget.set(cx, 0.1 + elevLift * 0.38, cz);
    const span = Math.max(state.gridCols, state.gridRows * 1.28) + maxElev * 0.7;
    const dist = span * 1.18 + 3.2;
    this.camPos.set(cx + span * 0.14, dist * 0.92 + elevLift * 0.85, cz + dist * 0.86);

    if (this.keyLight) {
      this.keyLight.position.set(cx + 9.5, 15.5 + elevLift, cz + 7.5);
      this.keyLight.target.position.set(cx, elevLift * 0.35, cz);
      const frustum = Math.max(7.5, span * 0.84);
      this.keyLight.shadow.camera.left = -frustum;
      this.keyLight.shadow.camera.right = frustum;
      this.keyLight.shadow.camera.top = frustum;
      this.keyLight.shadow.camera.bottom = -frustum;
      this.keyLight.shadow.camera.updateProjectionMatrix();
    }
    if (this.rimLight) this.rimLight.position.set(cx - 11, 9 + elevLift, cz - 10);
    if (this.fillLight) this.fillLight.position.set(cx + 6, 4 + elevLift, cz - 8);
    if (this.underCoreLight) this.underCoreLight.position.set(cx, -1.6, cz);

    this.backdrop = isMarshmallow
      ? buildMarshmallowBackdrop(cx, cz, state.gridCols, state.gridRows, this.performanceMode)
      : buildAtriumBackdrop(cx, cz, state.gridCols, state.gridRows, this.assets, this.performanceMode);
    this.scene?.add(this.backdrop.group);

    // 1. Floor tiles (elevation 0..3 & recessed Elevation -1 trench slabs) & wall pillars batched via InstancedMesh
    const occupiedTiles = new Set<string>();
    const tileMatrices: THREE.Matrix4[] = [];
    const wallMatrices: THREE.Matrix4[] = [];
    let strutMat: THREE.Material | null = null;
    const getStrutMat = (): THREE.Material => {
      if (!strutMat) {
        strutMat = this.performanceMode
          ? new THREE.MeshLambertMaterial({ color: isMarshmallow ? "#9a5b32" : "#334155" })
          : new THREE.MeshStandardMaterial({
              color: isMarshmallow ? "#9a5b32" : "#334155",
              metalness: isMarshmallow ? 0.04 : 0.72,
              roughness: isMarshmallow ? 0.68 : 0.36
            });
      }
      return strutMat;
    };
    const tierAccentColors = isMarshmallow
      ? ["#f9a8d4", "#f9a8d4", "#c084fc", "#facc15"]
      : ["#38bdf8", "#38bdf8", "#a855f7", "#facc15"];

    // Skip standard base tiles underneath ice/conveyor slabs to eliminate Z-fighting flicker
    const specialFloorKeys = new Set<string>();
    for (const it of state.iceTiles ?? []) {
      specialFloorKeys.add(`${it.x},${it.z},${it.elevation ?? 0}`);
    }
    for (const cv of state.conveyors ?? []) {
      specialFloorKeys.add(`${cv.x},${cv.z},${cv.elevation ?? 0}`);
    }

    for (const t of state.tiles) {
      occupiedTiles.add(`${t.x},${t.z}`);
      const ty = elevY(t.elevation);
      const elev = t.elevation ?? 0;

      if (t.kind === "trench") {
        // Place a clean regular floor slab 1 block lower (Elevation -1) so crates lock flush on top
        // and robots can safely drop down onto it without ugly hollow box walls!
        tileMatrices.push(new THREE.Matrix4().makeTranslation(t.x, ty - 0.76, t.z));
        continue;
      }

      if (!(t.kind === "standard" && specialFloorKeys.has(`${t.x},${t.z},${elev}`))) {
        tileMatrices.push(new THREE.Matrix4().makeTranslation(t.x, ty, t.z));
      }
      if (t.kind === "wall") {
        wallMatrices.push(new THREE.Matrix4().makeTranslation(t.x, ty, t.z));
      }
      if (elev >= 1) {
        const colH = elev * ELEVATION_HEIGHT + 0.12;
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22, colH, 0.22), getStrutMat());
        strut.position.set(t.x, ty - colH * 0.5 - 0.12, t.z);
        this.levelGroup.add(strut);

        if (elev >= 2) {
          const trim = new THREE.Mesh(
            new THREE.BoxGeometry(0.96, 0.04, 0.96),
            new THREE.MeshBasicMaterial({
              color: tierAccentColors[elev] ?? "#a855f7",
              transparent: true,
              opacity: 0.32
            })
          );
          trim.position.set(t.x, ty - 0.22, t.z);
          this.levelGroup.add(trim);
        }
      }
    }
    for (const l of state.lasers) {
      if (!occupiedTiles.has(`${l.x},${l.z}`)) {
        tileMatrices.push(new THREE.Matrix4().makeTranslation(l.x, elevY(l.elevation), l.z));
        occupiedTiles.add(`${l.x},${l.z}`);
      }
    }

    const castShadow = !this.performanceMode;
    if (tileMatrices.length > 0) {
      this.levelGroup.add(this.assets.createInstancedBatch("tile_standard", tileMatrices, false, castShadow));
    }
    if (wallMatrices.length > 0) {
      this.levelGroup.add(this.assets.createInstancedBatch("wall_pillar", wallMatrices, castShadow, castShadow));
    }

    // 2. Retractable bridges
    for (const b of state.bridges) {
      const bridge = this.assets.clone("tile_moving");
      const baseY = elevY(b.elevation);
      bridge.position.set(b.x, baseY, b.z);
      enableShadows(bridge, castShadow, castShadow);
      tintMaterial(bridge, "Mat_ChannelGlow", b.linkColor, { emissive: true, emissiveIntensity: 2.0 });
      this.bridgeMeshes.set(b.id, { group: bridge, baseY });
      this.levelGroup.add(bridge);
    }

    // 3. Moving ferries (+ optional guide rails; hidden on secret/multi-waypoint orbits)
    for (const m of state.movers) {
      const baseY = elevY(m.elevation);
      if (!m.hideRail && !(m.waypoints && m.waypoints.length > 2)) {
        const dx = m.toX - m.fromX;
        const dz = m.toZ - m.fromZ;
        const len = Math.hypot(dx, dz) + 0.4;
        const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.14), getStrutMat());
        rail.position.set((m.fromX + m.toX) * 0.5, baseY - 0.34, (m.fromZ + m.toZ) * 0.5);
        rail.rotation.y = Math.atan2(-dz, dx);
        this.levelGroup.add(rail);
      }

      const mover = this.assets.clone("tile_moving");
      mover.position.set(m.x, baseY, m.z);
      enableShadows(mover, castShadow, castShadow);
      tintMaterial(mover, "Mat_ChannelGlow", m.linkColor, { emissive: true, emissiveIntensity: 2.2 });
      this.moverMeshes.set(m.id, { group: mover, baseY });
      this.levelGroup.add(mover);
    }

    // 4. Vertical Lifts (sleek floating deck with glowing floor outline pad — no vertical corner posts)
    for (const lf of state.lifts) {
      const liftMesh = this.assets.clone("tile_moving");
      liftMesh.position.set(lf.x, lf.height, lf.z);
      enableShadows(liftMesh, castShadow, castShadow);
      tintMaterial(liftMesh, "Mat_ChannelGlow", lf.linkColor, { emissive: true, emissiveIntensity: 2.4 });
      this.liftMeshes.set(lf.id, liftMesh);
      this.levelGroup.add(liftMesh);

      const outline = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.5, 4),
        new THREE.MeshBasicMaterial({
          color: lf.linkColor,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      outline.rotation.x = -Math.PI / 2;
      outline.rotation.z = Math.PI / 4;
      outline.position.set(lf.x, elevY(lf.fromElevation) - 0.35, lf.z);
      this.levelGroup.add(outline);
    }

    // 5. Color-Phase holographic laser-grid energy tiles
    for (const pt of state.phaseTiles) {
      const py = elevY(pt.elevation);
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.94, 0.08, 0.94),
        new THREE.MeshBasicMaterial({
          color: pt.colorHex,
          transparent: true,
          opacity: isMarshmallow ? 0.38 : 0.28,
          blending: isMarshmallow ? THREE.NormalBlending : THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      frame.position.set(pt.x, py - 0.04, pt.z);
      this.levelGroup.add(frame);

      const grid = new THREE.Mesh(
        new THREE.PlaneGeometry(0.86, 0.86, 3, 3),
        new THREE.MeshBasicMaterial({
          color: pt.colorHex,
          wireframe: true,
          transparent: true,
          opacity: 0.88,
          blending: isMarshmallow ? THREE.NormalBlending : THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      grid.rotation.x = -Math.PI / 2;
      grid.position.set(pt.x, py + 0.015, pt.z);
      this.levelGroup.add(grid);
      this.phaseMeshes.push(grid);
    }

    // 6. Teleporters (neutral unless color-filtered, with charge-up pulse animation)
    for (const tp of state.teleporters) {
      const py = elevY(tp.elevation);
      const tpColor = tp.colorFilter
        ? CUBE_COLOR_HEX[tp.colorFilter]
        : (isMarshmallow ? "#fff7ed" : "#cbd5e1");
      const pad = this.assets.clone("teleporter_pad");
      pad.position.set(tp.x, py, tp.z);
      enableShadows(pad, false, castShadow);
      tintMaterial(pad, "Mat_ChannelGlow", tpColor, {
        emissive: true,
        emissiveIntensity: tp.colorFilter ? 2.0 : 1.15
      });
      this.levelGroup.add(pad);

      const outerHalo = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.44, 24),
        new THREE.MeshBasicMaterial({
          color: tpColor,
          transparent: true,
          opacity: tp.colorFilter ? 0.88 : 0.65,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      outerHalo.rotation.x = -Math.PI / 2;
      outerHalo.position.set(tp.x, py + 0.095, tp.z);

      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.12, 0.24, 6),
        new THREE.MeshBasicMaterial({
          color: "#ffffff",
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.set(tp.x, py + 0.11, tp.z);

      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.36, 0.75, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: tpColor,
          transparent: true,
          opacity: tp.colorFilter ? 0.22 : 0.14,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      col.position.set(tp.x, py + 0.44, tp.z);
      this.levelGroup.add(outerHalo, innerRing, col);
      this.teleporterVisuals.push({ id: tp.id, innerRing, outerHalo });
    }

    // 7. Goal pads (high-contrast colored inlay + dark border + floating diamond marker)
    for (const g of state.goals) {
      const gy = elevY(g.elevation);
      const pad = this.assets.clone("goal_pad");
      pad.position.set(g.x, gy, g.z);
      enableShadows(pad, false, castShadow);
      tintMaterial(pad, "Mat_GoalGlow", g.colorHex, { emissive: true, emissiveIntensity: 2.6 });
      this.levelGroup.add(pad);

      const inlayMat = new THREE.MeshBasicMaterial({
        color: g.colorHex,
        transparent: true,
        opacity: 0.78
      });
      const inlay = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.74), inlayMat);
      inlay.rotation.x = -Math.PI / 2;
      inlay.position.set(g.x, gy + 0.056, g.z);
      this.levelGroup.add(inlay);

      const contrastBorder = new THREE.Mesh(
        new THREE.RingGeometry(0.36, 0.44, 4),
        new THREE.MeshBasicMaterial({
          color: "#0f172a",
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide
        })
      );
      contrastBorder.rotation.x = -Math.PI / 2;
      contrastBorder.rotation.z = Math.PI / 4;
      contrastBorder.position.set(g.x, gy + 0.058, g.z);
      this.levelGroup.add(contrastBorder);

      const marker = new THREE.Group();
      marker.position.set(g.x, gy + 1.15, g.z);
      const markerMat = new THREE.MeshBasicMaterial({ color: g.colorHex });
      const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), markerMat);
      const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.18, 4), markerMat);
      pointer.rotation.x = Math.PI;
      pointer.position.y = -0.24;
      const haloRing = new THREE.Mesh(
        new THREE.RingGeometry(0.22, 0.27, 16),
        new THREE.MeshBasicMaterial({ color: "#0f172a", transparent: true, opacity: 0.82, side: THREE.DoubleSide })
      );
      haloRing.rotation.x = Math.PI / 2;
      marker.add(diamond, pointer, haloRing);
      this.levelGroup.add(marker);

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 1.4, 20, 1, true),
        new THREE.MeshBasicMaterial({
          color: g.colorHex,
          transparent: true,
          opacity: 0.26,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      beacon.position.set(g.x, gy + 0.72, g.z);
      this.levelGroup.add(beacon);
      this.goalBeacons.set(g.slot, { beacon, marker, inlayMat, baseY: gy });

      const goalFloorGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55, 1.55),
        new THREE.MeshBasicMaterial({
          map: this.surfaceTextures?.softGlowDisc,
          color: g.colorHex,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      goalFloorGlow.rotation.x = -Math.PI / 2;
      goalFloorGlow.position.set(g.x, gy + 0.014, g.z);
      this.levelGroup.add(goalFloorGlow);
    }

    // 8. Pressure plates (scales up with rim pips when requiredWeight > 1)
    for (const btn of state.buttons) {
      const by = elevY(btn.elevation);
      const req = btn.requiredWeight ?? 1;
      const plate = this.assets.clone("pressure_plate");
      plate.position.set(btn.x, by, btn.z);
      if (req > 1) {
        plate.scale.set(1.28, 1, 1.28);
      }
      enableShadows(plate, false, castShadow);
      const switchColor = resolveButtonColor(btn, isMarshmallow);
      tintMaterial(plate, "Mat_SwitchGlow", switchColor, {
        emissive: true,
        emissiveIntensity: btn.colorFilter ? 2.1 : (isMarshmallow ? 0.55 : 1.15)
      });
      const glowDisc = new THREE.Mesh(
        new THREE.PlaneGeometry(req > 1 ? 1.75 : 1.4, req > 1 ? 1.75 : 1.4),
        new THREE.MeshBasicMaterial({
          map: this.surfaceTextures?.softGlowDisc,
          color: switchColor,
          transparent: true,
          opacity: btn.colorFilter ? 0.25 : 0.16,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      glowDisc.rotation.x = -Math.PI / 2;
      glowDisc.position.set(btn.x, by + 0.013, btn.z);
      this.levelGroup.add(glowDisc);

      const pips: THREE.Mesh[] = [];
      if (req > 1) {
        for (let i = 0; i < req; i++) {
          const ang = (i / req) * Math.PI * 2 + Math.PI / 4;
          const pip = new THREE.Mesh(
            new THREE.SphereGeometry(0.068, 10, 10),
            new THREE.MeshBasicMaterial({ color: "#334155" })
          );
          pip.position.set(btn.x + Math.cos(ang) * 0.56, by + 0.09, btn.z + Math.sin(ang) * 0.56);
          this.levelGroup.add(pip);
          pips.push(pip);
        }
      }

      const cap = plate.getObjectByName("PlateCap") ?? null;
      this.buttonVisuals.set(btn.id, {
        root: plate,
        cap,
        glowDisc,
        pips,
        baseCapY: cap ? cap.position.y : 0.1,
        baseY: by,
        switchColor
      });
      this.levelGroup.add(plate);
    }

    // 9. Spike traps (elevation-aware; hide warning trim completely when `hidden === true`!)
    for (const sp of state.spikes) {
      const sy = elevY(sp.elevation);
      const trap = this.assets.clone("spike_trap");
      trap.position.set(sp.x, sy, sp.z);
      enableShadows(trap, castShadow, castShadow);
      if (sp.hidden) {
        trap.visible = sp.extend > 0.04;
      }
      const spikes = trap.getObjectByName("SpikesMesh") ?? null;
      this.spikeVisuals.set(sp.id, {
        root: trap,
        spikes,
        baseSpikesY: spikes ? spikes.position.y : 0,
        hidden: Boolean(sp.hidden)
      });
      this.levelGroup.add(trap);
    }

    // 10. Laser turrets (elevation-aware: fixed, tracking, linked-rotate, patrolling rails, and multi-bounce segment pool)
    for (const l of state.lasers) {
      const ly = elevY(l.elevation);
      if (l.patrolToX !== undefined && l.patrolToZ !== undefined) {
        const fx = l.fromX ?? l.x;
        const fz = l.fromZ ?? l.z;
        const rdx = l.patrolToX - fx;
        const rdz = l.patrolToZ - fz;
        const rlen = Math.hypot(rdx, rdz) + 0.4;
        const pRail = new THREE.Mesh(new THREE.BoxGeometry(rlen, 0.07, 0.22), getStrutMat());
        pRail.position.set((fx + l.patrolToX) * 0.5, ly + 0.035, (fz + l.patrolToZ) * 0.5);
        pRail.rotation.y = Math.atan2(-rdz, rdx);
        this.levelGroup.add(pRail);
      }

      const turret = this.assets.clone("laser_turret");
      turret.position.set(l.x, ly, l.z);
      turret.rotation.y = -l.angleRad;
      enableShadows(turret, castShadow, castShadow);
      tintMaterial(turret, "Mat_LaserLens", l.colorHex, { emissive: true, emissiveIntensity: 3.2 });
      this.levelGroup.add(turret);

      const isBarrier = l.color === "all";
      const coreRadius = isBarrier ? 0.05 : 0.036;
      const glowRadius = isBarrier ? 0.15 : 0.11;
      const segPool: LaserSegMesh[] = [];
      for (let i = 0; i < MAX_LASER_SEG_POOL; i++) {
        const core = new THREE.Mesh(
          new THREE.CylinderGeometry(coreRadius, coreRadius, 1, 8),
          new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.96 })
        );
        const glow = new THREE.Mesh(
          new THREE.CylinderGeometry(glowRadius, glowRadius, 1, 10),
          new THREE.MeshBasicMaterial({
            color: l.colorHex,
            transparent: true,
            opacity: isMarshmallow ? (isBarrier ? 0.72 : 0.62) : (isBarrier ? 0.56 : 0.46),
            blending: isMarshmallow ? THREE.NormalBlending : THREE.AdditiveBlending,
            depthWrite: false
          })
        );
        const floorStrip = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 0.14),
          new THREE.MeshBasicMaterial({
            color: l.colorHex,
            transparent: true,
            opacity: isMarshmallow ? 0.48 : 0.42,
            blending: isMarshmallow ? THREE.NormalBlending : THREE.AdditiveBlending,
            depthWrite: false
          })
        );
        floorStrip.rotation.x = -Math.PI / 2;
        core.visible = false;
        glow.visible = false;
        floorStrip.visible = false;
        this.levelGroup.add(core, glow, floorStrip);
        segPool.push({ core, glow, floorStrip });
      }

      const bounceSparks: THREE.Mesh[] = [];
      for (let i = 0; i < MAX_LASER_SEG_POOL - 1; i++) {
        const bs = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 8, 8),
          new THREE.MeshBasicMaterial({
            color: "#ffffff",
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
        );
        bs.visible = false;
        this.levelGroup.add(bs);
        bounceSparks.push(bs);
      }

      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 10, 10),
        new THREE.MeshBasicMaterial({
          color: l.colorHex,
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );

      const shieldDisc = new THREE.Mesh(
        new THREE.RingGeometry(0.12, 0.34, 24),
        new THREE.MeshBasicMaterial({
          color: l.colorHex,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      shieldDisc.visible = false;

      const turretFloorGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.3, 1.3),
        new THREE.MeshBasicMaterial({
          map: this.surfaceTextures?.softGlowDisc,
          color: l.colorHex,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      turretFloorGlow.rotation.x = -Math.PI / 2;
      turretFloorGlow.position.set(l.x, ly + 0.015, l.z);

      this.levelGroup.add(spark, shieldDisc, turretFloorGlow);
      this.laserVisuals.set(l.id, {
        turret,
        turretFloorGlow,
        segments: segPool,
        bounceSparks,
        spark,
        shieldDisc,
        colorHex: l.colorHex,
        baseY: ly,
        currentAngle: l.angleRad
      });
    }

    // 10b. Crumble tiles (Blender GLB: fractured slate / scored graham cracker)
    for (const ct of state.crumbleTiles ?? []) {
      const cy = elevY(ct.elevation);
      const group = this.assets.clone("crumble_tile");
      enableShadows(group, castShadow, castShadow);
      group.position.set(ct.x, cy, ct.z);
      this.levelGroup.add(group);
      this.crumbleVisuals.set(ct.id, { group, baseX: ct.x, baseY: cy, baseZ: ct.z });
    }

    // 10c. Conveyor belts (Blender GLB + animated sliding chevrons)
    for (const cv of state.conveyors ?? []) {
      const cy = elevY(cv.elevation);
      const group = this.assets.clone("conveyor_tile");
      enableShadows(group, false, castShadow);

      const chevrons: THREE.Mesh[] = [];
      const chevMat = new THREE.MeshBasicMaterial({
        color: isMarshmallow ? "#fffbeb" : "#38bdf8",
        transparent: true,
        opacity: 0.9
      });
      for (let i = 0; i < 3; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.52), chevMat);
        bar.position.y = 0.022;
        group.add(bar);
        chevrons.push(bar);
      }
      group.position.set(cv.x, cy, cv.z);
      group.rotation.y = dirToThreeYaw(cv.effectiveDir);
      this.levelGroup.add(group);
      this.conveyorVisuals.set(cv.id, { chevrons, cx: cv.x, cz: cv.z, baseY: cy });
    }

    // 10d. Ice tiles (Blender GLB batched via InstancedMesh)
    const iceMatrices: THREE.Matrix4[] = [];
    for (const it of state.iceTiles ?? []) {
      iceMatrices.push(new THREE.Matrix4().makeTranslation(it.x, elevY(it.elevation), it.z));
    }
    if (iceMatrices.length > 0) {
      this.levelGroup.add(this.assets.createInstancedBatch("ice_tile", iceMatrices, false, castShadow));
    }

    // 10e. Pushable industrial blocks & Color-Phased Pushable Blocks (Blender GLB)
    for (const pb of state.pushBlocks ?? []) {
      const by = elevY(pb.elevation);
      const isPhaseBlock = Boolean(pb.passThroughColor);
      const group = this.assets.clone(isPhaseBlock ? "phase_crate" : "push_crate");
      enableShadows(group, castShadow, castShadow);
      let trimMat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial | THREE.MeshBasicMaterial | null = null;
      if (isPhaseBlock) {
        tintMaterial(group, "Mat_PhaseBody", pb.colorHex, { emissive: true, emissiveIntensity: 0.52 });
        tintMaterial(group, "Mat_PhaseCore", pb.colorHex, { emissive: true, emissiveIntensity: 2.2 });
        trimMat = cloneTintedMaterial(group, "Mat_PhaseTrim", pb.colorHex, { emissive: true, emissiveIntensity: 1.5 });
      } else {
        trimMat = cloneTintedMaterial(group, "Mat_CrateTrim", pb.colorHex, { emissive: true, emissiveIntensity: 1.2 });
      }
      group.position.set(pb.x, pb.sunk ? by - 0.76 : pb.y, pb.z);
      this.levelGroup.add(group);
      this.pushBlockVisuals.set(pb.id, { group, trimMat, baseY: by });
    }

    // 10f. Synchronized / mirrored blocks (platform or armored shield GLB)
    for (const sb of state.syncBlocks ?? []) {
      const sy = elevY(sb.elevation);
      const group = new THREE.Group();
      if (sb.role === "platform") {
        const deck = this.assets.clone("tile_moving");
        enableShadows(deck, castShadow, castShadow);
        tintMaterial(deck, "Mat_ChannelGlow", sb.linkColor, { emissive: true, emissiveIntensity: 2.3 });
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.24, 0.34, 20),
          new THREE.MeshBasicMaterial({
            color: sb.linkColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.82,
            depthWrite: false
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.025;
        group.add(deck, ring);
      } else {
        const shield = this.assets.clone("sync_shield");
        enableShadows(shield, castShadow, castShadow);
        tintMaterial(shield, "Mat_ChannelGlow", sb.linkColor, { emissive: true, emissiveIntensity: 1.8 });
        group.add(shield);
      }
      group.position.set(sb.x, sy, sb.z);
      this.levelGroup.add(group);
      this.syncBlockVisuals.set(sb.id, { group, baseY: sy });
    }

    // 10g. Reflective mirror units (Blender GLB with animated `MirrorPrism` child)
    for (const m of state.mirrors ?? []) {
      const my = elevY(m.elevation);
      const accentHex = m.rotatableChannelId ? "#f59e0b" : "#38bdf8";
      const group = this.assets.clone("mirror_unit");
      enableShadows(group, castShadow, castShadow);
      tintMaterial(group, "Mat_AccentGlow", accentHex, { emissive: true, emissiveIntensity: 1.9 });
      const prism = group.getObjectByName("MirrorPrism") ?? group;
      const yaw = m.orientation === "ne_sw" ? Math.PI / 4 : -Math.PI / 4;
      prism.rotation.y = yaw;
      group.position.set(m.x, my, m.z);
      this.levelGroup.add(group);
      this.mirrorVisuals.set(m.id, { group, prism, currentYaw: yaw });
    }

    // 10h. Optical laser receptor sensors (Blender GLB with animated `SensorOrb` & `SensorRing`)
    for (const ls of state.laserSensors ?? []) {
      const ly = elevY(ls.elevation);
      const group = this.assets.clone("laser_sensor");
      enableShadows(group, castShadow, castShadow);
      tintMaterial(group, "Mat_ChannelGlow", ls.linkColor, { emissive: true, emissiveIntensity: 1.8 });
      const orbMat = cloneTintedMaterial(group, "Mat_SensorOrb", "#334155", { emissive: true, emissiveIntensity: 0.6 });
      const orb = group.getObjectByName("SensorOrb") ?? group;
      const outerRing = group.getObjectByName("SensorRing") ?? group;
      group.position.set(ls.x, ly, ls.z);
      this.levelGroup.add(group);

      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.36, 0.48, 24),
        new THREE.MeshBasicMaterial({
          color: ls.linkColor,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(ls.x, ly + 0.03, ls.z);

      const beamCol = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.22, 1.35, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: ls.linkColor,
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      beamCol.position.set(ls.x, ly + 0.95, ls.z);

      this.levelGroup.add(halo, beamCol);
      this.sensorVisuals.set(ls.id, { orbMat, orb, halo, outerRing, beamCol });
    }

    // 10i. Unmistakable Mirrored Controls psychic vortex fields (floor glow + counter-rotating rings + corner field beams)
    for (const mz of state.mirrorZones ?? []) {
      const zy = elevY(mz.elevation);
      const group = new THREE.Group();
      const fieldSlab = new THREE.Mesh(
        new THREE.PlaneGeometry(0.92, 0.92),
        new THREE.MeshBasicMaterial({
          color: "#c026d3",
          transparent: true,
          opacity: 0.26,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      fieldSlab.rotation.x = -Math.PI / 2;
      fieldSlab.position.y = 0.018;

      const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.44, 6),
        new THREE.MeshBasicMaterial({
          color: "#e879f9",
          transparent: true,
          opacity: 0.86,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.03;

      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.14, 0.26, 6),
        new THREE.MeshBasicMaterial({
          color: "#38bdf8",
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.036;

      // 4 subtle vertical psychic corner beams so players clearly see the inverted-control volume
      const cornerBeamMat = new THREE.MeshBasicMaterial({
        color: "#e879f9",
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      for (const [ox, oz] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.72, 6), cornerBeamMat);
        post.position.set(ox, 0.36, oz);
        group.add(post);
      }

      group.add(fieldSlab, outerRing, innerRing);
      group.position.set(mz.x, zy, mz.z);
      this.levelGroup.add(group);
      this.mirrorZoneVisuals.set(mz.id, { group, outerRing, innerRing });
    }

    // 10j. One-way energy gates (Blender GLB + animated directional chevrons)
    for (const ow of state.oneWayGates ?? []) {
      const gy = elevY(ow.elevation);
      const group = this.assets.clone("one_way_gate");
      enableShadows(group, castShadow, castShadow);
      tintMaterial(group, "Mat_ChannelGlow", ow.colorHex, { emissive: true, emissiveIntensity: 2.0 });
      const postMat = new THREE.MeshBasicMaterial({
        color: ow.colorHex,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      const chevrons: THREE.Mesh[] = [];
      for (let i = 0; i < 2; i++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 3), postMat);
        cone.rotation.z = -Math.PI / 2;
        cone.position.set(-0.12 + i * 0.26, 0.45, 0);
        group.add(cone);
        chevrons.push(cone);
      }
      group.position.set(ow.x, gy, ow.z);
      group.rotation.y = dirToThreeYaw(ow.dir);
      this.levelGroup.add(group);
      this.oneWayGateVisuals.set(ow.id, { group, chevrons });
    }

    // 10k. Proximity blast mines (Blender GLB + warning ring & blast sphere)
    for (const mn of state.mines ?? []) {
      const my = elevY(mn.elevation);
      const group = this.assets.clone("blast_mine");
      enableShadows(group, castShadow, castShadow);
      const beaconMat = cloneTintedMaterial(group, "Mat_MineBeacon", "#f59e0b", { emissive: true, emissiveIntensity: 2.2 });

      const ringMat = new THREE.MeshBasicMaterial({
        color: "#ef4444",
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(mn.blastRadius - 0.1, mn.blastRadius, 32), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      group.add(ring);

      const blastMat = new THREE.MeshBasicMaterial({
        color: "#f97316",
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const blastSphere = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), blastMat);
      blastSphere.position.y = 0.35;
      blastSphere.visible = false;
      group.add(blastSphere);

      group.position.set(mn.x, my, mn.z);
      this.levelGroup.add(group);
      this.mineVisuals.set(mn.id, {
        group,
        beaconMat,
        ring,
        ringMat,
        blastSphere,
        blastMat,
        blastProgress: 0,
        blastRadius: mn.blastRadius
      });
    }
  }

  private spawnShatter(x: number, y: number, z: number, colorHex: string): void {
    const count = this.performanceMode ? 12 : 20;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? "#ffffff" : colorHex
      });
      const mesh = new THREE.Mesh(this.shatterGeo, mat);
      mesh.userData.sharedGeometry = true;
      mesh.position.set(x, y, z);
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 4.2;
      this.fxGroup.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 2.2 + Math.random() * 4.5,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.5
      });
    }
  }

  private animate(dt: number): void {
    this.clockTime += dt;
    const state = this.state;

    this.backdrop?.update(this.clockTime);

    if (this.camera) {
      const swayX = Math.sin(this.clockTime * 0.26) * 0.18;
      const swayY = Math.cos(this.clockTime * 0.2) * 0.09;
      const shakeX = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake : 0;
      const shakeY = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake : 0;
      this.camShake = Math.max(0, this.camShake - dt * 1.4);

      this.tmpDesiredPos.set(
        this.camPos.x + swayX + shakeX,
        this.camPos.y + swayY + shakeY,
        this.camPos.z
      );
      this.camera.position.lerp(this.tmpDesiredPos, 1 - Math.exp(-6 * dt));
      this.camera.lookAt(this.camTarget);
    }

    let shieldImpactActive = false;
    if (!this.performanceMode && this.fxLight && this.fxLightIntensity > 0.01) {
      this.fxLightIntensity = Math.max(0, this.fxLightIntensity - dt * 18);
      this.fxLight.intensity = this.fxLightIntensity;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 13.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rx * dt;
      p.mesh.rotation.y += p.ry * dt;
      p.mesh.scale.setScalar(Math.max(0.01, 1 - p.life / p.maxLife));
    }

    // Subtle shimmer & charge-up pulse on teleporters & color-phase grids
    const robotsList = state ? Object.values(state.robots) : [];
    for (const tp of this.teleporterVisuals) {
      let maxCharge = 0;
      for (const r of robotsList) {
        if (r.teleportChargePadId === tp.id) {
          const f = THREE.MathUtils.clamp((r.teleportChargeMs ?? 0) / 420, 0, 1);
          if (f > maxCharge) maxCharge = f;
        }
      }
      const spinBoost = 1 + maxCharge * 5.5;
      tp.innerRing.rotation.z += 1.8 * spinBoost * dt;
      tp.outerHalo.rotation.z -= 0.9 * spinBoost * dt;
      const scale = 1 + maxCharge * 0.42;
      tp.outerHalo.scale.setScalar(scale);
      tp.innerRing.scale.setScalar(1 + maxCharge * 0.35);
      (tp.outerHalo.material as THREE.MeshBasicMaterial).opacity = 0.65 + maxCharge * 0.35;
    }
    const phasePulse = 0.72 + Math.sin(this.clockTime * 4.2) * 0.2;
    for (const pm of this.phaseMeshes) {
      (pm.material as THREE.MeshBasicMaterial).opacity = phasePulse;
    }

    if (!state) return;

    const nowMs = Date.now();
    const moveLerp = 1 - Math.exp(-22 * dt);
    const turnLerp = 1 - Math.exp(-16 * dt);

    for (const view of this.robotViews.values()) {
      view.group.position.x += (view.targetX - view.group.position.x) * moveLerp;
      view.group.position.y += (view.targetY - view.group.position.y) * moveLerp;
      view.group.position.z += (view.targetZ - view.group.position.z) * moveLerp;

      const dyaw = shortestAngleDelta(view.bodyPivot.rotation.y, view.targetYaw);
      view.bodyPivot.rotation.y += dyaw * turnLerp;

      const speed = Math.hypot(view.vx, view.vz);
      const bob = view.falling ? 0 : Math.sin(this.clockTime * 3.4 + view.targetX) * 0.015;
      view.bodyPivot.position.y = bob;
      view.bodyPivot.rotation.z = -Math.min(0.14, speed * 0.042);

      const pMat = view.pingRing.material as THREE.MeshBasicMaterial;
      if (view.pingUntil > nowMs) {
        const pulse = (nowMs * 0.004) % 1;
        view.pingRing.scale.setScalar(0.8 + pulse * 1.9);
        pMat.opacity = (1 - pulse) * 0.85;
      } else {
        pMat.opacity = 0;
      }

      const gMat = view.goalBeacon.material as THREE.MeshBasicMaterial;
      const targetOp = view.onGoal ? 0.34 + Math.sin(this.clockTime * 8) * 0.08 : 0;
      gMat.opacity += (targetOp - gMat.opacity) * (1 - Math.exp(-10 * dt));

      const mhMat = view.mirrorHalo.material as THREE.MeshBasicMaterial;
      mhMat.opacity = view.controlsMirrored ? 0.72 + Math.sin(this.clockTime * 10) * 0.2 : 0;
      view.mirrorHalo.rotation.z = this.clockTime * 2.5;

      const heightFade = THREE.MathUtils.clamp(1 + Math.min(0, view.group.position.y) * 0.9, 0, 1);
      const baseShadowOp = this.graphicsTheme === "marshmallow"
        ? (this.performanceMode ? 0.46 : 0.36)
        : (this.performanceMode ? 0.85 : 0.72);
      (view.contactShadow.material as THREE.MeshBasicMaterial).opacity = baseShadowOp * heightFade;
      (view.floorGlow.material as THREE.MeshBasicMaterial).opacity =
        (view.onGoal ? 0.56 : 0.26) * heightFade;
    }

    for (const b of state.bridges) {
      const entry = this.bridgeMeshes.get(b.id);
      if (!entry) continue;
      const s = 0.08 + b.progress * 0.92;
      entry.group.scale.set(s, 1, s);
      entry.group.position.y = entry.baseY + (b.progress - 1) * 0.32;
      entry.group.visible = b.progress > 0.03;
    }

    for (const m of state.movers) {
      const entry = this.moverMeshes.get(m.id);
      if (!entry) continue;
      entry.group.position.x += (m.x - entry.group.position.x) * moveLerp;
      entry.group.position.z += (m.z - entry.group.position.z) * moveLerp;
      entry.group.position.y = entry.baseY;
    }

    for (const lf of state.lifts) {
      const mesh = this.liftMeshes.get(lf.id);
      if (!mesh) continue;
      mesh.position.y += (lf.height - mesh.position.y) * moveLerp;
    }

    for (const btn of state.buttons) {
      const vis = this.buttonVisuals.get(btn.id);
      if (!vis) continue;
      if (vis.cap) {
        const weightFrac = THREE.MathUtils.clamp(btn.currentWeight / Math.max(1, btn.requiredWeight ?? 1), 0, 1);
        const targetY = vis.baseCapY - weightFrac * 0.044;
        vis.cap.position.y += (targetY - vis.cap.position.y) * moveLerp;
      }
      const gMat = vis.glowDisc.material as THREE.MeshBasicMaterial;
      const tOp = btn.pressed ? 0.62 : 0.24;
      gMat.opacity += (tOp - gMat.opacity) * (1 - Math.exp(-12 * dt));
      for (let i = 0; i < vis.pips.length; i++) {
        (vis.pips[i].material as THREE.MeshBasicMaterial).color.set(
          i < btn.currentWeight ? vis.switchColor : "#334155"
        );
      }
    }

    for (const ct of state.crumbleTiles ?? []) {
      const vis = this.crumbleVisuals.get(ct.id);
      if (!vis) continue;
      if (ct.state === "fallen") {
        vis.group.visible = false;
      } else if (ct.state === "shaking") {
        vis.group.visible = true;
        vis.group.position.x = vis.baseX + Math.sin(this.clockTime * 55) * 0.055;
        vis.group.position.z = vis.baseZ + Math.cos(this.clockTime * 48) * 0.04;
        vis.group.position.y = vis.baseY - 0.03;
      } else {
        vis.group.visible = true;
        vis.group.position.set(vis.baseX, vis.baseY, vis.baseZ);
      }
    }

    for (const cv of state.conveyors ?? []) {
      const vis = this.conveyorVisuals.get(cv.id);
      if (!vis) continue;
      const parent = vis.chevrons[0]?.parent;
      if (parent) {
        parent.rotation.y = dirToThreeYaw(cv.effectiveDir);
      }
      for (let i = 0; i < vis.chevrons.length; i++) {
        const ch = vis.chevrons[i];
        if (!cv.active) {
          (ch.material as THREE.MeshBasicMaterial).opacity = 0.22;
          continue;
        }
        (ch.material as THREE.MeshBasicMaterial).opacity = 0.85;
        const phase = ((this.clockTime * cv.speed * 0.85 + i / 3) % 1) - 0.5;
        ch.position.x = phase * 0.78;
      }
    }

    for (const pb of state.pushBlocks ?? []) {
      const vis = this.pushBlockVisuals.get(pb.id);
      if (!vis) continue;
      const targetY = pb.sunk ? vis.baseY - 0.76 : pb.y;
      vis.group.position.x += (pb.x - vis.group.position.x) * moveLerp;
      vis.group.position.y += (targetY - vis.group.position.y) * moveLerp;
      vis.group.position.z += (pb.z - vis.group.position.z) * moveLerp;
      if (vis.trimMat) {
        const trimHex = pb.sunk ? "#38bdf8" : pb.colorHex;
        vis.trimMat.color.set(trimHex);
        if ("emissive" in vis.trimMat) {
          vis.trimMat.emissive.set(trimHex);
        }
      }
    }

    for (const sb of state.syncBlocks ?? []) {
      const vis = this.syncBlockVisuals.get(sb.id);
      if (!vis) continue;
      vis.group.position.x += (sb.x - vis.group.position.x) * moveLerp;
      vis.group.position.z += (sb.z - vis.group.position.z) * moveLerp;
      vis.group.position.y = vis.baseY;
    }

    for (const m of state.mirrors ?? []) {
      const vis = this.mirrorVisuals.get(m.id);
      if (!vis) continue;
      vis.group.position.x += (m.x - vis.group.position.x) * moveLerp;
      vis.group.position.z += (m.z - vis.group.position.z) * moveLerp;
      const targetYaw = m.orientation === "ne_sw" ? Math.PI / 4 : -Math.PI / 4;
      vis.currentYaw += shortestAngleDelta(vis.currentYaw, targetYaw) * Math.min(1, dt * 14);
      vis.prism.rotation.y = vis.currentYaw;
    }

    for (const ls of state.laserSensors ?? []) {
      const vis = this.sensorVisuals.get(ls.id);
      if (!vis) continue;
      if (vis.orbMat) {
        const orbHex = ls.powered ? ls.linkColor : "#334155";
        vis.orbMat.color.set(orbHex);
        if ("emissive" in vis.orbMat) {
          vis.orbMat.emissive.set(orbHex);
          vis.orbMat.emissiveIntensity = ls.powered ? 2.4 : 0.45;
        }
      }
      vis.orb.rotation.y = this.clockTime * (ls.powered ? 3.8 : 0.7);
      vis.orb.rotation.x = this.clockTime * (ls.powered ? 2.1 : 0.35);
      vis.outerRing.rotation.x = Math.PI / 2 + Math.sin(this.clockTime * (ls.powered ? 4.2 : 1.0)) * 0.45;
      vis.outerRing.rotation.y = this.clockTime * (ls.powered ? 2.8 : 0.6);
      (vis.halo.material as THREE.MeshBasicMaterial).opacity = ls.powered
        ? 0.82 + Math.sin(this.clockTime * 10) * 0.16
        : 0.24;
      (vis.beamCol.material as THREE.MeshBasicMaterial).opacity = ls.powered
        ? 0.32 + Math.sin(this.clockTime * 8) * 0.1
        : 0;
    }

    for (const mz of state.mirrorZones ?? []) {
      const vis = this.mirrorZoneVisuals.get(mz.id);
      if (!vis) continue;
      vis.group.visible = mz.active;
      if (mz.active) {
        vis.outerRing.rotation.z = this.clockTime * 1.6;
        vis.innerRing.rotation.z = -this.clockTime * 2.4;
      }
    }

    for (const ow of state.oneWayGates ?? []) {
      const vis = this.oneWayGateVisuals.get(ow.id);
      if (!vis) continue;
      vis.group.visible = ow.active;
      if (ow.active) {
        for (let i = 0; i < vis.chevrons.length; i++) {
          vis.chevrons[i].position.x = -0.14 + ((this.clockTime * 0.9 + i * 0.5) % 1) * 0.34;
        }
      }
    }

    for (const mn of state.mines ?? []) {
      const vis = this.mineVisuals.get(mn.id);
      if (!vis) continue;
      const setBeacon = (hex: string, intensity: number) => {
        if (!vis.beaconMat) return;
        vis.beaconMat.color.set(hex);
        if ("emissive" in vis.beaconMat) {
          vis.beaconMat.emissive.set(hex);
          vis.beaconMat.emissiveIntensity = intensity;
        }
      };
      if (mn.state === "idle") {
        setBeacon(Math.sin(this.clockTime * 3.5 + mn.x) > 0.3 ? "#f59e0b" : "#78350f", 1.8);
        vis.ringMat.opacity = 0;
        vis.blastSphere.visible = false;
      } else if (mn.state === "armed") {
        const blink = Math.sin(this.clockTime * 26) > 0;
        setBeacon(blink ? "#ef4444" : "#ffffff", blink ? 3.2 : 2.2);
        vis.ringMat.opacity = 0.42 + (blink ? 0.3 : 0);
        vis.blastSphere.visible = false;
      } else {
        setBeacon("#1e293b", 0.1);
        vis.ringMat.opacity = 0;
        if (vis.blastProgress < 1) {
          vis.blastProgress = Math.min(1, vis.blastProgress + dt * 2.8);
          vis.blastSphere.visible = true;
          vis.blastSphere.scale.setScalar(0.2 + vis.blastProgress * vis.blastRadius);
          vis.blastMat.opacity = (1 - vis.blastProgress) * 0.72;
        } else {
          vis.blastSphere.visible = false;
        }
      }
    }

    for (const sp of state.spikes) {
      const vis = this.spikeVisuals.get(sp.id);
      if (!vis) continue;
      if (vis.hidden) {
        vis.root.visible = sp.extend > 0.03;
      }
      if (vis.spikes) {
        const targetY = vis.baseSpikesY - (1 - sp.extend) * 0.56;
        vis.spikes.position.y += (targetY - vis.spikes.position.y) * moveLerp;
      }
    }

    // Lasers: patrolling position + multi-bounce mirror segments + live cube clipping on final segment
    for (const l of state.lasers) {
      const vis = this.laserVisuals.get(l.id);
      if (!vis) continue;
      vis.turret.position.x += (l.x - vis.turret.position.x) * moveLerp;
      vis.turret.position.z += (l.z - vis.turret.position.z) * moveLerp;
      vis.turretFloorGlow.position.x = vis.turret.position.x;
      vis.turretFloorGlow.position.z = vis.turret.position.z;
      vis.currentAngle += shortestAngleDelta(vis.currentAngle, l.angleRad) * Math.min(1, dt * 18);
      vis.turret.rotation.y = -vis.currentAngle;

      const active = l.active;
      const segs = active && l.segments && l.segments.length > 0
        ? l.segments
        : active
          ? [{
              startX: l.x + Math.cos(vis.currentAngle) * LASER_MUZZLE,
              startZ: l.z + Math.sin(vis.currentAngle) * LASER_MUZZLE,
              endX: l.endX,
              endZ: l.endZ
            }]
          : [];

      const barrierBoost = l.color === "all" ? 1.38 : 1;
      const flicker = (0.92 + Math.sin(this.clockTime * 36 + l.x) * 0.14) * barrierBoost;

      for (let i = 0; i < vis.segments.length; i++) {
        const sm = vis.segments[i];
        const seg = segs[i];
        if (!seg) {
          sm.core.visible = false;
          sm.glow.visible = false;
          sm.floorStrip.visible = false;
          if (i < vis.bounceSparks.length) vis.bounceSparks[i].visible = false;
          continue;
        }
        const sdx = seg.endX - seg.startX;
        const sdz = seg.endZ - seg.startZ;
        let len = Math.max(0.04, Math.hypot(sdx, sdz));
        const ndx = sdx / len;
        const ndz = sdz / len;
        const segYaw = -Math.atan2(ndz, ndx);

        const isLast = i === segs.length - 1;
        let hitCube = isLast && l.blockedBy === "cube";
        if (isLast) {
          for (const view of this.robotViews.values()) {
            if (!view.alive || view.falling || Math.abs(view.group.position.y - vis.baseY) > 0.55) continue;
            const d = rayAABB2D(
              seg.startX,
              seg.startZ,
              ndx,
              ndz,
              view.group.position.x,
              view.group.position.z,
              CUBE_HALF + 0.04,
              len
            );
            if (d !== null && d < len) {
              len = Math.max(0.04, d);
              hitCube = true;
            }
          }
        }

        const midX = seg.startX + ndx * len * 0.5;
        const midZ = seg.startZ + ndz * len * 0.5;
        const beamY = vis.baseY + 0.47;

        sm.core.visible = true;
        sm.core.position.set(midX, beamY, midZ);
        sm.core.rotation.set(0, segYaw, Math.PI / 2);
        sm.core.scale.set(flicker, len, flicker);

        sm.glow.visible = true;
        sm.glow.position.set(midX, beamY, midZ);
        sm.glow.rotation.set(0, segYaw, Math.PI / 2);
        sm.glow.scale.set(flicker * 1.15, len, flicker * 1.15);

        sm.floorStrip.visible = true;
        sm.floorStrip.position.set(midX, vis.baseY + 0.025, midZ);
        sm.floorStrip.rotation.set(-Math.PI / 2, 0, segYaw);
        sm.floorStrip.scale.set(len, 0.85 + Math.sin(this.clockTime * 18) * 0.18, 1);

        if (!isLast && i < vis.bounceSparks.length) {
          const bs = vis.bounceSparks[i];
          bs.visible = true;
          bs.position.set(seg.endX, beamY, seg.endZ);
        } else if (i < vis.bounceSparks.length) {
          vis.bounceSparks[i].visible = false;
        }

        if (isLast) {
          const endX = seg.startX + ndx * len;
          const endZ = seg.startZ + ndz * len;
          const showSpark = hitCube || l.blockedBy !== "edge";
          vis.spark.visible = showSpark;
          if (showSpark) {
            vis.spark.position.set(endX, beamY, endZ);
            vis.spark.scale.setScalar(0.85 + Math.sin(this.clockTime * 28) * 0.25);
          }
          vis.shieldDisc.visible = hitCube;
          if (hitCube) {
            vis.shieldDisc.position.set(endX, beamY, endZ);
            vis.shieldDisc.rotation.set(0, segYaw + Math.PI / 2, 0);
            vis.shieldDisc.scale.setScalar(0.92 + Math.sin(this.clockTime * 24) * 0.18);
            if (!this.performanceMode && this.fxLight && this.fxLightIntensity < 2.2) {
              shieldImpactActive = true;
              this.fxLight.color.set(l.colorHex);
              this.fxLight.position.set(endX, vis.baseY + 0.55, endZ);
              this.fxLight.intensity = 2.0 + Math.sin(this.clockTime * 22) * 0.45;
            }
          }
        }
      }

      if (segs.length === 0) {
        vis.spark.visible = false;
        vis.shieldDisc.visible = false;
      }
    }
    if (!shieldImpactActive && !this.performanceMode && this.fxLight && this.fxLightIntensity <= 0.01) {
      this.fxLight.intensity = 0;
    }

    for (const g of state.goals) {
      const gv = this.goalBeacons.get(g.slot);
      if (!gv) continue;
      const mat = gv.beacon.material as THREE.MeshBasicMaterial;
      const tOp = g.occupied ? 0.56 + Math.sin(this.clockTime * 9) * 0.08 : 0.26;
      mat.opacity += (tOp - mat.opacity) * (1 - Math.exp(-8 * dt));
      const tInlay = g.occupied ? 0.95 : 0.78;
      gv.inlayMat.opacity += (tInlay - gv.inlayMat.opacity) * (1 - Math.exp(-10 * dt));
      gv.marker.rotation.y += (g.occupied ? 3.2 : 1.3) * dt;
      const targetMarkerY = gv.baseY + (g.occupied ? 1.02 : 1.15) + Math.sin(this.clockTime * (g.occupied ? 6.5 : 2.6) + g.slot) * 0.1;
      gv.marker.position.y += (targetMarkerY - gv.marker.position.y) * (1 - Math.exp(-10 * dt));
    }
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children.pop()!;
      disposeHierarchy(child);
    }
  }

  private handleResize(): void {
    if (!this.container || !this.renderer || !this.camera) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.perfListener) {
      window.removeEventListener(PERF_EVENT, this.perfListener);
      this.perfListener = undefined;
    }
    this.resizeObserver?.disconnect();
    this.clearGroup(this.levelGroup);
    this.clearGroup(this.dynamicGroup);
    this.clearGroup(this.fxGroup);
    if (this.backdrop) {
      this.scene?.remove(this.backdrop.group);
      this.backdrop.dispose();
      this.backdrop = null;
    }
    this.shatterGeo.dispose();
    this.surfaceTextures?.dispose();
    this.surfaceTextures = undefined;
    this.envRT?.dispose();
    this.pmrem?.dispose();
    this.assets.dispose();
    this.audio.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
      this.renderer = undefined;
    }
  }
}
