import * as THREE from 'three';
import { DEFAULT_LIVERY, DEFAULT_TUNING, normalizeRacingNumber } from '../data/livery.ts';
import type { CarTuning, EquippedParts, LiveryConfig } from '../types.ts';

export interface Car3DConfig {
  equippedParts?: EquippedParts;
  carVersion?: 'V.1' | 'V.2' | 'V.3';
  aero: number;
  flags: string[];
  livery?: LiveryConfig;
  tuning?: CarTuning;
  cfdHeatmap?: boolean;
  sponsorDecals?: string[];
}

export interface Car3DHandle {
  group: THREE.Group;
  airflowGroup: THREE.Group;
  updateAirflow: (dt: number, elapsed: number, reducedMotion: boolean) => void;
  setAirflowVisible: (visible: boolean) => void;
  dispose: () => void;
}

export interface TurntableHandle {
  group: THREE.Group;
  dispose: () => void;
}

interface TierConfig {
  wingTier: 1 | 2 | 3;
  sidepodTier: 1 | 2 | 3;
  wheelsTier: 1 | 2 | 3;
  coatingTier: 1 | 2 | 3;
  isWorldSpec: boolean;
}

interface LoftStation {
  x: number;
  centerY: number;
  halfWidth: number;
  topHeight: number;
  bottomDrop: number;
  shoulderPower: number;
  bottomPower: number;
  deckPinch?: number;
}

export function resolveCarTierConfig(config: Car3DConfig): TierConfig {
  const wingId = config.equippedParts?.wing ?? 'wing_t1';
  const sidepodId = config.equippedParts?.sidepod ?? 'sidepod_t1';
  const wheelsId = config.equippedParts?.wheels ?? 'wheels_t1';
  const coatingId = config.equippedParts?.coating ?? 'coating_t1';

  const tierOf = (id: string, fallback: 1 | 2 | 3): 1 | 2 | 3 => {
    if (id.endsWith('_t3')) return 3;
    if (id.endsWith('_t2')) return 2;
    if (id.endsWith('_t1')) return 1;
    return fallback;
  };

  return {
    wingTier: tierOf(wingId, 1),
    sidepodTier: tierOf(sidepodId, 1),
    wheelsTier: tierOf(wheelsId, 1),
    coatingTier: tierOf(coatingId, 1),
    isWorldSpec: config.carVersion === 'V.3' || config.flags.includes('world_v3_spec'),
  };
}

function disposeMaterial(mat: THREE.Material, disposedTextures: Set<THREE.Texture>): void {
  const texProps = [
    'map',
    'bumpMap',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'alphaMap',
    'emissiveMap',
    'clearcoatNormalMap',
  ] as const;

  const record = mat as unknown as Record<string, unknown>;
  for (const key of texProps) {
    const val = record[key];
    if (val instanceof THREE.Texture && !disposedTextures.has(val)) {
      disposedTextures.add(val);
      val.dispose();
    }
  }
  mat.dispose();
}

export function disposeObject3D(root: THREE.Object3D): void {
  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();
  const disposedTextures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      if (obj.geometry && !disposedGeometries.has(obj.geometry)) {
        disposedGeometries.add(obj.geometry);
        obj.geometry.dispose();
      }
      const material = obj.material;
      if (Array.isArray(material)) {
        for (const m of material) {
          if (!disposedMaterials.has(m)) {
            disposedMaterials.add(m);
            disposeMaterial(m, disposedTextures);
          }
        }
      } else if (material && !disposedMaterials.has(material)) {
        disposedMaterials.add(material);
        disposeMaterial(material, disposedTextures);
      }
    }
  });
}

function createCuttingMatTextures(): {
  map: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') {
    return { map: null, roughnessMap: null };
  }
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = 512;
  rCanvas.height = 512;
  const rCtx = rCanvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#1f5a47';
    ctx.fillRect(0, 0, size, size);

    const radial = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size / 2);
    radial.addColorStop(0, 'rgba(46, 118, 92, 0.36)');
    radial.addColorStop(0.75, 'rgba(26, 78, 61, 0.12)');
    radial.addColorStop(1, 'rgba(14, 46, 36, 0.44)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, size, size);

    // Subtle self-healing grain specks
    for (let i = 0; i < 6500; i++) {
      const gx = (i * 197) % size;
      const gy = (i * 353 + Math.floor(i / 5) * 17) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.032)';
      ctx.fillRect(gx, gy, 2, 2);
    }

    const cx = size / 2;
    const cy = size / 2;
    const cell = 32;

    // Fine millimeter grid
    ctx.strokeStyle = 'rgba(229, 240, 232, 0.13)';
    ctx.lineWidth = 1;
    for (let p = 0; p <= size; p += cell) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }

    // Major grid lines
    ctx.strokeStyle = 'rgba(235, 245, 238, 0.28)';
    ctx.lineWidth = 1.6;
    for (let p = 0; p <= size; p += cell * 4) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }

    // Calibration rings
    const rings = [140, 260, 380, 456, 476];
    rings.forEach((radius, idx) => {
      ctx.strokeStyle =
        idx === rings.length - 1
          ? 'rgba(223, 193, 126, 0.56)'
          : idx === rings.length - 2
            ? 'rgba(235, 245, 238, 0.42)'
            : 'rgba(235, 245, 238, 0.22)';
      ctx.lineWidth = idx >= 3 ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Degree tick marks around outer calibration ring
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const isMajor = deg % 30 === 0;
      const isMid = deg % 15 === 0;
      const inner = isMajor ? 430 : isMid ? 440 : 448;
      const outer = 456;
      ctx.strokeStyle = isMajor ? 'rgba(244, 232, 198, 0.65)' : 'rgba(235, 245, 238, 0.28)';
      ctx.lineWidth = isMajor ? 2.2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
      ctx.lineTo(cx + Math.cos(rad) * outer, cy + Math.sin(rad) * outer);
      ctx.stroke();
    }

    // Center crosshair
    ctx.strokeStyle = 'rgba(244, 232, 198, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(cx - 410, cy);
    ctx.lineTo(cx + 410, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 410);
    ctx.lineTo(cx, cy + 410);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (rCtx) {
    rCtx.fillStyle = '#d6d6d6';
    rCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4000; i++) {
      const x = (i * 97) % 512;
      const y = (i * 193 + Math.floor(i / 4) * 11) % 512;
      const tone = 198 + (i % 42);
      rCtx.fillStyle = `rgb(${tone},${tone},${tone})`;
      rCtx.fillRect(x, y, 2, 2);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.anisotropy = 2;

  return { map, roughnessMap };
}

function createCarbonWeaveTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') {
    return { map: null, bumpMap: null };
  }
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d');

  const step = 16;
  if (ctx && bCtx) {
    ctx.fillStyle = '#171c22';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const cell = (x / step + y / step) % 2 === 0;
        const grad = cell
          ? ctx.createLinearGradient(x, y, x + step, y)
          : ctx.createLinearGradient(x, y, x, y + step);
        grad.addColorStop(0, '#13171d');
        grad.addColorStop(0.5, cell ? '#2d3540' : '#242b34');
        grad.addColorStop(1, '#12161b');
        ctx.fillStyle = grad;
        ctx.fillRect(x + 0.5, y + 0.5, step - 1, step - 1);

        const bGrad = cell
          ? bCtx.createLinearGradient(x, y, x + step, y)
          : bCtx.createLinearGradient(x, y, x, y + step);
        bGrad.addColorStop(0, '#3a3a3a');
        bGrad.addColorStop(0.5, '#c8c8c8');
        bGrad.addColorStop(1, '#3a3a3a');
        bCtx.fillStyle = bGrad;
        bCtx.fillRect(x + 0.5, y + 0.5, step - 1, step - 1);
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  return { map, bumpMap };
}

function createBrushedMetalTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c8cdd4';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const shade = 186 + Math.floor(Math.sin(y * 1.7) * 14 + ((y * 31) % 18));
      ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
      ctx.fillRect(0, y, w, 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPrimerBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2400; i++) {
      const x = (i * 53) % size;
      const y = (i * 89 + Math.floor(i / 3) * 7) % size;
      const v = 104 + (i % 48);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createAirflowTexture(primaryHex: string, coreHex: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 512;
  const h = 32;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    const segments = [
      { start: 0.02, len: 0.28 },
      { start: 0.42, len: 0.22 },
      { start: 0.74, len: 0.19 },
    ];
    for (const seg of segments) {
      const sx = seg.start * w;
      const ex = (seg.start + seg.len) * w;
      const grad = ctx.createLinearGradient(sx, 0, ex, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.28, primaryHex);
      grad.addColorStop(0.76, coreHex);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx, 0, ex - sx, h);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(1.6, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function clampVal(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function sanitizeTuning(tuning?: CarTuning): Required<CarTuning> {
  const base = tuning ?? DEFAULT_TUNING;
  return {
    noseLength: clampVal(Number.isFinite(base.noseLength) ? base.noseLength : 0, -2, 2),
    wingAngle: clampVal(Number.isFinite(base.wingAngle) ? base.wingAngle : 0, -2, 2),
    ballastShift: clampVal(Number.isFinite(base.ballastShift) ? base.ballastShift : 0, -1.5, 2.5),
  };
}

function sanitizeLivery(livery?: LiveryConfig): LiveryConfig {
  const base = livery ?? DEFAULT_LIVERY;
  return {
    primaryColor: base.primaryColor || DEFAULT_LIVERY.primaryColor,
    accentColor: base.accentColor || DEFAULT_LIVERY.accentColor,
    pattern:
      base.pattern === 'solid' || base.pattern === 'stripe' || base.pattern === 'chevron'
        ? base.pattern
        : DEFAULT_LIVERY.pattern,
    racingNumber: normalizeRacingNumber(base.racingNumber || DEFAULT_LIVERY.racingNumber),
  };
}

function drawNumberBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  numStr: string,
  accentColor: string,
  rotateRad = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotateRad);
  ctx.fillStyle = '#FFFDF8';
  ctx.strokeStyle = '#16324F';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-24, -17, 48, 34, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.fillRect(-24, 12, 48, 5);

  ctx.fillStyle = '#16324F';
  ctx.font = 'bold 21px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numStr, 0, -1);
  ctx.restore();
}

function drawSponsorPlate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  code: string,
  accentColor: string,
): void {
  const label = code.trim().slice(0, 7).toUpperCase();
  if (!label) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(255, 253, 248, 0.94)';
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2.5;
  ctx.fillRect(-46, -13, 92, 26);
  ctx.strokeRect(-46, -13, 92, 26);

  ctx.fillStyle = '#16324F';
  ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

function createLiveryDecalTexture(
  livery: LiveryConfig,
  sponsorDecals: string[],
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = livery.primaryColor;
  ctx.fillRect(0, 0, w, h);

  const topY = h * 0.75; // v = 0.25 -> top dorsal
  const leftY = h * 0.5; // v = 0.50 -> -Z flank

  if (livery.pattern === 'stripe') {
    ctx.fillStyle = livery.accentColor;
    // Twin dorsal stripes along +Y
    ctx.fillRect(w * 0.04, topY - 20, w * 0.92, 12);
    ctx.fillRect(w * 0.04, topY + 8, w * 0.92, 12);
    // Side flank longitudinal stripes (-Z and +Z seam)
    ctx.fillRect(w * 0.08, leftY - 8, w * 0.86, 16);
    ctx.fillRect(w * 0.08, 0, w * 0.86, 10);
    ctx.fillRect(w * 0.08, h - 10, w * 0.86, 10);
  } else if (livery.pattern === 'chevron') {
    ctx.fillStyle = livery.accentColor;
    for (const cx of [w * 0.22, w * 0.36, w * 0.50]) {
      ctx.beginPath();
      ctx.moveTo(cx - 28, topY);
      ctx.lineTo(cx + 12, topY - 40);
      ctx.lineTo(cx + 34, topY - 40);
      ctx.lineTo(cx - 4, topY);
      ctx.lineTo(cx + 34, topY + 40);
      ctx.lineTo(cx + 12, topY + 40);
      ctx.closePath();
      ctx.fill();
    }
    for (const cx of [w * 0.24, w * 0.40, w * 0.56]) {
      // -Z flank chevron
      ctx.beginPath();
      ctx.moveTo(cx - 24, leftY);
      ctx.lineTo(cx + 14, leftY - 32);
      ctx.lineTo(cx + 34, leftY - 32);
      ctx.lineTo(cx - 4, leftY);
      ctx.lineTo(cx + 34, leftY + 32);
      ctx.lineTo(cx + 14, leftY + 32);
      ctx.closePath();
      ctx.fill();
      // +Z upper/lower flank accent bars
      ctx.beginPath();
      ctx.moveTo(cx - 20, h - 22);
      ctx.lineTo(cx + 16, h - 46);
      ctx.lineTo(cx + 36, h - 46);
      ctx.lineTo(cx, h - 22);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // 'solid' pattern: subtle crisp shoulder pinstripe
    ctx.fillStyle = livery.accentColor;
    ctx.fillRect(w * 0.08, h * 0.58, w * 0.84, 5);
    ctx.fillRect(w * 0.08, h * 0.92, w * 0.84, 5);
  }

  // Dorsal nose number badge
  drawNumberBadge(ctx, w * 0.27, topY, livery.racingNumber, livery.accentColor, -Math.PI / 2);

  // Flank number badges (left & right upper side)
  drawNumberBadge(ctx, w * 0.72, h * 0.56, livery.racingNumber, livery.accentColor, 0);
  drawNumberBadge(ctx, w * 0.72, h * 0.94, livery.racingNumber, livery.accentColor, 0);

  // Up to 2 sponsor decals on upper fuselage flanks
  const decals = sponsorDecals.slice(0, 2);
  if (decals[0]) {
    drawSponsorPlate(ctx, w * 0.48, h * 0.56, decals[0], livery.accentColor);
    drawSponsorPlate(ctx, w * 0.48, h * 0.94, decals[0], livery.accentColor);
  }
  if (decals[1]) {
    drawSponsorPlate(ctx, w * 0.86, h * 0.56, decals[1], livery.accentColor);
    drawSponsorPlate(ctx, w * 0.86, h * 0.94, decals[1], livery.accentColor);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSidepodDecalTexture(
  livery: LiveryConfig,
  sponsorDecals: string[],
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = livery.primaryColor;
  ctx.fillRect(0, 0, w, h);

  if (livery.pattern === 'stripe') {
    ctx.fillStyle = livery.accentColor;
    ctx.fillRect(w * 0.05, h * 0.72, w * 0.9, 14);
    ctx.fillRect(w * 0.05, h * 0.48, w * 0.9, 10);
    ctx.fillRect(w * 0.05, 0, w * 0.9, 10);
    ctx.fillRect(w * 0.05, h - 10, w * 0.9, 10);
  } else if (livery.pattern === 'chevron') {
    ctx.fillStyle = livery.accentColor;
    for (const cx of [w * 0.2, w * 0.42, w * 0.64]) {
      ctx.beginPath();
      ctx.moveTo(cx - 18, h * 0.5);
      ctx.lineTo(cx + 12, h * 0.34);
      ctx.lineTo(cx + 28, h * 0.34);
      ctx.lineTo(cx - 2, h * 0.5);
      ctx.lineTo(cx + 28, h * 0.66);
      ctx.lineTo(cx + 12, h * 0.66);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = livery.accentColor;
    ctx.fillRect(w * 0.06, h * 0.74, w * 0.88, 5);
  }

  const decals = sponsorDecals.slice(0, 2);
  if (decals[0]) {
    drawSponsorPlate(ctx, w * 0.42, h * 0.5, decals[0], livery.accentColor);
    drawSponsorPlate(ctx, w * 0.42, h * 0.9, decals[0], livery.accentColor);
  }
  if (decals[1]) {
    drawSponsorPlate(ctx, w * 0.72, h * 0.5, decals[1], livery.accentColor);
    drawSponsorPlate(ctx, w * 0.72, h * 0.9, decals[1], livery.accentColor);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createLoftedBodyGeometry(
  stations: LoftStation[],
  radialSegments = 36,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ringCount = stations.length;
  const stride = radialSegments + 1;

  for (let i = 0; i < ringCount; i++) {
    const s = stations[i];
    const u = i / (ringCount - 1);
    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const pinch = s.deckPinch ?? 1;
      const topBias = sinT > 0 ? Math.pow(sinT, s.shoulderPower) : -Math.pow(-sinT, s.bottomPower);
      const widthScale = sinT > 0 ? 1 - (1 - pinch) * sinT * sinT : 1;

      const y =
        s.centerY +
        (sinT >= 0 ? s.topHeight * topBias : s.bottomDrop * topBias);
      const z = s.halfWidth * widthScale * Math.sign(cosT) * Math.pow(Math.abs(cosT), sinT >= 0 ? 0.88 : 0.78);

      positions.push(s.x, y, z);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < ringCount - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // Cap front (+X) and rear (-X) cleanly
  const frontCenterIdx = positions.length / 3;
  const first = stations[0];
  positions.push(first.x + 0.03, first.centerY + (first.topHeight - first.bottomDrop) * 0.15, 0);
  uvs.push(0, 0.5);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(frontCenterIdx, j + 1, j);
  }

  const rearCenterIdx = positions.length / 3;
  const last = stations[ringCount - 1];
  const baseRear = (ringCount - 1) * stride;
  positions.push(last.x, last.centerY + (last.topHeight - last.bottomDrop) * 0.15, 0);
  uvs.push(1, 0.5);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(rearCenterIdx, baseRear + j, baseRear + j + 1);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function createAirfoilExtrude(
  chord: number,
  thickness: number,
  span: number,
  camber = 0.02,
  bevelSize = 0.01,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const halfC = chord * 0.5;
  shape.moveTo(halfC, 0);
  shape.bezierCurveTo(
    halfC * 0.55,
    thickness * 0.8 + camber,
    -halfC * 0.35,
    thickness * 0.5 + camber * 0.5,
    -halfC,
    0.008,
  );
  shape.lineTo(-halfC, -0.008);
  shape.bezierCurveTo(
    -halfC * 0.25,
    -thickness * 0.42 + camber * 0.3,
    halfC * 0.55,
    -thickness * 0.58 + camber * 0.2,
    halfC,
    0,
  );

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: span,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize: bevelSize * 0.8,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geom.translate(0, 0, -span * 0.5);
  geom.computeVertexNormals();
  return geom;
}

export function buildTurntable(): TurntableHandle {
  const group = new THREE.Group();
  group.name = 'cutting_mat_turntable';

  const { map: matMap, roughnessMap: matRough } = createCuttingMatTextures();

  // Top green self-healing cutting mat disc (top face exactly at y = 0)
  const matTopGeo = new THREE.CylinderGeometry(2.85, 2.88, 0.07, 72);
  const matTopMat = new THREE.MeshStandardMaterial({
    map: matMap,
    roughnessMap: matRough,
    roughness: 0.86,
    metalness: 0.04,
  });
  const matTop = new THREE.Mesh(matTopGeo, matTopMat);
  matTop.position.y = -0.035;
  matTop.receiveShadow = true;
  group.add(matTop);

  // Subtle chamfered brass outer collar
  const rimGeo = new THREE.TorusGeometry(2.875, 0.034, 16, 88);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xc29c53,
    metalness: 0.82,
    roughness: 0.28,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.032;
  rim.receiveShadow = true;
  group.add(rim);

  // Lower dark walnut/slate turntable base plinth
  const baseGeo = new THREE.CylinderGeometry(2.82, 2.66, 0.14, 72);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x261f1a,
    roughness: 0.72,
    metalness: 0.12,
  });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = -0.14;
  base.receiveShadow = true;
  group.add(base);

  // Subtle etched center brass dowel pin underneath chassis
  const pinGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.008, 20);
  const pin = new THREE.Mesh(pinGeo, rimMat);
  pin.position.y = 0.002;
  pin.receiveShadow = true;
  group.add(pin);

  return {
    group,
    dispose: () => disposeObject3D(group),
  };
}

function createBodyMaterials(
  coatingTier: 1 | 2 | 3,
  livery: LiveryConfig,
  sponsorDecals: string[],
  skipDecalTextures = false,
): {
  bodyMat: THREE.Material;
  sidepodMat: THREE.Material;
  accentMat: THREE.Material;
  stripeMat: THREE.Material;
  darkTrimMat: THREE.Material;
  carbonMat: THREE.Material;
  brassMat: THREE.Material;
} {
  const { map: carbonMap, bumpMap: carbonBump } = createCarbonWeaveTextures();
  const carbonMat = new THREE.MeshPhysicalMaterial({
    map: carbonMap,
    bumpMap: carbonBump,
    bumpScale: 0.012,
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.22,
    clearcoat: coatingTier === 1 ? 0.25 : 0.78,
    clearcoatRoughness: coatingTier === 3 ? 0.08 : 0.16,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc8a45d,
    metalness: 0.88,
    roughness: 0.24,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1b2028,
    roughness: 0.42,
    metalness: 0.26,
  });

  const bodyMap = skipDecalTextures ? null : createLiveryDecalTexture(livery, sponsorDecals);
  const sidepodMap = skipDecalTextures ? null : createSidepodDecalTexture(livery, sponsorDecals);
  const primaryHex = new THREE.Color(livery.primaryColor);
  const accentHex = new THREE.Color(livery.accentColor);
  const stripeColor = livery.accentColor;

  if (coatingTier === 1) {
    const primerBump = createPrimerBumpTexture();
    const bodyMat = new THREE.MeshStandardMaterial({
      map: bodyMap,
      color: bodyMap ? 0xffffff : primaryHex,
      bumpMap: primerBump,
      bumpScale: 0.008,
      roughness: 0.74,
      metalness: 0.06,
    });
    const sidepodMat = new THREE.MeshStandardMaterial({
      map: sidepodMap,
      color: sidepodMap ? 0xffffff : primaryHex,
      bumpMap: primerBump,
      bumpScale: 0.008,
      roughness: 0.74,
      metalness: 0.06,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xd6cfc2,
      roughness: 0.68,
      metalness: 0.05,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: stripeColor,
      roughness: 0.56,
      metalness: 0.08,
    });
    return { bodyMat, sidepodMat, accentMat, stripeMat, darkTrimMat, carbonMat, brassMat };
  }

  if (coatingTier === 2) {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      map: bodyMap,
      color: bodyMap ? 0xffffff : primaryHex,
      roughness: 0.16,
      metalness: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 0.9,
    });
    const sidepodMat = new THREE.MeshPhysicalMaterial({
      map: sidepodMap,
      color: sidepodMap ? 0xffffff : primaryHex,
      roughness: 0.16,
      metalness: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 0.9,
    });
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: 0xf6f8fb,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 0.95,
      clearcoatRoughness: 0.05,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.22,
      metalness: 0.65,
    });
    return { bodyMat, sidepodMat, accentMat, stripeMat, darkTrimMat, carbonMat, brassMat };
  }

  // coating_t3: World-Spec Pro nano-slick finish + brass details
  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: bodyMap,
    color: bodyMap ? 0xffffff : primaryHex,
    roughness: 0.1,
    metalness: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
  });
  const sidepodMat = new THREE.MeshPhysicalMaterial({
    map: sidepodMap,
    color: sidepodMap ? 0xffffff : primaryHex,
    roughness: 0.1,
    metalness: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8edf4,
    roughness: 0.11,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.18,
    metalness: 0.78,
  });
  return { bodyMat, sidepodMat, accentMat, stripeMat, darkTrimMat, carbonMat, brassMat };
}

