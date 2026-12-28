import * as THREE from "three";

export interface SurfaceTextureSet {
  ceramicBump: THREE.CanvasTexture;
  ceramicRoughness: THREE.CanvasTexture;
  metalBump: THREE.CanvasTexture;
  metalRoughness: THREE.CanvasTexture;
  softShadowDisc: THREE.CanvasTexture;
  softGlowDisc: THREE.CanvasTexture;
  dispose(): void;
}

function makeNoiseCanvas(
  size: number,
  drawFn: (ctx: CanvasRenderingContext2D, size: number) => void,
  repeat = 1
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

/** Deterministic fast PRNG for clean repeatable surface grain. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSurfaceTextures(): SurfaceTextureSet {
  const randCeramic = mulberry32(104729);
  const ceramicBump = makeNoiseCanvas(256, (ctx, size) => {
    ctx.fillStyle = "rgb(128,128,128)";
    ctx.fillRect(0, 0, size, size);
    const img = ctx.getImageData(0, 0, size, size);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = 118 + Math.floor(randCeramic() * 20);
      d[i] = d[i + 1] = d[i + 2] = n;
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // Subtle recessed architectural seam lines
    ctx.strokeStyle = "rgba(65, 65, 65, 0.55)";
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, size - 20, size - 20);
    ctx.strokeStyle = "rgba(210, 210, 210, 0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(14, 14, size - 28, size - 28);
  });

  const randCerRough = mulberry32(20391);
  const ceramicRoughness = makeNoiseCanvas(256, (ctx, size) => {
    ctx.fillStyle = "rgb(104,104,104)";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 420; i++) {
      const x = randCerRough() * size;
      const y = randCerRough() * size;
      const r = 4 + randCerRough() * 18;
      const v = 86 + Math.floor(randCerRough() * 44);
      ctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgb(165,165,165)";
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, size - 20, size - 20);
  });

  const randMetal = mulberry32(77317);
  const metalBump = makeNoiseCanvas(256, (ctx, size) => {
    ctx.fillStyle = "rgb(128,128,128)";
    ctx.fillRect(0, 0, size, size);
    // Fine horizontal brushed anodized streaks
    for (let y = 0; y < size; y++) {
      const v = 112 + Math.floor(randMetal() * 32);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1);
    }
    for (let i = 0; i < 90; i++) {
      const y = randMetal() * size;
      const x = randMetal() * size;
      const w = 18 + randMetal() * 64;
      const bright = randMetal() > 0.5 ? 168 : 92;
      ctx.fillStyle = `rgba(${bright},${bright},${bright},0.22)`;
      ctx.fillRect(x, y, w, 1);
    }
  });

  const randMetalR = mulberry32(99103);
  const metalRoughness = makeNoiseCanvas(256, (ctx, size) => {
    ctx.fillStyle = "rgb(78,78,78)";
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      const v = 64 + Math.floor(randMetalR() * 34);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1);
    }
  });

  // Ground contact ambient-occlusion shadow disc
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext("2d")!;
  const sGrad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  sGrad.addColorStop(0, "rgba(2, 6, 16, 0.72)");
  sGrad.addColorStop(0.5, "rgba(2, 6, 16, 0.36)");
  sGrad.addColorStop(1, "rgba(2, 6, 16, 0.0)");
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const softShadowDisc = new THREE.CanvasTexture(shadowCanvas);

  // Additive colored light bounce pool disc
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gCtx = glowCanvas.getContext("2d")!;
  const gGrad = gCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  gGrad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
  gGrad.addColorStop(0.42, "rgba(255, 255, 255, 0.28)");
  gGrad.addColorStop(1, "rgba(255, 255, 255, 0.0)");
  gCtx.fillStyle = gGrad;
  gCtx.fillRect(0, 0, 128, 128);
  const softGlowDisc = new THREE.CanvasTexture(glowCanvas);

  return {
    ceramicBump,
    ceramicRoughness,
    metalBump,
    metalRoughness,
    softShadowDisc,
    softGlowDisc,
    dispose(): void {
      ceramicBump.dispose();
      ceramicRoughness.dispose();
      metalBump.dispose();
      metalRoughness.dispose();
      softShadowDisc.dispose();
      softGlowDisc.dispose();
    }
  };
}
