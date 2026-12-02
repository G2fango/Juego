import * as THREE from 'three';

export const WORLD_SCALE = 0.03;
export const GROUND_Y_2D = 390;

export function toWorldX(x2d: number): number {
  return x2d * WORLD_SCALE;
}

export function toWorldY(y2d: number): number {
  return (GROUND_Y_2D - y2d) * WORLD_SCALE;
}

export function toWorldSize(px: number): number {
  return px * WORLD_SCALE;
}

export interface SharedMaterialBundle {
  textures: THREE.Texture[];
  materials: THREE.Material[];
  contactShadowMat: THREE.MeshBasicMaterial;
  phoneScreenMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  steelMat: THREE.MeshStandardMaterial;
  darkArmorMat: THREE.MeshStandardMaterial;
  heroTunicMat: THREE.MeshStandardMaterial;
  heroSleevePatternMat: THREE.MeshPhysicalMaterial;
  heroCargoMat: THREE.MeshPhysicalMaterial;
  heroSilverMat: THREE.MeshPhysicalMaterial;
  heroSneakerUpperMat: THREE.MeshPhysicalMaterial;
  heroSneakerMidsoleMat: THREE.MeshStandardMaterial;
  heroSneakerOutsoleMat: THREE.MeshStandardMaterial;
  heroSneakerLimeMat: THREE.MeshStandardMaterial;
  heroArmorTrimMat: THREE.MeshStandardMaterial;
  heroSkinMat: THREE.MeshStandardMaterial;
  heroHairMat: THREE.MeshStandardMaterial;
  heroCapeMat: THREE.MeshStandardMaterial;
  heroRuneMat: THREE.MeshStandardMaterial;
  quiverMat: THREE.MeshStandardMaterial;
  swordGlowMat: THREE.MeshStandardMaterial;
  bowWoodMat: THREE.MeshStandardMaterial;
  bowGlowMat: THREE.MeshStandardMaterial;
  shieldMat: THREE.MeshStandardMaterial;
  heartMat: THREE.MeshStandardMaterial;
  beaconBeamMat: THREE.MeshBasicMaterial;
  allyCoreMat: THREE.MeshStandardMaterial;
  allyWingMat: THREE.MeshStandardMaterial;
  allySkinMat: THREE.MeshPhysicalMaterial;
  allyHairMat: THREE.MeshPhysicalMaterial;
  allyDressMat: THREE.MeshPhysicalMaterial;
  allyWingGossamerMat: THREE.MeshPhysicalMaterial;
  heroIrisNormalMat: THREE.MeshStandardMaterial;
  heroIrisPhase2Mat: THREE.MeshStandardMaterial;
  obsidianMat: THREE.MeshStandardMaterial;
  crystalMirrorMat: THREE.MeshPhysicalMaterial;
  magmaMat: THREE.MeshStandardMaterial;
  flameMat: THREE.MeshStandardMaterial;
  stormCloudMat: THREE.MeshStandardMaterial;
  electricMat: THREE.MeshStandardMaterial;
  voidCoreMat: THREE.MeshStandardMaterial;
  voidArmorMat: THREE.MeshStandardMaterial;
  copperMat: THREE.MeshPhysicalMaterial;
  iceCrystalMat: THREE.MeshPhysicalMaterial;
  emeraldGlowMat: THREE.MeshStandardMaterial;
  crimsonMat: THREE.MeshStandardMaterial;
  hitFlashMat: THREE.MeshBasicMaterial;
  stunStarMat: THREE.MeshStandardMaterial;
  solarGlowMat: THREE.MeshStandardMaterial;
  healGlowMat: THREE.MeshStandardMaterial;
  astralGoldMat: THREE.MeshStandardMaterial;
  astralBladeMat: THREE.MeshStandardMaterial;
  stoneBump: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
  metalBump: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralBumpTexture(
  kind: 'stone' | 'metal' | 'leather' | 'fabric'
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  if (kind === 'metal') {
    // Anisotropic brushed metal grain
    for (let y = 0; y < size; y++) {
      const v = 112 + ((y * 37) % 32);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1);
    }
    for (let i = 0; i < 160; i++) {
      const x = (i * 53) % size;
      const y = (i * 29) % size;
      const w = 14 + (i % 24);
      const v = i % 2 === 0 ? 156 : 96;
      ctx.fillStyle = `rgba(${v},${v},${v},0.28)`;
      ctx.fillRect(x, y, w, 1);
    }
  } else if (kind === 'fabric') {
    // Fine cross-hatch woven cloth texture
    for (let y = 0; y < size; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)';
      ctx.fillRect(0, y, size, 1);
    }
    for (let x = 0; x < size; x += 2) {
      ctx.fillStyle = x % 4 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(x, 0, 1, size);
    }
  } else if (kind === 'leather') {
    // Organic pebbled leather grain
    for (let i = 0; i < 420; i++) {
      const x = (i * 47 + (i % 7) * 11) % size;
      const y = (i * 71 + (i % 5) * 9) % size;
      const r = 1.5 + (i % 3) * 0.7;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Stone / rock micro-pitting & mineral strata
    for (let i = 0; i < 520; i++) {
      const x = (i * 59 + (i % 11) * 7) % size;
      const y = (i * 83 + (i % 13) * 5) % size;
      const rw = 2 + (i % 5);
      const rh = 1 + (i % 3);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.24)';
      ctx.fillRect(x, y, rw, rh);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPhoneScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  // Notification feed cards
  ctx.fillStyle = 'rgba(56, 225, 255, 0.22)';
  ctx.fillRect(14, 96, 100, 28);
  ctx.fillRect(14, 136, 100, 28);
  ctx.fillRect(14, 176, 100, 28);

  ctx.fillStyle = '#38e1ff';
  ctx.fillRect(22, 106, 62, 6);
  ctx.fillRect(22, 146, 74, 6);
  ctx.fillRect(22, 186, 52, 6);

  // Red 99+ alert badge
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(64, 52, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('99+', 64, 53);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPlatformSurfaceTexture(
  bodyHex: string,
  topHex: string,
  maxAnisotropy: number,
  isCrumble = false,
  biomeKind = 'home'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bodyHex;
  ctx.fillRect(0, 0, 256, 128);

  // Micro-mineral / surface grain speckles for tactile realism
  for (let i = 0; i < 240; i++) {
    const gx = (i * 53 + (i % 7) * 19) % 256;
    const gy = 18 + ((i * 37 + (i % 5) * 13) % 108);
    const gw = 2 + (i % 4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.14)';
    ctx.fillRect(gx, gy, gw, 2);
  }

  // Deep ambient-occlusion shadow directly beneath the top cap + bottom depth gradient
  const topAo = ctx.createLinearGradient(0, 16, 0, 32);
  topAo.addColorStop(0, 'rgba(0, 0, 0, 0.45)');
  topAo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topAo;
  ctx.fillRect(0, 16, 256, 16);

  const shade = ctx.createLinearGradient(0, 16, 0, 128);
  shade.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 16, 256, 112);

  if (
    biomeKind === 'city' ||
    biomeKind === 'storm' ||
    biomeKind === 'cyber_core' ||
    biomeKind === 'neon_subway' ||
    biomeKind === 'magnetic_spire'
  ) {
    // Metallic tech / industrial seam lines & glowing circuit nodes
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.lineWidth = 3;
    for (let x = 32; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 16);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
    ctx.strokeStyle =
      biomeKind === 'cyber_core'
        ? 'rgba(45, 212, 191, 0.38)'
        : biomeKind === 'city' || biomeKind === 'neon_subway'
          ? 'rgba(56, 225, 255, 0.32)'
          : 'rgba(250, 204, 21, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.lineTo(80, 56);
    ctx.lineTo(104, 80);
    ctx.lineTo(256, 80);
    ctx.stroke();
  } else if (biomeKind === 'aurora' || biomeKind === 'glacier_cavern' || biomeKind === 'coral_abyss') {
    // Frosted glacial facets / underwater bioluminescent reefs
    ctx.strokeStyle =
      biomeKind === 'coral_abyss' ? 'rgba(56, 225, 255, 0.38)' : 'rgba(165, 243, 252, 0.36)';
    ctx.lineWidth = 2;
    for (let x = 0; x < 256; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 16);
      ctx.lineTo(x + 24, 68);
      ctx.lineTo(x + 48, 28);
      ctx.stroke();
    }
  } else if (
    biomeKind === 'mirrors' ||
    biomeKind === 'void' ||
    biomeKind === 'shadow_web' ||
    biomeKind === 'obsidian' ||
    biomeKind === 'cathedral' ||
    biomeKind === 'crystal_palace'
  ) {
    // Faceted crystal / arcane geometric veining
    ctx.strokeStyle =
      biomeKind === 'mirrors' || biomeKind === 'crystal_palace'
        ? 'rgba(244, 114, 182, 0.34)'
        : biomeKind === 'obsidian' || biomeKind === 'cathedral'
          ? 'rgba(192, 132, 252, 0.34)'
          : 'rgba(168, 85, 247, 0.3)';
    ctx.lineWidth = 2;
    for (let x = 0; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 16);
      ctx.lineTo(x + 32, 72);
      ctx.lineTo(x + 64, 16);
      ctx.moveTo(x + 32, 72);
      ctx.lineTo(x + 32, 128);
      ctx.stroke();
    }
  } else if (biomeKind === 'lava' || biomeKind === 'magma_forge' || biomeKind === 'ash_canyon') {
    // Cracked basalt with glowing magma veins
    ctx.strokeStyle =
      biomeKind === 'ash_canyon' ? 'rgba(251, 113, 133, 0.45)' : 'rgba(255, 122, 31, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(16, 22);
    ctx.lineTo(52, 62);
    ctx.lineTo(38, 118);
    ctx.moveTo(128, 18);
    ctx.lineTo(164, 70);
    ctx.lineTo(212, 114);
    ctx.stroke();
  } else if (
    biomeKind === 'forest' ||
    biomeKind === 'ruins' ||
    biomeKind === 'bamboo' ||
    biomeKind === 'swamp' ||
    biomeKind === 'mushroom'
  ) {
    // Layered roots / mossy stone seams / fungal veins
    ctx.strokeStyle =
      biomeKind === 'ruins'
        ? 'rgba(74, 222, 128, 0.28)'
        : biomeKind === 'bamboo' || biomeKind === 'swamp'
          ? 'rgba(163, 230, 53, 0.28)'
          : biomeKind === 'mushroom'
            ? 'rgba(45, 212, 191, 0.36)'
            : 'rgba(0, 0, 0, 0.26)';
    ctx.lineWidth = 3;
    for (let y = 32; y < 128; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(64, y + 10, 128, y);
      ctx.quadraticCurveTo(192, y - 10, 256, y);
      ctx.stroke();
    }
  } else if (biomeKind === 'clockwork' || biomeKind === 'steam_foundry' || biomeKind === 'golden_library') {
    // Riveted brass plates & ornate filigree
    ctx.strokeStyle =
      biomeKind === 'steam_foundry' ? 'rgba(251, 146, 60, 0.32)' : 'rgba(251, 191, 36, 0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 22, 112, 92);
    ctx.strokeRect(136, 22, 112, 92);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
    for (const rx of [18, 110, 146, 238]) {
      ctx.fillRect(rx, 32, 5, 5);
      ctx.fillRect(rx, 100, 5, 5);
    }
  } else {
    // Classic architectural masonry seams (home / desert / sanctuary / sky_citadel)
    ctx.strokeStyle =
      biomeKind === 'sanctuary'
        ? 'rgba(253, 224, 71, 0.3)'
        : biomeKind === 'sky_citadel'
          ? 'rgba(125, 211, 252, 0.3)'
          : 'rgba(0, 0, 0, 0.26)';
    ctx.lineWidth = 3;
    for (let y = 28; y < 128; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = offset; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 32);
        ctx.stroke();
      }
    }
  }

  // Glowing accent trim along top edge + weathered beveled highlight rim
  ctx.fillStyle = topHex;
  ctx.fillRect(0, 0, 256, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.fillRect(0, 0, 256, 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.fillRect(0, 14, 256, 2);

  if (isCrumble) {
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(36, 16);
    ctx.lineTo(68, 64);
    ctx.lineTo(48, 112);
    ctx.moveTo(180, 22);
    ctx.lineTo(156, 70);
    ctx.lineTo(192, 118);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWhisperSignTexture(text: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e1033';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);

  ctx.fillStyle = '#f3e8ff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPopupTexture(
  text: string,
  color: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);

  ctx.font = '800 30px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(7, 8, 18, 0.92)';
  ctx.strokeText(text, 128, 33);
  ctx.fillStyle = color;
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHeroFabricTexture(
  variant: 'tunic' | 'cape',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'tunic') {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#2563eb');
    grad.addColorStop(0.55, '#1d4ed8');
    grad.addColorStop(1, '#172554');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Quilted royal gambeson diamond stitching
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.lineWidth = 2;
    for (let i = -size; i < size * 2; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + size, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.16)';
    ctx.lineWidth = 1;
    for (let i = -size; i < size * 2; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i + 1, 0);
      ctx.lineTo(i + size + 1, size);
      ctx.stroke();
    }
    // Fine woven gold hem embroidery
    ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.fillRect(0, size - 14, size, 5);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.fillRect(0, size - 20, size, 2);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#9f1239');
    grad.addColorStop(0.5, '#be123c');
    grad.addColorStop(1, '#4c0519');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle vertical fabric drapery folds
    for (let x = 0; x < size; x += 28) {
      const fGrad = ctx.createLinearGradient(x, 0, x + 28, 0);
      fGrad.addColorStop(0, 'rgba(0,0,0,0.22)');
      fGrad.addColorStop(0.5, 'rgba(255,255,255,0.08)');
      fGrad.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = fGrad;
      ctx.fillRect(x, 0, 28, size);
    }
    // Woven gold damask border
    ctx.fillStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.fillRect(0, size - 16, size, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHeroArmorTexture(
  baseHex: string,
  highlightHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle Damascus brushed grain
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, size, 1);
  }
  // Forged plate bevel seam & rivets
  ctx.strokeStyle = 'rgba(0,0,0,0.36)';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, size - 16, size - 16);
  ctx.strokeStyle = highlightHex;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 2;
  ctx.strokeRect(11, 11, size - 22, size - 22);
  ctx.globalAlpha = 1;

  for (const [rx, ry] of [
    [22, 22],
    [size - 22, 22],
    [22, size - 22],
    [size - 22, size - 22],
    [size / 2, 22],
    [size / 2, size - 22],
  ]) {
    ctx.fillStyle = highlightHex;
    ctx.beginPath();
    ctx.arc(rx, ry, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHeroLeatherTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#6b3416';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = (i * 37) % size;
    const y = (i * 59) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,180,0.08)' : 'rgba(20,8,2,0.16)';
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + (i % 3) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Saddle-stitched border
  ctx.strokeStyle = 'rgba(245, 198, 120, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.strokeRect(8, 8, size - 16, size - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHeroSkinTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm medium-tan olive complexion matching reference photo
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#d79b73');
  grad.addColorStop(0.5, '#c5865e');
  grad.addColorStop(1, '#ae6e49');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = (i * 43 + (i % 5) * 7) % size;
    const y = (i * 61 + (i % 7) * 9) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 228, 206, 0.07)' : 'rgba(138, 76, 46, 0.08)';
    ctx.fillRect(x, y, 2, 2);
  }
  const warmth = ctx.createRadialGradient(64, 70, 6, 64, 70, 48);
  warmth.addColorStop(0, 'rgba(210, 102, 74, 0.16)');
  warmth.addColorStop(1, 'rgba(210, 102, 74, 0)');
  ctx.fillStyle = warmth;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHeroHairTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich natural jet-black / deep espresso hair strands
  ctx.fillStyle = '#0e0f14';
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 2) {
    ctx.fillStyle =
      x % 8 === 0
        ? 'rgba(54, 46, 44, 0.28)'
        : x % 4 === 0
          ? 'rgba(32, 30, 36, 0.24)'
          : 'rgba(5, 6, 9, 0.45)';
    ctx.fillRect(x, 0, 1, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHeroTealShirtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#32a0b4');
  grad.addColorStop(0.55, '#26889b');
  grad.addColorStop(1, '#1b6b7d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Cotton jersey knit weave + soft natural fold shading
  for (let y = 0; y < size; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(8,40,48,0.09)';
    ctx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 18) {
    const fold = ctx.createLinearGradient(x, 0, x + 16, 0);
    fold.addColorStop(0, 'rgba(6, 36, 44, 0.14)');
    fold.addColorStop(0.5, 'rgba(153, 246, 228, 0.08)');
    fold.addColorStop(1, 'rgba(6, 36, 44, 0.14)');
    ctx.fillStyle = fold;
    ctx.fillRect(x, 0, 16, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHeroPatternSleeveTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2c93a7';
  ctx.fillRect(0, 0, size, size);

  // Subtle geometric lattice knit pattern matching right sleeve in reference photo
  ctx.fillStyle = 'rgba(165, 243, 252, 0.24)';
  for (let y = 4; y < size; y += 10) {
    for (let x = ((y / 10) % 2) * 5; x < size; x += 10) {
      ctx.fillRect(x, y, 4, 4);
    }
  }
  ctx.fillStyle = 'rgba(12, 74, 90, 0.18)';
  for (let y = 9; y < size; y += 10) {
    for (let x = 2; x < size; x += 10) {
      ctx.fillRect(x, y, 3, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHeroCargoTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#4f493d');
  grad.addColorStop(0.55, '#413c31');
  grad.addColorStop(1, '#312d24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Twill weave & subtle fabric crease lines
  for (let i = 0; i < size; i += 2) {
    ctx.fillStyle = i % 4 === 0 ? 'rgba(255,248,230,0.04)' : 'rgba(12,10,8,0.12)';
    ctx.fillRect(0, i, size, 1);
  }
  ctx.strokeStyle = 'rgba(180, 168, 142, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.strokeRect(8, 8, size - 16, size - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHeroSneakerUpperTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5a5f46';
  ctx.fillRect(0, 0, size, size);

  // Breathable mesh knit + darker charcoal trail overlays
  for (let y = 0; y < size; y += 6) {
    for (let x = (y % 12 === 0 ? 0 : 3); x < size; x += 6) {
      ctx.fillStyle = 'rgba(30, 34, 24, 0.35)';
      ctx.fillRect(x, y, 3, 3);
    }
  }
  ctx.fillStyle = 'rgba(190, 242, 100, 0.32)';
  ctx.fillRect(0, size - 18, size, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createAllySkinTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#fde5d2');
  grad.addColorStop(0.55, '#f8d2ba');
  grad.addColorStop(1, '#f0bc9e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const glow = ctx.createRadialGradient(64, 72, 6, 64, 72, 46);
  glow.addColorStop(0, 'rgba(244, 143, 177, 0.18)');
  glow.addColorStop(1, 'rgba(244, 143, 177, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createAllyHairTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#5eead4');
  grad.addColorStop(0.5, '#10b981');
  grad.addColorStop(1, '#047857');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 2) {
    ctx.fillStyle = x % 6 === 0 ? 'rgba(254, 249, 195, 0.28)' : 'rgba(6, 78, 59, 0.24)';
    ctx.fillRect(x, 0, 1, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createAllyDressTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#6ee7b7');
  grad.addColorStop(0.5, '#10b981');
  grad.addColorStop(1, '#065f46');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Shimmering vertical silk pleats
  for (let x = 0; x < size; x += 16) {
    const pGrad = ctx.createLinearGradient(x, 0, x + 16, 0);
    pGrad.addColorStop(0, 'rgba(4, 47, 46, 0.25)');
    pGrad.addColorStop(0.5, 'rgba(209, 250, 229, 0.24)');
    pGrad.addColorStop(1, 'rgba(4, 47, 46, 0.25)');
    ctx.fillStyle = pGrad;
    ctx.fillRect(x, 0, 16, size);
  }

  // Golden celestial filigree hem
  ctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
  ctx.fillRect(0, size - 10, size, 4);
  ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
  ctx.fillRect(0, size - 15, size, 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createMagmaCrustTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#240f0c';
  ctx.fillRect(0, 0, size, size);

  // Basalt crust grain
  for (let i = 0; i < 220; i++) {
    const x = (i * 41 + (i % 7) * 13) % size;
    const y = (i * 67 + (i % 5) * 9) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(120,53,15,0.28)' : 'rgba(10,4,2,0.45)';
    ctx.fillRect(x, y, 2 + (i % 4), 2 + (i % 3));
  }

  // Glowing molten magma veins
  ctx.strokeStyle = '#ff6b1a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(36, 42);
  ctx.lineTo(22, 88);
  ctx.lineTo(48, 128);
  ctx.moveTo(86, 0);
  ctx.lineTo(68, 54);
  ctx.lineTo(106, 94);
  ctx.lineTo(94, 128);
  ctx.stroke();

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.0;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSharedMaterials(maxAnisotropy: number): SharedMaterialBundle {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const regTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const shadowTex = regTex(createContactShadowTexture());
  const phoneTex = regTex(createPhoneScreenTexture(maxAnisotropy));
  const stoneBump = regTex(createProceduralBumpTexture('stone'));
  const fabricBump = regTex(createProceduralBumpTexture('fabric'));
  const leatherBump = regTex(createProceduralBumpTexture('leather'));
  const metalBump = regTex(createProceduralBumpTexture('metal'));
  const magmaCrustMap = regTex(createMagmaCrustTexture(maxAnisotropy));

  const heroTunicMap = regTex(createHeroTealShirtTexture(maxAnisotropy));
  const heroSleevePatternMap = regTex(createHeroPatternSleeveTexture(maxAnisotropy));
  const heroCargoMap = regTex(createHeroCargoTexture(maxAnisotropy));
  const heroSneakerUpperMap = regTex(createHeroSneakerUpperTexture(maxAnisotropy));
  const heroCapeMap = regTex(createHeroFabricTexture('cape', maxAnisotropy));
  const steelMap = regTex(createHeroArmorTexture('#a8b6c8', '#e2e8f0', maxAnisotropy));
  const darkArmorMap = regTex(createHeroArmorTexture('#1e293b', '#64748b', maxAnisotropy));
  const voidPlateMap = regTex(createHeroArmorTexture('#120b24', '#8b5cf6', maxAnisotropy));
  const leatherMap = regTex(createHeroLeatherTexture(maxAnisotropy));
  const skinMap = regTex(createHeroSkinTexture(maxAnisotropy));
  const hairMap = regTex(createHeroHairTexture(maxAnisotropy));
  const allySkinMap = regTex(createAllySkinTexture(maxAnisotropy));
  const allyHairMap = regTex(createAllyHairTexture(maxAnisotropy));
  const allyDressMap = regTex(createAllyDressTexture(maxAnisotropy));

  const contactShadowMat = regMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );

  const phoneScreenMat = regMat(
    new THREE.MeshStandardMaterial({
      map: phoneTex,
      emissiveMap: phoneTex,
      emissive: new THREE.Color(0x99d9ff),
      emissiveIntensity: 0.75,
      roughness: 0.16,
      metalness: 0.14,
    })
  );

  const goldMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      emissive: 0x451a03,
      emissiveIntensity: 0.18,
      roughness: 0.18,
      metalness: 0.94,
      bumpMap: metalBump,
      bumpScale: 0.012,
      anisotropy: 0.75,
      clearcoat: 0.4,
      clearcoatRoughness: 0.18,
    })
  );

  const steelMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: steelMap,
      roughness: 0.22,
      metalness: 0.9,
      bumpMap: metalBump,
      bumpScale: 0.018,
      anisotropy: 0.78,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
    })
  );

  const darkArmorMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: darkArmorMap,
      roughness: 0.36,
      metalness: 0.74,
      bumpMap: metalBump,
      bumpScale: 0.022,
      anisotropy: 0.5,
      clearcoat: 0.28,
      clearcoatRoughness: 0.32,
    })
  );

  const heroTunicMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: heroTunicMap,
      roughness: 0.78,
      metalness: 0.02,
      bumpMap: fabricBump,
      bumpScale: 0.024,
      sheen: 0.65,
      sheenRoughness: 0.56,
      sheenColor: new THREE.Color(0x67e8f9),
      side: THREE.DoubleSide,
    })
  );

  const heroSleevePatternMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: heroSleevePatternMap,
      roughness: 0.74,
      metalness: 0.03,
      bumpMap: fabricBump,
      bumpScale: 0.024,
      sheen: 0.68,
      sheenRoughness: 0.52,
      sheenColor: new THREE.Color(0xa5f3fc),
    })
  );

  const heroCargoMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: heroCargoMap,
      roughness: 0.84,
      metalness: 0.02,
      bumpMap: fabricBump,
      bumpScale: 0.03,
      sheen: 0.35,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(0x9c927d),
    })
  );

  const heroSilverMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe5e7eb,
      roughness: 0.14,
      metalness: 0.96,
      clearcoat: 0.5,
      clearcoatRoughness: 0.12,
    })
  );

  const heroSneakerUpperMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: heroSneakerUpperMap,
      roughness: 0.76,
      metalness: 0.04,
      bumpMap: fabricBump,
      bumpScale: 0.022,
    })
  );

  const heroSneakerMidsoleMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xe64545,
      roughness: 0.42,
      metalness: 0.04,
    })
  );

  const heroSneakerOutsoleMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d211b,
      roughness: 0.86,
      metalness: 0.04,
    })
  );

  const heroSneakerLimeMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbe83a,
      emissive: 0x4d6b0e,
      emissiveIntensity: 0.25,
      roughness: 0.36,
      metalness: 0.08,
    })
  );

  const heroArmorTrimMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.18,
      roughness: 0.16,
      metalness: 0.94,
      bumpMap: metalBump,
      bumpScale: 0.014,
      anisotropy: 0.75,
      clearcoat: 0.45,
      clearcoatRoughness: 0.16,
    })
  );

  const heroSkinMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: skinMap,
      roughness: 0.58,
      metalness: 0.0,
      sheen: 0.42,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color(0xe69f78),
      clearcoat: 0.08,
      clearcoatRoughness: 0.68,
    })
  );

  const heroHairMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: hairMap,
      roughness: 0.4,
      metalness: 0.06,
      bumpMap: metalBump,
      bumpScale: 0.014,
      anisotropy: 0.6,
      clearcoat: 0.28,
      clearcoatRoughness: 0.45,
    })
  );

  const heroCapeMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: heroCapeMap,
      emissive: 0x0e7490,
      emissiveIntensity: 0.32,
      roughness: 0.56,
      metalness: 0.08,
      bumpMap: fabricBump,
      bumpScale: 0.024,
      sheen: 0.92,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(0xfef08a),
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    })
  );

  const heroRuneMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xa5f3fc,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.7,
      roughness: 0.12,
      metalness: 0.35,
    })
  );

  const quiverMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: leatherMap,
      roughness: 0.56,
      metalness: 0.08,
      bumpMap: leatherBump,
      bumpScale: 0.028,
      clearcoat: 0.2,
      clearcoatRoughness: 0.52,
    })
  );

  const swordGlowMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.45,
      roughness: 0.15,
      metalness: 0.4,
    })
  );

  const bowWoodMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.65,
    })
  );

  const bowGlowMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.6,
      roughness: 0.15,
      metalness: 0.2,
    })
  );

  const shieldMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x38e1ff,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.14,
      metalness: 0.25,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const heartMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xe11d48,
      emissiveIntensity: 1.35,
      roughness: 0.16,
      metalness: 0.35,
    })
  );

  const beaconBeamMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const allyCoreMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x34d399,
      emissiveIntensity: 1.55,
      roughness: 0.16,
      metalness: 0.18,
    })
  );

  const allyWingMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xa7f3d0,
      emissive: 0x34d399,
      emissiveIntensity: 0.6,
      roughness: 0.25,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
    })
  );

  const allySkinMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: allySkinMap,
      roughness: 0.56,
      metalness: 0.0,
      sheen: 0.55,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0xfbcfe8),
      clearcoat: 0.12,
      clearcoatRoughness: 0.6,
    })
  );

  const allyHairMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: allyHairMap,
      emissive: 0x064e3b,
      emissiveIntensity: 0.24,
      roughness: 0.32,
      metalness: 0.14,
      bumpMap: metalBump,
      bumpScale: 0.015,
      anisotropy: 0.72,
      clearcoat: 0.44,
      clearcoatRoughness: 0.35,
    })
  );

  const allyDressMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: allyDressMap,
      emissive: 0x059669,
      emissiveIntensity: 0.28,
      roughness: 0.46,
      metalness: 0.12,
      bumpMap: fabricBump,
      bumpScale: 0.02,
      sheen: 1.0,
      sheenRoughness: 0.36,
      sheenColor: new THREE.Color(0xa7f3d0),
      iridescence: 0.68,
      iridescenceIOR: 1.38,
      side: THREE.DoubleSide,
    })
  );

  const allyWingGossamerMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd1fae5,
      emissive: 0x34d399,
      emissiveIntensity: 0.72,
      roughness: 0.1,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 1.0,
      iridescenceIOR: 1.44,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const heroIrisNormalMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2316,
      emissive: 0x1c0f08,
      emissiveIntensity: 0.25,
      roughness: 0.18,
    })
  );

  const heroIrisPhase2Mat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.9,
      roughness: 0.14,
    })
  );

  const obsidianMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1b1429,
      roughness: 0.28,
      metalness: 0.52,
      bumpMap: stoneBump,
      bumpScale: 0.036,
      clearcoat: 0.52,
      clearcoatRoughness: 0.24,
    })
  );

  const crystalMirrorMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe879f9,
      emissive: 0x86198f,
      emissiveIntensity: 0.46,
      roughness: 0.08,
      metalness: 0.55,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      ior: 1.65,
    })
  );

  const magmaMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: magmaCrustMap,
      emissiveMap: magmaCrustMap,
      emissive: 0xf97316,
      emissiveIntensity: 0.58,
      roughness: 0.78,
      metalness: 0.15,
      bumpMap: stoneBump,
      bumpScale: 0.048,
    })
  );

  const flameMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xf97316,
      emissiveIntensity: 1.45,
      roughness: 0.26,
      metalness: 0.08,
    })
  );

  const stormCloudMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x334155,
      emissive: 0x0f172a,
      emissiveIntensity: 0.25,
      roughness: 0.92,
      metalness: 0.02,
      bumpMap: fabricBump,
      bumpScale: 0.03,
      sheen: 0.65,
      sheenRoughness: 0.7,
      sheenColor: new THREE.Color(0x94a3b8),
    })
  );

  const electricMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.65,
      roughness: 0.2,
      metalness: 0.2,
    })
  );

  const voidCoreMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x7e22ce,
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.4,
    })
  );

  const voidArmorMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: voidPlateMap,
      emissive: 0x2e1065,
      emissiveIntensity: 0.32,
      roughness: 0.26,
      metalness: 0.78,
      bumpMap: metalBump,
      bumpScale: 0.026,
      anisotropy: 0.55,
      clearcoat: 0.42,
      clearcoatRoughness: 0.22,
    })
  );

  const copperMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      emissive: 0x451a03,
      emissiveIntensity: 0.2,
      roughness: 0.24,
      metalness: 0.88,
      bumpMap: metalBump,
      bumpScale: 0.015,
      anisotropy: 0.65,
      clearcoat: 0.35,
    })
  );

  const iceCrystalMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.55,
      roughness: 0.1,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      ior: 1.55,
    })
  );

  const emeraldGlowMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.35,
    })
  );

  const crimsonMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0x9f1239,
      emissiveIntensity: 0.85,
      roughness: 0.28,
      metalness: 0.3,
    })
  );

  const hitFlashMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
    })
  );

  const stunStarMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xfacc15,
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.4,
    })
  );

  const solarGlowMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 1.75,
      roughness: 0.14,
      metalness: 0.35,
    })
  );

  const healGlowMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xa7f3d0,
      emissive: 0x10b981,
      emissiveIntensity: 1.5,
      roughness: 0.18,
      metalness: 0.2,
    })
  );

  const astralGoldMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.85,
      roughness: 0.14,
      metalness: 0.65,
      side: THREE.DoubleSide,
    })
  );

  const astralBladeMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfbbf24,
      emissiveIntensity: 2.1,
      roughness: 0.1,
      metalness: 0.5,
    })
  );

  return {
    textures,
    materials,
    contactShadowMat,
    phoneScreenMat,
    goldMat,
    steelMat,
    darkArmorMat,
    heroTunicMat,
    heroSleevePatternMat,
    heroCargoMat,
    heroSilverMat,
    heroSneakerUpperMat,
    heroSneakerMidsoleMat,
    heroSneakerOutsoleMat,
    heroSneakerLimeMat,
    heroArmorTrimMat,
    heroSkinMat,
    heroHairMat,
    heroCapeMat,
    heroRuneMat,
    quiverMat,
    swordGlowMat,
    bowWoodMat,
    bowGlowMat,
    shieldMat,
    heartMat,
    beaconBeamMat,
    allyCoreMat,
    allyWingMat,
    allySkinMat,
    allyHairMat,
    allyDressMat,
    allyWingGossamerMat,
    heroIrisNormalMat,
    heroIrisPhase2Mat,
    obsidianMat,
    crystalMirrorMat,
    magmaMat,
    flameMat,
    stormCloudMat,
    electricMat,
    voidCoreMat,
    voidArmorMat,
    copperMat,
    iceCrystalMat,
    emeraldGlowMat,
    crimsonMat,
    hitFlashMat,
    stunStarMat,
    solarGlowMat,
    healGlowMat,
    astralGoldMat,
    astralBladeMat,
    stoneBump,
    fabricBump,
    leatherBump,
    metalBump,
    dispose: () => {
      for (const t of textures) t.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