function buildFuselage(
  tier: 1 | 2 | 3,
  bodyMat: THREE.Material,
  stripeMat: THREE.Material,
  accentMat: THREE.Material,
  darkTrimMat: THREE.Material,
  carbonMat: THREE.Material,
  isWorldSpec: boolean,
  noseOffset: number,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'car_fuselage';

  const rawStations: LoftStation[] =
    tier === 1
      ? [
          { x: 1.98, centerY: 0.26, halfWidth: 0.09, topHeight: 0.06, bottomDrop: 0.05, shoulderPower: 1.1, bottomPower: 0.9 },
          { x: 1.65, centerY: 0.29, halfWidth: 0.15, topHeight: 0.11, bottomDrop: 0.09, shoulderPower: 1.0, bottomPower: 0.78 },
          { x: 1.15, centerY: 0.34, halfWidth: 0.22, topHeight: 0.17, bottomDrop: 0.16, shoulderPower: 0.92, bottomPower: 0.65 },
          { x: 0.45, centerY: 0.38, halfWidth: 0.28, topHeight: 0.24, bottomDrop: 0.21, shoulderPower: 0.85, bottomPower: 0.58 },
          { x: -0.25, centerY: 0.43, halfWidth: 0.31, topHeight: 0.33, bottomDrop: 0.25, shoulderPower: 0.88, bottomPower: 0.55 },
          { x: -0.95, centerY: 0.47, halfWidth: 0.31, topHeight: 0.34, bottomDrop: 0.28, shoulderPower: 0.9, bottomPower: 0.58 },
          { x: -1.62, centerY: 0.49, halfWidth: 0.28, topHeight: 0.31, bottomDrop: 0.26, shoulderPower: 0.92, bottomPower: 0.62 },
          { x: -1.88, centerY: 0.50, halfWidth: 0.25, topHeight: 0.27, bottomDrop: 0.24, shoulderPower: 0.95, bottomPower: 0.72 },
        ]
      : tier === 2
        ? [
            { x: 2.04, centerY: 0.24, halfWidth: 0.07, topHeight: 0.055, bottomDrop: 0.04, shoulderPower: 1.0, bottomPower: 0.95 },
            { x: 1.66, centerY: 0.27, halfWidth: 0.125, topHeight: 0.10, bottomDrop: 0.09, shoulderPower: 0.92, bottomPower: 0.8, deckPinch: 0.88 },
            { x: 1.08, centerY: 0.32, halfWidth: 0.19, topHeight: 0.165, bottomDrop: 0.15, shoulderPower: 0.88, bottomPower: 0.72, deckPinch: 0.85 },
            { x: 0.42, centerY: 0.37, halfWidth: 0.23, topHeight: 0.25, bottomDrop: 0.21, shoulderPower: 0.95, bottomPower: 0.68, deckPinch: 0.78 },
            { x: -0.18, centerY: 0.42, halfWidth: 0.265, topHeight: 0.34, bottomDrop: 0.25, shoulderPower: 1.0, bottomPower: 0.65, deckPinch: 0.72 },
            { x: -0.78, centerY: 0.47, halfWidth: 0.275, topHeight: 0.33, bottomDrop: 0.28, shoulderPower: 0.95, bottomPower: 0.68, deckPinch: 0.82 },
            { x: -1.48, centerY: 0.50, halfWidth: 0.245, topHeight: 0.285, bottomDrop: 0.245, shoulderPower: 0.92, bottomPower: 0.78, deckPinch: 0.92 },
            { x: -1.9, centerY: 0.51, halfWidth: 0.232, topHeight: 0.245, bottomDrop: 0.225, shoulderPower: 0.95, bottomPower: 0.88, deckPinch: 0.95 },
          ]
        : [
            { x: 2.1, centerY: 0.22, halfWidth: 0.055, topHeight: 0.048, bottomDrop: 0.036, shoulderPower: 1.05, bottomPower: 0.95 },
            { x: 1.66, centerY: 0.26, halfWidth: 0.105, topHeight: 0.095, bottomDrop: 0.085, shoulderPower: 0.96, bottomPower: 0.84, deckPinch: 0.82 },
            { x: 1.02, centerY: 0.31, halfWidth: 0.155, topHeight: 0.16, bottomDrop: 0.145, shoulderPower: 0.92, bottomPower: 0.78, deckPinch: 0.78 },
            { x: 0.4, centerY: 0.36, halfWidth: 0.195, topHeight: 0.255, bottomDrop: 0.20, shoulderPower: 1.02, bottomPower: 0.74, deckPinch: 0.72 },
            { x: -0.15, centerY: 0.43, halfWidth: 0.23, topHeight: 0.355, bottomDrop: 0.255, shoulderPower: 1.08, bottomPower: 0.7, deckPinch: 0.66 },
            { x: -0.78, centerY: 0.48, halfWidth: 0.245, topHeight: 0.315, bottomDrop: 0.27, shoulderPower: 0.96, bottomPower: 0.74, deckPinch: 0.78 },
            { x: -1.48, centerY: 0.51, halfWidth: 0.232, topHeight: 0.255, bottomDrop: 0.232, shoulderPower: 0.94, bottomPower: 0.86, deckPinch: 0.92 },
            { x: -1.92, centerY: 0.52, halfWidth: 0.225, topHeight: 0.232, bottomDrop: 0.218, shoulderPower: 0.96, bottomPower: 0.92, deckPinch: 0.95 },
          ];

  const stations = rawStations.map((s) => ({
    ...s,
    x: s.x > 0.6 ? s.x + noseOffset * Math.min(1, (s.x - 0.6) / 1.0) : s.x,
  }));

  const mainGeo = createLoftedBodyGeometry(stations, 40);
  const mainMesh = new THREE.Mesh(mainGeo, bodyMat);
  mainMesh.castShadow = true;
  mainMesh.receiveShadow = true;
  group.add(mainMesh);

  // Subtle floor plank underneath monocoque (gives crisp bottom shadow edge & mounts ballast)
  const floorShape = new THREE.Shape();
  const fw = tier === 1 ? 0.31 : tier === 2 ? 0.38 : 0.42;
  floorShape.moveTo(0.86, -fw * 0.62);
  floorShape.lineTo(0.62, -fw);
  floorShape.lineTo(-0.82, -fw);
  floorShape.lineTo(-1.08, -fw * 0.52);
  floorShape.lineTo(-1.08, fw * 0.52);
  floorShape.lineTo(-0.82, fw);
  floorShape.lineTo(0.62, fw);
  floorShape.lineTo(0.86, fw * 0.62);
  floorShape.closePath();

  const floorGeo = new THREE.ExtrudeGeometry(floorShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  floorGeo.rotateX(Math.PI / 2);
  const floorMesh = new THREE.Mesh(floorGeo, tier === 1 ? darkTrimMat : carbonMat);
  floorMesh.position.y = 0.165;
  floorMesh.castShadow = true;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Underbody centerline tether guide rail & micro eyelets (authentic STEM Racing detail)
  const railGeo = new THREE.BoxGeometry(2.55, 0.022, 0.034);
  const rail = new THREE.Mesh(railGeo, darkTrimMat);
  rail.position.set(0.05, 0.125, 0);
  group.add(rail);

  const eyeGeo = new THREE.TorusGeometry(0.032, 0.009, 8, 18);
  for (const ex of [1.18, -1.04]) {
    const eye = new THREE.Mesh(eyeGeo, stripeMat);
    eye.position.set(ex, 0.105, 0);
    eye.rotation.y = Math.PI / 2;
    group.add(eye);
  }

  // Livery dorsal center stripe along nose
  const noseStripeGeo = new THREE.BoxGeometry(1.18, 0.022, 0.056);
  const noseStripe = new THREE.Mesh(noseStripeGeo, stripeMat);
  noseStripe.position.set(1.26 + noseOffset * 0.65, 0.365, 0);
  noseStripe.rotation.z = -0.145;
  group.add(noseStripe);

  // Secondary crisp accent flanks on nose
  for (const side of [-1, 1]) {
    const flankGeo = new THREE.BoxGeometry(0.84, 0.018, 0.026);
    const flank = new THREE.Mesh(flankGeo, accentMat);
    flank.position.set(1.22 + noseOffset * 0.6, 0.325, side * 0.11);
    flank.rotation.z = -0.12;
    flank.rotation.y = side * -0.11;
    group.add(flank);
  }

  // Dorsal spine sharkfin connecting cockpit fairing to CO2 chamber
  const finShape = new THREE.Shape();
  finShape.moveTo(-0.08, 0.72);
  finShape.lineTo(-0.88, 0.76);
  finShape.lineTo(-1.58, 0.74);
  finShape.lineTo(-1.62, 0.56);
  finShape.lineTo(-0.08, 0.56);
  finShape.closePath();

  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: tier === 3 ? 0.022 : 0.03,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  finGeo.translate(0, 0, -(tier === 3 ? 0.011 : 0.015));
  const fin = new THREE.Mesh(finGeo, tier === 3 ? carbonMat : accentMat);
  fin.castShadow = true;
  group.add(fin);

  // Cockpit opening rim + driver helmet + visor
  const cockpitRecessGeo = new THREE.CylinderGeometry(0.145, 0.165, 0.14, 24);
  const cockpitRecess = new THREE.Mesh(cockpitRecessGeo, darkTrimMat);
  cockpitRecess.scale.set(1.9, 1, 0.92);
  cockpitRecess.position.set(0.2, 0.52, 0);
  group.add(cockpitRecess);

  const helmetGeo = new THREE.SphereGeometry(0.132, 24, 18);
  const helmet = new THREE.Mesh(helmetGeo, accentMat);
  helmet.scale.set(1.18, 0.94, 0.92);
  helmet.position.set(0.13, 0.615, 0);
  helmet.castShadow = true;
  group.add(helmet);

  const visorGeo = new THREE.SphereGeometry(0.136, 20, 14, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.28, Math.PI * 0.32);
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c1724,
    roughness: 0.06,
    metalness: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0.155, 0.615, 0);
  visor.rotation.y = Math.PI / 2;
  group.add(visor);

  // Halo cockpit protection hoop (TubeGeometry)
  const haloLeft = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.56, 0.49, 0),
    new THREE.Vector3(0.42, 0.70, 0),
    new THREE.Vector3(0.26, 0.72, 0.145),
    new THREE.Vector3(-0.04, 0.705, 0.175),
    new THREE.Vector3(-0.22, 0.66, 0.145),
  ]);
  const haloRight = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.56, 0.49, 0),
    new THREE.Vector3(0.42, 0.70, 0),
    new THREE.Vector3(0.26, 0.72, -0.145),
    new THREE.Vector3(-0.04, 0.705, -0.175),
    new THREE.Vector3(-0.22, 0.66, -0.145),
  ]);
  const haloPillarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.56, 0.49, 0),
    new THREE.Vector3(0.49, 0.61, 0),
    new THREE.Vector3(0.41, 0.705, 0),
  ]);
  const haloMat = tier === 3 ? carbonMat : darkTrimMat;
  for (const curve of [haloLeft, haloRight, haloPillarCurve]) {
    const tubeGeo = new THREE.TubeGeometry(curve, 22, 0.024, 10, false);
    const tube = new THREE.Mesh(tubeGeo, haloMat);
    tube.castShadow = true;
    group.add(tube);
  }

  // World-spec nose pitot sensor probe (tiny realistic engineering touch)
  if (isWorldSpec) {
    const mastGeo = new THREE.CylinderGeometry(0.008, 0.011, 0.085, 8);
    const mast = new THREE.Mesh(mastGeo, stripeMat);
    mast.position.set(0.86 + noseOffset * 0.3, 0.48, 0);
    mast.rotation.z = -0.22;
    group.add(mast);

    const tipGeo = new THREE.CylinderGeometry(0.004, 0.006, 0.095, 8);
    const tip = new THREE.Mesh(tipGeo, stripeMat);
    tip.position.set(0.90 + noseOffset * 0.3, 0.525, 0);
    tip.rotation.z = Math.PI / 2;
    group.add(tip);
  }

  return group;
}

function buildCo2Cartridge(brassMat: THREE.Material, collarMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  group.name = 'co2_cartridge';

  const brushedTex = createBrushedMetalTexture();
  const silverMat = new THREE.MeshStandardMaterial({
    map: brushedTex,
    color: 0xe3e7ed,
    metalness: 0.94,
    roughness: 0.24,
  });

  // Lathe profile along Y, then rotated to align along X axis (-X rear opening)
  const pts = [
    new THREE.Vector2(0.001, 0.58),
    new THREE.Vector2(0.095, 0.56),
    new THREE.Vector2(0.155, 0.49),
    new THREE.Vector2(0.188, 0.36),
    new THREE.Vector2(0.194, -0.35),
    new THREE.Vector2(0.192, -0.58),
    new THREE.Vector2(0.175, -0.605),
    new THREE.Vector2(0.138, -0.608),
    new THREE.Vector2(0.138, -0.59),
    new THREE.Vector2(0.001, -0.585),
  ];
  const latheGeo = new THREE.LatheGeometry(pts, 36);
  latheGeo.rotateZ(-Math.PI / 2);

  const canister = new THREE.Mesh(latheGeo, silverMat);
  canister.position.set(-1.42, 0.52, 0);
  canister.castShadow = true;
  canister.receiveShadow = true;
  group.add(canister);

  // Rear chamber anodized collar bezel framing the cartridge opening
  const bezelGeo = new THREE.TorusGeometry(0.214, 0.022, 14, 38);
  const bezel = new THREE.Mesh(bezelGeo, collarMat);
  bezel.rotation.y = Math.PI / 2;
  bezel.position.set(-1.90, 0.52, 0);
  bezel.castShadow = true;
  group.add(bezel);

  // Subtle brass crimp ring + center puncture seal inside rear end of cartridge
  const crimpGeo = new THREE.TorusGeometry(0.145, 0.011, 10, 30);
  const crimp = new THREE.Mesh(crimpGeo, brassMat);
  crimp.rotation.y = Math.PI / 2;
  crimp.position.set(-2.03, 0.52, 0);
  group.add(crimp);

  const sealGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.012, 20);
  const sealMat = new THREE.MeshStandardMaterial({
    color: 0x3b4048,
    metalness: 0.72,
    roughness: 0.36,
  });
  const seal = new THREE.Mesh(sealGeo, sealMat);
  seal.rotation.z = Math.PI / 2;
  seal.position.set(-2.025, 0.52, 0);
  group.add(seal);

  return group;
}

function buildFrontWing(
  tier: 1 | 2 | 3,
  bodyMat: THREE.Material,
  accentMat: THREE.Material,
  stripeMat: THREE.Material,
  darkTrimMat: THREE.Material,
  carbonMat: THREE.Material,
  noseOffset: number,
  wingPitch: number,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `front_wing_t${tier}`;

  const wingMat = tier === 3 ? carbonMat : tier === 2 ? bodyMat : darkTrimMat;

  // Dual vertical nose-to-wing mounting pylons
  const pylonGeo = new THREE.BoxGeometry(0.24, 0.16, 0.024);
  for (const side of [-1, 1]) {
    const pylon = new THREE.Mesh(pylonGeo, tier === 3 ? carbonMat : darkTrimMat);
    pylon.position.set(1.78 + noseOffset, 0.19, side * 0.068);
    pylon.castShadow = true;
    group.add(pylon);
  }

  const wingPivot = new THREE.Group();
  const pivotX = 1.86 + noseOffset;
  const pivotY = 0.125;
  wingPivot.position.set(pivotX, pivotY, 0);
  wingPivot.rotation.z = wingPitch;
  group.add(wingPivot);

  if (tier === 1) {
    // WG-101: Standard flat straight double-element wing + boxy endplates
    const mainGeo = createAirfoilExtrude(0.32, 0.042, 1.38, 0.012, 0.008);
    const main = new THREE.Mesh(mainGeo, wingMat);
    main.position.set(1.88 + noseOffset - pivotX, 0.115 - pivotY, 0);
    main.castShadow = true;
    main.receiveShadow = true;
    wingPivot.add(main);

    const flapGeo = createAirfoilExtrude(0.18, 0.026, 1.32, 0.015, 0.006);
    const flap = new THREE.Mesh(flapGeo, accentMat);
    flap.position.set(1.74 + noseOffset - pivotX, 0.185 - pivotY, 0);
    flap.rotation.z = -0.24;
    flap.castShadow = true;
    wingPivot.add(flap);

    const epShape = new THREE.Shape();
    epShape.moveTo(0.22, -0.02);
    epShape.lineTo(0.22, 0.19);
    epShape.lineTo(-0.22, 0.19);
    epShape.lineTo(-0.22, -0.02);
    epShape.closePath();
    const epGeo = new THREE.ExtrudeGeometry(epShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 2,
    });
    for (const side of [-1, 1]) {
      const ep = new THREE.Mesh(epGeo, bodyMat);
      ep.position.set(1.84 + noseOffset - pivotX, 0.09 - pivotY, side * 0.69 - 0.016);
      ep.castShadow = true;
      wingPivot.add(ep);
    }
    return group;
  }

  if (tier === 2) {
    // WG-204: Formula E-inspired swept arched single-element mainplane + full-height curved wheel fairings
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, 0.025, -0.72),
      new THREE.Vector3(-0.02, 0.005, -0.44),
      new THREE.Vector3(0.08, 0.0, 0),
      new THREE.Vector3(-0.02, 0.005, 0.44),
      new THREE.Vector3(-0.18, 0.025, 0.72),
    ]);
    const mainGeo = new THREE.TubeGeometry(archCurve, 34, 0.048, 12, false);
    const main = new THREE.Mesh(mainGeo, wingMat);
    main.scale.set(2.2, 0.46, 1.0);
    main.position.set(1.90 + noseOffset - pivotX, 0.112 - pivotY, 0);
    main.castShadow = true;
    main.receiveShadow = true;
    wingPivot.add(main);

    // Swept leading edge blade accent
    const trimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.17, 0.024, -0.69),
      new THREE.Vector3(0.02, 0.004, -0.35),
      new THREE.Vector3(0.11, 0.0, 0),
      new THREE.Vector3(0.02, 0.004, 0.35),
      new THREE.Vector3(-0.17, 0.024, 0.69),
    ]);
    const trimGeo = new THREE.TubeGeometry(trimCurve, 28, 0.014, 8, false);
    const trim = new THREE.Mesh(trimGeo, stripeMat);
    trim.scale.set(1.0, 0.55, 1.0);
    trim.position.set(1.99 + noseOffset - pivotX, 0.122 - pivotY, 0);
    wingPivot.add(trim);

    // Integrated full-height curved front-wheel fairings
    const fairingShape = new THREE.Shape();
    fairingShape.moveTo(0.28, 0);
    fairingShape.quadraticCurveTo(0.32, 0.18, 0.10, 0.34);
    fairingShape.quadraticCurveTo(-0.12, 0.44, -0.22, 0.34);
    fairingShape.quadraticCurveTo(-0.14, 0.16, -0.15, 0);
    fairingShape.closePath();

    const fairingGeo = new THREE.ExtrudeGeometry(fairingShape, {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 3,
    });
    fairingGeo.translate(0, 0, -0.028);

    for (const side of [-1, 1]) {
      const f = new THREE.Mesh(fairingGeo, bodyMat);
      f.position.set(1.74 + noseOffset - pivotX, 0.092 - pivotY, side * 0.70);
      f.rotation.y = side * -0.08;
      f.castShadow = true;
      f.receiveShadow = true;
      wingPivot.add(f);
    }
    return group;
  }

  // WG-309: V.3 Carbon-fiber integrated nose wing with Venturi strakes & boomerang endplates
  const wingCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, 0.028, -0.76),
    new THREE.Vector3(-0.02, 0.004, -0.45),
    new THREE.Vector3(0.09, 0.0, 0),
    new THREE.Vector3(-0.02, 0.004, 0.45),
    new THREE.Vector3(-0.18, 0.028, 0.76),
  ]);
  const mainGeo = new THREE.TubeGeometry(wingCurve, 36, 0.05, 12, false);
  const main = new THREE.Mesh(mainGeo, carbonMat);
  main.scale.set(2.15, 0.42, 1.0);
  main.position.set(1.94 + noseOffset - pivotX, 0.105 - pivotY, 0);
  main.castShadow = true;
  wingPivot.add(main);

  // Upper slotted aero flap with gold leading strip
  const upperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 0.02, -0.70),
    new THREE.Vector3(0.0, 0.008, -0.34),
    new THREE.Vector3(0.05, 0.0, 0),
    new THREE.Vector3(0.0, 0.008, 0.34),
    new THREE.Vector3(-0.14, 0.02, 0.70),
  ]);
  const upperGeo = new THREE.TubeGeometry(upperCurve, 30, 0.024, 10, false);
  const upper = new THREE.Mesh(upperGeo, stripeMat);
  upper.scale.set(1.45, 0.45, 1.0);
  upper.position.set(1.83 + noseOffset - pivotX, 0.165 - pivotY, 0);
  upper.castShadow = true;
  wingPivot.add(upper);

  // Venturi central tunnel strakes
  const strakeGeo = new THREE.BoxGeometry(0.32, 0.075, 0.016);
  for (const zOff of [-0.24, -0.14, 0.14, 0.24]) {
    const strake = new THREE.Mesh(strakeGeo, carbonMat);
    strake.position.set(1.84 + noseOffset - pivotX, 0.115 - pivotY, zOff);
    strake.rotation.y = zOff < 0 ? 0.14 : -0.14;
    wingPivot.add(strake);
  }

  // Sculpted boomerang endplates
  const epShape = new THREE.Shape();
  epShape.moveTo(0.28, 0);
  epShape.quadraticCurveTo(0.26, 0.22, 0.08, 0.36);
  epShape.lineTo(-0.22, 0.32);
  epShape.quadraticCurveTo(-0.18, 0.14, -0.24, 0);
  epShape.closePath();

  const epGeo = new THREE.ExtrudeGeometry(epShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3,
  });
  epGeo.translate(0, 0, -0.018);

  for (const side of [-1, 1]) {
    const ep = new THREE.Mesh(epGeo, carbonMat);
    ep.position.set(1.74 + noseOffset - pivotX, 0.085 - pivotY, side * 0.74);
    ep.rotation.y = side * -0.14;
    ep.rotation.x = side * 0.08;
    ep.castShadow = true;
    wingPivot.add(ep);

    // Subtle brass dive-plane lip
    const diveGeo = new THREE.BoxGeometry(0.20, 0.014, 0.08);
    const dive = new THREE.Mesh(diveGeo, stripeMat);
    dive.position.set(1.78 + noseOffset - pivotX, 0.21 - pivotY, side * 0.77);
    dive.rotation.z = -0.22;
    wingPivot.add(dive);
  }

  return group;
}

function buildSidepodsAndRearWing(
  tier: 1 | 2 | 3,
  bodyMat: THREE.Material,
  sidepodMat: THREE.Material,
  accentMat: THREE.Material,
  stripeMat: THREE.Material,
  darkTrimMat: THREE.Material,
  carbonMat: THREE.Material,
  wingPitch: number,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `sidepods_rear_t${tier}`;

  // Sidepods (left & right)
  for (const side of [-1, 1]) {
    if (tier === 1) {
      // SP-101: Boxy foam-block straight-cut sidepods
      const shape = new THREE.Shape();
      shape.moveTo(0.46, 0.17);
      shape.lineTo(0.46, 0.45);
      shape.lineTo(-0.80, 0.43);
      shape.lineTo(-0.84, 0.17);
      shape.closePath();

      const podGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.34,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.022,
        bevelSegments: 2,
      });
      podGeo.translate(0, 0, -0.17);
      const pod = new THREE.Mesh(podGeo, bodyMat);
      pod.position.set(0.02, 0, side * 0.41);
      pod.castShadow = true;
      pod.receiveShadow = true;
      group.add(pod);

      // Flat dark intake
      const intakeGeo = new THREE.BoxGeometry(0.06, 0.17, 0.24);
      const intake = new THREE.Mesh(intakeGeo, darkTrimMat);
      intake.position.set(0.49, 0.31, side * 0.41);
      group.add(intake);
    } else if (tier === 2) {
      // SP-206: Elongated G2 teardrop smooth gradual fairing
      const podStations: LoftStation[] = [
        { x: 0.62, centerY: 0.33, halfWidth: 0.06, topHeight: 0.08, bottomDrop: 0.08, shoulderPower: 1.0, bottomPower: 0.9 },
        { x: 0.46, centerY: 0.33, halfWidth: 0.185, topHeight: 0.14, bottomDrop: 0.14, shoulderPower: 0.92, bottomPower: 0.72 },
        { x: 0.02, centerY: 0.32, halfWidth: 0.22, topHeight: 0.16, bottomDrop: 0.14, shoulderPower: 0.95, bottomPower: 0.68 },
        { x: -0.48, centerY: 0.30, halfWidth: 0.165, topHeight: 0.13, bottomDrop: 0.12, shoulderPower: 1.0, bottomPower: 0.75 },
        { x: -0.92, centerY: 0.29, halfWidth: 0.085, topHeight: 0.08, bottomDrop: 0.09, shoulderPower: 1.0, bottomPower: 0.85 },
      ];
      const podGeo = createLoftedBodyGeometry(podStations, 24);
      const pod = new THREE.Mesh(podGeo, sidepodMat);
      pod.position.z = side * 0.415;
      pod.castShadow = true;
      pod.receiveShadow = true;
      group.add(pod);

      // Sculpted dark air inlet recess
      const inletGeo = new THREE.CylinderGeometry(0.11, 0.10, 0.09, 18);
      inletGeo.rotateZ(Math.PI / 2);
      const inlet = new THREE.Mesh(inletGeo, darkTrimMat);
      inlet.scale.set(1, 0.78, 1.18);
      inlet.position.set(0.55, 0.335, side * 0.415);
      group.add(inlet);

      // Crisp side accent stripe
      const strGeo = new THREE.BoxGeometry(1.18, 0.018, 0.018);
      const str = new THREE.Mesh(strGeo, stripeMat);
      str.position.set(-0.08, 0.34, side * 0.625);
      str.rotation.y = side * -0.075;
      group.add(str);
    } else {
      // SP-312: G3 slim coke-bottle sculpted aero sidepod + undercut + bargeboard vane
      const podStations: LoftStation[] = [
        { x: 0.68, centerY: 0.34, halfWidth: 0.045, topHeight: 0.068, bottomDrop: 0.07, shoulderPower: 1.05, bottomPower: 0.92 },
        { x: 0.48, centerY: 0.36, halfWidth: 0.17, topHeight: 0.125, bottomDrop: 0.12, shoulderPower: 0.98, bottomPower: 0.82 },
        { x: 0.05, centerY: 0.34, halfWidth: 0.195, topHeight: 0.135, bottomDrop: 0.13, shoulderPower: 1.04, bottomPower: 0.85 },
        { x: -0.44, centerY: 0.31, halfWidth: 0.125, topHeight: 0.095, bottomDrop: 0.10, shoulderPower: 1.08, bottomPower: 0.9 },
        { x: -0.94, centerY: 0.28, halfWidth: 0.05, topHeight: 0.055, bottomDrop: 0.065, shoulderPower: 1.05, bottomPower: 0.95 },
      ];
      const podGeo = createLoftedBodyGeometry(podStations, 26);
      const pod = new THREE.Mesh(podGeo, sidepodMat);
      pod.position.z = side * 0.39;
      pod.castShadow = true;
      pod.receiveShadow = true;
      group.add(pod);

      // Forward carbon bargeboard turning vane
      const vaneShape = new THREE.Shape();
      vaneShape.moveTo(0.18, 0.14);
      vaneShape.quadraticCurveTo(0.16, 0.38, -0.08, 0.44);
      vaneShape.lineTo(-0.18, 0.14);
      vaneShape.closePath();
      const vaneGeo = new THREE.ExtrudeGeometry(vaneShape, {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2,
      });
      const vane = new THREE.Mesh(vaneGeo, carbonMat);
      vane.position.set(0.72, 0.01, side * 0.50);
      vane.rotation.y = side * -0.22;
      vane.castShadow = true;
      group.add(vane);

      // Tight gold aero trim line
      const goldLineGeo = new THREE.BoxGeometry(1.22, 0.015, 0.014);
      const goldLine = new THREE.Mesh(goldLineGeo, stripeMat);
      goldLine.position.set(-0.08, 0.36, side * 0.57);
      goldLine.rotation.y = side * -0.11;
      group.add(goldLine);
    }
  }

  // Rear Wing Assembly
  const rearWingGroup = new THREE.Group();
  const rwX = tier === 1 ? -1.64 : tier === 2 ? -1.72 : -1.78;
  const rwY = tier === 1 ? 0.88 : tier === 2 ? 0.90 : 0.86;
  const rwSpan = tier === 1 ? 1.18 : tier === 2 ? 1.24 : 1.16;

  // Rear wing pylons (straight on t1, swan-neck on t2/t3)
  if (tier === 1) {
    const pylonGeo = new THREE.BoxGeometry(0.18, 0.38, 0.036);
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(pylonGeo, darkTrimMat);
      p.position.set(rwX + 0.06, 0.68, side * 0.24);
      p.castShadow = true;
      rearWingGroup.add(p);
    }
  } else {
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rwX + 0.26, 0.64, side * 0.12),
        new THREE.Vector3(rwX + 0.18, 0.84, side * 0.14),
        new THREE.Vector3(rwX + 0.04, rwY + 0.04, side * 0.14),
      ]);
      const pGeo = new THREE.TubeGeometry(curve, 16, 0.018, 8, false);
      const p = new THREE.Mesh(pGeo, tier === 3 ? carbonMat : darkTrimMat);
      p.castShadow = true;
      rearWingGroup.add(p);
    }
  }

  // Rear wing mainplane + upper DRS flap
  const mainGeo = createAirfoilExtrude(
    tier === 3 ? 0.30 : 0.34,
    0.044,
    rwSpan,
    0.025,
    tier === 1 ? 0.008 : 0.012,
  );
  const rwMain = new THREE.Mesh(mainGeo, tier === 3 ? carbonMat : bodyMat);
  rwMain.position.set(rwX, rwY, 0);
  rwMain.rotation.z = (tier === 1 ? -0.10 : -0.16) + wingPitch;
  rwMain.castShadow = true;
  rearWingGroup.add(rwMain);

  const drsGeo = createAirfoilExtrude(0.16, 0.024, rwSpan - 0.04, 0.018, 0.006);
  const rwDrs = new THREE.Mesh(drsGeo, tier === 2 ? accentMat : stripeMat);
  rwDrs.position.set(rwX - 0.10, rwY + 0.095, 0);
  rwDrs.rotation.z = -0.32 + wingPitch * 1.15;
  rwDrs.castShadow = true;
  rearWingGroup.add(rwDrs);

  // Rear wing endplates
  const epShape = new THREE.Shape();
  if (tier === 1) {
    epShape.moveTo(0.24, -0.16);
    epShape.lineTo(0.24, 0.18);
    epShape.lineTo(-0.24, 0.18);
    epShape.lineTo(-0.24, -0.16);
    epShape.closePath();
  } else {
    epShape.moveTo(0.26, -0.22);
    epShape.quadraticCurveTo(0.24, 0.12, 0.14, 0.18);
    epShape.lineTo(-0.26, 0.18);
    epShape.lineTo(-0.24, -0.12);
    epShape.quadraticCurveTo(-0.10, -0.22, 0.26, -0.22);
  }
  const epGeo = new THREE.ExtrudeGeometry(epShape, {
    depth: tier === 3 ? 0.024 : 0.032,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  epGeo.translate(0, 0, -(tier === 3 ? 0.012 : 0.016));

  for (const side of [-1, 1]) {
    const ep = new THREE.Mesh(epGeo, tier === 3 ? carbonMat : bodyMat);
    ep.position.set(rwX - 0.02, rwY - 0.01, side * (rwSpan * 0.5));
    ep.castShadow = true;
    rearWingGroup.add(ep);
  }

  group.add(rearWingGroup);
  return group;
}

function buildSingleWheel(
  tier: 1 | 2 | 3,
  radius: number,
  width: number,
  side: -1 | 1,
  brassMat: THREE.Material,
): THREE.Group {
  const wheel = new THREE.Group();

  // Tire profile via LatheGeometry (subtle rounded shoulder bevels)
  const rimR = radius * 0.68;
  const hw = width * 0.5;
  const tirePts = [
    new THREE.Vector2(rimR, -hw),
    new THREE.Vector2(radius - 0.032, -hw),
    new THREE.Vector2(radius, -hw + 0.034),
    new THREE.Vector2(radius, hw - 0.034),
    new THREE.Vector2(radius - 0.032, hw),
    new THREE.Vector2(rimR, hw),
    new THREE.Vector2(rimR, -hw),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePts, 34);
  tireGeo.rotateX(Math.PI / 2);

  const tireMat =
    tier === 3
      ? new THREE.MeshPhysicalMaterial({
          color: 0x16191e,
          roughness: 0.34,
          metalness: 0.08,
          clearcoat: 0.45,
          clearcoatRoughness: 0.25,
        })
      : new THREE.MeshStandardMaterial({
          color: 0x20242a,
          roughness: tier === 2 ? 0.62 : 0.78,
          metalness: 0.04,
        });

  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheel.add(tire);

  // Subtle rim barrel ring
  const barrelGeo = new THREE.TorusGeometry(rimR, 0.016, 12, 32);
  const rimMat =
    tier === 1
      ? new THREE.MeshStandardMaterial({
          color: 0xcbd2d9,
          roughness: 0.55,
          metalness: 0.14,
        })
      : tier === 2
        ? new THREE.MeshStandardMaterial({
            color: 0xe6e9ee,
            roughness: 0.28,
            metalness: 0.42,
          })
        : new THREE.MeshStandardMaterial({
            color: 0x2e3640,
            roughness: 0.22,
            metalness: 0.85,
          });

  const barrelOuter = new THREE.Mesh(barrelGeo, rimMat);
  barrelOuter.position.z = side * (hw - 0.014);
  wheel.add(barrelOuter);

  // Center hub cylinder
  const hubGeo = new THREE.CylinderGeometry(0.068, 0.068, width * 0.84, 20);
  hubGeo.rotateX(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, tier === 3 ? brassMat : rimMat);
  wheel.add(hub);

  if (tier === 1) {
    // WH-101: Heavy 6-spoke solid ABS wheel
    const spokeGeo = new THREE.BoxGeometry(0.046, rimR * 1.92, width * 0.44);
    for (let i = 0; i < 3; i++) {
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.rotation.z = (i * Math.PI) / 3;
      wheel.add(spoke);
    }
  } else if (tier === 2) {
    // WH-205: SLA 5 twin-spoke pairs (10 slender paired spokes)
    const spokeGeo = new THREE.BoxGeometry(0.022, rimR * 0.96, width * 0.34);
    for (let i = 0; i < 5; i++) {
      const baseAngle = (i * Math.PI * 2) / 5;
      for (const pairOff of [-0.14, 0.14]) {
        const spoke = new THREE.Mesh(spokeGeo, rimMat);
        const angle = baseAngle + pairOff;
        spoke.position.set(
          Math.cos(angle) * (rimR * 0.48),
          Math.sin(angle) * (rimR * 0.48),
          side * (hw * 0.24),
        );
        spoke.rotation.z = angle + Math.PI / 2;
        wheel.add(spoke);
      }
    }
    const capGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.03, 16);
    capGeo.rotateX(Math.PI / 2);
    const cap = new THREE.Mesh(capGeo, brassMat);
    cap.position.z = side * (hw * 0.84);
    wheel.add(cap);
  } else {
    // WH-310: Ultralight aero-blade spokes + visible ceramic white bearing balls ring
    const spokeGeo = new THREE.BoxGeometry(0.018, rimR * 0.98, width * 0.28);
    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5;
      for (const pairOff of [-0.18, 0.18]) {
        const spoke = new THREE.Mesh(spokeGeo, rimMat);
        const a = angle + pairOff;
        spoke.position.set(
          Math.cos(a) * (rimR * 0.49),
          Math.sin(a) * (rimR * 0.49),
          side * (hw * 0.22),
        );
        spoke.rotation.z = a + Math.PI / 2;
        wheel.add(spoke);
      }
    }
    // Outer anodized gold accent ring
    const accentRingGeo = new THREE.TorusGeometry(radius * 0.72, 0.009, 10, 32);
    const accentRing = new THREE.Mesh(accentRingGeo, brassMat);
    accentRing.position.z = side * (hw - 0.006);
    wheel.add(accentRing);

    // Hybrid ceramic white bearing balls visibly ringing the axle hub
    const ballMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1.0,
    });
    const ballGeo = new THREE.SphereGeometry(0.016, 10, 10);
    for (let b = 0; b < 8; b++) {
      const ang = (b * Math.PI * 2) / 8;
      const ball = new THREE.Mesh(ballGeo, ballMat);
      ball.position.set(
        Math.cos(ang) * 0.052,
        Math.sin(ang) * 0.052,
        side * (hw * 0.85),
      );
      wheel.add(ball);
    }
  }

  return wheel;
}

function buildWheelsAndAxles(tier: 1 | 2 | 3, brassMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  group.name = `wheels_t${tier}`;

  const axleMat = new THREE.MeshStandardMaterial({
    color: 0xadb5bd,
    metalness: 0.92,
    roughness: 0.2,
  });

  // Front axle (x = +1.34, r = 0.28)
  const frontR = 0.28;
  const frontW = 0.21;
  const frontAxleGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.38, 16);
  frontAxleGeo.rotateX(Math.PI / 2);
  const frontAxle = new THREE.Mesh(frontAxleGeo, axleMat);
  frontAxle.position.set(1.34, frontR, 0);
  group.add(frontAxle);

  for (const side of [-1, 1] as const) {
    const fw = buildSingleWheel(tier, frontR, frontW, side, brassMat);
    fw.position.set(1.34, frontR, side * 0.62);
    group.add(fw);
  }

  // Rear axle (x = -1.26, r = 0.295)
  const rearR = 0.295;
  const rearW = 0.26;
  const rearAxleGeo = new THREE.CylinderGeometry(0.036, 0.036, 1.44, 16);
  rearAxleGeo.rotateX(Math.PI / 2);
  const rearAxle = new THREE.Mesh(rearAxleGeo, axleMat);
  rearAxle.position.set(-1.26, rearR, 0);
  group.add(rearAxle);

  for (const side of [-1, 1] as const) {
    const rw = buildSingleWheel(tier, rearR, rearW, side, brassMat);
    rw.position.set(-1.26, rearR, side * 0.64);
    group.add(rw);
  }

  return group;
}

function buildTungstenBallastBlock(
  brassMat: THREE.Material,
  ballastShift: number,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'tungsten_ballast_block';

  const shiftX = clampVal(ballastShift * 0.14, -0.26, 0.38);
  const scaleFactor = clampVal(1 + ballastShift * 0.12, 0.78, 1.32);

  const tungstenMat = new THREE.MeshStandardMaterial({
    color: 0x373c44,
    metalness: 0.94,
    roughness: 0.34,
  });

  // Bevelled precision machined tungsten mass block tucked cleanly under floor plank
  const blockShape = new THREE.Shape();
  blockShape.moveTo(0.46, -0.18);
  blockShape.lineTo(0.46, 0.18);
  blockShape.lineTo(-0.46, 0.18);
  blockShape.lineTo(-0.46, -0.18);
  blockShape.closePath();

  const blockGeo = new THREE.ExtrudeGeometry(blockShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  blockGeo.rotateX(Math.PI / 2);
  const block = new THREE.Mesh(blockGeo, tungstenMat);
  block.position.set(0.04, 0.132, 0);
  block.castShadow = true;
  block.receiveShadow = true;
  group.add(block);

  // Anodized brass shim plate framing the ballast
  const shimGeo = new THREE.BoxGeometry(0.96, 0.014, 0.40);
  const shim = new THREE.Mesh(shimGeo, brassMat);
  shim.position.set(0.04, 0.138, 0);
  group.add(shim);

  // Four countersunk brass retention bolts
  const boltGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12);
  for (const bx of [-0.36, 0.44]) {
    for (const bz of [-0.13, 0.13]) {
      const bolt = new THREE.Mesh(boltGeo, brassMat);
      bolt.position.set(bx, 0.068, bz);
      group.add(bolt);
    }
  }

  group.position.x = shiftX;
  group.scale.set(scaleFactor, 1, 0.9 + scaleFactor * 0.1);
  return group;
}

const CFD_STOPS: Array<{ t: number; color: THREE.Color }> = [
  { t: 0.0, color: new THREE.Color('#1e3a8a') },
  { t: 0.22, color: new THREE.Color('#06b6d4') },
  { t: 0.46, color: new THREE.Color('#22c55e') },
  { t: 0.66, color: new THREE.Color('#eab308') },
  { t: 0.84, color: new THREE.Color('#f59e0b') },
  { t: 1.0, color: new THREE.Color('#ef4444') },
];

function sampleCfdColor(t: number, out: THREE.Color): void {
  const clamped = clampVal(t, 0, 1);
  for (let i = 0; i < CFD_STOPS.length - 1; i++) {
    const a = CFD_STOPS[i];
    const b = CFD_STOPS[i + 1];
    if (clamped >= a.t && clamped <= b.t) {
      const local = (clamped - a.t) / Math.max(0.0001, b.t - a.t);
      out.copy(a.color).lerp(b.color, local);
      return;
    }
  }
  out.copy(CFD_STOPS[CFD_STOPS.length - 1].color);
}

function applyCfdHeatmap(
  carGroup: THREE.Group,
  aero: number,
  tiers: TierConfig,
): void {
  carGroup.updateMatrixWorld(true);

  const cfdMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.1,
  });

  const aeroFactor = clampVal(
    (aero - 20) / 65 + (tiers.wingTier + tiers.sidepodTier + tiers.wheelsTier - 3) * 0.08,
    0,
    1,
  );

  const worldPos = new THREE.Vector3();
  const worldNormal = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  const tmpColor = new THREE.Color();
  const replacedMaterials = new Set<THREE.Material>();

  const targetRoots = carGroup.children.filter(
    (child) =>
      child.name === 'car_fuselage' ||
      child.name.startsWith('front_wing_') ||
      child.name.startsWith('sidepods_rear_') ||
      child.name.startsWith('wheels_') ||
      child.name === 'tungsten_ballast_block',
  );

  for (const root of targetRoots) {
    const isWheelGroup = root.name.startsWith('wheels_');
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;

      const prevMat = obj.material;
      if (Array.isArray(prevMat)) {
        for (const m of prevMat) replacedMaterials.add(m);
      } else if (prevMat) {
        replacedMaterials.add(prevMat);
      }

      const geom = obj.geometry.clone();
      obj.geometry = geom;
      if (!geom.getAttribute('normal')) {
        geom.computeVertexNormals();
      }
      const posAttr = geom.getAttribute('position');
      const normAttr = geom.getAttribute('normal');
      if (!posAttr) return;

      normalMatrix.getNormalMatrix(obj.matrixWorld);
      const colors = new Float32Array(posAttr.count * 3);

      for (let i = 0; i < posAttr.count; i++) {
        worldPos.fromBufferAttribute(posAttr, i).applyMatrix4(obj.matrixWorld);
        if (normAttr) {
          worldNormal.fromBufferAttribute(normAttr, i).applyMatrix3(normalMatrix).normalize();
        } else {
          worldNormal.set(1, 0, 0);
        }

        const xNorm = clampVal((worldPos.x + 2.05) / 4.3, 0, 1);
        const stagnation =
          Math.max(0, worldNormal.x) * 0.28 + (worldPos.y < 0.22 && xNorm > 0.72 ? 0.14 : 0);
        const t = clampVal(
          xNorm * 0.76 +
            stagnation * (1.15 - aeroFactor * 0.32) +
            aeroFactor * 0.06 -
            (isWheelGroup ? 0.18 : 0),
          0,
          1,
        );
        sampleCfdColor(t, tmpColor);
        colors[i * 3] = tmpColor.r;
        colors[i * 3 + 1] = tmpColor.g;
        colors[i * 3 + 2] = tmpColor.b;
      }

      geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      obj.material = cfdMat;
    });
  }

  // Dispose replaced materials & textures not shared elsewhere
  const activeMaterials = new Set<THREE.Material>();
  carGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (Array.isArray(obj.material)) {
        for (const m of obj.material) activeMaterials.add(m);
      } else if (obj.material) {
        activeMaterials.add(obj.material);
      }
    }
  });
  const disposedTex = new Set<THREE.Texture>();
  for (const m of replacedMaterials) {
    if (!activeMaterials.has(m)) {
      disposeMaterial(m, disposedTex);
    }
  }
}

function buildAirflowStreamlines(
  aero: number,
  wingTier: 1 | 2 | 3,
  sidepodTier: 1 | 2 | 3,
): {
  group: THREE.Group;
  textures: { tex: THREE.CanvasTexture; speed: number }[];
} {
  const group = new THREE.Group();
  group.name = 'airflow_streamlines';

  const tightness = Math.min(1, Math.max(0, (aero - 20) / 55 + (wingTier + sidepodTier - 2) * 0.16));
  const wakeSpread = 0.28 * (1 - tightness * 0.65);

  const skyTex = createAirflowTexture('rgba(56, 189, 248, 0.85)', 'rgba(224, 242, 254, 0.92)');
  const softTex = createAirflowTexture('rgba(186, 230, 253, 0.58)', 'rgba(255, 255, 255, 0.78)');
  const goldTex = createAirflowTexture('rgba(218, 174, 82, 0.74)', 'rgba(255, 236, 180, 0.86)');

  const makeMat = (tex: THREE.CanvasTexture | null, colorHex: number, opacity: number) =>
    new THREE.MeshBasicMaterial({
      map: tex,
      color: tex ? 0xffffff : colorHex,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
    });

  const skyMat = makeMat(skyTex, 0x38bdf8, 0.86);
  const softMat = makeMat(softTex, 0xbae6fd, 0.7);
  const goldMat = makeMat(goldTex, 0xdaae52, 0.78);

  const streamlineDefs: { points: THREE.Vector3[]; mat: THREE.Material; radius: number }[] = [
    // Centerline upper canopy streamline (flows cleanly over Halo & CO2 chamber)
    {
      points: [
        new THREE.Vector3(2.85, 0.26, 0),
        new THREE.Vector3(2.15, 0.31, 0),
        new THREE.Vector3(1.15, 0.56, 0),
        new THREE.Vector3(0.18, 0.92 - tightness * 0.06, 0),
        new THREE.Vector3(-0.88, 0.96 - tightness * 0.06, 0),
        new THREE.Vector3(-1.82, 1.02 - tightness * 0.08, 0),
        new THREE.Vector3(-2.9, 1.08 + wakeSpread * 0.3, 0),
      ],
      mat: skyMat,
      radius: 0.014,
    },
    // Offset upper flank streamlines
    ...([-1, 1] as const).map((side) => ({
      points: [
        new THREE.Vector3(2.8, 0.22, side * 0.22),
        new THREE.Vector3(2.05, 0.28, side * 0.24),
        new THREE.Vector3(1.0, 0.52, side * 0.26),
        new THREE.Vector3(0.05, 0.76 - tightness * 0.05, side * 0.28),
        new THREE.Vector3(-0.95, 0.78 - tightness * 0.05, side * (0.28 + wakeSpread * 0.2)),
        new THREE.Vector3(-1.85, 0.82 - tightness * 0.06, side * (0.26 + wakeSpread * 0.45)),
        new THREE.Vector3(-2.92, 0.88, side * (0.26 + wakeSpread * 0.72)),
      ],
      mat: softMat,
      radius: 0.011,
    })),
    // Sidepod outer flow lines
    ...([-1, 1] as const).map((side) => ({
      points: [
        new THREE.Vector3(2.75, 0.26, side * 0.58),
        new THREE.Vector3(1.92, 0.28, side * (0.76 + (wingTier === 1 ? 0.14 : 0.04))),
        new THREE.Vector3(0.95, 0.36, side * (0.86 + (sidepodTier === 1 ? 0.08 : -0.04))),
        new THREE.Vector3(-0.15, 0.36, side * (0.80 - tightness * 0.08)),
        new THREE.Vector3(-1.2, 0.38, side * (0.84 + wakeSpread * 0.25)),
        new THREE.Vector3(-2.85, 0.42, side * (0.86 + wakeSpread * 0.75)),
      ],
      mat: skyMat,
      radius: 0.013,
    })),
    // Central under-wing clean Venturi channel streamlines (warm gold)
    ...([-1, 1] as const).map((side) => ({
      points: [
        new THREE.Vector3(2.65, 0.09, side * 0.18),
        new THREE.Vector3(1.88, 0.08, side * 0.18),
        new THREE.Vector3(0.85, 0.10, side * 0.24),
        new THREE.Vector3(-0.35, 0.11, side * 0.26),
        new THREE.Vector3(-1.45, 0.18, side * (0.22 + wakeSpread * 0.15)),
        new THREE.Vector3(-2.8, 0.28, side * (0.22 + wakeSpread * 0.42)),
      ],
      mat: goldMat,
      radius: 0.01,
    })),
  ];

  for (const def of streamlineDefs) {
    const curve = new THREE.CatmullRomCurve3(def.points);
    const tubeGeo = new THREE.TubeGeometry(curve, 52, def.radius, 6, false);
    const mesh = new THREE.Mesh(tubeGeo, def.mat);
    mesh.renderOrder = 3;
    group.add(mesh);
  }

  const speedMult = 0.62 + tightness * 0.55;
  const textures: { tex: THREE.CanvasTexture; speed: number }[] = [];
  if (skyTex) textures.push({ tex: skyTex, speed: 1.05 * speedMult });
  if (softTex) textures.push({ tex: softTex, speed: 0.9 * speedMult });
  if (goldTex) textures.push({ tex: goldTex, speed: 1.32 * speedMult });
  return {
    group,
    textures,
  };
}

export function buildCar3D(config: Car3DConfig): Car3DHandle {
  const tiers = resolveCarTierConfig(config);
  const livery = sanitizeLivery(config.livery);
  const tuning = sanitizeTuning(config.tuning);
  const sponsorDecals = (config.sponsorDecals ?? []).slice(0, 2);
  const cfdHeatmap = Boolean(config.cfdHeatmap);

  const noseOffset = tuning.noseLength * 0.10;
  const wingPitch = tuning.wingAngle * 0.045;

  const group = new THREE.Group();
  group.name = 'stem_racing_car_v3d';

  const {
    bodyMat,
    sidepodMat,
    accentMat,
    stripeMat,
    darkTrimMat,
    carbonMat,
    brassMat,
  } = createBodyMaterials(tiers.coatingTier, livery, sponsorDecals, cfdHeatmap);

  const fuselage = buildFuselage(
    tiers.sidepodTier,
    bodyMat,
    stripeMat,
    accentMat,
    darkTrimMat,
    carbonMat,
    tiers.isWorldSpec,
    noseOffset,
  );
  group.add(fuselage);

  const co2 = buildCo2Cartridge(brassMat, tiers.coatingTier === 3 ? brassMat : bodyMat);
  group.add(co2);

  const frontWing = buildFrontWing(
    tiers.wingTier,
    bodyMat,
    accentMat,
    stripeMat,
    darkTrimMat,
    carbonMat,
    noseOffset,
    wingPitch,
  );
  group.add(frontWing);

  const sidepodsAndRear = buildSidepodsAndRearWing(
    tiers.sidepodTier,
    bodyMat,
    sidepodMat,
    accentMat,
    stripeMat,
    darkTrimMat,
    carbonMat,
    wingPitch,
  );
  group.add(sidepodsAndRear);

  const wheels = buildWheelsAndAxles(tiers.wheelsTier, brassMat);
  group.add(wheels);

  // Precision tungsten ballast block mounted on coating_t3 or positive ballastShift
  if (tiers.coatingTier === 3 || tuning.ballastShift > 0.05) {
    const ballast = buildTungstenBallastBlock(brassMat, tuning.ballastShift);
    group.add(ballast);
  }

  if (cfdHeatmap) {
    applyCfdHeatmap(group, config.aero, tiers);
  }

  // Animated wind-tunnel airflow streamlines (zero text labels inside tubes)
  const airflow = buildAirflowStreamlines(config.aero, tiers.wingTier, tiers.sidepodTier);
  group.add(airflow.group);

  return {
    group,
    airflowGroup: airflow.group,
    updateAirflow: (dt: number, elapsed: number, reducedMotion: boolean) => {
      if (!airflow.group.visible) return;
      if (reducedMotion) {
        for (let i = 0; i < airflow.textures.length; i++) {
          airflow.textures[i].tex.offset.x = (i * 0.25) % 1;
        }
        return;
      }
      for (let i = 0; i < airflow.textures.length; i++) {
        const entry = airflow.textures[i];
        entry.tex.offset.x = (entry.tex.offset.x - dt * entry.speed) % 1;
      }
      airflow.group.position.y = Math.sin(elapsed * 2.1) * 0.006;
    },
    setAirflowVisible: (visible: boolean) => {
      airflow.group.visible = visible;
    },
    dispose: () => disposeObject3D(group),
  };
}
