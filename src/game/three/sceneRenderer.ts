import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GAME_WIDTH, getBiomeAt } from '../levels';
import {
  Ally,
  Boss,
  Checkpoint,
  Collectible,
  Enemy,
  Hazard,
  LevelConfig,
  MiniBoss,
  MiniBossKind,
  Particle,
  Platform,
  Player,
  PopupText,
  Projectile,
  StoryCameraTarget,
  StoryHeroPose,
  StorySpeaker,
} from '../types';
import {
  SharedMaterialBundle,
  WORLD_SCALE,
  createPlatformSurfaceTexture,
  createPopupTexture,
  createSharedMaterials,
  createWhisperSignTexture,
  toWorldSize,
  toWorldX,
  toWorldY,
} from './materials';
import {
  AllyRig,
  BossRig,
  EnemyRig,
  GeometryTracker,
  HeroRig,
  MiniBossRig,
  createAllyRig,
  createBossRig,
  createEnemyRig,
  createHeartGeometry,
  createHeroRig,
  createMiniBossRig,
} from './models';

export interface SceneRenderFrameInput {
  level: LevelConfig;
  actualLength: number;
  cam: number;
  frame: number;
  shake: number;
  platforms: Platform[];
  hazards: Hazard[];
  enemies: Enemy[];
  miniBoss?: MiniBoss | null;
  collectibles: Collectible[];
  checkpoint: Checkpoint | null;
  flagX: number;
  player: Player;
  ally: Ally;
  boss: Boss | null;
  projectiles: Projectile[];
  particles: Particle[];
  popups: PopupText[];
  solarBladeLv?: number;
  storyActive?: boolean;
  storyCameraTarget?: StoryCameraTarget;
  storyHeroPose?: StoryHeroPose;
  storySpeaker?: StorySpeaker;
  storyBossReveal?: boolean;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    lose?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

const MAX_PARTICLES = 90;
const MAX_POPUPS = 14;

function createMistTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grad.addColorStop(0.62, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ThreeSceneRenderer {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;

  private sharedMats: SharedMaterialBundle;
  private persistentTracker = new GeometryTracker();
  private levelTracker = new GeometryTracker();

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;

  private levelRoot = new THREE.Group();
  private dynamicRoot = new THREE.Group();

  private heroRig: HeroRig;
  private allyRig: AllyRig;
  private bossRig: BossRig | null = null;
  private miniBossRig: MiniBossRig | null = null;

  private platformMeshes = new Map<Platform, THREE.Group>();
  private enemyRigs = new Map<Enemy, EnemyRig>();
  private collectibleMeshes = new Map<Collectible, THREE.Group>();
  private checkpointLightMesh: THREE.Mesh | null = null;
  private checkpointBeamMesh: THREE.Mesh | null = null;
  private goalRingMesh: THREE.Mesh | null = null;
  private goalDiscMesh: THREE.Mesh | null = null;
  private celestialOrb: THREE.Mesh | null = null;
  private celestialOrbMat: THREE.MeshBasicMaterial | null = null;
  private celestialHalo: THREE.Mesh | null = null;
  private skyCloudGroup: THREE.Group | null = null;
  private horizonMistMesh: THREE.Mesh | null = null;
  private horizonMistMat: THREE.MeshBasicMaterial | null = null;
  private godRaysGroup: THREE.Group | null = null;
  private godRayMat: THREE.MeshBasicMaterial | null = null;
  private ambientMotesInst: THREE.InstancedMesh | null = null;
  private ambientMotesMat: THREE.MeshBasicMaterial | null = null;
  private weatherInst: THREE.InstancedMesh | null = null;
  private weatherMat: THREE.MeshBasicMaterial | null = null;
  private lightningFlash = 0;
  private mistTex: THREE.CanvasTexture;
  private voidBgRings: THREE.Mesh[] = [];
  private keyLightTargetColor = new THREE.Color(0xfff1dc);

  private particleInstanced: THREE.InstancedMesh;
  private projGroup = new THREE.Group();
  private projectileMeshPool = new Map<Projectile, { key: string; obj: THREE.Object3D }>();
  private projIdlePool = new Map<string, THREE.Object3D[]>();
  private dashGhostPool: THREE.Group[] = [];
  private popupSprites: THREE.Sprite[] = [];
  private popupTexCache = new Map<string, THREE.CanvasTexture>();

  private resizeObserver: ResizeObserver;
  private contextLost = false;
  private destroyed = false;
  private pendingRafId: number | null = null;
  private slowFrameCount = 0;
  private downgradedQuality = false;

  // Scratch objects (zero GC per frame)
  private camTargetX = 6;
  private camTargetY = 3.2;
  private currentFov = 42;
  private scratchColorA = new THREE.Color();
  private scratchColorB = new THREE.Color();
  private scratchColorC = new THREE.Color();
  private scratchVecA = new THREE.Vector3();
  private scratchVecB = new THREE.Vector3();
  private scratchVecC = new THREE.Vector3();
  private scratchDummy = new THREE.Object3D();
  private activeEnemySet = new Set<Enemy>();
  private activeProjSet = new Set<Projectile>();
  private particleColorCache = new Map<string, THREE.Color>();

  // Shared geometries & collectible assets
  private unitBoxGeo: THREE.BoxGeometry;
  private heartGeo: THREE.ExtrudeGeometry;
  private calmGeo: THREE.OctahedronGeometry;
  private calmMat: THREE.MeshStandardMaterial;
  private shieldBoostMat: THREE.MeshStandardMaterial;
  private collectibleRingGeo: THREE.TorusGeometry;
  private swordBeamGeo: THREE.TorusGeometry;
  private arrowShaftGeo: THREE.CylinderGeometry;
  private arrowTipGeo: THREE.ConeGeometry;
  private sphereProjGeo: THREE.OctahedronGeometry;
  private boltProjGeo: THREE.ConeGeometry;
  private shockwaveGeo: THREE.BoxGeometry;
  private iceShardGeo: THREE.ConeGeometry;
  private gearGeo: THREE.TorusGeometry;
  private whisperPlaneGeo: THREE.PlaneGeometry;
  private whisperTexCache = new Map<string, THREE.CanvasTexture>();
  private whisperMatCache = new Map<string, THREE.MeshBasicMaterial>();

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
        stencil: false,
      });
    } catch {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'default',
        alpha: false,
        stencil: false,
      });
    }
    this.renderer = renderer;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.25)
    );
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.maxAnisotropy = this.isSoftwareGl
      ? 1
      : Math.min(4, this.renderer.capabilities.getMaxAnisotropy() || 1);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x15101f);
    this.scene.fog = new THREE.FogExp2(0x15101f, 0.019);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      this.envRT = pmrem.fromScene(roomEnv, 0.04);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.88;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      this.envRT = null;
    }

    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.25, 140);
    this.camera.position.set(6, 3.8, 12.6);

    // 4 Global Lights (zero per-object PointLights for fast fragment shading)
    this.hemiLight = new THREE.HemisphereLight(
      0xa5d8ff,
      0x1b1642,
      this.isSoftwareGl ? 1.3 : 0.96
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff3e0, this.isSoftwareGl ? 2.4 : 2.3);
    this.keyLight.position.set(12, 18, 14);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(
      this.isSoftwareGl ? 512 : 1024,
      this.isSoftwareGl ? 512 : 1024
    );
    this.keyLight.shadow.radius = 2.5;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 48;
    this.keyLight.shadow.camera.left = -16;
    this.keyLight.shadow.camera.right = 16;
    this.keyLight.shadow.camera.top = 12;
    this.keyLight.shadow.camera.bottom = -10;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 1.05);
    this.rimLight.position.set(-10, 9, -12);
    this.scene.add(this.rimLight);

    this.fillLight = new THREE.DirectionalLight(0xfde68a, 0.42);
    this.fillLight.position.set(-8, -4, 10);
    this.scene.add(this.fillLight);

    this.mistTex = createMistTexture();
    this.sharedMats = createSharedMaterials(this.maxAnisotropy);

    this.scene.add(this.levelRoot);
    this.scene.add(this.dynamicRoot);
    this.dynamicRoot.add(this.projGroup);

    // Shared Collectible Assets (supports dynamic mid-battle heart spawns)
    this.unitBoxGeo = this.persistentTracker.geo(new THREE.BoxGeometry(1, 1, 1));
    this.heartGeo = createHeartGeometry(this.persistentTracker);
    this.calmGeo = this.persistentTracker.geo(new THREE.OctahedronGeometry(0.24, 0));
    this.calmMat = this.sharedMats.heartMat;
    this.shieldBoostMat = this.persistentTracker.mat(
      new THREE.MeshStandardMaterial({
        color: 0x38e1ff,
        emissive: 0x0284c7,
        emissiveIntensity: 1.25,
        roughness: 0.15,
        metalness: 0.35,
      })
    );
    this.collectibleRingGeo = this.persistentTracker.geo(
      new THREE.TorusGeometry(0.36, 0.03, 6, 18)
    );

    // Persistent Hero & Ally Rigs
    this.heroRig = createHeroRig(this.sharedMats, this.persistentTracker);
    this.dynamicRoot.add(this.heroRig.root);

    this.allyRig = createAllyRig(this.sharedMats, this.persistentTracker);
    this.dynamicRoot.add(
      this.allyRig.root,
      this.allyRig.beamMesh,
      this.allyRig.chainBeamMesh,
      this.allyRig.novaRingMesh,
      this.allyRig.healRingMesh
    );

    // Sculpted Dash Ghost Silhouette Pool (5 ghost clones matching armored hero, V-crest & sword trail)
    const ghostMat = this.persistentTracker.mat(
      new THREE.MeshBasicMaterial({
        color: 0x38e1ff,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    const ghostBodyGeo = this.persistentTracker.geo(new THREE.CapsuleGeometry(0.18, 0.46, 6, 10));
    const ghostHeadGeo = this.persistentTracker.geo(new THREE.SphereGeometry(0.165, 12, 10));
    const ghostShoulderGeo = this.persistentTracker.geo(new THREE.SphereGeometry(0.11, 8, 6));
    const ghostCrestGeo = this.persistentTracker.geo(new THREE.ConeGeometry(0.032, 0.16, 4));
    const ghostSwordGeo = this.persistentTracker.geo(new THREE.BoxGeometry(0.74, 0.055, 0.03));
    const ghostCapeGeo = this.persistentTracker.geo(
      new THREE.CylinderGeometry(0.2, 0.32, 0.68, 10, 1, true, -Math.PI * 0.38, Math.PI * 0.76)
    );
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      const matClone = this.persistentTracker.mat(ghostMat.clone());
      const bodyMesh = new THREE.Mesh(ghostBodyGeo, matClone);
      bodyMesh.position.y = 0.72;
      const headMesh = new THREE.Mesh(ghostHeadGeo, matClone);
      headMesh.position.y = 1.24;
      const pauldronL = new THREE.Mesh(ghostShoulderGeo, matClone);
      pauldronL.position.set(0.02, 0.94, 0.24);
      const pauldronR = new THREE.Mesh(ghostShoulderGeo, matClone);
      pauldronR.position.set(0.02, 0.94, -0.24);
      const crestL = new THREE.Mesh(ghostCrestGeo, matClone);
      crestL.position.set(0.14, 1.4, 0.06);
      crestL.rotation.set(-0.45, 0, -0.28);
      const crestR = new THREE.Mesh(ghostCrestGeo, matClone);
      crestR.position.set(0.14, 1.4, -0.06);
      crestR.rotation.set(0.45, 0, -0.28);
      const swordMesh = new THREE.Mesh(ghostSwordGeo, matClone);
      swordMesh.position.set(0.32, 0.78, 0.24);
      swordMesh.rotation.z = -0.22;
      const capeMesh = new THREE.Mesh(ghostCapeGeo, matClone);
      capeMesh.position.set(-0.24, 0.74, 0);
      capeMesh.rotation.y = -Math.PI * 0.5;
      capeMesh.rotation.z = -0.52;
      g.add(bodyMesh, headMesh, pauldronL, pauldronR, crestL, crestR, swordMesh, capeMesh);
      g.visible = false;
      this.dynamicRoot.add(g);
      this.dashGhostPool.push(g);
    }

    // Pooled 3D Floating Combat / Reward Popups
    for (let i = 0; i < MAX_POPUPS; i++) {
      const spriteMat = this.persistentTracker.mat(
        new THREE.SpriteMaterial({
          transparent: true,
          opacity: 1,
          depthTest: false,
        })
      );
      const sprite = new THREE.Sprite(spriteMat);
      sprite.visible = false;
      sprite.renderOrder = 20;
      this.dynamicRoot.add(sprite);
      this.popupSprites.push(sprite);
    }

    // Zero-GC Particle InstancedMesh
    const partGeo = this.persistentTracker.geo(new THREE.OctahedronGeometry(0.08, 0));
    const partMat = this.persistentTracker.mat(
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    this.particleInstanced = new THREE.InstancedMesh(partGeo, partMat, MAX_PARTICLES);
    this.particleInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleInstanced.count = 0;
    this.particleInstanced.frustumCulled = false;
    this.dynamicRoot.add(this.particleInstanced);

    // Cached Projectile Geometries
    this.swordBeamGeo = this.persistentTracker.geo(
      new THREE.TorusGeometry(0.42, 0.08, 6, 14, Math.PI * 0.92)
    );
    this.arrowShaftGeo = this.persistentTracker.geo(
      new THREE.CylinderGeometry(0.028, 0.028, 0.68, 6)
    );
    this.arrowTipGeo = this.persistentTracker.geo(new THREE.ConeGeometry(0.08, 0.2, 6));
    this.sphereProjGeo = this.persistentTracker.geo(new THREE.OctahedronGeometry(0.22, 0));
    this.boltProjGeo = this.persistentTracker.geo(new THREE.ConeGeometry(0.16, 0.85, 5));
    this.shockwaveGeo = this.persistentTracker.geo(new THREE.BoxGeometry(0.65, 0.42, 1.4));
    this.iceShardGeo = this.persistentTracker.geo(new THREE.ConeGeometry(0.14, 0.62, 5));
    this.gearGeo = this.persistentTracker.geo(new THREE.TorusGeometry(0.24, 0.065, 6, 8));
    this.whisperPlaneGeo = this.persistentTracker.geo(new THREE.PlaneGeometry(2.4, 0.6));

    // WebGL Context Loss Recovery
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    this.handleResize();
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };

  private onContextRestored = (): void => {
    this.contextLost = false;
  };

  private handleResize(): void {
    if (this.destroyed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (!this.contextLost && this.levelRoot.children.length > 0) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public scheduleNextFrame(callback: (time: number) => void): number {
    if (!this.isSoftwareGl) {
      this.pendingRafId = window.requestAnimationFrame(callback);
      return this.pendingRafId;
    }

    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        if (sync) {
          let polls = 0;
          const poll = (now: number) => {
            if (this.destroyed) {
              gl.deleteSync(sync);
              return;
            }
            polls++;
            const status = gl.clientWaitSync(sync, 0, 0);
            if (status === gl.TIMEOUT_EXPIRED && polls < 5) {
              this.pendingRafId = window.requestAnimationFrame(poll);
            } else {
              gl.deleteSync(sync);
              callback(now);
            }
          };
          this.pendingRafId = window.requestAnimationFrame(poll);
          return this.pendingRafId;
        }
      }
    } catch {
      // Fallback cleanly
    }

    this.pendingRafId = window.requestAnimationFrame(callback);
    return this.pendingRafId;
  }

  public cancelScheduledFrame(): void {
    if (this.pendingRafId !== null) {
      window.cancelAnimationFrame(this.pendingRafId);
      this.pendingRafId = null;
    }
  }

  public addCollectible(col: Collectible): void {
    if (this.collectibleMeshes.has(col)) return;
    const g = new THREE.Group();
    if (col.kind === 'calm') {
      const heart = new THREE.Mesh(this.heartGeo, this.calmMat);
      heart.scale.setScalar(1.05);
      const halo = new THREE.Mesh(this.collectibleRingGeo, this.sharedMats.goldMat);
      g.add(heart, halo);
    } else if (col.kind === 'essence') {
      const gem = new THREE.Mesh(this.calmGeo, this.sharedMats.goldMat);
      gem.scale.set(0.88, 1.25, 0.88);
      const halo = new THREE.Mesh(this.collectibleRingGeo, this.sharedMats.heroRuneMat);
      halo.scale.setScalar(0.82);
      g.add(gem, halo);
    } else {
      const crystal = new THREE.Mesh(this.calmGeo, this.shieldBoostMat);
      crystal.scale.set(1, 1.32, 0.8);
      const halo1 = new THREE.Mesh(this.collectibleRingGeo, this.sharedMats.goldMat);
      const halo2 = new THREE.Mesh(this.collectibleRingGeo, this.sharedMats.swordGlowMat);
      halo2.rotation.x = Math.PI / 2;
      g.add(crystal, halo1, halo2);
    }
    g.position.set(toWorldX(col.x + 9), toWorldY(col.y + 9), 0);
    this.levelRoot.add(g);
    this.collectibleMeshes.set(col, g);
  }

  public rebuildLevel(
    level: LevelConfig,
    actualLength: number,
    platforms: Platform[],
    hazards: Hazard[],
    enemies: Enemy[],
    collectibles: Collectible[],
    checkpoint: Checkpoint | null,
    flagX: number,
    hasBoss: boolean,
    miniBossKind: MiniBossKind | null = null
  ): void {
    this.levelRoot.clear();
    for (const rig of this.enemyRigs.values()) {
      this.dynamicRoot.remove(rig.root);
    }
    this.enemyRigs.clear();

    if (this.miniBossRig) {
      this.dynamicRoot.remove(this.miniBossRig.root);
      this.miniBossRig = null;
    }

    if (this.bossRig) {
      this.dynamicRoot.remove(this.bossRig.root);
      this.dynamicRoot.remove(
        this.bossRig.voidWallGroup,
        this.bossRig.tendrilWarn1,
        this.bossRig.tendrilWarn2,
        this.bossRig.tendrilWarn3,
        this.bossRig.tendrilSpike1,
        this.bossRig.tendrilSpike2,
        this.bossRig.tendrilSpike3,
        this.bossRig.voidBeamWarn,
        this.bossRig.voidBeamLaser,
        this.bossRig.voidBeamWarn2,
        this.bossRig.voidBeamLaser2,
        this.bossRig.voidBeamWarn3,
        this.bossRig.voidBeamLaser3
      );
      this.bossRig = null;
    }

    for (const entry of this.projectileMeshPool.values()) {
      entry.obj.visible = false;
      this.projGroup.remove(entry.obj);
    }
    this.projectileMeshPool.clear();
    this.projIdlePool.clear();

    this.platformMeshes.clear();
    this.collectibleMeshes.clear();
    this.checkpointLightMesh = null;
    this.checkpointBeamMesh = null;
    this.goalRingMesh = null;
    this.goalDiscMesh = null;
    this.celestialOrb = null;
    this.celestialOrbMat = null;
    this.celestialHalo = null;
    this.skyCloudGroup = null;
    this.horizonMistMesh = null;
    this.horizonMistMat = null;
    this.godRaysGroup = null;
    this.godRayMat = null;
    this.ambientMotesInst = null;
    this.ambientMotesMat = null;
    this.weatherInst = null;
    this.weatherMat = null;
    this.lightningFlash = 0;
    this.voidBgRings = [];

    this.levelTracker.dispose();

    // Cache platform materials per biome & crumble type (~2-4 materials total instead of 90!)
    const platMatCache = new Map<
      string,
      {
        bodyMat: THREE.MeshStandardMaterial;
        trimMat: THREE.MeshStandardMaterial;
        subMat: THREE.MeshStandardMaterial;
      }
    >();

    for (const plat of platforms) {
      const w3 = toWorldSize(plat.w);
      const h3 = toWorldSize(plat.h);
      const isGround = plat.h >= 40;
      const depth3 = isGround ? 2.8 : 1.7;

      const biome = getBiomeAt(level, plat.x + plat.w * 0.5, actualLength);
      const matKey = `${biome.kind}:${plat.crumble ? 'c' : 's'}`;
      let matSet = platMatCache.get(matKey);

      if (!matSet) {
        const tex = createPlatformSurfaceTexture(
          biome.ground,
          plat.crumble ? '#fb923c' : biome.top,
          this.maxAnisotropy,
          Boolean(plat.crumble),
          biome.kind
        );
        tex.repeat.set(2, 1);
        const bodyMat = this.levelTracker.mat(
          new THREE.MeshStandardMaterial({
            map: tex,
            bumpMap: this.sharedMats.stoneBump,
            bumpScale: 0.048,
            roughness: 0.84,
            metalness: 0.14,
          })
        );
        const origDispose = bodyMat.dispose.bind(bodyMat);
        bodyMat.dispose = () => {
          tex.dispose();
          origDispose();
        };

        const trimMat = this.levelTracker.mat(
          new THREE.MeshStandardMaterial({
            color: plat.crumble ? '#fb923c' : biome.top,
            emissive: plat.crumble ? '#9a3412' : biome.top,
            emissiveIntensity: 0.36,
            bumpMap: this.sharedMats.metalBump,
            bumpScale: 0.015,
            roughness: 0.3,
            metalness: 0.5,
          })
        );

        const subMat = this.levelTracker.mat(
          new THREE.MeshStandardMaterial({
            color: biome.ground,
            bumpMap: this.sharedMats.stoneBump,
            bumpScale: 0.045,
            roughness: 0.9,
            metalness: 0.08,
          })
        );

        matSet = { bodyMat, trimMat, subMat };
        platMatCache.set(matKey, matSet);
      }

      const group = new THREE.Group();
      const box = new THREE.Mesh(this.unitBoxGeo, matSet.bodyMat);
      box.scale.set(w3, h3, depth3);
      box.castShadow = !isGround;
      box.receiveShadow = true;
      group.add(box);

      const trim = new THREE.Mesh(this.unitBoxGeo, matSet.trimMat);
      trim.scale.set(w3 + 0.04, 0.09, depth3 + 0.06);
      trim.position.y = h3 * 0.5 - 0.03;
      trim.receiveShadow = true;
      group.add(trim);

      if (isGround) {
        const subBlock = new THREE.Mesh(this.unitBoxGeo, matSet.subMat);
        subBlock.scale.set(w3 * 0.92, 6, depth3 * 0.78);
        subBlock.position.y = -h3 * 0.5 - 3;
        group.add(subBlock);
      } else {
        const corbel = new THREE.Mesh(this.unitBoxGeo, matSet.subMat);
        corbel.scale.set(w3 * 0.86, 0.22, depth3 * 0.78);
        corbel.position.y = -h3 * 0.5 - 0.1;
        corbel.receiveShadow = true;
        group.add(corbel);
      }

      const centerX = toWorldX(plat.x + plat.w * 0.5);
      const centerY = toWorldY(plat.y + plat.h * 0.5);
      group.position.set(centerX, centerY, 0);
      this.levelRoot.add(group);
      this.platformMeshes.set(plat, group);
    }

    // Instanced Natural Ground-Edge Pebbles, Grass Tufts, Frost Shards & Moss Rocks (1 draw call!)
    const groundDetailMat = this.levelTracker.mat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        bumpMap: this.sharedMats.stoneBump,
        bumpScale: 0.04,
        roughness: 0.78,
        metalness: 0.16,
      })
    );
    const groundDetailGeo = this.levelTracker.geo(new THREE.OctahedronGeometry(0.18, 0));
    const maxDetails = Math.min(280, platforms.length * 8);
    const groundDetailInst = new THREE.InstancedMesh(groundDetailGeo, groundDetailMat, maxDetails);
    let gdIdx = 0;
    for (let pi = 0; pi < platforms.length && gdIdx < maxDetails - 2; pi++) {
      const plat = platforms[pi];
      if (plat.h < 40) continue;
      const biome = getBiomeAt(level, plat.x + plat.w * 0.5, actualLength);
      const w3 = toWorldSize(plat.w);
      const cx = toWorldX(plat.x + plat.w * 0.5);
      const topY = toWorldY(plat.y);
      const count = Math.min(8, Math.max(2, Math.floor(w3 / 2.6)));
      for (let d = 0; d < count && gdIdx < maxDetails; d++) {
        const frac = count === 1 ? 0 : (d / (count - 1) - 0.5) * Math.max(0.5, w3 - 0.8);
        const isBack = d % 2 === 0;
        const scX = 0.7 + ((gdIdx * 17) % 5) * 0.22;
        const scY =
          biome.kind === 'forest' ||
          biome.kind === 'ruins' ||
          biome.kind === 'aurora' ||
          biome.kind === 'bamboo' ||
          biome.kind === 'swamp' ||
          biome.kind === 'mushroom' ||
          biome.kind === 'sanctuary'
            ? 1.15 + ((gdIdx * 13) % 4) * 0.35
            : 0.55 + ((gdIdx * 11) % 4) * 0.2;
        this.scratchDummy.position.set(
          cx + frac,
          topY + 0.04 * scY,
          isBack ? -1.16 : 1.24
        );
        this.scratchDummy.rotation.set(0.15, gdIdx * 0.9, (gdIdx % 2 === 0 ? 1 : -1) * 0.14);
        this.scratchDummy.scale.set(scX, scY, scX * 0.8);
        this.scratchDummy.updateMatrix();
        groundDetailInst.setMatrixAt(gdIdx, this.scratchDummy.matrix);
        this.scratchColorC
          .set(isBack ? biome.top : biome.ground)
          .lerp(this.scratchColorA.set(biome.top), isBack ? 0.2 : 0.35);
        groundDetailInst.setColorAt(gdIdx++, this.scratchColorC);
      }
    }
    if (gdIdx > 0) {
      groundDetailInst.count = gdIdx;
      groundDetailInst.instanceMatrix.needsUpdate = true;
      if (groundDetailInst.instanceColor) groundDetailInst.instanceColor.needsUpdate = true;
      groundDetailInst.computeBoundingSphere();
      this.levelRoot.add(groundDetailInst);
    }

    // Build Floor Hazards
    const spikeGeo = this.levelTracker.geo(new THREE.ConeGeometry(0.14, 0.42, 4));
    const spikeMat = this.levelTracker.mat(
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 0.95,
        roughness: 0.25,
        metalness: 0.6,
      })
    );
    for (const hz of hazards) {
      const hzGroup = new THREE.Group();
      const count = Math.max(3, Math.floor(hz.w / 10));
      const w3 = toWorldSize(hz.w);
      for (let i = 0; i < count; i++) {
        const spike = new THREE.Mesh(spikeGeo, spikeMat);
        const frac = count === 1 ? 0.5 : i / (count - 1);
        spike.position.set((frac - 0.5) * (w3 - 0.16), 0.21, (i % 2 === 0 ? 1 : -1) * 0.18);
        hzGroup.add(spike);
      }
      hzGroup.position.set(toWorldX(hz.x + hz.w * 0.5), toWorldY(hz.y + hz.h), 0);
      this.levelRoot.add(hzGroup);
    }

    // Build Collectibles
    for (const col of collectibles) {
      this.addCollectible(col);
    }

    // Build Checkpoint Lantern (`CALMA`)
    if (checkpoint) {
      const cpGroup = new THREE.Group();
      cpGroup.position.set(toWorldX(checkpoint.x), toWorldY(checkpoint.y), -0.75);

      const pedestal = new THREE.Mesh(this.unitBoxGeo, this.sharedMats.steelMat);
      pedestal.scale.set(0.42, 0.25, 0.42);
      pedestal.position.y = 0.125;

      const post = new THREE.Mesh(
        this.levelTracker.geo(new THREE.CylinderGeometry(0.06, 0.08, 1.7, 6)),
        this.sharedMats.darkArmorMat
      );
      post.position.y = 0.95;

      const arm = new THREE.Mesh(this.unitBoxGeo, this.sharedMats.darkArmorMat);
      arm.scale.set(0.36, 0.08, 0.08);
      arm.position.set(0.14, 1.75, 0);

      const lanternMat = this.levelTracker.mat(
        new THREE.MeshStandardMaterial({
          color: 0x64748b,
          emissive: 0x1e293b,
          emissiveIntensity: 0.6,
          roughness: 0.25,
        })
      );
      const lantern = new THREE.Mesh(this.calmGeo, lanternMat);
      lantern.position.set(0.28, 1.52, 0);
      this.checkpointLightMesh = lantern;

      const beam = new THREE.Mesh(
        this.levelTracker.geo(new THREE.CylinderGeometry(0.16, 0.34, 8.5, 10, 1, true)),
        this.sharedMats.beaconBeamMat
      );
      beam.position.set(0.28, 5.5, 0);
      beam.visible = checkpoint.activated;
      this.checkpointBeamMesh = beam;

      cpGroup.add(pedestal, post, arm, lantern, beam);
      this.levelRoot.add(cpGroup);
    }

    // Build Goal Portal (`META`)
    if (!level.isBoss) {
      const goalGroup = new THREE.Group();
      goalGroup.position.set(toWorldX(flagX), 0, -0.35);

      const pillarGeo = this.levelTracker.geo(new THREE.CylinderGeometry(0.14, 0.18, 3.1, 6));
      const pL = new THREE.Mesh(pillarGeo, this.sharedMats.goldMat);
      pL.position.set(-0.9, 1.55, 0);
      const pR = new THREE.Mesh(pillarGeo, this.sharedMats.goldMat);
      pR.position.set(0.9, 1.55, 0);
      const lintel = new THREE.Mesh(this.unitBoxGeo, this.sharedMats.goldMat);
      lintel.scale.set(2.2, 0.26, 0.4);
      lintel.position.set(0, 3.1, 0);

      const portalMat = this.levelTracker.mat(
        new THREE.MeshStandardMaterial({
          color: 0x4ade80,
          emissive: 0x22c55e,
          emissiveIntensity: 1.5,
          roughness: 0.18,
        })
      );
      const portalRing = new THREE.Mesh(
        this.levelTracker.geo(new THREE.TorusGeometry(0.75, 0.08, 8, 22)),
        portalMat
      );
      portalRing.position.set(0, 1.6, 0);
      this.goalRingMesh = portalRing;

      const portalDiscMat = this.levelTracker.mat(
        new THREE.MeshBasicMaterial({
          color: 0x86efac,
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const portalDisc = new THREE.Mesh(
        this.levelTracker.geo(new THREE.CircleGeometry(0.68, 20)),
        portalDiscMat
      );
      portalDisc.position.set(0, 1.6, -0.02);
      this.goalDiscMesh = portalDisc;

      goalGroup.add(pL, pR, lintel, portalRing, portalDisc);
      this.levelRoot.add(goalGroup);
    }

    // Instanced Biome Background Architecture (only ~3 draw calls!)
    this.buildBiomeScenery(level, actualLength);

    for (const enemy of enemies) {
      this.ensureEnemyRig(enemy);
    }

    if (miniBossKind) {
      this.miniBossRig = createMiniBossRig(miniBossKind, this.sharedMats, this.levelTracker);
      this.dynamicRoot.add(this.miniBossRig.root);
    }

    if (hasBoss) {
      this.bossRig = createBossRig(this.sharedMats, this.levelTracker);
      this.dynamicRoot.add(this.bossRig.root);
      this.dynamicRoot.add(
        this.bossRig.voidWallGroup,
        this.bossRig.tendrilWarn1,
        this.bossRig.tendrilWarn2,
        this.bossRig.tendrilWarn3,
        this.bossRig.tendrilSpike1,
        this.bossRig.tendrilSpike2,
        this.bossRig.tendrilSpike3,
        this.bossRig.voidBeamWarn,
        this.bossRig.voidBeamLaser,
        this.bossRig.voidBeamWarn2,
        this.bossRig.voidBeamLaser2,
        this.bossRig.voidBeamWarn3,
        this.bossRig.voidBeamLaser3
      );
    }
  }

  private buildBiomeScenery(level: LevelConfig, actualLength: number): void {
    const worldLen = toWorldX(actualLength);

    const abyssMat = this.levelTracker.mat(
      new THREE.MeshStandardMaterial({
        color: level.bg[1],
        bumpMap: this.sharedMats.stoneBump,
        bumpScale: 0.04,
        roughness: 0.24,
        metalness: 0.65,
      })
    );
    const abyssFloor = new THREE.Mesh(
      this.levelTracker.geo(new THREE.PlaneGeometry(worldLen + 60, 48)),
      abyssMat
    );
    abyssFloor.rotation.x = -Math.PI / 2;
    abyssFloor.position.set(worldLen * 0.5, -6.2, -10);
    this.levelRoot.add(abyssFloor);

    // Distant Starfield / Sky Motes (1 InstancedMesh draw call across entire sky)
    const starCount = level.isBoss ? 48 : 85;
    const starGeo = this.levelTracker.geo(new THREE.OctahedronGeometry(0.11, 0));
    const starMat = this.levelTracker.mat(
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 })
    );
    const starInst = new THREE.InstancedMesh(starGeo, starMat, starCount);
    for (let i = 0; i < starCount; i++) {
      const sx = -8 + ((i * 73) % Math.max(20, Math.ceil(worldLen + 22)));
      const sy = 3.2 + ((i * 37) % 100) * 0.095;
      const sz = -22 - (i % 4) * 2.2;
      const scale = 0.55 + (i % 5) * 0.25;
      this.scratchDummy.position.set(sx, sy, sz);
      this.scratchDummy.rotation.set(i * 0.4, i * 0.7, 0);
      this.scratchDummy.scale.setScalar(scale);
      this.scratchDummy.updateMatrix();
      starInst.setMatrixAt(i, this.scratchDummy.matrix);
      this.scratchColorC.set(i % 3 === 0 ? level.biomes[0].top : '#e2e8f0');
      starInst.setColorAt(i, this.scratchColorC);
    }
    starInst.instanceMatrix.needsUpdate = true;
    if (starInst.instanceColor) starInst.instanceColor.needsUpdate = true;
    starInst.computeBoundingSphere();
    this.levelRoot.add(starInst);

    if (level.isBoss) {
      const centerX = worldLen * 0.5;
      for (let i = 0; i < 3; i++) {
        const ringMat = this.levelTracker.mat(
          new THREE.MeshStandardMaterial({
            color: i % 2 === 0 ? 0x8a6aff : 0xc084fc,
            emissive: 0x6b21a8,
            emissiveIntensity: 0.95,
            roughness: 0.25,
          })
        );
        const ring = new THREE.Mesh(
          this.levelTracker.geo(new THREE.TorusGeometry(4.2 + i * 2.3, 0.12, 6, 36)),
          ringMat
        );
        ring.position.set(centerX, 3.6, -7.5 - i * 1.4);
        this.levelRoot.add(ring);
        this.voidBgRings.push(ring);
      }

      // Void Arena Shattered Obsidian Pillars & Arcane Gems
      const pillarCount = 10;
      const pillarInst = new THREE.InstancedMesh(this.unitBoxGeo, this.sharedMats.voidArmorMat, pillarCount);
      const runeInst = new THREE.InstancedMesh(
        this.levelTracker.geo(new THREE.OctahedronGeometry(0.45, 0)),
        this.sharedMats.voidCoreMat,
        pillarCount
      );
      for (let i = 0; i < pillarCount; i++) {
        const px = 2 + (i / (pillarCount - 1)) * (worldLen - 4);
        const pz = -4.2 - (i % 3) * 2.1;
        const ph = 3.2 + (i % 4) * 1.3;
        this.scratchDummy.position.set(px, ph * 0.5 - 2.6, pz);
        this.scratchDummy.rotation.set(0, (i % 3) * 0.25, (i % 2 === 0 ? 1 : -1) * 0.05);
        this.scratchDummy.scale.set(0.85, ph, 0.85);
        this.scratchDummy.updateMatrix();
        pillarInst.setMatrixAt(i, this.scratchDummy.matrix);

        this.scratchDummy.position.set(px, ph - 2.0, pz);
        this.scratchDummy.rotation.set(0.3, i * 0.6, 0);
        this.scratchDummy.scale.set(0.75, 1.3, 0.75);
        this.scratchDummy.updateMatrix();
        runeInst.setMatrixAt(i, this.scratchDummy.matrix);
      }
      pillarInst.instanceMatrix.needsUpdate = true;
      pillarInst.computeBoundingSphere();
      runeInst.instanceMatrix.needsUpdate = true;
      runeInst.computeBoundingSphere();
      this.levelRoot.add(pillarInst, runeInst);
      return;
    }

    // Per-Biome Multi-Part Architecture & Natural Scenery (Instanced across both biome halves!)
    const step = 4.5;
    const maxSlots = Math.ceil((worldLen + 14) / step) + 4;
    const maxItems = maxSlots * 5;

    const structMat = this.levelTracker.mat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        bumpMap: this.sharedMats.stoneBump,
        bumpScale: 0.04,
        roughness: 0.72,
        metalness: 0.22,
      })
    );
    const spireMat = this.levelTracker.mat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        bumpMap: this.sharedMats.stoneBump,
        bumpScale: 0.05,
        roughness: 0.56,
        metalness: 0.26,
      })
    );
    const glowMat = this.levelTracker.mat(
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const crystalMat = this.levelTracker.mat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        emissive: 0x3b0764,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.65,
        clearcoat: 0.85,
        clearcoatRoughness: 0.1,
      })
    );

    const coneGeo = this.levelTracker.geo(new THREE.ConeGeometry(1.15, 2.2, 6));
    const crystalGeo = this.levelTracker.geo(new THREE.OctahedronGeometry(0.95, 0));

    const structInst = new THREE.InstancedMesh(this.unitBoxGeo, structMat, maxItems);
    const spireInst = new THREE.InstancedMesh(coneGeo, spireMat, maxItems);
    const glowInst = new THREE.InstancedMesh(this.unitBoxGeo, glowMat, maxItems);
    const crystalInst = new THREE.InstancedMesh(crystalGeo, crystalMat, maxItems);

    let sCount = 0;
    let pCount = 0;
    let gCount = 0;
    let cCount = 0;
    let idx = 0;

    for (let x3 = -3; x3 < worldLen + 9 && idx < maxSlots; x3 += step) {
      const biome = getBiomeAt(level, x3 / WORLD_SCALE, actualLength);
      const zDepth = -5.2 - (idx % 3) * 2.3;
      const varH = 3.8 + ((idx * 17) % 5) * 0.75;
      const kind = biome.kind;

      if (kind === 'home') {
        // Cozy gabled cottages with warm glowing windows & hearth chimneys
        const w = 2.3 + (idx % 2) * 0.5;
        const h = 3.1 + (idx % 3) * 0.6;
        this.scratchDummy.position.set(x3, h * 0.5 - 2.6, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(w, h, 2.0);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#2b2042' : '#33254d');
        structInst.setColorAt(sCount++, this.scratchColorC);

        // Pitched Roof
        this.scratchDummy.position.set(x3, h - 1.75, zDepth);
        this.scratchDummy.rotation.set(0, Math.PI * 0.25, 0);
        this.scratchDummy.scale.set(w * 0.85, 0.9, w * 0.85);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#6d4c9c');
        spireInst.setColorAt(pCount++, this.scratchColorC);

        // Warm lit windows
        this.scratchDummy.position.set(x3 - 0.45, h * 0.55 - 2.2, zDepth + 1.05);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.42, 0.52, 0.08);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#fbbf24');
        glowInst.setColorAt(gCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3 + 0.45, h * 0.55 - 2.2, zDepth + 1.05);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        glowInst.setColorAt(gCount++, this.scratchColorC);
      } else if (kind === 'city') {
        // Neon cyber-towers with antenna spires & horizontal cyan/magenta strips
        const w = 2.0 + (idx % 2) * 0.7;
        const h = varH + 2.4;
        this.scratchDummy.position.set(x3, h * 0.5 - 3.0, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(w, h, 2.0);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#111b33' : '#192342');
        structInst.setColorAt(sCount++, this.scratchColorC);

        // Stepped Rooftop Spire
        this.scratchDummy.position.set(x3, h - 2.1, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.28, 1.3, 0.28);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#38e1ff');
        spireInst.setColorAt(pCount++, this.scratchColorC);

        // Neon Billboard / Window Strips
        for (let row = 0; row < 2; row++) {
          this.scratchDummy.position.set(x3, h * (0.45 + row * 0.25) - 2.8, zDepth + 1.04);
          this.scratchDummy.rotation.set(0, 0, 0);
          this.scratchDummy.scale.set(w * 0.75, 0.16, 0.08);
          this.scratchDummy.updateMatrix();
          glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
          this.scratchColorC.set((idx + row) % 2 === 0 ? '#38e1ff' : '#f472b6');
          glowInst.setColorAt(gCount++, this.scratchColorC);
        }
      } else if (kind === 'mirrors') {
        // Floating faceted magenta mirror shards & dark obsidian pedestals
        this.scratchDummy.position.set(x3, -0.9, zDepth);
        this.scratchDummy.rotation.set(0, idx * 0.4, 0);
        this.scratchDummy.scale.set(1.2, 2.2, 1.2);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#2c1b47');
        structInst.setColorAt(sCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3, 1.7 + (idx % 3) * 0.6, zDepth);
        this.scratchDummy.rotation.set(0.12, idx * 0.55, (idx % 2 === 0 ? 1 : -1) * 0.14);
        this.scratchDummy.scale.set(0.95, 2.2, 0.55);
        this.scratchDummy.updateMatrix();
        crystalInst.setMatrixAt(cCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#e879f9' : '#c084fc');
        crystalInst.setColorAt(cCount++, this.scratchColorC);
      } else if (kind === 'shadow_web') {
        // Gothic shadow monolith arches + glowing violet web nodes
        const h = varH + 1.2;
        this.scratchDummy.position.set(x3, h * 0.5 - 3.0, zDepth);
        this.scratchDummy.rotation.set(0, 0, (idx % 2 === 0 ? 1 : -1) * 0.04);
        this.scratchDummy.scale.set(1.4, h, 1.4);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#141b30');
        structInst.setColorAt(sCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3, h - 2.3, zDepth + 0.5);
        this.scratchDummy.rotation.set(0.4, idx * 0.7, 0);
        this.scratchDummy.scale.set(0.5, 0.85, 0.5);
        this.scratchDummy.updateMatrix();
        crystalInst.setMatrixAt(cCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#a855f7');
        crystalInst.setColorAt(cCount++, this.scratchColorC);

        // Midground glowing node
        this.scratchDummy.position.set(x3 + 1.4, 0.35 + (idx % 2) * 0.4, -2.3);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.18, 0.18, 0.18);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#c084fc');
        glowInst.setColorAt(gCount++, this.scratchColorC);
      } else if (kind === 'forest') {
        // Crimson woodland: dark bark trunks + 2-tier crimson pine canopies + warm lanterns
        const trunkH = 2.4 + (idx % 3) * 0.5;
        this.scratchDummy.position.set(x3, trunkH * 0.5 - 2.4, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.5, trunkH, 0.5);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#3d1c1a');
        structInst.setColorAt(sCount++, this.scratchColorC);

        // Lower & Upper Crimson Foliage Tiers
        for (let tier = 0; tier < 2; tier++) {
          this.scratchDummy.position.set(x3, trunkH - 1.3 + tier * 1.15, zDepth);
          this.scratchDummy.rotation.set(0, idx * 0.5 + tier * 0.4, 0);
          this.scratchDummy.scale.set(1.45 - tier * 0.35, 1.35 - tier * 0.2, 1.45 - tier * 0.35);
          this.scratchDummy.updateMatrix();
          spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
          this.scratchColorC.set(tier === 0 ? '#7f1d1d' : '#c0523a');
          spireInst.setColorAt(pCount++, this.scratchColorC);
        }

        // Foreground forest firefly lantern
        if (idx % 2 === 0) {
          this.scratchDummy.position.set(x3 + 1.1, 0.45, -2.0);
          this.scratchDummy.rotation.set(0, 0, 0);
          this.scratchDummy.scale.set(0.18, 0.22, 0.18);
          this.scratchDummy.updateMatrix();
          glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
          this.scratchColorC.set('#fb923c');
          glowInst.setColorAt(gCount++, this.scratchColorC);
        }
      } else if (kind === 'lava') {
        // Jagged volcanic basalt spires + glowing magma veins & ember pools
        const spireH = 2.6 + (idx % 4) * 0.9;
        this.scratchDummy.position.set(x3, spireH * 0.5 - 2.6, zDepth);
        this.scratchDummy.rotation.set(0, idx * 0.6, 0);
        this.scratchDummy.scale.set(1.3, spireH, 1.3);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#2b110d');
        spireInst.setColorAt(pCount++, this.scratchColorC);

        // Glowing Magma Pool / Fissure Strip at base
        this.scratchDummy.position.set(x3, -2.4, zDepth + 1.6);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(2.8, 0.22, 1.2);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#ff7a1f' : '#fb923c');
        glowInst.setColorAt(gCount++, this.scratchColorC);
      } else if (kind === 'desert') {
        // Sandstone mesas, weathered obelisks & ruin arches
        const mesaW = 2.6 + (idx % 2) * 0.8;
        const mesaH = 2.8 + (idx % 3) * 0.8;
        this.scratchDummy.position.set(x3, mesaH * 0.5 - 2.7, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(mesaW, mesaH, 2.2);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#423e4f' : '#524c61');
        structInst.setColorAt(sCount++, this.scratchColorC);

        // Obelisk Cap / Ruin Crown
        if (idx % 2 === 1) {
          this.scratchDummy.position.set(x3, mesaH - 1.9, zDepth);
          this.scratchDummy.rotation.set(0, Math.PI * 0.25, 0);
          this.scratchDummy.scale.set(0.65, 0.85, 0.65);
          this.scratchDummy.updateMatrix();
          spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
          this.scratchColorC.set('#94a3b8');
          spireInst.setColorAt(pCount++, this.scratchColorC);
        }
      } else if (kind === 'storm') {
        // High-voltage storm pylons + glowing electric lightning coils & dark thunder clouds
        const pylonH = 4.6 + (idx % 3) * 0.9;
        this.scratchDummy.position.set(x3, pylonH * 0.5 - 2.8, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.55, pylonH, 0.55);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#1e293b');
        structInst.setColorAt(sCount++, this.scratchColorC);

        // Glowing Lightning Coil / Capacitor Ring
        this.scratchDummy.position.set(x3, pylonH - 2.7, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(1.15, 0.32, 1.15);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#facc15');
        glowInst.setColorAt(gCount++, this.scratchColorC);

        // Overhead Storm Thunderhead Block
        this.scratchDummy.position.set(x3 + 0.8, 5.6 + (idx % 2) * 0.7, zDepth - 2.2);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(4.2, 1.2, 2.6);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#0f172a');
        structInst.setColorAt(sCount++, this.scratchColorC);
      } else if (kind === 'aurora') {
        // Glacial ice spires + translucent frost crystals + shimmering aurora sky bands
        const spireH = 3.2 + (idx % 4) * 1.1;
        this.scratchDummy.position.set(x3, spireH * 0.5 - 2.5, zDepth);
        this.scratchDummy.rotation.set(0, idx * 0.5, (idx % 2 === 0 ? 1 : -1) * 0.06);
        this.scratchDummy.scale.set(1.25, spireH, 1.25);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#164e63' : '#155e75');
        spireInst.setColorAt(pCount++, this.scratchColorC);

        // Glowing Frost Crystal Cluster
        this.scratchDummy.position.set(x3 + 1.2, 0.8 + (idx % 3) * 0.55, zDepth + 1.2);
        this.scratchDummy.rotation.set(0.2, idx * 0.4, 0.12);
        this.scratchDummy.scale.set(0.62, 1.45, 0.62);
        this.scratchDummy.updateMatrix();
        crystalInst.setMatrixAt(cCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#67e8f9');
        crystalInst.setColorAt(cCount++, this.scratchColorC);

        // Overhead Shimmering Aurora Ribbon
        this.scratchDummy.position.set(x3, 6.2 + (idx % 2) * 0.9, zDepth - 3.0);
        this.scratchDummy.rotation.set(0.15, 0.1, (idx % 2 === 0 ? 1 : -1) * 0.14);
        this.scratchDummy.scale.set(4.8, 0.38, 0.4);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#2dd4bf' : '#67e8f9');
        glowInst.setColorAt(gCount++, this.scratchColorC);
      } else if (kind === 'cyber_core') {
        // Obsidian Server Monoliths + vertical teal/cyan data conduits + floating hologram cubes
        const h = varH + 2.2;
        this.scratchDummy.position.set(x3, h * 0.5 - 2.9, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(1.65, h, 1.65);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#08202b');
        structInst.setColorAt(sCount++, this.scratchColorC);

        // Vertical Data Trace Beam
        this.scratchDummy.position.set(x3, h * 0.5 - 2.8, zDepth + 0.88);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.18, h * 0.82, 0.08);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#2dd4bf' : '#38e1ff');
        glowInst.setColorAt(gCount++, this.scratchColorC);

        // Floating Holo Cube
        this.scratchDummy.position.set(x3 + 1.4, 2.2 + (idx % 3) * 0.6, zDepth + 1.5);
        this.scratchDummy.rotation.set(0.4, idx * 0.6, 0.4);
        this.scratchDummy.scale.set(0.45, 0.45, 0.45);
        this.scratchDummy.updateMatrix();
        crystalInst.setMatrixAt(cCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#2dd4bf');
        crystalInst.setColorAt(cCount++, this.scratchColorC);
      } else if (kind === 'ruins') {
        // Weathered Ancient Columns + Mossy Canopy Caps + Glowing Emerald Altar Runes
        const colH = 3.2 + (idx % 3) * 0.9;
        this.scratchDummy.position.set(x3, colH * 0.5 - 2.6, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.95, colH, 0.95);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#28453a');
        structInst.setColorAt(sCount++, this.scratchColorC);

        // Broken Lintel / Mossy Capital
        this.scratchDummy.position.set(x3, colH - 2.4, zDepth);
        this.scratchDummy.rotation.set(0, idx * 0.3, (idx % 2 === 0 ? 1 : -1) * 0.08);
        this.scratchDummy.scale.set(2.1, 0.45, 1.15);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#386150');
        structInst.setColorAt(sCount++, this.scratchColorC);

        // Ancient Emerald Rune Stone
        this.scratchDummy.position.set(x3 + 1.3, 0.35, -2.1);
        this.scratchDummy.rotation.set(0, idx * 0.5, 0);
        this.scratchDummy.scale.set(0.32, 0.55, 0.32);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#4ade80');
        glowInst.setColorAt(gCount++, this.scratchColorC);
      } else if (kind === 'clockwork') {
        // Brass Clockwork Towers + Crossed Gear Crowns + Warm Furnace Vents
        const towerH = 4.2 + (idx % 3) * 0.85;
        this.scratchDummy.position.set(x3, towerH * 0.5 - 2.8, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(1.5, towerH, 1.5);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#4a2d14');
        structInst.setColorAt(sCount++, this.scratchColorC);

        // Golden Gear Emblem / Clock Dial
        this.scratchDummy.position.set(x3, towerH - 2.4, zDepth + 0.85);
        this.scratchDummy.rotation.set(0, 0, idx * 0.4);
        this.scratchDummy.scale.set(0.95, 0.95, 0.25);
        this.scratchDummy.updateMatrix();
        crystalInst.setMatrixAt(cCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#f59e0b');
        crystalInst.setColorAt(cCount++, this.scratchColorC);

        // Glowing Amber Boiler Strip
        this.scratchDummy.position.set(x3, 0.1, zDepth + 0.82);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.9, 0.22, 0.12);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#fbbf24');
        glowInst.setColorAt(gCount++, this.scratchColorC);
      } else if (kind === 'obsidian') {
        // Jagged Black Obsidian Monoliths + Levitating Amethyst Shards
        const obH = 3.8 + (idx % 4) * 1.1;
        this.scratchDummy.position.set(x3, obH * 0.5 - 2.7, zDepth);
        this.scratchDummy.rotation.set(0, idx * 0.5, (idx % 2 === 0 ? 1 : -1) * 0.08);
        this.scratchDummy.scale.set(1.1, obH, 1.1);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#1a0b2e');
        spireInst.setColorAt(pCount++, this.scratchColorC);

        // Levitating Amethyst Crystal
        this.scratchDummy.position.set(x3 + 1.1, 1.9 + (idx % 3) * 0.65, zDepth + 1.3);
        this.scratchDummy.rotation.set(0.25, idx * 0.7, 0.15);
        this.scratchDummy.scale.set(0.65, 1.35, 0.65);
        this.scratchDummy.updateMatrix();
        crystalInst.setMatrixAt(cCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#e879f9' : '#f97316');
        crystalInst.setColorAt(cCount++, this.scratchColorC);
      } else if (kind === 'sanctuary') {
        // Radiant Ivory-Gold Temple Pillars + Emerald Garden Spires + Sunlit Brazier Lanterns
        const pilH = 4.4 + (idx % 3) * 0.7;
        this.scratchDummy.position.set(x3, pilH * 0.5 - 2.6, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(1.15, pilH, 1.15);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#334e3e');
        structInst.setColorAt(sCount++, this.scratchColorC);

        // Golden Temple Spire Cap
        this.scratchDummy.position.set(x3, pilH - 1.75, zDepth);
        this.scratchDummy.rotation.set(0, Math.PI * 0.25, 0);
        this.scratchDummy.scale.set(0.85, 1.1, 0.85);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#eab308');
        spireInst.setColorAt(pCount++, this.scratchColorC);

        // Floating Golden Brazier Light
        this.scratchDummy.position.set(x3 + 1.25, 0.85, -2.1);
        this.scratchDummy.rotation.set(0, idx * 0.4, 0);
        this.scratchDummy.scale.set(0.32, 0.42, 0.32);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#fde047');
        glowInst.setColorAt(gCount++, this.scratchColorC);
      } else if (kind === 'neon_subway') {
        // Futuristic underground steel columns + neon transit strips + glowing signage
        const h = varH + 1.4;
        this.scratchDummy.position.set(x3, h * 0.5 - 2.6, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(1.25, h, 1.35);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#141f3f');
        structInst.setColorAt(sCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3, 1.4 + (idx % 2) * 0.8, zDepth + 0.72);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(3.2, 0.24, 0.1);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#38bdf8' : '#f472b6');
        glowInst.setColorAt(gCount++, this.scratchColorC);
      } else if (kind === 'glacier_cavern') {
        // Hanging & rising translucent glacial stalagmites + frozen crystal clusters
        const h = 3.2 + (idx % 4) * 1.0;
        this.scratchDummy.position.set(x3, h * 0.5 - 2.7, zDepth);
        this.scratchDummy.rotation.set(0, idx * 0.4, 0);
        this.scratchDummy.scale.set(1.2, h, 1.2);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#164e63');
        spireInst.setColorAt(pCount++, this.scratchColorC);

        // Hanging ice stalactite
        this.scratchDummy.position.set(x3 + 1.5, 5.2 - (idx % 3) * 0.5, zDepth + 0.4);
        this.scratchDummy.rotation.set(Math.PI, idx * 0.3, 0);
        this.scratchDummy.scale.set(0.75, 1.85, 0.75);
        this.scratchDummy.updateMatrix();
        crystalInst.setMatrixAt(cCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#bae6fd');
        crystalInst.setColorAt(cCount++, this.scratchColorC);
      } else if (kind === 'steam_foundry') {
        // Heavy iron smokestacks + brass boiler rings + furnace glow vents
        const h = 4.4 + (idx % 3) * 0.9;
        this.scratchDummy.position.set(x3, h * 0.5 - 2.7, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(1.3, h, 1.3);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#3f2214');
        structInst.setColorAt(sCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3, 0.3 + (idx % 2) * 0.8, zDepth + 0.72);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.8, 0.36, 0.12);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#fb923c');
        glowInst.setColorAt(gCount++, this.scratchColorC);
      } else if (kind === 'bamboo') {
        // Towering segmented bamboo stalks & jade leaves + stone shrine lantern
        const h = 5.4 + (idx % 3) * 1.1;
        for (const bxOff of [-0.6, 0.55]) {
          this.scratchDummy.position.set(x3 + bxOff, h * 0.5 - 2.6, zDepth);
          this.scratchDummy.rotation.set(0, 0, (bxOff > 0 ? 1 : -1) * 0.04);
          this.scratchDummy.scale.set(0.32, h, 0.32);
          this.scratchDummy.updateMatrix();
          structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
          this.scratchColorC.set('#14532d');
          structInst.setColorAt(sCount++, this.scratchColorC);
        }
        this.scratchDummy.position.set(x3, h - 1.8, zDepth);
        this.scratchDummy.rotation.set(0, idx * 0.5, 0);
        this.scratchDummy.scale.set(1.3, 0.75, 1.3);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#10b981');
        spireInst.setColorAt(pCount++, this.scratchColorC);
      } else if (kind === 'cathedral') {
        // Gothic stone buttress arches + stained-glass violet lancet windows
        const h = 5.2 + (idx % 3) * 0.8;
        this.scratchDummy.position.set(x3, h * 0.5 - 2.8, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(1.45, h, 1.5);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#27193d');
        structInst.setColorAt(sCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3, h - 1.5, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.75, 1.4, 0.75);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#4c1d95');
        spireInst.setColorAt(pCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3, 0.8, zDepth + 0.82);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.45, 1.7, 0.08);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#a78bfa' : '#38bdf8');
        glowInst.setColorAt(gCount++, this.scratchColorC);
      } else if (kind === 'crystal_palace') {
        // Faceted prismatic sky-blue pillars + floating diamond chandeliers
        const h = 4.6 + (idx % 3) * 0.9;
        this.scratchDummy.position.set(x3, h * 0.5 - 2.6, zDepth);
        this.scratchDummy.rotation.set(0, Math.PI * 0.25, 0);
        this.scratchDummy.scale.set(0.95, h, 0.95);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#1e3a5f');
        structInst.setColorAt(sCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3 + 1.1, 2.2 + (idx % 3) * 0.5, zDepth + 1.1);
        this.scratchDummy.rotation.set(0.25, idx * 0.6, 0.15);
        this.scratchDummy.scale.set(0.78, 1.55, 0.78);
        this.scratchDummy.updateMatrix();
        crystalInst.setMatrixAt(cCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#f472b6' : '#67e8f9');
        crystalInst.setColorAt(cCount++, this.scratchColorC);
      } else if (kind === 'golden_library') {
        // Tall arched archive shelves + golden candle sconces
        const h = 4.8 + (idx % 3) * 0.7;
        this.scratchDummy.position.set(x3, h * 0.5 - 2.6, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(2.1, h, 1.5);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#422006');
        structInst.setColorAt(sCount++, this.scratchColorC);

        for (let row = 0; row < 2; row++) {
          this.scratchDummy.position.set(x3, 0.1 + row * 1.4, zDepth + 0.8);
          this.scratchDummy.rotation.set(0, 0, 0);
          this.scratchDummy.scale.set(1.5, 0.16, 0.08);
          this.scratchDummy.updateMatrix();
          glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
          this.scratchColorC.set('#fde047');
          glowInst.setColorAt(gCount++, this.scratchColorC);
        }
      } else if (kind === 'magma_forge') {
        // Dark volcanic anvil pillars + molten crucible channels
        const h = 3.8 + (idx % 4) * 0.8;
        this.scratchDummy.position.set(x3, h * 0.5 - 2.6, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(1.55, h, 1.55);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#260b07');
        structInst.setColorAt(sCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3, 0.6, zDepth + 0.84);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.32, 2.4, 0.14);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#f97316');
        glowInst.setColorAt(gCount++, this.scratchColorC);
      } else if (kind === 'ash_canyon') {
        // Craggy cinder-rock buttes + glowing charcoal fissures
        const h = 3.6 + (idx % 4) * 0.95;
        this.scratchDummy.position.set(x3, h * 0.5 - 2.6, zDepth);
        this.scratchDummy.rotation.set(0, idx * 0.45, (idx % 2 === 0 ? 1 : -1) * 0.06);
        this.scratchDummy.scale.set(1.65, h, 1.45);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#292524');
        spireInst.setColorAt(pCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3, -2.2, zDepth + 1.4);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(2.2, 0.18, 0.9);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#fb7185');
        glowInst.setColorAt(gCount++, this.scratchColorC);
      } else if (kind === 'sky_citadel') {
        // Floating ivory marble arches + radiant azure crystal spires
        const h = 3.8 + (idx % 3) * 0.9;
        this.scratchDummy.position.set(x3, 1.4 + (idx % 2) * 0.8, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(1.4, h, 1.4);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#334155');
        structInst.setColorAt(sCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3, 1.4 + h * 0.55, zDepth);
        this.scratchDummy.rotation.set(0, Math.PI * 0.25, 0);
        this.scratchDummy.scale.set(0.95, 1.25, 0.95);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#60a5fa');
        spireInst.setColorAt(pCount++, this.scratchColorC);
      } else if (kind === 'magnetic_spire') {
        // Floating segmented iron obelisks + crackling cyan tesla rings
        const h = 4.6 + (idx % 3) * 0.9;
        this.scratchDummy.position.set(x3, h * 0.5 - 2.6, zDepth);
        this.scratchDummy.rotation.set(0, idx * 0.5, 0);
        this.scratchDummy.scale.set(0.85, h, 0.85);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#1e1b4b');
        structInst.setColorAt(sCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3, 2.0 + (idx % 3) * 0.65, zDepth);
        this.scratchDummy.rotation.set(0.3, idx * 0.7, 0);
        this.scratchDummy.scale.set(0.85, 0.45, 0.85);
        this.scratchDummy.updateMatrix();
        crystalInst.setMatrixAt(cCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#38bdf8');
        crystalInst.setColorAt(cCount++, this.scratchColorC);
      } else if (kind === 'swamp') {
        // Twisted moss-draped cypress trunks + glowing marsh will-o'-wisps
        const h = 3.2 + (idx % 3) * 0.8;
        this.scratchDummy.position.set(x3, h * 0.5 - 2.6, zDepth);
        this.scratchDummy.rotation.set(0, idx * 0.4, (idx % 2 === 0 ? 1 : -1) * 0.08);
        this.scratchDummy.scale.set(0.75, h, 0.75);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#1a2e25');
        structInst.setColorAt(sCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3 + 1.1, 0.65 + (idx % 2) * 0.5, -2.0);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.22, 0.22, 0.22);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#a3e635');
        glowInst.setColorAt(gCount++, this.scratchColorC);
      } else if (kind === 'mushroom') {
        // Giant bioluminescent mushroom stalks + wide glowing caps
        const stemH = 2.8 + (idx % 3) * 0.9;
        this.scratchDummy.position.set(x3, stemH * 0.5 - 2.6, zDepth);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.set(0.55, stemH, 0.55);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#3b0764');
        structInst.setColorAt(sCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3, stemH - 2.1, zDepth);
        this.scratchDummy.rotation.set(0, idx * 0.5, 0);
        this.scratchDummy.scale.set(1.55, 0.55, 1.55);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#e879f9' : '#2dd4bf');
        spireInst.setColorAt(pCount++, this.scratchColorC);
      } else if (kind === 'coral_abyss') {
        // Towering abyssal coral branches + bioluminescent pearl orbs
        const h = 3.6 + (idx % 4) * 0.8;
        this.scratchDummy.position.set(x3, h * 0.5 - 2.6, zDepth);
        this.scratchDummy.rotation.set(0, idx * 0.5, (idx % 2 === 0 ? 1 : -1) * 0.12);
        this.scratchDummy.scale.set(0.85, h, 0.85);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set(idx % 2 === 0 ? '#0d9488' : '#db2777');
        spireInst.setColorAt(pCount++, this.scratchColorC);

        this.scratchDummy.position.set(x3 + 0.9, 1.2 + (idx % 3) * 0.5, zDepth + 0.9);
        this.scratchDummy.rotation.set(0.2, idx * 0.4, 0);
        this.scratchDummy.scale.set(0.42, 0.42, 0.42);
        this.scratchDummy.updateMatrix();
        crystalInst.setMatrixAt(cCount, this.scratchDummy.matrix);
        this.scratchColorC.set('#5eead4');
        crystalInst.setColorAt(cCount++, this.scratchColorC);
      }

      // Near-Path Midground Accents behind Hero Lane (z = -1.75 & z = -2.45) for layered diorama depth
      if (idx % 2 === 0 && sCount < maxItems - 3 && gCount < maxItems - 3 && pCount < maxItems - 2) {
        const fgX = x3 + 1.85;
        this.scratchDummy.position.set(fgX, -0.05, -1.75);
        this.scratchDummy.rotation.set(0, idx * 0.35, 0);
        this.scratchDummy.scale.set(0.32, 0.64 + (idx % 3) * 0.16, 0.32);
        this.scratchDummy.updateMatrix();
        structInst.setMatrixAt(sCount, this.scratchDummy.matrix);
        this.scratchColorC.set(biome.ground);
        structInst.setColorAt(sCount++, this.scratchColorC);

        this.scratchDummy.position.set(fgX, 0.38 + (idx % 3) * 0.14, -1.75);
        this.scratchDummy.rotation.set(0, idx * 0.5, 0);
        this.scratchDummy.scale.set(0.2, 0.2, 0.2);
        this.scratchDummy.updateMatrix();
        glowInst.setMatrixAt(gCount, this.scratchDummy.matrix);
        this.scratchColorC.set(biome.top);
        glowInst.setColorAt(gCount++, this.scratchColorC);

        // Sculpted conical monolith/rock spire behind path border
        this.scratchDummy.position.set(fgX - 1.1, -0.22, -2.55);
        this.scratchDummy.rotation.set(0, idx * 0.45, (idx % 4 === 0 ? 1 : -1) * 0.08);
        this.scratchDummy.scale.set(0.38, 0.72 + (idx % 3) * 0.24, 0.38);
        this.scratchDummy.updateMatrix();
        spireInst.setMatrixAt(pCount, this.scratchDummy.matrix);
        this.scratchColorC.set(biome.ground).lerp(this.scratchColorA.set(biome.top), 0.22);
        spireInst.setColorAt(pCount++, this.scratchColorC);
      }

      idx++;
    }

    const finalizeBatch = (mesh: THREE.InstancedMesh, finalCount: number) => {
      if (finalCount <= 0) return;
      mesh.count = finalCount;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      this.levelRoot.add(mesh);
    };

    finalizeBatch(structInst, sCount);
    finalizeBatch(spireInst, pCount);
    finalizeBatch(glowInst, gCount);
    finalizeBatch(crystalInst, cCount);

    // Drifting Upper Sky Clouds / Atmospheric Vapor Layer
    const cloudGroup = new THREE.Group();
    const cloudStep = 10.5;
    const cloudCount = Math.ceil((worldLen + 28) / cloudStep) + 2;
    const cloudMat = this.levelTracker.mat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      })
    );
    const cloudInst = new THREE.InstancedMesh(this.unitBoxGeo, cloudMat, cloudCount * 2);
    let clIdx = 0;
    for (let cx = -10; cx < worldLen + 20 && clIdx < cloudCount * 2 - 1; cx += cloudStep) {
      const biome = getBiomeAt(level, cx / WORLD_SCALE, actualLength);
      const cy = 6.8 + ((clIdx * 13) % 5) * 0.65;
      const cz = -19.5 - (clIdx % 3) * 2.2;
      this.scratchDummy.position.set(cx, cy, cz);
      this.scratchDummy.rotation.set(0, 0, (clIdx % 2 === 0 ? 1 : -1) * 0.04);
      this.scratchDummy.scale.set(5.4 + (clIdx % 3) * 1.4, 0.72, 1.2);
      this.scratchDummy.updateMatrix();
      cloudInst.setMatrixAt(clIdx, this.scratchDummy.matrix);
      this.scratchColorC.set(biome.top).lerp(this.scratchColorA.set('#ffffff'), 0.45);
      cloudInst.setColorAt(clIdx++, this.scratchColorC);

      this.scratchDummy.position.set(cx + 1.6, cy + 0.42, cz + 0.2);
      this.scratchDummy.rotation.set(0, 0, 0);
      this.scratchDummy.scale.set(3.2, 0.56, 1.0);
      this.scratchDummy.updateMatrix();
      cloudInst.setMatrixAt(clIdx, this.scratchDummy.matrix);
      cloudInst.setColorAt(clIdx++, this.scratchColorC);
    }
    cloudInst.count = clIdx;
    cloudInst.instanceMatrix.needsUpdate = true;
    if (cloudInst.instanceColor) cloudInst.instanceColor.needsUpdate = true;
    cloudInst.computeBoundingSphere();
    cloudGroup.add(cloudInst);
    this.levelRoot.add(cloudGroup);
    this.skyCloudGroup = cloudGroup;

    // Distant Parallax Mountain Ridge Layer + Midground Foothills with Stone Bump Relief
    const ridgeStep = 12.5;
    const ridgeCount = Math.ceil((worldLen + 36) / ridgeStep) + 2;
    const ridgeMat = this.levelTracker.mat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        bumpMap: this.sharedMats.stoneBump,
        bumpScale: 0.09,
        roughness: 0.9,
        metalness: 0.08,
      })
    );
    const ridgeGeo = this.levelTracker.geo(new THREE.ConeGeometry(8.5, 15.5, 7));
    const ridgeInst = new THREE.InstancedMesh(ridgeGeo, ridgeMat, ridgeCount * 2);
    let rIdx = 0;
    for (let rx = -12; rx < worldLen + 24 && rIdx < ridgeCount * 2 - 1; rx += ridgeStep) {
      const biome = getBiomeAt(level, rx / WORLD_SCALE, actualLength);
      const peakScaleY = 0.78 + ((rIdx * 23) % 5) * 0.2;
      this.scratchDummy.position.set(rx, -1.0 + peakScaleY * 2.5, -19.5 - (rIdx % 2) * 3.5);
      this.scratchDummy.rotation.set(0, (rIdx % 7) * 0.45, 0);
      this.scratchDummy.scale.set(1.25, peakScaleY, 0.72);
      this.scratchDummy.updateMatrix();
      ridgeInst.setMatrixAt(rIdx, this.scratchDummy.matrix);
      this.scratchColorC.set(biome.sky[0]).lerp(this.scratchColorA.set(biome.ground), 0.34);
      ridgeInst.setColorAt(rIdx++, this.scratchColorC);

      // Closer darker foothill ridge for layered depth parallax
      const footScaleY = 0.45 + ((rIdx * 17) % 4) * 0.14;
      this.scratchDummy.position.set(rx + 5.8, -1.6 + footScaleY * 2.1, -13.2 - (rIdx % 2) * 1.4);
      this.scratchDummy.rotation.set(0, (rIdx % 5) * 0.6, 0);
      this.scratchDummy.scale.set(1.05, footScaleY, 0.62);
      this.scratchDummy.updateMatrix();
      ridgeInst.setMatrixAt(rIdx, this.scratchDummy.matrix);
      this.scratchColorC.set(biome.ground).lerp(this.scratchColorA.set(biome.sky[1]), 0.42);
      ridgeInst.setColorAt(rIdx++, this.scratchColorC);
    }
    finalizeBatch(ridgeInst, rIdx);

    // Near-Foreground Low Depth Framing Layer (z = +2.35, below y = -0.35 so action lane stays 100% unobstructed)
    const fgStep = 6.2;
    const fgMax = Math.ceil((worldLen + 14) / fgStep) + 2;
    const fgGeo = this.levelTracker.geo(new THREE.OctahedronGeometry(0.45, 0));
    const fgMat = this.levelTracker.mat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.55,
        metalness: 0.3,
      })
    );
    const fgInst = new THREE.InstancedMesh(fgGeo, fgMat, fgMax);
    let fgCount = 0;
    for (let fx = 1.5; fx < worldLen + 8 && fgCount < fgMax; fx += fgStep) {
      const biome = getBiomeAt(level, fx / WORLD_SCALE, actualLength);
      const scaleH = 0.75 + (fgCount % 3) * 0.35;
      this.scratchDummy.position.set(fx, -1.15, 2.35 + (fgCount % 2) * 0.45);
      this.scratchDummy.rotation.set(0.2, fgCount * 0.7, (fgCount % 2 === 0 ? 1 : -1) * 0.14);
      this.scratchDummy.scale.set(1.15, scaleH, 0.75);
      this.scratchDummy.updateMatrix();
      fgInst.setMatrixAt(fgCount, this.scratchDummy.matrix);
      this.scratchColorC.set(biome.ground).lerp(this.scratchColorA.set(biome.top), 0.32);
      fgInst.setColorAt(fgCount++, this.scratchColorC);
    }
    finalizeBatch(fgInst, fgCount);

    // Atmospheric Horizon Mist Layer (tracks camera X and shifts tint with biome)
    this.horizonMistMat = this.levelTracker.mat(
      new THREE.MeshBasicMaterial({
        map: this.mistTex,
        color: level.biomes[0].sky[0],
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      })
    );
    const mistMesh = new THREE.Mesh(
      this.levelTracker.geo(new THREE.PlaneGeometry(110, 11.5)),
      this.horizonMistMat
    );
    mistMesh.position.set(this.camTargetX, 2.4, -14.5);
    this.levelRoot.add(mistMesh);
    this.horizonMistMesh = mistMesh;

    // Volumetric Slanted Biome Light Shafts (God Rays)
    this.godRayMat = this.levelTracker.mat(
      new THREE.MeshBasicMaterial({
        map: this.mistTex,
        color: level.biomes[0].top,
        transparent: true,
        opacity: 0.085,
        depthWrite: false,
      })
    );
    const raysGroup = new THREE.Group();
    const rayGeo = this.levelTracker.geo(new THREE.PlaneGeometry(3.2, 18));
    for (let i = 0; i < 4; i++) {
      const ray = new THREE.Mesh(rayGeo, this.godRayMat);
      ray.position.set(-7.5 + i * 5.2, 4.6, -6.5 - (i % 2) * 2.2);
      ray.rotation.z = -0.36;
      raysGroup.add(ray);
    }
    raysGroup.position.x = this.camTargetX;
    this.levelRoot.add(raysGroup);
    this.godRaysGroup = raysGroup;

    // 3D Biome Ambient Weather Motes (floating embers, snow, spores, cyber sparks around camera)
    const moteCount = 42;
    this.ambientMotesMat = this.levelTracker.mat(
      new THREE.MeshBasicMaterial({
        color: level.biomes[0].top,
        transparent: true,
        opacity: 0.72,
      })
    );
    const motesInst = new THREE.InstancedMesh(
      this.levelTracker.geo(new THREE.OctahedronGeometry(0.065, 0)),
      this.ambientMotesMat,
      moteCount
    );
    motesInst.frustumCulled = false;
    this.levelRoot.add(motesInst);
    this.ambientMotesInst = motesInst;

    // Dynamic Climate Weather System (150 zero-GC instanced streaks/flakes/embers/spores/sand)
    const weatherCount = 150;
    this.weatherMat = this.levelTracker.mat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    const weatherInst = new THREE.InstancedMesh(this.unitBoxGeo, this.weatherMat, weatherCount);
    weatherInst.frustumCulled = false;
    this.levelRoot.add(weatherInst);
    this.weatherInst = weatherInst;

    // Distant Celestial Moon / Sun & Outer Halo (dynamically tinted per biome)
    this.celestialOrbMat = this.levelTracker.mat(
      new THREE.MeshBasicMaterial({
        color: level.biomes[0].top,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    const orb = new THREE.Mesh(
      this.levelTracker.geo(new THREE.CircleGeometry(3.6, 32)),
      this.celestialOrbMat
    );
    orb.position.set(this.camTargetX + 4, 8.2, -26);
    const orbInnerRing = new THREE.Mesh(
      this.levelTracker.geo(new THREE.RingGeometry(2.85, 3.05, 32)),
      this.levelTracker.mat(
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        })
      )
    );
    orbInnerRing.position.z = 0.05;
    orb.add(orbInnerRing);
    this.levelRoot.add(orb);
    this.celestialOrb = orb;

    const haloMat = this.levelTracker.mat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      })
    );
    const halo = new THREE.Mesh(
      this.levelTracker.geo(new THREE.RingGeometry(3.8, 5.2, 32)),
      haloMat
    );
    halo.position.set(this.camTargetX + 4, 8.2, -26.1);
    this.levelRoot.add(halo);
    this.celestialHalo = halo;
  }

  private ensureEnemyRig(enemy: Enemy): EnemyRig {
    let rig = this.enemyRigs.get(enemy);
    if (!rig) {
      rig = createEnemyRig(enemy.kind, this.sharedMats, this.levelTracker);
      this.dynamicRoot.add(rig.root);
      this.enemyRigs.set(enemy, rig);
    }
    return rig;
  }

  private acquireProjectileMesh(proj: Projectile): { key: string; obj: THREE.Object3D } {
    const key = proj.kind === 'whisper' && proj.text ? `whisper:${proj.text}` : proj.kind;
    const idleList = this.projIdlePool.get(key);
    if (idleList && idleList.length > 0) {
      const reused = idleList.pop()!;
      reused.visible = true;
      reused.rotation.set(0, 0, 0);
      return { key, obj: reused };
    }

    const group = new THREE.Group();
    if (proj.kind === 'sword_beam') {
      const arc = new THREE.Mesh(this.swordBeamGeo, this.sharedMats.swordGlowMat);
      arc.rotation.z = -Math.PI * 0.46;
      group.add(arc);
    } else if (proj.kind === 'arrow') {
      const shaft = new THREE.Mesh(this.arrowShaftGeo, this.sharedMats.bowGlowMat);
      shaft.rotation.z = Math.PI / 2;
      const tip = new THREE.Mesh(this.arrowTipGeo, this.sharedMats.goldMat);
      tip.rotation.z = -Math.PI / 2;
      tip.position.x = 0.36;
      group.add(shaft, tip);
    } else if (proj.kind === 'lightning') {
      const bolt = new THREE.Mesh(this.boltProjGeo, this.sharedMats.electricMat);
      bolt.rotation.x = Math.PI;
      group.add(bolt);
    } else if (proj.kind === 'shockwave') {
      const wave = new THREE.Mesh(this.shockwaveGeo, this.sharedMats.flameMat);
      group.add(wave);
    } else if (proj.kind === 'ice_shard') {
      const shard = new THREE.Mesh(this.iceShardGeo, this.sharedMats.iceCrystalMat);
      shard.rotation.z = -Math.PI / 2;
      group.add(shard);
    } else if (proj.kind === 'gear') {
      const gear = new THREE.Mesh(this.gearGeo, this.sharedMats.goldMat);
      group.add(gear);
    } else if (proj.kind === 'whisper' && proj.text) {
      let mat = this.whisperMatCache.get(proj.text);
      if (!mat) {
        let tex = this.whisperTexCache.get(proj.text);
        if (!tex) {
          tex = createWhisperSignTexture(proj.text, this.maxAnisotropy);
          this.whisperTexCache.set(proj.text, tex);
        }
        mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
        this.whisperMatCache.set(proj.text, mat);
      }
      const sign = new THREE.Mesh(this.whisperPlaneGeo, mat);
      group.add(sign);
    } else if (proj.kind === 'hero_wave') {
      const wave = new THREE.Mesh(this.shockwaveGeo, this.sharedMats.heroRuneMat);
      wave.scale.set(1.15, 1.45, 1.2);
      group.add(wave);
    } else if (proj.kind === 'void_beam') {
      const beam = new THREE.Mesh(this.boltProjGeo, this.sharedMats.crimsonMat);
      beam.rotation.z = Math.PI / 2;
      group.add(beam);
    } else if (proj.kind === 'ember_orb') {
      const ember = new THREE.Mesh(this.sphereProjGeo, this.sharedMats.flameMat);
      ember.scale.setScalar(1.25);
      group.add(ember);
    } else {
      const mat =
        proj.kind === 'notif'
          ? this.sharedMats.flameMat
          : proj.kind === 'beam'
            ? this.sharedMats.crystalMirrorMat
            : this.sharedMats.voidCoreMat;
      const orb = new THREE.Mesh(this.sphereProjGeo, mat);
      group.add(orb);
    }
    this.projGroup.add(group);
    return { key, obj: group };
  }

  public render(input: SceneRenderFrameInput, dtSeconds: number): void {
    if (this.contextLost || this.destroyed) return;

    const renderStart = performance.now();
    const { level, actualLength, cam, frame, shake, player, ally, boss } = input;
    const biome = getBiomeAt(level, player.x, actualLength);
    const viewMinX = cam - 220;
    const viewMaxX = cam + GAME_WIDTH + 220;

    this.scratchColorA.set(biome.sky[1]);
    this.scratchColorB.set(biome.sky[0]);
    this.scratchColorA.lerp(this.scratchColorB, 0.42);
    const wKind = biome.weather;
    if (wKind === 'storm_lightning' || wKind === 'void_rift') {
      if (frame % 230 === 19 || frame % 370 === 71) {
        this.lightningFlash = 1.0;
      }
    }
    this.lightningFlash = Math.max(0, this.lightningFlash - dtSeconds * 4.5);

    if (this.scene.background instanceof THREE.Color) {
      if (this.lightningFlash > 0.05) {
        this.scratchColorB.setHex(wKind === 'void_rift' ? 0xc084fc : 0xe0f2fe);
        this.scratchColorA.lerp(this.scratchColorB, this.lightningFlash * 0.48);
      }
      this.scene.background.lerp(this.scratchColorA, 0.09);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(this.scratchColorA, 0.09);
      const targetFog =
        wKind === 'blizzard' || wKind === 'sandstorm'
          ? 0.029
          : wKind === 'ash' || wKind === 'void_rift' || wKind === 'storm_lightning'
            ? 0.025
            : wKind === 'clear'
              ? 0.015
              : 0.02;
      this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, targetFog, 0.05);
    }

    // Dynamic biome lighting & celestial atmosphere shift
    this.scratchColorC.set(biome.top);
    this.rimLight.color.lerp(this.scratchColorC, 0.05);
    this.hemiLight.color.lerp(this.scratchColorB.set(biome.sky[0]).lerp(this.scratchColorC, 0.35), 0.05);
    this.hemiLight.groundColor.lerp(this.scratchColorA.set(biome.ground), 0.05);
    this.hemiLight.intensity =
      (this.isSoftwareGl ? 1.25 : 0.92) + this.lightningFlash * 1.35;
    if (
      biome.kind === 'lava' ||
      biome.kind === 'clockwork' ||
      biome.kind === 'home' ||
      biome.kind === 'magma_forge' ||
      biome.kind === 'steam_foundry' ||
      biome.kind === 'golden_library' ||
      biome.kind === 'ash_canyon'
    ) {
      this.keyLightTargetColor.setHex(0xffdfba);
    } else if (
      biome.kind === 'aurora' ||
      biome.kind === 'cyber_core' ||
      biome.kind === 'storm' ||
      biome.kind === 'glacier_cavern' ||
      biome.kind === 'neon_subway' ||
      biome.kind === 'crystal_palace' ||
      biome.kind === 'sky_citadel' ||
      biome.kind === 'magnetic_spire' ||
      biome.kind === 'coral_abyss'
    ) {
      this.keyLightTargetColor.setHex(0xe0f2fe);
    } else if (
      biome.kind === 'void' ||
      biome.kind === 'obsidian' ||
      biome.kind === 'shadow_web' ||
      biome.kind === 'cathedral' ||
      biome.kind === 'mushroom'
    ) {
      this.keyLightTargetColor.setHex(0xe9d5ff);
    } else {
      this.keyLightTargetColor.setHex(0xfff1dc);
    }
    this.keyLight.color.lerp(this.keyLightTargetColor, 0.05);
    if (this.celestialOrbMat) {
      this.celestialOrbMat.color.lerp(this.scratchColorC, 0.05);
    }
    if (this.skyCloudGroup) {
      this.skyCloudGroup.position.x = Math.sin(frame * 0.004) * 1.4;
    }
    if (this.horizonMistMesh && this.horizonMistMat) {
      this.horizonMistMesh.position.x = this.camTargetX;
      this.horizonMistMat.color.lerp(
        this.scratchColorA.set(biome.sky[0]).lerp(this.scratchColorC, 0.35),
        0.05
      );
      this.horizonMistMat.opacity =
        wKind === 'blizzard' || wKind === 'sandstorm' || wKind === 'aurora_mist' || wKind === 'steam'
          ? 0.44
          : 0.3;
    }
    if (this.godRaysGroup && this.godRayMat) {
      this.godRaysGroup.position.x = this.camTargetX + Math.sin(frame * 0.008) * 0.6;
      this.godRayMat.color.lerp(this.scratchColorC, 0.05);
    }
    if (this.ambientMotesInst && this.ambientMotesMat) {
      this.ambientMotesMat.color.lerp(this.scratchColorC, 0.05);
      const isRising =
        biome.kind === 'lava' ||
        biome.kind === 'magma_forge' ||
        biome.kind === 'ash_canyon' ||
        biome.kind === 'steam_foundry' ||
        biome.kind === 'obsidian' ||
        biome.kind === 'coral_abyss' ||
        biome.kind === 'void';
      const isFalling =
        biome.kind === 'aurora' ||
        biome.kind === 'glacier_cavern' ||
        biome.kind === 'storm' ||
        biome.kind === 'bamboo' ||
        biome.kind === 'sky_citadel' ||
        biome.kind === 'magnetic_spire';
      const totalMotes = this.ambientMotesInst.count;
      for (let i = 0; i < totalMotes; i++) {
        const seedX = ((i * 1.73) % 24) - 12;
        const speedY = 0.015 + (i % 4) * 0.006;
        const rawY = isRising
          ? (i * 0.7 + frame * speedY) % 8.5
          : isFalling
            ? 8.5 - ((i * 0.7 + frame * speedY) % 8.5)
            : 0.8 + ((i * 0.65) % 6.5) + Math.sin(frame * 0.035 + i) * 0.65;
        const mx = this.camTargetX + seedX + Math.sin(frame * 0.025 + i * 1.3) * 0.85;
        const mz = -3.8 + (i % 5) * 1.35;
        this.scratchDummy.position.set(mx, rawY - 0.5, mz);
        this.scratchDummy.rotation.set(frame * 0.03 + i, frame * 0.02 + i, 0);
        this.scratchDummy.scale.setScalar(0.65 + (i % 3) * 0.35);
        this.scratchDummy.updateMatrix();
        this.ambientMotesInst.setMatrixAt(i, this.scratchDummy.matrix);
      }
      this.ambientMotesInst.instanceMatrix.needsUpdate = true;
    }

    // Dynamic Climate Weather Particles (Zero-GC InstancedMesh)
    if (this.weatherInst && this.weatherMat) {
      let targetWeatherColor = 0xffffff;
      let targetOpacity = 0.52;
      let activeCount = 110;
      if (wKind === 'rain' || wKind === 'storm_lightning') {
        targetWeatherColor = wKind === 'storm_lightning' ? 0xbae6fd : 0x7dd3fc;
        targetOpacity = wKind === 'storm_lightning' ? 0.72 : 0.58;
        activeCount = wKind === 'storm_lightning' ? 150 : 120;
      } else if (wKind === 'snow' || wKind === 'blizzard') {
        targetWeatherColor = 0xe0f2fe;
        targetOpacity = wKind === 'blizzard' ? 0.78 : 0.68;
        activeCount = wKind === 'blizzard' ? 150 : 105;
      } else if (wKind === 'embers') {
        targetWeatherColor = 0xfb923c;
        targetOpacity = 0.84;
        activeCount = 120;
      } else if (wKind === 'ash') {
        targetWeatherColor = 0xcbd5e1;
        targetOpacity = 0.56;
        activeCount = 110;
      } else if (wKind === 'sandstorm') {
        targetWeatherColor = 0xd6c3a5;
        targetOpacity = 0.55;
        activeCount = 145;
      } else if (wKind === 'cyber_data') {
        targetWeatherColor = 0x2dd4bf;
        targetOpacity = 0.72;
        activeCount = 110;
      } else if (wKind === 'void_rift') {
        targetWeatherColor = 0xc084fc;
        targetOpacity = 0.72;
        activeCount = 120;
      } else if (wKind === 'petals') {
        targetWeatherColor = biome.kind === 'forest' ? 0xfb7185 : biome.kind === 'sanctuary' ? 0xfde047 : 0xa3e635;
        targetOpacity = 0.72;
        activeCount = 90;
      } else if (wKind === 'spores' || wKind === 'aurora_mist' || wKind === 'steam') {
        targetWeatherColor = wKind === 'steam' ? 0xfef3c7 : wKind === 'aurora_mist' ? 0x67e8f9 : 0xe879f9;
        targetOpacity = wKind === 'steam' ? 0.36 : 0.62;
        activeCount = 85;
      } else {
        targetWeatherColor = 0xfef3c7;
        targetOpacity = 0.28;
        activeCount = 35;
      }

      this.scratchColorC.setHex(targetWeatherColor);
      this.weatherMat.color.lerp(this.scratchColorC, 0.12);
      this.weatherMat.opacity = THREE.MathUtils.lerp(this.weatherMat.opacity, targetOpacity, 0.08);
      this.weatherInst.count = activeCount;

      const spanX = 24;
      const spanY = 10.5;
      for (let i = 0; i < activeCount; i++) {
        const s1 = (i * 1.37) % 1;
        const s2 = (i * 2.13) % 1;
        const mz = -3.2 + (i % 7) * 1.1;

        if (wKind === 'rain' || wKind === 'storm_lightning') {
          const speed = (wKind === 'storm_lightning' ? 0.28 : 0.2) + s1 * 0.09;
          const wy = spanY - ((i * 0.61 + frame * speed) % spanY) - 1.0;
          const wx =
            this.camTargetX +
            (((i * 3.17 - frame * (wKind === 'storm_lightning' ? 0.12 : 0.06)) % spanX + spanX) % spanX -
              spanX * 0.5);
          this.scratchDummy.position.set(wx, wy, mz);
          this.scratchDummy.rotation.set(0, 0, wKind === 'storm_lightning' ? -0.34 : -0.2);
          this.scratchDummy.scale.set(0.032, 0.62 + s2 * 0.28, 0.032);
        } else if (wKind === 'sandstorm') {
          const speedX = 0.26 + s1 * 0.12;
          const wx =
            this.camTargetX +
            (((i * 2.91 - frame * speedX) % spanX + spanX) % spanX - spanX * 0.5);
          const wy = 0.2 + ((i * 0.77) % 8.2) + Math.sin(frame * 0.08 + i) * 0.35;
          this.scratchDummy.position.set(wx, wy, mz);
          this.scratchDummy.rotation.set(0, 0, -0.06);
          this.scratchDummy.scale.set(0.45 + s2 * 0.35, 0.05, 0.05);
        } else if (wKind === 'blizzard' || wKind === 'snow') {
          const speedY = (wKind === 'blizzard' ? 0.11 : 0.045) + s1 * 0.03;
          const driftX = wKind === 'blizzard' ? 0.16 : 0.025;
          const wy = spanY - ((i * 0.69 + frame * speedY) % spanY) - 1.0;
          const wx =
            this.camTargetX +
            (((i * 2.71 - frame * driftX) % spanX + spanX) % spanX - spanX * 0.5) +
            Math.sin(frame * 0.04 + i) * (wKind === 'blizzard' ? 0.2 : 0.45);
          this.scratchDummy.position.set(wx, wy, mz);
          this.scratchDummy.rotation.set(frame * 0.04 + i, frame * 0.03, 0);
          this.scratchDummy.scale.setScalar(0.08 + s2 * 0.06);
        } else if (wKind === 'embers' || wKind === 'void_rift' || wKind === 'steam') {
          const speedY = (wKind === 'embers' ? 0.085 : 0.05) + s1 * 0.035;
          const wy = ((i * 0.58 + frame * speedY) % spanY) - 1.0;
          const wx = this.camTargetX + ((i * 3.13) % spanX) - spanX * 0.5 + Math.sin(frame * 0.05 + i) * 0.55;
          this.scratchDummy.position.set(wx, wy, mz);
          this.scratchDummy.rotation.set(frame * 0.05 + i, frame * 0.04, i);
          if (wKind === 'steam') {
            this.scratchDummy.scale.set(0.32, 0.2, 0.26);
          } else {
            this.scratchDummy.scale.set(0.075 + s2 * 0.05, 0.12 + s2 * 0.08, 0.075);
          }
        } else if (wKind === 'cyber_data') {
          const speedY = 0.15 + s1 * 0.08;
          const wy = spanY - ((i * 0.73 + frame * speedY) % spanY) - 1.0;
          const wx = this.camTargetX + ((i * 2.83) % spanX) - spanX * 0.5;
          this.scratchDummy.position.set(wx, wy, mz);
          this.scratchDummy.rotation.set(0, 0, 0);
          this.scratchDummy.scale.set(0.045, 0.44 + s2 * 0.24, 0.045);
        } else {
          // ash, petals, spores, aurora_mist, clear
          const fall = wKind === 'ash' || wKind === 'petals';
          const speedY = (fall ? 0.04 : 0.018) + s1 * 0.022;
          const wy = fall
            ? spanY - ((i * 0.67 + frame * speedY) % spanY) - 1.0
            : 0.6 + ((i * 0.65) % 7.2) + Math.sin(frame * 0.03 + i) * 0.75;
          const wx =
            this.camTargetX +
            (((i * 2.49 + Math.sin(frame * 0.025 + i) * 1.1) % spanX + spanX) % spanX - spanX * 0.5);
          this.scratchDummy.position.set(wx, wy, mz);
          this.scratchDummy.rotation.set(frame * 0.04 + i, frame * 0.03 + i, Math.sin(frame * 0.05 + i) * 0.5);
          if (wKind === 'petals') {
            this.scratchDummy.scale.set(0.14, 0.045, 0.11);
          } else if (wKind === 'aurora_mist') {
            this.scratchDummy.scale.set(0.28, 0.08, 0.14);
          } else {
            this.scratchDummy.scale.setScalar(0.075 + s2 * 0.045);
          }
        }
        this.scratchDummy.updateMatrix();
        this.weatherInst.setMatrixAt(i, this.scratchDummy.matrix);
      }
      this.weatherInst.instanceMatrix.needsUpdate = true;
    }

    for (let i = 0; i < input.platforms.length; i++) {
      const plat = input.platforms[i];
      const meshGroup = this.platformMeshes.get(plat);
      if (!meshGroup) continue;

      if (plat.crumble && plat.crumbleState === 'gone') {
        meshGroup.visible = false;
        continue;
      }

      const inView = plat.x + plat.w >= viewMinX && plat.x <= viewMaxX;
      meshGroup.visible = inView;
      if (!inView) continue;

      if (plat.moveX || plat.moveY || (plat.crumble && plat.crumbleState === 'shaking')) {
        let cx = toWorldX(plat.x + plat.w * 0.5);
        let cy = toWorldY(plat.y + plat.h * 0.5);
        if (plat.crumble && plat.crumbleState === 'shaking') {
          cx += (Math.random() - 0.5) * 0.1;
          cy += (Math.random() - 0.5) * 0.06;
        }
        meshGroup.position.set(cx, cy, 0);
      }
    }

    for (let i = 0; i < input.collectibles.length; i++) {
      const col = input.collectibles[i];
      const mesh = this.collectibleMeshes.get(col);
      if (!mesh) continue;
      if (col.collected || col.x < viewMinX || col.x > viewMaxX) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.y = toWorldY(col.y + 9) + Math.sin(frame * 0.08 + col.bobOffset) * 0.14;
      mesh.rotation.y += dtSeconds * 2.2;
    }

    if (input.checkpoint && this.checkpointLightMesh) {
      const mat = this.checkpointLightMesh.material as THREE.MeshStandardMaterial;
      if (input.checkpoint.activated) {
        mat.color.setHex(0x4ade80);
        mat.emissive.setHex(0x22c55e);
        mat.emissiveIntensity = 1.65;
        if (this.checkpointBeamMesh) {
          this.checkpointBeamMesh.visible = true;
          this.sharedMats.beaconBeamMat.opacity = 0.18 + Math.sin(frame * 0.08) * 0.06;
        }
      }
      this.checkpointLightMesh.rotation.y += dtSeconds * 1.4;
    }
    if (this.goalRingMesh) {
      this.goalRingMesh.rotation.z += dtSeconds * 1.6;
    }
    if (this.goalDiscMesh) {
      this.goalDiscMesh.scale.setScalar(0.94 + Math.sin(frame * 0.1) * 0.06);
    }
    if (this.celestialOrb) {
      this.celestialOrb.position.x = this.camTargetX + 3.2;
    }
    if (this.celestialHalo) {
      this.celestialHalo.position.x = this.camTargetX + 3.2;
      this.celestialHalo.scale.setScalar(1 + Math.sin(frame * 0.03) * 0.04);
    }
    for (let i = 0; i < this.voidBgRings.length; i++) {
      this.voidBgRings[i].rotation.z += dtSeconds * (i % 2 === 0 ? 0.35 : -0.25);
    }

    // Hero Rig (Smooth 3D turning, double-jump flip, 3-hit combo slash, holstered/drawn bow, animated ribbons & skirt)
    const heroX = toWorldX(player.x + player.w * 0.5);
    const heroY = toWorldY(player.y + player.h);
    this.heroRig.root.position.set(heroX, heroY, 0);
    const heroHeightAboveFloor = Math.max(0, heroY);
    this.heroRig.contactShadow.position.y = -Math.min(1.1, heroHeightAboveFloor * 0.35) + 0.02;
    this.heroRig.contactShadow.scale.setScalar(Math.max(0.42, 1 - heroHeightAboveFloor * 0.14));

    const targetYaw = player.facing > 0 ? 0 : Math.PI;
    this.heroRig.facingYaw = THREE.MathUtils.damp(this.heroRig.facingYaw, targetYaw, 26, dtSeconds);
    this.heroRig.bodyGroup.rotation.y = this.heroRig.facingYaw;
    const isTransformBurst = player.transformTimer > 0;
    const isPhase2Active = Boolean(
      player.phase2 || isTransformBurst || (input.storyActive && input.storyHeroPose === 'phase2')
    );
    const p2BodyBoost = isPhase2Active ? 1.1 : 1.0;
    const transformPulse = isTransformBurst
      ? 1 + Math.sin((1 - player.transformTimer / 28) * Math.PI) * 0.18
      : 1;
    this.heroRig.bodyGroup.scale.set(
      player.squashX * p2BodyBoost * transformPulse,
      player.squashY * p2BodyBoost * transformPulse,
      p2BodyBoost * transformPulse
    );
    const isReviving = player.reviveState !== 'none';
    this.heroRig.bodyGroup.visible =
      isReviving || !(player.inv > 0 && Math.floor(player.inv / 3) % 2 === 0);

    // Mid-air double-jump spin flip (exactly 1 crisp 360 flip)
    if (player.grounded || player.airJumps > 0) {
      this.heroRig.didAirFlip = false;
      this.heroRig.flipAngle = 0;
    } else if (!this.heroRig.didAirFlip) {
      this.heroRig.flipAngle -= dtSeconds * 19;
      if (this.heroRig.flipAngle <= -Math.PI * 2) {
        this.heroRig.flipAngle = 0;
        this.heroRig.didAirFlip = true;
      }
    }
    this.heroRig.upperBodyGroup.rotation.x = 0;

    const speedNorm = Math.min(1, Math.abs(player.vx) / 4.4);
    const isDashing = player.dashTimer > 0;
    const landDip = player.landTimer > 0 ? Math.sin((player.landTimer / 8) * Math.PI) * 0.08 : 0;

    const storyPose = input.storyActive ? input.storyHeroPose : undefined;
    const heroSpeaking = Boolean(input.storyActive && input.storySpeaker === 'G2fango');

    // Upper-body breathing idle, ribcage inhale/exhale, landing crouch & dynamic sprint/dash lean + story poses
    if (!isReviving && !isDashing) {
      const breath = 1 + Math.sin(frame * 0.08) * 0.018;
      this.heroRig.torsoMesh.scale.set(1 + (breath - 1) * 0.55, breath, 1 + (breath - 1) * 1.15);
    } else {
      this.heroRig.torsoMesh.scale.setScalar(1);
    }

    if (storyPose === 'kneel') {
      this.heroRig.upperBodyGroup.rotation.z = -0.34;
      this.heroRig.upperBodyGroup.position.y = 0.34;
    } else if (storyPose === 'salute' || storyPose === 'phase2') {
      this.heroRig.upperBodyGroup.rotation.z = 0.06;
      this.heroRig.upperBodyGroup.position.y = 0.51 + Math.sin(frame * 0.09) * 0.035;
    } else if (isDashing) {
      this.heroRig.upperBodyGroup.rotation.z = -0.45;
      this.heroRig.upperBodyGroup.position.y = 0.45;
    } else if (Math.abs(this.heroRig.flipAngle) > 0.08) {
      this.heroRig.upperBodyGroup.rotation.z = this.heroRig.flipAngle;
      this.heroRig.upperBodyGroup.position.y = 0.48;
    } else {
      this.heroRig.upperBodyGroup.rotation.z = -0.18 * speedNorm - landDip * 1.4;
      this.heroRig.upperBodyGroup.position.y =
        0.48 - landDip + (player.grounded ? Math.sin(frame * 0.08) * 0.025 : 0);
    }
    this.heroRig.headGroup.rotation.z =
      (storyPose === 'kneel' ? -0.24 : 0.08 * speedNorm + (player.bowAnim > 0 ? 0.06 : 0)) +
      (heroSpeaking ? Math.sin(frame * 0.16) * 0.045 : 0);
    this.heroRig.headGroup.rotation.y =
      player.atkAnim > 0 ? -0.14 : heroSpeaking ? Math.sin(frame * 0.11) * 0.075 : Math.sin(frame * 0.04) * 0.04;

    // Multi-joint Leg + Knee Articulation, Off-Arm Elbow Flexion & Tunic Coattail Flaps
    if (storyPose === 'kneel') {
      this.heroRig.legL.rotation.z = 0.85;
      this.heroRig.kneeL.rotation.z = -1.35;
      this.heroRig.legR.rotation.z = -0.55;
      this.heroRig.kneeR.rotation.z = -1.05;
      this.heroRig.offArmPivot.rotation.z = -0.25;
      this.heroRig.offForearmPivot.rotation.z = 0.5;
      this.heroRig.skirtFront.rotation.z = 0.42;
      this.heroRig.skirtBack.rotation.z = -0.22;
    } else if (isDashing) {
      this.heroRig.legL.rotation.z = 0.45;
      this.heroRig.kneeL.rotation.z = -0.65;
      this.heroRig.legR.rotation.z = -0.68;
      this.heroRig.kneeR.rotation.z = -0.35;
      this.heroRig.offArmPivot.rotation.z = -0.75;
      this.heroRig.offForearmPivot.rotation.z = 0.45;
      this.heroRig.skirtFront.rotation.z = 0.34;
      this.heroRig.skirtBack.rotation.z = -0.48;
    } else if (player.grounded) {
      const stride = Math.sin(frame * 0.38) * 0.68 * speedNorm;
      const kneePhase = frame * 0.38 - 0.7;
      this.heroRig.legL.rotation.z = stride;
      this.heroRig.kneeL.rotation.z =
        -Math.max(0, Math.sin(kneePhase)) * 0.95 * speedNorm - landDip * 2.2;
      this.heroRig.legR.rotation.z = -stride;
      this.heroRig.kneeR.rotation.z =
        -Math.max(0, -Math.sin(kneePhase)) * 0.95 * speedNorm - landDip * 2.2;
      this.heroRig.offArmPivot.rotation.z =
        storyPose === 'salute' ? 0.55 : -stride * 0.85;
      this.heroRig.offForearmPivot.rotation.z = 0.35 + Math.max(0, -stride) * 0.55;
      this.heroRig.skirtFront.rotation.z = 0.12 + Math.max(0, stride * 0.35);
      this.heroRig.skirtBack.rotation.z = -0.14 - speedNorm * 0.25 - Math.abs(stride) * 0.25;
    } else if (player.vy < 0) {
      this.heroRig.legL.rotation.z = 0.58;
      this.heroRig.kneeL.rotation.z = -0.78;
      this.heroRig.legR.rotation.z = -0.28;
      this.heroRig.kneeR.rotation.z = -0.45;
      this.heroRig.offArmPivot.rotation.z = 0.72;
      this.heroRig.offForearmPivot.rotation.z = 0.55;
      this.heroRig.skirtFront.rotation.z = 0.26;
      this.heroRig.skirtBack.rotation.z = -0.36;
    } else {
      this.heroRig.legL.rotation.z = 0.32;
      this.heroRig.kneeL.rotation.z = -0.22;
      this.heroRig.legR.rotation.z = -0.44;
      this.heroRig.kneeR.rotation.z = -0.58;
      this.heroRig.offArmPivot.rotation.z = 0.55;
      this.heroRig.offForearmPivot.rotation.z = 0.42;
      this.heroRig.skirtFront.rotation.z = 0.38;
      this.heroRig.skirtBack.rotation.z = -0.44;
    }

    // Animated dual-joint headband ribbons & hierarchical 4-segment draped crimson cloak
    const windSpeed = isDashing || isPhase2Active ? 0.72 : 0.14 + speedNorm * 0.44;
    const ribbonDroop = (1 - Math.min(1, windSpeed * 1.4)) * 0.42;
    const ribbonPhase = frame * (0.28 + speedNorm * 0.18);
    const ribbonFlutter = Math.sin(ribbonPhase) * (0.14 + speedNorm * 0.2);
    this.heroRig.ribbonL.rotation.z = ribbonDroop + ribbonFlutter * 0.7;
    this.heroRig.ribbonL2.rotation.z =
      -ribbonDroop * 0.35 + Math.sin(ribbonPhase - 1.1) * (0.16 + speedNorm * 0.24);
    this.heroRig.ribbonR.rotation.z = ribbonDroop + 0.05 - ribbonFlutter * 0.65;
    this.heroRig.ribbonR2.rotation.z =
      -ribbonDroop * 0.3 - Math.sin(ribbonPhase - 1.0) * (0.15 + speedNorm * 0.22);

    this.heroRig.capeSegs[0].rotation.z =
      -0.24 - (isDashing ? 0.78 : isPhase2Active ? 0.48 : speedNorm * 0.54) + Math.sin(frame * 0.18) * 0.04;
    for (let i = 1; i < this.heroRig.capeSegs.length; i++) {
      this.heroRig.capeSegs[i].rotation.z =
        -0.05 -
        speedNorm * 0.06 +
        Math.sin(frame * (0.2 + speedNorm * 0.08) - i * 0.95) * (0.06 + speedNorm * 0.065);
    }

    // Hero Phase 2 Wings, Crown, Halo & Orbiting Runes Animation
    this.heroRig.phase2Group.visible = isPhase2Active;
    for (let i = 0; i < this.heroRig.phase2Wings.length; i++) {
      const w = this.heroRig.phase2Wings[i];
      w.visible = isPhase2Active;
      if (isPhase2Active) {
        const side = i < 3 ? -1 : 1;
        const tier = i % 3;
        const flap = Math.sin(frame * 0.22 - tier * 0.45) * 0.16;
        w.rotation.y = side * (0.48 - tier * 0.08 + flap);
        w.rotation.z = 0.44 - tier * 0.28 + Math.cos(frame * 0.18) * 0.06;
      }
    }
    if (isPhase2Active) {
      this.heroRig.phase2HaloRing.rotation.z += dtSeconds * 2.8;
      this.heroRig.phase2HaloRing.scale.setScalar(1 + Math.sin(frame * 0.15) * 0.08);
      this.heroRig.phase2Crown.rotation.z -= dtSeconds * 3.4;
      this.heroRig.phase2Crown.position.y = 0.98 + Math.sin(frame * 0.14) * 0.04;
      for (let i = 0; i < this.heroRig.phase2Orbs.length; i++) {
        const ang = frame * 0.095 + (i * Math.PI * 2) / this.heroRig.phase2Orbs.length;
        this.heroRig.phase2Orbs[i].position.set(
          Math.cos(ang) * 0.64,
          0.35 + Math.sin(ang * 2) * 0.22,
          Math.sin(ang) * 0.64
        );
        this.heroRig.phase2Orbs[i].rotation.y += dtSeconds * 4.5;
      }
    }

    // Sword Beam Aura, Phase 2 Astral Blade, Solar Blade tint & Eye Battle Flare
    const isSolar = (input.solarBladeLv ?? 0) > 0;
    const isFinisher = player.atkAnim > 0 && player.atkComboStep === 2;
    const beamCharged =
      isPhase2Active || player.hp === player.maxHp || player.shield || isFinisher || isSolar;
    this.heroRig.swordBladeMesh.material = isPhase2Active
      ? this.sharedMats.astralBladeMat
      : isSolar
        ? this.sharedMats.solarGlowMat
        : this.sharedMats.swordGlowMat;
    this.heroRig.swordAuraMesh.visible = beamCharged;
    if (beamCharged) {
      const auraPulse =
        (isPhase2Active ? 1.42 : isFinisher ? 1.35 : 1.0) + Math.sin(frame * 0.25) * 0.14;
      this.heroRig.swordAuraMesh.scale.set(1.4 * auraPulse, 1.05 * auraPulse, 2.25);
      this.heroRig.swordAuraMat.color.setHex(
        isPhase2Active ? 0xfef08a : isSolar ? 0xfb923c : 0x67e8f9
      );
    }
    const eyeFlareScale = isPhase2Active ? 1.28 : isDashing || isFinisher ? 1.18 : 1.0;
    for (const pupil of this.heroRig.eyePupils) {
      pupil.scale.set(1, eyeFlareScale, eyeFlareScale);
    }
    const targetIrisMat = isPhase2Active
      ? this.sharedMats.heroIrisPhase2Mat
      : this.sharedMats.heroIrisNormalMat;
    for (const iris of this.heroRig.irisMeshes) {
      if (iris.material !== targetIrisMat) {
        iris.material = targetIrisMat;
      }
    }
    const isFocusedBrow =
      player.atkAnim > 0 || player.slamAirborne || player.bowAnim > 0 || isDashing || isPhase2Active;
    const browY = isFocusedBrow ? 0.249 : heroSpeaking ? 0.26 + Math.sin(frame * 0.16) * 0.004 : 0.256;
    const browRotZ = isFocusedBrow ? -0.16 : 0.02;
    for (const brow of this.heroRig.eyebrows) {
      brow.position.y = browY;
      brow.rotation.z = browRotZ;
    }
    const blinkCycle = frame % 210;
    const isBlinking = !isPhase2Active && blinkCycle >= 203 && blinkCycle <= 207;
    const eyelidScaleY = isBlinking
      ? 1.05
      : player.atkAnim > 0 || player.slamAirborne || player.bowAnim > 0
        ? 0.34
        : 0.12;
    for (const lid of this.heroRig.eyelids) {
      lid.scale.y = eyelidScaleY;
    }

    // 3-Hit Sword Combo Swing, Story Cutscene Sword Poses & Crescent Slash VFX
    if (player.slamAirborne) {
      this.heroRig.swordArmPivot.rotation.z = -2.35;
      this.heroRig.swordForearmPivot.rotation.z = 0.25;
      this.heroRig.upperBodyGroup.rotation.z = -0.35;
      this.heroRig.upperBodyGroup.rotation.y = 0;
      this.heroRig.slashArcMesh.visible = false;
      this.heroRig.slashOuterMesh.visible = false;
    } else if (player.atkAnim > 0) {
      const prog = 1 - player.atkAnim / 9;
      const comboStep = player.atkComboStep;
      const swingStart = comboStep === 1 ? -1.4 : 1.45;
      const swingEnd = comboStep === 1 ? 1.55 : -1.75;
      this.heroRig.swordArmPivot.rotation.z = THREE.MathUtils.lerp(swingStart, swingEnd, prog);
      this.heroRig.swordForearmPivot.rotation.z = 0.35 * Math.sin(prog * Math.PI);
      if (comboStep === 2) {
        this.heroRig.upperBodyGroup.rotation.z -= 0.2 * Math.sin(prog * Math.PI);
        this.heroRig.upperBodyGroup.rotation.y = prog * Math.PI * 2;
      } else {
        this.heroRig.upperBodyGroup.rotation.y =
          THREE.MathUtils.lerp(comboStep === 1 ? -0.35 : 0.35, comboStep === 1 ? 0.38 : -0.38, prog);
      }

      this.heroRig.slashArcMesh.visible = true;
      this.heroRig.slashArcMesh.rotation.x = comboStep === 1 ? 0.45 : comboStep === 2 ? -0.35 : 0;
      this.heroRig.slashArcMesh.rotation.z = THREE.MathUtils.lerp(
        comboStep === 1 ? -0.75 : 0.68,
        comboStep === 1 ? 0.85 : -0.9,
        prog
      );
      const comboScale = (comboStep === 2 ? 1.28 : 0.98) * (isPhase2Active ? 1.22 : 1);
      this.heroRig.slashArcMesh.scale.setScalar(comboScale + Math.sin(prog * Math.PI) * 0.42);
      this.heroRig.slashArcMat.color.setHex(
        isPhase2Active
          ? 0xfef08a
          : isSolar
            ? 0xfb923c
            : comboStep === 2
              ? 0xfef08a
              : 0x67e8f9
      );
      this.heroRig.slashArcMat.opacity = (1 - prog * 0.75) * 0.94;

      this.heroRig.slashOuterMesh.visible = comboStep === 2 || isSolar || isPhase2Active;
      if (comboStep === 2 || isSolar || isPhase2Active) {
        this.heroRig.slashOuterMesh.rotation.z = this.heroRig.slashArcMesh.rotation.z;
        this.heroRig.slashOuterMesh.scale.setScalar(
          (comboStep === 2 || isPhase2Active ? 1.32 : 1.08) + Math.sin(prog * Math.PI) * 0.42
        );
        this.heroRig.slashOuterMat.opacity = (1 - prog * 0.7) * 0.85;
      }
    } else if (storyPose === 'salute' || storyPose === 'phase2') {
      this.heroRig.upperBodyGroup.rotation.y = THREE.MathUtils.damp(
        this.heroRig.upperBodyGroup.rotation.y,
        0.18,
        12,
        dtSeconds
      );
      this.heroRig.swordArmPivot.rotation.z = 1.18 + Math.sin(frame * 0.08) * 0.06;
      this.heroRig.swordForearmPivot.rotation.z = 0.24;
      this.heroRig.slashArcMesh.visible = false;
      this.heroRig.slashOuterMesh.visible = false;
    } else if (storyPose === 'ready') {
      this.heroRig.upperBodyGroup.rotation.y = THREE.MathUtils.damp(
        this.heroRig.upperBodyGroup.rotation.y,
        -0.12,
        12,
        dtSeconds
      );
      this.heroRig.swordArmPivot.rotation.z = 0.52 + Math.sin(frame * 0.09) * 0.05;
      this.heroRig.swordForearmPivot.rotation.z = 0.42;
      this.heroRig.slashArcMesh.visible = false;
      this.heroRig.slashOuterMesh.visible = false;
    } else {
      this.heroRig.upperBodyGroup.rotation.y = THREE.MathUtils.damp(
        this.heroRig.upperBodyGroup.rotation.y,
        0,
        18,
        dtSeconds
      );
      this.heroRig.swordArmPivot.rotation.z =
        -0.18 - speedNorm * 0.32 + Math.sin(frame * 0.08) * 0.05;
      this.heroRig.swordForearmPivot.rotation.z =
        0.58 + speedNorm * 0.25 + Math.sin(frame * 0.08) * 0.04;
      this.heroRig.slashArcMesh.visible = false;
      this.heroRig.slashOuterMesh.visible = false;
    }

    // Hero Shatter & Magnetic Reassembly Animation (Extra Life Revival)
    if (isReviving) {
      // reviveTimer goes 115 -> 0 (shattering: 115..56, reassembling: 55..0)
      const scatter =
        player.reviveState === 'shattering'
          ? Math.min(1, Math.sqrt(Math.max(0, (115 - player.reviveTimer) / 30)))
          : Math.pow(Math.max(0, player.reviveTimer / 55), 1.65);

      this.heroRig.slashArcMesh.visible = false;
      this.heroRig.slashOuterMesh.visible = false;
      this.heroRig.upperBodyGroup.rotation.set(0, 0, -scatter * 0.28);
      this.heroRig.upperBodyGroup.position.set(0, 0.48 - scatter * 0.22, 0);

      // Scatter individual hero parts outward onto the ground & pull them magnetically back together
      this.heroRig.headGroup.position.set(-scatter * 0.72, 0.54 - scatter * 0.46, scatter * 0.32);
      this.heroRig.headGroup.rotation.set(scatter * 0.85, scatter * 1.4, scatter * 1.65);

      this.heroRig.torsoMesh.position.set(scatter * 0.14, -scatter * 0.16, -scatter * 0.18);
      this.heroRig.torsoMesh.rotation.set(scatter * 0.55, 0, -scatter * 0.72);

      this.heroRig.legL.position.set(-scatter * 0.58, 0.48 - scatter * 0.34, 0.125 + scatter * 0.46);
      this.heroRig.legL.rotation.set(scatter * 0.7, 0, scatter * 1.45);
      this.heroRig.legR.position.set(scatter * 0.52, 0.48 - scatter * 0.34, -0.125 - scatter * 0.42);
      this.heroRig.legR.rotation.set(-scatter * 0.65, 0, -scatter * 1.35);

      this.heroRig.swordArmPivot.position.set(0.06 + scatter * 0.86, 0.42 - scatter * 0.25, 0.285 + scatter * 0.44);
      this.heroRig.swordArmPivot.rotation.set(scatter * 0.9, scatter * 0.8, -1.6 * scatter);

      this.heroRig.offArmPivot.position.set(0.04 - scatter * 0.84, 0.42 - scatter * 0.28, -0.295 - scatter * 0.42);
      this.heroRig.offArmPivot.rotation.set(-scatter * 0.85, -scatter * 0.7, 1.55 * scatter);

      this.heroRig.swordGroup.position.set(0.09 + scatter * 0.78, -0.155 - scatter * 0.24, scatter * 0.25);
      this.heroRig.swordGroup.rotation.set(scatter * 1.3, scatter * 2.2, -0.52 - scatter * 1.8);

      this.heroRig.capeSegs[0].position.set(-0.02 - scatter * 0.65, 0.48 - scatter * 0.32, scatter * 0.18);
      this.heroRig.capeSegs[0].rotation.z = -0.28 - scatter * 1.15;

      this.heroRig.reviveRingMesh.visible = true;
      this.heroRig.reviveRingMesh.rotation.z += dtSeconds * (player.reviveState === 'reassembling' ? 8.5 : 3.2);
      const ringScale =
        player.reviveState === 'shattering'
          ? 0.6 + scatter * 1.45
          : 0.45 + scatter * 1.65;
      this.heroRig.reviveRingMesh.scale.setScalar(ringScale);
      this.heroRig.reviveRingMesh.position.y = 0.52 + (1 - scatter) * 0.25;
      this.heroRig.reviveRingMat.opacity = player.reviveState === 'reassembling' ? 0.95 : 0.75;
    } else {
      // Exact rest reset so normal movement & combat never keep scatter offsets
      this.heroRig.headGroup.position.set(0, 0.54, 0);
      this.heroRig.headGroup.rotation.x = 0;
      this.heroRig.torsoMesh.position.set(0, 0, 0);
      this.heroRig.torsoMesh.rotation.set(0, 0, 0);
      this.heroRig.legL.position.set(0, 0.48, 0.125);
      this.heroRig.legL.rotation.x = 0;
      this.heroRig.legR.position.set(0, 0.48, -0.125);
      this.heroRig.legR.rotation.x = 0;
      this.heroRig.swordArmPivot.position.set(0.06, 0.42, 0.285);
      this.heroRig.swordArmPivot.rotation.x = 0;
      this.heroRig.swordArmPivot.rotation.y = 0;
      this.heroRig.offArmPivot.position.set(0.04, 0.42, -0.295);
      this.heroRig.offArmPivot.rotation.x = 0;
      this.heroRig.offArmPivot.rotation.y = 0;
      this.heroRig.swordGroup.position.set(0.09, -0.155, 0);
      this.heroRig.swordGroup.rotation.set(0, 0, -0.52);
      this.heroRig.capeSegs[0].position.set(-0.02, 0.48, 0);
      this.heroRig.reviveRingMesh.visible = false;
    }

    // Heroic Battle Foot Aura Ring
    this.heroRig.heroAuraRing.rotation.z += dtSeconds * (isPhase2Active || isDashing || isFinisher ? 5.8 : 1.8);
    const auraScale =
      (isPhase2Active ? 1.55 : isDashing || isFinisher || player.slamTimer > 0 ? 1.38 : 0.95) +
      Math.sin(frame * 0.14) * 0.08;
    this.heroRig.heroAuraRing.scale.setScalar(auraScale);
    this.heroRig.heroAuraMat.color.setHex(
      isReviving
        ? 0xfef08a
        : isPhase2Active
          ? 0xfef08a
          : player.slamTimer > 0
            ? 0xc084fc
            : isSolar
              ? 0xf97316
              : isFinisher
                ? 0xfde047
                : player.extraLives > 0
                  ? 0x38bdf8
                  : 0x64748b
    );
    this.heroRig.heroAuraMat.opacity =
      isReviving || isPhase2Active || isDashing || isFinisher || player.slamTimer > 0 || beamCharged
        ? 0.72
        : 0.28;

    if (player.humorWaveTimer > 0) {
      const hProg = 1 - player.humorWaveTimer / 18;
      this.heroRig.humorWaveMesh.visible = true;
      this.heroRig.humorWaveMesh.scale.setScalar(0.6 + hProg * 7.8);
      this.heroRig.humorWaveMat.opacity = Math.max(0, (1 - hProg) * 0.88);
      this.heroRig.humorDomeMesh.visible = true;
      this.heroRig.humorDomeMesh.scale.setScalar(0.45 + hProg * 4.4);
      this.heroRig.humorDomeMat.opacity = Math.max(0, (1 - hProg) * 0.34);
    } else {
      this.heroRig.humorWaveMesh.visible = false;
      this.heroRig.humorDomeMesh.visible = false;
    }

    if (player.slamTimer > 0) {
      const sProg = 1 - player.slamTimer / 20;
      this.heroRig.slamWaveMesh.visible = true;
      this.heroRig.slamWaveMesh.scale.setScalar(0.8 + sProg * 5.6);
      this.heroRig.slamWaveMat.opacity = Math.max(0, (1 - sProg) * 0.94);
      this.heroRig.slamDomeMesh.visible = true;
      this.heroRig.slamDomeMesh.scale.setScalar(0.5 + sProg * 3.9);
      this.heroRig.slamDomeMat.opacity = Math.max(0, (1 - sProg) * 0.38);
    } else {
      this.heroRig.slamWaveMesh.visible = false;
      this.heroRig.slamDomeMesh.visible = false;
    }

    // Holstered Bow on Back vs Drawn Bow Aiming Stance
    if (player.bowAnim > 0 && !isReviving) {
      this.heroRig.bowHolster.visible = false;
      this.heroRig.offArmPivot.visible = false;
      this.heroRig.bowArmPivot.visible = true;
      this.heroRig.bowArmPivot.rotation.z = player.bowAnim > 6 ? 0.14 : 0.02;
      this.heroRig.bowArrow.visible = player.bowAnim > 5;
    } else {
      this.heroRig.bowHolster.visible = true;
      this.heroRig.offArmPivot.visible = true;
      this.heroRig.bowArmPivot.visible = false;
      this.heroRig.bowArrow.visible = false;
    }

    this.heroRig.shieldGroup.visible = player.shield && !isReviving;
    if (player.shield) {
      this.heroRig.shieldRing.rotation.z += dtSeconds * 2.4;
      this.heroRig.shieldRing.rotation.y += dtSeconds * 1.1;
      this.heroRig.shieldRing2.rotation.z -= dtSeconds * 1.8;
      this.heroRig.shieldRing2.rotation.x += dtSeconds * 0.9;
      this.heroRig.shieldInnerDome.rotation.y += dtSeconds * 0.7;
      this.heroRig.shieldInnerDome.rotation.x -= dtSeconds * 0.45;
    }

    for (let i = 0; i < this.dashGhostPool.length; i++) {
      const ghostObj = this.dashGhostPool[i];
      const ghostData = player.dashTrail[i];
      if (!ghostData) {
        ghostObj.visible = false;
      } else {
        ghostObj.visible = true;
        ghostObj.position.set(
          toWorldX(ghostData.x + player.w * 0.5),
          toWorldY(ghostData.y + player.h),
          -0.05
        );
        ghostObj.rotation.y = ghostData.facing > 0 ? 0 : Math.PI;
        const m = (ghostObj.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
        m.color.setHex(isPhase2Active ? 0xfef08a : 0x38e1ff);
        m.opacity = ghostData.alpha * 0.68;
      }
    }

    // Ally Rig ("Ada" — Sculpted Articulated Fairy Guardian)
    this.allyRig.root.visible = !ally.gone;
    if (!ally.gone) {
      const allyX = toWorldX(ally.x + 8);
      const allyY = toWorldY(ally.y + 8);
      const allySpeaking = Boolean(input.storyActive && input.storySpeaker === 'Ada');
      const isCasting = ally.zapTimer > 0 || ally.healTimer > 0 || ally.novaTimer > 0;
      const targetAllyYaw =
        ally.zapTimer > 0 && ally.target
          ? ally.target.x >= ally.x + 8
            ? 0
            : Math.PI
          : player.facing >= 0
            ? 0
            : Math.PI;
      this.allyRig.facingYaw = THREE.MathUtils.damp(
        this.allyRig.facingYaw,
        targetAllyYaw,
        14,
        dtSeconds
      );

      this.allyRig.root.position.set(allyX, allyY, 0.35);
      this.allyRig.bodyGroup.rotation.y = this.allyRig.facingYaw;
      this.allyRig.bodyGroup.position.y =
        Math.sin(frame * 0.09) * 0.045 + (allySpeaking ? Math.sin(frame * 0.2) * 0.028 : 0);
      const glideDelta = Math.max(-0.26, Math.min(0.26, (player.x - 40 * player.facing - ally.x) * 0.005));
      this.allyRig.bodyGroup.rotation.z = allySpeaking
        ? 0.07
        : -Math.abs(glideDelta) * 0.65;

      this.allyRig.core.scale.setScalar(
        (ally.empowered ? 1.22 : 1) + Math.sin(frame * 0.14) * 0.1
      );
      this.allyRig.dressSkirt.rotation.y += dtSeconds * 0.85;
      const skirtRipple = Math.sin(frame * 0.14) * 0.045;
      this.allyRig.dressSkirt.scale.set(1 + skirtRipple, 1, 1 - skirtRipple * 0.6);

      // Periodic Fairy Eye Blinking + Expressive Head Nod
      const allyBlinkCycle = (frame + 82) % 185;
      const allyBlink = allyBlinkCycle >= 179 && allyBlinkCycle <= 183;
      const allyLidScaleY = allyBlink ? 1.05 : isCasting ? 0.24 : 0.12;
      for (const lid of this.allyRig.eyelids) {
        lid.scale.y = allyLidScaleY;
      }
      this.allyRig.headGroup.rotation.z = allySpeaking
        ? Math.sin(frame * 0.18) * 0.085
        : Math.sin(frame * 0.06) * 0.04;
      this.allyRig.headGroup.rotation.y = allySpeaking ? Math.sin(frame * 0.12) * 0.11 : 0;

      // Flowing Emerald Twin Hair Tails
      const hairWind = Math.sin(frame * 0.11) * 0.14 - Math.abs(glideDelta) * 0.65;
      this.allyRig.hairTailL.rotation.z = -0.1 + hairWind;
      this.allyRig.hairTailR.rotation.z = -0.1 + Math.sin(frame * 0.11 + 0.85) * 0.14 - Math.abs(glideDelta) * 0.65;

      // Articulated Star-Wand & Off-Arm Casting Gestures
      if (isCasting) {
        this.allyRig.wandArmPivot.rotation.z = 1.18 + Math.sin(frame * 0.36) * 0.15;
        this.allyRig.offArmPivot.rotation.z = 0.52;
      } else if (allySpeaking) {
        this.allyRig.wandArmPivot.rotation.z = 0.72 + Math.sin(frame * 0.18) * 0.24;
        this.allyRig.offArmPivot.rotation.z = 0.24 + Math.cos(frame * 0.16) * 0.14;
      } else {
        this.allyRig.wandArmPivot.rotation.z = 0.22 + Math.sin(frame * 0.08) * 0.08;
        this.allyRig.offArmPivot.rotation.z = -0.14 + Math.cos(frame * 0.08) * 0.08;
      }
      this.allyRig.wandOrb.rotation.y += dtSeconds * (isCasting || ally.empowered ? 5.2 : 2.6);
      this.allyRig.wandOrb.scale.setScalar(
        (isCasting || ally.empowered ? 1.38 : 1.0) + Math.sin(frame * 0.24) * 0.16
      );

      this.allyRig.halo.rotation.z += dtSeconds * (ally.empowered ? 5.2 : 3.5);
      this.allyRig.halo2.rotation.x += dtSeconds * 2.1;
      this.allyRig.halo2.rotation.y -= dtSeconds * 2.6;
      this.allyRig.auraFloorRing.rotation.z += dtSeconds * (ally.empowered ? 3.2 : 1.6);
      this.allyRig.auraFloorRing.scale.setScalar(
        (ally.empowered ? 1.28 : 0.92) + Math.sin(frame * 0.12) * 0.08
      );

      for (let i = 0; i < this.allyRig.motes.length; i++) {
        const ang = frame * 0.08 + (i * Math.PI * 2) / 3;
        this.allyRig.motes[i].position.set(
          Math.cos(ang) * 0.48,
          Math.sin(ang * 1.5) * 0.24,
          Math.sin(ang) * 0.48
        );
      }

      // 4 Curved Iridescent Butterfly Wings Figure-8 Flutter
      const wingFreq = ally.empowered || isCasting ? 0.65 : 0.46;
      const flap = Math.sin(frame * wingFreq) * 0.48;
      const pitchTwist = Math.cos(frame * wingFreq) * 0.12;
      this.allyRig.wings[0].rotation.y = 0.42 + flap;
      this.allyRig.wings[0].rotation.z = pitchTwist;
      this.allyRig.wings[1].rotation.y = -0.42 - flap;
      this.allyRig.wings[1].rotation.z = pitchTwist;
      this.allyRig.wings[2].rotation.y = 0.3 + flap * 0.82;
      this.allyRig.wings[2].rotation.z = -pitchTwist * 0.8;
      this.allyRig.wings[3].rotation.y = -0.3 - flap * 0.82;
      this.allyRig.wings[3].rotation.z = -pitchTwist * 0.8;

      if (ally.zapTimer > 0 && ally.target) {
        this.allyRig.wandOrb.getWorldPosition(this.scratchVecA);
        this.scratchVecB.set(toWorldX(ally.target.x), toWorldY(ally.target.y), 0);
        const dist = this.scratchVecA.distanceTo(this.scratchVecB);
        this.allyRig.beamMesh.visible = true;
        this.allyRig.beamMesh.position.copy(this.scratchVecA).lerp(this.scratchVecB, 0.5);
        this.allyRig.beamMesh.scale.set(1, dist, 1);
        this.scratchVecC.copy(this.scratchVecB).sub(this.scratchVecA).normalize();
        this.allyRig.beamMesh.quaternion.setFromUnitVectors(
          this.scratchDummy.up,
          this.scratchVecC
        );
        this.allyRig.beamMat.color.setHex(ally.empowered ? 0xfde047 : 0x67e8f9);

        if (ally.chainTarget) {
          this.scratchVecA.copy(this.scratchVecB);
          this.scratchVecB.set(toWorldX(ally.chainTarget.x), toWorldY(ally.chainTarget.y), 0);
          const chainDist = this.scratchVecA.distanceTo(this.scratchVecB);
          if (chainDist > 0.05) {
            this.allyRig.chainBeamMesh.visible = true;
            this.allyRig.chainBeamMesh.position.copy(this.scratchVecA).lerp(this.scratchVecB, 0.5);
            this.allyRig.chainBeamMesh.scale.set(1, chainDist, 1);
            this.scratchVecC.copy(this.scratchVecB).sub(this.scratchVecA).normalize();
            this.allyRig.chainBeamMesh.quaternion.setFromUnitVectors(
              this.scratchDummy.up,
              this.scratchVecC
            );
          } else {
            this.allyRig.chainBeamMesh.visible = false;
          }
        } else {
          this.allyRig.chainBeamMesh.visible = false;
        }
      } else {
        this.allyRig.beamMesh.visible = false;
        this.allyRig.chainBeamMesh.visible = false;
      }

      if (ally.novaTimer > 0) {
        const nProg = 1 - ally.novaTimer / 20;
        this.allyRig.novaRingMesh.visible = true;
        this.allyRig.novaRingMesh.position.set(allyX, allyY, 0.2);
        this.allyRig.novaRingMesh.scale.setScalar(0.5 + nProg * 3.8);
        this.allyRig.novaRingMat.opacity = Math.max(0, (1 - nProg) * 0.9);
      } else {
        this.allyRig.novaRingMesh.visible = false;
      }

      if (ally.healTimer > 0) {
        const hProg = 1 - ally.healTimer / 24;
        this.allyRig.healRingMesh.visible = true;
        this.allyRig.healRingMesh.position.set(heroX, heroY + 0.35 + hProg * 1.1, 0);
        this.allyRig.healRingMesh.scale.setScalar(0.8 + Math.sin(hProg * Math.PI) * 0.55);
        this.allyRig.healRingMat.opacity = Math.max(0, (1 - hProg) * 0.9);
      } else {
        this.allyRig.healRingMesh.visible = false;
      }
    } else {
      this.allyRig.beamMesh.visible = false;
      this.allyRig.chainBeamMesh.visible = false;
      this.allyRig.novaRingMesh.visible = false;
      this.allyRig.healRingMesh.visible = false;
    }

    // Enemies (reusable Set for zero GC)
    this.activeEnemySet.clear();
    for (let i = 0; i < input.enemies.length; i++) {
      this.activeEnemySet.add(input.enemies[i]);
    }
    for (const [enemy, rig] of this.enemyRigs.entries()) {
      if (!this.activeEnemySet.has(enemy)) {
        this.dynamicRoot.remove(rig.root);
        this.enemyRigs.delete(enemy);
      }
    }

    for (let idx = 0; idx < input.enemies.length; idx++) {
      const enemy = input.enemies[idx];
      const rig = this.ensureEnemyRig(enemy);
      if (enemy.x + enemy.w < viewMinX - 80 || enemy.x > viewMaxX + 80) {
        rig.root.visible = false;
        continue;
      }
      rig.root.visible = true;
      const ex = toWorldX(enemy.x + enemy.w * 0.5);
      const ey = toWorldY(enemy.y + enemy.h);
      rig.root.position.set(ex, ey, 0);

      const isFlyingKind =
        enemy.kind === 'scroll' ||
        enemy.kind === 'judge' ||
        enemy.kind === 'storm' ||
        enemy.kind === 'glacier' ||
        enemy.kind === 'phantom' ||
        enemy.kind === 'siren';
      if (isFlyingKind) {
        rig.contactShadow.position.y = -ey + 0.02;
        rig.contactShadow.scale.setScalar(Math.max(0.45, 1 - Math.max(0, ey) * 0.14));
      } else {
        rig.contactShadow.position.y = 0.02;
        rig.contactShadow.scale.setScalar(1);
      }

      const dirFacing =
        enemy.kind === 'pressure' || enemy.kind === 'colossus'
          ? enemy.facing
          : enemy.vx >= 0
            ? 1
            : -1;
      rig.body.rotation.y =
        enemy.kind === 'phone' || enemy.kind === 'judge' || enemy.kind === 'totem' || enemy.kind === 'glacier'
          ? Math.sin(frame * 0.04 + enemy.id) * 0.18
          : dirFacing > 0
            ? 0
            : Math.PI;

      const isFlashing = enemy.hitFlash > 0;
      for (const fm of rig.flashMeshes) {
        fm.mesh.material = isFlashing ? this.sharedMats.hitFlashMat : fm.origMat;
      }

      const isStunned = enemy.stun > 0;
      rig.stunGroup.visible = isStunned;
      if (isStunned) {
        rig.stunGroup.rotation.y += dtSeconds * 5;
        rig.body.rotation.z = Math.sin(frame * 0.45) * 0.12;
      } else if (enemy.kind === 'scroll' || enemy.kind === 'siren') {
        rig.body.rotation.z = -Math.sign(enemy.vx) * (enemy.kind === 'siren' ? 0.24 : 0.16);
      } else if (enemy.kind === 'pressure') {
        rig.body.rotation.z = -0.07;
      } else if (enemy.kind === 'colossus') {
        rig.body.rotation.z = enemy.state === 1 ? -0.14 : -0.04;
      } else if (enemy.kind === 'leech') {
        rig.body.rotation.z = enemy.state === 2 ? -0.34 : 0;
      } else if (enemy.kind === 'clock_bot') {
        rig.body.rotation.z = enemy.state === 1 ? 0.16 : -0.06;
      } else {
        rig.body.rotation.z =
          enemy.state === 2
            ? -0.22
            : enemy.kind === 'phone' && enemy.state === 1
              ? Math.sin(frame * 0.9) * 0.12
              : 0;
      }

      // Per-type vertical bounce / levitation / shield brace
      if (enemy.kind === 'totem' || enemy.kind === 'colossus') {
        rig.body.position.y =
          enemy.state === 1 && !isStunned ? 0.24 + Math.sin(frame * 0.6) * 0.09 : 0;
      } else if (enemy.kind === 'phone' && !isStunned) {
        rig.body.position.y = Math.abs(Math.sin(frame * 0.24 + enemy.id)) * 0.1;
      } else if (enemy.kind === 'rage' && !isStunned) {
        rig.body.position.y = Math.abs(Math.sin(frame * 0.22 + enemy.id)) * 0.08;
      } else if (enemy.kind === 'clock_bot' && !isStunned) {
        rig.body.position.y = Math.abs(Math.sin(frame * 0.32 + enemy.id)) * 0.07;
      } else if ((enemy.kind === 'storm' || enemy.kind === 'glacier' || enemy.kind === 'phantom') && !isStunned) {
        rig.body.position.y = Math.sin(frame * 0.18 + enemy.id) * 0.12;
      } else {
        rig.body.position.y = 0;
      }
      if (enemy.kind === 'leech') {
        rig.body.scale.y = enemy.state === 2 && !isStunned ? 0.85 : 1;
      } else {
        rig.body.scale.y = 1;
      }

      // Show overhead HP bar once enemy takes damage
      if (enemy.hp < enemy.maxHp && enemy.maxHp > 1) {
        rig.hpBarGroup.visible = true;
        const frac = Math.max(0.05, enemy.hp / enemy.maxHp);
        rig.hpBarFill.scale.x = frac;
        rig.hpBarFill.position.x = -(1 - frac) * 0.4;
      } else {
        rig.hpBarGroup.visible = false;
      }

      if (rig.telegraphRing) {
        const showTelegraph = enemy.state === 1 && !isStunned;
        rig.telegraphRing.visible = showTelegraph;
        if (showTelegraph) {
          rig.telegraphRing.scale.setScalar(1 + Math.sin(frame * 0.55) * 0.24);
        }
      }
      if (rig.enragedRing) {
        const showEnraged = enemy.enraged && !isStunned;
        rig.enragedRing.visible = showEnraged;
        if (showEnraged) {
          rig.enragedRing.scale.setScalar(0.95 + Math.sin(frame * 0.32) * 0.14);
        }
      }

      if (rig.limbL && rig.limbR) {
        if (isStunned) {
          rig.limbL.rotation.z = 0;
          rig.limbR.rotation.z = 0;
        } else if (enemy.kind === 'rage' && enemy.state !== 0) {
          rig.limbL.rotation.z = enemy.state === 1 ? 1.45 : -0.95;
          rig.limbR.rotation.z = enemy.state === 1 ? 1.25 : -1.05;
        } else {
          const swingSpeed = enemy.state === 2 ? 0.55 : 0.26;
          const swing = Math.sin(frame * swingSpeed + enemy.id) * 0.55;
          rig.limbL.rotation.z = swing;
          rig.limbR.rotation.z = -swing;
        }
      }

      if (rig.wingL && rig.wingR) {
        const flap = Math.sin(frame * 0.45 + enemy.id) * (isStunned ? 0.08 : 0.48);
        rig.wingL.rotation.x = flap;
        rig.wingR.rotation.x = -flap;
      }

      if (rig.scaleBeam) {
        rig.scaleBeam.rotation.x = Math.sin(frame * 0.07 + enemy.id) * (enemy.state === 1 ? 0.28 : 0.14);
      }
      if (rig.eyePupil) {
        rig.eyePupil.scale.setScalar(enemy.state === 1 && !isStunned ? 1.55 : 1.0);
      }
      if (rig.plume && !isStunned) {
        rig.plume.rotation.z = 0.22 + Math.sin(frame * 0.24 + enemy.id) * 0.12;
      }

      if (rig.shieldMesh) {
        rig.shieldMesh.visible = !isStunned;
      }

      if (rig.warnLight) {
        const warnScale =
          enemy.state === 1 && !isStunned ? 1.38 + Math.sin(frame * 0.6) * 0.26 : 1;
        rig.warnLight.scale.setScalar(warnScale);
      }

      const orbSpeed = enemy.state !== 0 && !isStunned ? 5.2 : 2.6;
      for (let i = 0; i < rig.orbiters.length; i++) {
        rig.orbiters[i].rotation.y += dtSeconds * (i % 2 === 0 ? orbSpeed : -orbSpeed * 0.85);
        rig.orbiters[i].rotation.x += dtSeconds * 1.1;
        if (enemy.kind === 'mirror') {
          rig.orbiters[i].scale.setScalar(enemy.state === 2 ? 1.35 : 1);
        }
      }
    }

    // 4-Phase Mini-Boss Rig
    if (this.miniBossRig) {
      const mb = input.miniBoss;
      if (!mb || mb.x + mb.w < viewMinX - 120 || mb.x > viewMaxX + 120) {
        this.miniBossRig.root.visible = false;
      } else {
        this.miniBossRig.root.visible = true;
        const rig = this.miniBossRig;
        const mx = toWorldX(mb.x + mb.w * 0.5);
        const my = toWorldY(mb.y + mb.h);
        rig.root.position.set(mx, my, 0);

        const isFlyMb = mb.kind === 'prism_seraph';
        if (isFlyMb) {
          rig.contactShadow.position.y = -my + 0.02;
          rig.contactShadow.scale.setScalar(Math.max(0.45, 1 - Math.max(0, my) * 0.12));
        } else {
          rig.contactShadow.position.y = 0.02;
          rig.contactShadow.scale.setScalar(1);
        }

        const pScale = 1 + (mb.phase - 1) * 0.065;
        if (mb.phaseTransformTimer > 0) {
          const pulse = pScale + Math.sin(mb.phaseTransformTimer * 0.45) * 0.16;
          rig.root.scale.setScalar(pulse);
        } else if (mb.riftTimer > 0) {
          const warp = Math.max(0.22, 1 - Math.sin((mb.riftTimer / 20) * Math.PI) * 0.65);
          rig.root.scale.set(pScale * warp, pScale * 1.28, pScale * warp);
        } else {
          rig.root.scale.setScalar(pScale);
        }

        rig.body.rotation.y = THREE.MathUtils.lerp(
          rig.body.rotation.y,
          mb.facing > 0 ? 0.25 : -0.25,
          0.14
        );
        const isFlashing = mb.hitFlash > 0;
        for (const fm of rig.flashMeshes) {
          fm.mesh.material = isFlashing ? this.sharedMats.hitFlashMat : fm.origMat;
        }

        const isStunned = mb.stun > 0;
        rig.stunGroup.visible = isStunned;
        if (isStunned) {
          rig.stunGroup.rotation.y += dtSeconds * 5;
          rig.body.rotation.z = Math.sin(frame * 0.4) * 0.12;
        } else {
          rig.body.rotation.z =
            mb.attackState === 2 ? -mb.facing * 0.2 : mb.attackState === 1 ? mb.facing * 0.12 : 0;
        }

        rig.phase2Group.visible = mb.phase >= 2;
        rig.phase3Group.visible = mb.phase >= 3;
        rig.phase4Group.visible = mb.phase === 4;

        const phaseColor =
          mb.phase === 4
            ? 0xfbbf24
            : mb.phase === 3
              ? 0x38bdf8
              : mb.phase === 2
                ? 0xf43f5e
                : mb.kind === 'abyss_warden'
                  ? 0xc084fc
                  : mb.kind === 'prism_seraph'
                    ? 0x67e8f9
                    : 0xf97316;
        rig.auraMat.color.setHex(phaseColor);
        rig.coreMat.color.setHex(phaseColor);
        rig.auraRing.rotation.z += dtSeconds * (1.8 + mb.phase * 0.8);
        rig.auraRing.scale.setScalar(0.95 + mb.phase * 0.08 + Math.sin(frame * 0.15) * 0.08);
        rig.coreMesh.scale.setScalar(1 + Math.sin(frame * 0.2) * 0.12);

        const swing = isStunned
          ? 0
          : mb.attackState === 1
            ? -1.1
            : mb.attackState === 2
              ? 0.95
              : Math.sin(frame * 0.14) * 0.35;
        rig.limbL.rotation.z = swing;
        rig.limbR.rotation.z = -swing;

        if (rig.wingL && rig.wingR) {
          const flap = Math.sin(frame * (0.28 + mb.phase * 0.06)) * (isStunned ? 0.08 : 0.42);
          rig.wingL.rotation.y = 0.25 + flap;
          rig.wingR.rotation.y = -0.25 - flap;
        }

        const orbCount = rig.orbiters.length;
        for (let i = 0; i < orbCount; i++) {
          const ang = frame * (0.045 + mb.phase * 0.015) + (i * Math.PI * 2) / orbCount;
          const rad = 1.05 + mb.phase * 0.12;
          rig.orbiters[i].position.set(
            Math.cos(ang) * rad,
            1.45 + Math.sin(ang * 2) * 0.25,
            Math.sin(ang) * rad
          );
          rig.orbiters[i].rotation.y += dtSeconds * 3.5;
        }
      }
    }

    // Boss (Eclipse Silhouette Character + Void Wall Emergence Animation)
    if (boss && this.bossRig) {
      const bx = toWorldX(boss.x + boss.w * 0.5);
      const by = toWorldY(boss.y + boss.h);
      const rig = this.bossRig;

      if (input.storyActive && input.storyBossReveal) {
        // Dramatic Story Mode Boss Reveal framing behind cracked dimensional wall
        rig.voidWallGroup.visible = true;
        rig.voidWallGroup.position.set(bx, 0, -1.65);
        rig.wallSlabL.position.x = -2.05;
        rig.wallSlabR.position.x = 2.05;
        rig.riftCore.scale.set(1.15 + Math.sin(frame * 0.08) * 0.1, 1.0, 1);
        rig.riftRing.rotation.z += dtSeconds * 2.6;
        rig.riftRing.scale.setScalar(1.05 + Math.sin(frame * 0.06) * 0.08);
        rig.root.position.set(bx, by + Math.sin(frame * 0.06) * 0.18, -0.8);
        rig.root.scale.setScalar(1.02);
        rig.capeWingL.rotation.z = -0.26 - Math.sin(frame * 0.08) * 0.08;
        rig.capeWingR.rotation.z = 0.26 + Math.sin(frame * 0.08) * 0.08;
        rig.eclipseDisc.scale.setScalar(1.1 + Math.sin(frame * 0.07) * 0.05);
        rig.eclipseRing.scale.setScalar(1.18);
        rig.shardGroup.rotation.z += dtSeconds * 1.4;
        rig.body.rotation.y = -0.22;
        rig.jawPivot.rotation.x = 0.08 + Math.sin(frame * 0.08) * 0.05;
      } else if (boss.introTimer > 0) {
        // 3-Stage Emergence out of the Void Wall (introTimer: 210 -> 0)
        const p = 1 - boss.introTimer / 210;
        rig.voidWallGroup.visible = true;
        rig.voidWallGroup.position.set(bx, 0, -1.65);

        // Stage 1 (0..0.28): Wall rises from void & cracks open
        const wallRise = Math.min(1, p / 0.25);
        // Stage 3 (0.76..1.0): Wall dissolves/sinks back into void
        const wallRetract = p > 0.76 ? (p - 0.76) / 0.24 : 0;
        const wallHeightOffset = (1 - wallRise) * -5.8 - wallRetract * 6.5;
        rig.voidWallGroup.position.y = wallHeightOffset;

        const crackOpen = THREE.MathUtils.smoothstep(p, 0.16, 0.45);
        rig.wallSlabL.position.x = -1.35 - crackOpen * 0.95;
        rig.wallSlabR.position.x = 1.35 + crackOpen * 0.95;
        rig.riftCore.scale.set(0.2 + crackOpen * 1.1, 0.7 + crackOpen * 0.35, 1);
        rig.riftRing.rotation.z += dtSeconds * 3.8;
        rig.riftRing.scale.setScalar(0.5 + crackOpen * 0.65);

        // Stage 2 (0.22..0.76): Boss steps/floats forward right out of the Void Wall
        const emerge = THREE.MathUtils.smoothstep(p, 0.22, 0.74);
        const bossZ = THREE.MathUtils.lerp(-2.5, 0, emerge);
        const bossScale = THREE.MathUtils.lerp(0.55, 1.0, emerge);
        rig.root.position.set(bx, by + Math.sin(p * Math.PI) * 0.35, bossZ);
        rig.root.scale.setScalar(bossScale);

        // Cape unfurls outward as he steps out of the rift
        const unfurl = THREE.MathUtils.smoothstep(p, 0.35, 0.85);
        rig.capeWingL.rotation.z = -0.05 - unfurl * 0.26;
        rig.capeWingR.rotation.z = 0.05 + unfurl * 0.26;
        rig.capeBack.rotation.x = 0.08 + unfurl * 0.12;

        // White pinpoint eyes flare on & Eclipse Moon Disc blooms behind head
        const eyeFlare = THREE.MathUtils.smoothstep(p, 0.28, 0.52);
        const eyePulse = eyeFlare * (1 + Math.sin(p * 18) * 0.15);
        rig.eyeL.scale.set(1.35 * eyePulse, 0.85 * eyePulse, 0.65);
        rig.eyeR.scale.set(1.35 * eyePulse, 0.85 * eyePulse, 0.65);

        const moonScale = THREE.MathUtils.smoothstep(p, 0.32, 0.78);
        rig.eclipseDisc.scale.setScalar(Math.max(0.05, moonScale * 1.08));
        rig.eclipseRing.scale.setScalar(Math.max(0.05, moonScale * 1.15));
        rig.shardGroup.scale.setScalar(Math.max(0.05, moonScale));
        rig.shardGroup.rotation.z += dtSeconds * 1.4;
        rig.phaseAuraRing.visible = false;
        rig.riftFloorRing.scale.setScalar(0.6 + emerge * 0.5);
        rig.armPivotL.rotation.z = 0.2 - unfurl * 0.25;
        rig.armPivotR.rotation.z = -0.2 + unfurl * 0.25;
        rig.body.rotation.y = THREE.MathUtils.lerp(0, -0.18, emerge);
        const roar = THREE.MathUtils.smoothstep(p, 0.35, 0.7) * (1 - THREE.MathUtils.smoothstep(p, 0.74, 0.96));
        rig.jawPivot.rotation.x = roar * 0.48;
      } else {
        rig.voidWallGroup.visible = false;
        const phase = boss.phase;
        const isPhase2 = phase >= 2;
        const isPhase3 = phase >= 3;
        const isPhase4 = phase === 4;
        const isTransforming = boss.phaseTransformTimer > 0;
        const phaseScale = isPhase4 ? 1.12 : isPhase3 ? 1.06 : 1.0;

        rig.root.position.set(bx, by, 0);
        if (isTransforming) {
          const tWave = phaseScale + Math.sin((boss.phaseTransformTimer / 70) * Math.PI * 5) * 0.2;
          rig.root.scale.setScalar(tWave);
        } else {
          const riftWarp =
            boss.riftTimer > 0
              ? Math.max(0.2, 1 - Math.sin((boss.riftTimer / 24) * Math.PI) * 0.65)
              : 1;
          rig.root.scale.set(
            phaseScale * riftWarp,
            phaseScale * (boss.riftTimer > 0 ? 1.35 : 1),
            phaseScale * riftWarp
          );
        }

        const isFlashing = boss.hitFlash > 0;
        for (const fm of rig.flashMeshes) {
          fm.mesh.material = isFlashing ? this.sharedMats.hitFlashMat : fm.origMat;
        }

        rig.phase2Horns.visible = isPhase2;
        rig.phase3Wings.visible = isPhase3;
        rig.phase4Crown.visible = isPhase4;

        rig.eclipseMoonMat.color.setHex(
          isPhase4 ? 0xfef08a : isPhase3 ? 0xa855f7 : isPhase2 ? 0xbe123c : 0xf8fafc
        );
        rig.eclipseAuraMat.color.setHex(
          isPhase4 ? 0xf97316 : isPhase3 ? 0x38bdf8 : isPhase2 ? 0xf43f5e : 0xc4b5fd
        );
        rig.eyeMat.color.setHex(
          isPhase4 ? 0xfde047 : isPhase3 ? 0x67e8f9 : isPhase2 ? 0xfda4af : 0xffffff
        );

        // Dynamic cape billowing & sinister eclipse aura during battle
        const angrySpeed = 0.07 + phase * 0.045;
        rig.capeWingL.rotation.z = -0.24 - Math.sin(frame * angrySpeed) * (0.08 + phase * 0.035);
        rig.capeWingR.rotation.z = 0.24 + Math.cos(frame * angrySpeed) * (0.08 + phase * 0.035);
        rig.capeBack.rotation.x = 0.16 + Math.sin(frame * angrySpeed * 0.8) * 0.06;

        if (isPhase3) {
          rig.phase3Wings.rotation.x = Math.sin(frame * 0.14) * 0.12;
          rig.phase3Wings.scale.setScalar(1 + Math.sin(frame * 0.1) * 0.06);
        }
        if (isPhase4) {
          rig.phase4Crown.rotation.z -= dtSeconds * 1.9;
          rig.phase4Crown.scale.setScalar(1 + Math.sin(frame * 0.16) * 0.08);
        }

        const moonPulse = 1 + Math.sin(frame * 0.07) * (0.05 + phase * 0.022);
        rig.eclipseDisc.scale.setScalar(moonPulse);
        rig.eclipseRing.scale.setScalar((0.98 + phase * 0.06) + Math.cos(frame * 0.09) * 0.08);
        rig.shardGroup.scale.setScalar(1 + (phase - 1) * 0.08);
        rig.shardGroup.rotation.z += dtSeconds * (isTransforming ? 4.8 : 0.65 + phase * 0.65);
        rig.eyeL.scale.set(isPhase2 ? 1.48 : 1.25, isPhase2 ? 0.92 : 0.75, 0.6);
        rig.eyeR.scale.set(isPhase2 ? 1.48 : 1.25, isPhase2 ? 0.92 : 0.75, 0.6);

        // Phase 2/3/4 Vortex Aura Ring & Floor Rift Ring
        rig.phaseAuraRing.visible = isPhase2 || isTransforming;
        if (isPhase2 || isTransforming) {
          rig.phaseAuraMat.color.setHex(
            isPhase4 ? 0xf59e0b : isPhase3 ? 0x38bdf8 : 0xf43f5e
          );
          rig.phaseAuraRing.rotation.z -= dtSeconds * (isTransforming ? 5.2 : 2.2 + phase * 0.6);
          rig.phaseAuraRing.rotation.x = Math.sin(frame * 0.06) * 0.45;
          rig.phaseAuraRing.scale.setScalar(
            (isTransforming ? 1.38 : 0.95 + phase * 0.06) + Math.sin(frame * 0.12) * 0.14
          );
        }
        rig.riftFloorRing.scale.setScalar(
          boss.riftTimer > 0
            ? 1.75
            : (1 + (phase - 1) * 0.12) + Math.sin(frame * 0.08) * 0.1
        );

        // Turn slightly toward hero
        const heroCenterX = player.x + player.w * 0.5;
        const bossCenterX = boss.x + boss.w * 0.5;
        const targetYaw = heroCenterX < bossCenterX ? -0.24 : 0.24;
        rig.body.rotation.y = THREE.MathUtils.lerp(rig.body.rotation.y, targetYaw, 0.1);

        // Articulated shadow claw gestures & roaring mandible jaw during tendril/beam cast or phase shift
        const isCasting = boss.tendrilState === 1 || boss.beamState === 1;
        const armRaise = isTransforming
          ? -1.25
          : isCasting
            ? -0.85 + Math.sin(frame * 0.35) * 0.12
            : Math.sin(frame * 0.08) * 0.15;
        rig.armPivotL.rotation.z = armRaise;
        rig.armPivotR.rotation.z = -armRaise;
        const clawScale = 1 + (phase - 1) * 0.08;
        rig.armPivotL.scale.setScalar(clawScale);
        rig.armPivotR.scale.setScalar(clawScale);

        const targetJaw =
          isTransforming || isCasting
            ? 0.38 + Math.sin(frame * 0.36) * 0.09
            : 0.06 + Math.sin(frame * 0.08) * 0.04;
        rig.jawPivot.rotation.x = THREE.MathUtils.lerp(rig.jawPivot.rotation.x, targetJaw, 0.18);
      }

      const showWarn = boss.tendrilState === 1;
      const showSpike = boss.tendrilState === 2;
      const dual = boss.phase >= 2;
      const triple = boss.phase >= 4;

      rig.tendrilWarn1.visible = showWarn;
      rig.tendrilWarn1.position.x = toWorldX(boss.tendrilX + 20);
      rig.tendrilWarn2.visible = showWarn && dual;
      rig.tendrilWarn2.position.x = toWorldX(boss.tendrilX2 + 20);
      rig.tendrilWarn3.visible = showWarn && triple;
      rig.tendrilWarn3.position.x = toWorldX((boss.tendrilX + boss.tendrilX2) * 0.5 + 20);

      rig.tendrilSpike1.visible = showSpike;
      rig.tendrilSpike1.position.x = toWorldX(boss.tendrilX + 20);
      rig.tendrilSpike2.visible = showSpike && dual;
      rig.tendrilSpike2.position.x = toWorldX(boss.tendrilX2 + 20);
      rig.tendrilSpike3.visible = showSpike && triple;
      rig.tendrilSpike3.position.x = toWorldX((boss.tendrilX + boss.tendrilX2) * 0.5 + 20);

      const showBeamWarn = boss.introTimer <= 0 && boss.beamState === 1;
      const showBeamLaser = boss.introTimer <= 0 && boss.beamState === 2;
      const beamWorldY = toWorldY(boss.beamY);
      rig.voidBeamWarn.visible = showBeamWarn;
      rig.voidBeamWarn.position.set(16.5, beamWorldY, 0);
      rig.voidBeamLaser.visible = showBeamLaser;
      rig.voidBeamLaser.position.set(16.5, beamWorldY, 0);

      const showDualBeam = boss.phase >= 3;
      const showTripleBeam = boss.phase === 4;
      const beamWorldY2 = toWorldY(boss.beamY2);
      rig.voidBeamWarn2.visible = showBeamWarn && showDualBeam;
      rig.voidBeamWarn2.position.set(16.5, beamWorldY2, 0);
      rig.voidBeamLaser2.visible = showBeamLaser && showDualBeam;
      rig.voidBeamLaser2.position.set(16.5, beamWorldY2, 0);

      const beamWorldY3 = toWorldY(210);
      rig.voidBeamWarn3.visible = showBeamWarn && showTripleBeam;
      rig.voidBeamWarn3.position.set(16.5, beamWorldY3, 0);
      rig.voidBeamLaser3.visible = showBeamLaser && showTripleBeam;
      rig.voidBeamLaser3.position.set(16.5, beamWorldY3, 0);

      if (showBeamLaser) {
        const beamPulse = 0.85 + Math.sin(frame * 0.7) * 0.25;
        rig.voidBeamLaser.scale.set(beamPulse, 1, beamPulse);
        if (showDualBeam) {
          rig.voidBeamLaser2.scale.set(beamPulse, 1, beamPulse);
        }
        if (showTripleBeam) {
          rig.voidBeamLaser3.scale.set(beamPulse, 1, beamPulse);
        }
      }
    }

    // Projectiles (reusable Set & Object3D pool for zero GC)
    this.activeProjSet.clear();
    for (let i = 0; i < input.projectiles.length; i++) {
      this.activeProjSet.add(input.projectiles[i]);
    }
    for (const [proj, entry] of this.projectileMeshPool.entries()) {
      if (!this.activeProjSet.has(proj)) {
        entry.obj.visible = false;
        let idleList = this.projIdlePool.get(entry.key);
        if (!idleList) {
          idleList = [];
          this.projIdlePool.set(entry.key, idleList);
        }
        idleList.push(entry.obj);
        this.projectileMeshPool.delete(proj);
      }
    }
    for (let i = 0; i < input.projectiles.length; i++) {
      const proj = input.projectiles[i];
      let entry = this.projectileMeshPool.get(proj);
      if (!entry) {
        entry = this.acquireProjectileMesh(proj);
        this.projectileMeshPool.set(proj, entry);
      }
      const mesh = entry.obj;
      mesh.position.set(toWorldX(proj.x + proj.w * 0.5), toWorldY(proj.y + proj.h * 0.5), 0);
      if (
        proj.kind === 'arrow' ||
        proj.kind === 'sword_beam' ||
        proj.kind === 'ice_shard' ||
        proj.kind === 'hero_wave' ||
        proj.kind === 'void_beam'
      ) {
        mesh.rotation.y = proj.vx >= 0 ? 0 : Math.PI;
      } else if (proj.kind === 'gear') {
        mesh.rotation.z -= dtSeconds * (proj.vx >= 0 ? 11 : -11);
      } else if (proj.kind === 'notif' || proj.kind === 'beam' || proj.kind === 'ember_orb') {
        mesh.rotation.y += dtSeconds * 6;
        mesh.rotation.x += dtSeconds * 4;
      }
    }

    // Zero-GC Instanced Particles with cached color map
    const count = Math.min(MAX_PARTICLES, input.particles.length);
    this.particleInstanced.count = count;
    for (let i = 0; i < count; i++) {
      const pt = input.particles[i];
      const lifeRatio = Math.max(0.05, pt.life / Math.max(1, pt.maxLife));
      this.scratchDummy.position.set(toWorldX(pt.x), toWorldY(pt.y), ((i % 5) - 2) * 0.15);
      this.scratchDummy.scale.setScalar((pt.size / 4) * lifeRatio);
      this.scratchDummy.rotation.set(frame * 0.05 + i, frame * 0.07, 0);
      this.scratchDummy.updateMatrix();
      this.particleInstanced.setMatrixAt(i, this.scratchDummy.matrix);

      let cachedColor = this.particleColorCache.get(pt.color);
      if (!cachedColor) {
        cachedColor = new THREE.Color(pt.color.startsWith('rgba') ? '#ffffff' : pt.color);
        this.particleColorCache.set(pt.color, cachedColor);
      }
      this.particleInstanced.setColorAt(i, cachedColor);
    }
    this.particleInstanced.instanceMatrix.needsUpdate = true;
    if (this.particleInstanced.instanceColor) {
      this.particleInstanced.instanceColor.needsUpdate = true;
    }

    // Floating 3D Combat & Pickup Popups (pooled Sprites + bounded Texture cache)
    const popupCount = Math.min(MAX_POPUPS, input.popups.length);
    for (let i = 0; i < MAX_POPUPS; i++) {
      const sprite = this.popupSprites[i];
      if (i >= popupCount) {
        sprite.visible = false;
        continue;
      }
      const pop = input.popups[i];
      const texKey = `${pop.text}|${pop.color}`;
      let tex = this.popupTexCache.get(texKey);
      if (!tex) {
        if (this.popupTexCache.size >= 64) {
          const oldestKey = this.popupTexCache.keys().next().value;
          if (oldestKey !== undefined) {
            this.popupTexCache.get(oldestKey)?.dispose();
            this.popupTexCache.delete(oldestKey);
          }
        }
        tex = createPopupTexture(pop.text, pop.color, this.maxAnisotropy);
        this.popupTexCache.set(texKey, tex);
      }
      const mat = sprite.material as THREE.SpriteMaterial;
      if (mat.map !== tex) {
        mat.map = tex;
        mat.needsUpdate = true;
      }
      mat.opacity = Math.min(1, pop.life / 16);
      const scaleFactor = ((pop.size ?? 15) / 15) * 2.1;
      sprite.scale.set(scaleFactor, scaleFactor * 0.25, 1);
      sprite.position.set(toWorldX(pop.x), toWorldY(pop.y), 0.75);
      sprite.visible = true;
    }

    // Camera Follow + Kinetic FOV Kick + Story Cutscene Choreography
    let desiredCenterX = toWorldX(cam + GAME_WIDTH * 0.5) + player.facing * 0.75;
    let desiredCamY = Math.max(2.9, 3.2 + heroY * 0.42);
    let desiredCamZ = 12.8;
    let targetFov = isDashing ? 44.6 : isPhase2Active ? 43.2 : player.atkAnim > 0 && player.atkComboStep === 2 ? 43.4 : 42;

    if (input.storyActive) {
      const camTarget = input.storyCameraTarget ?? 'hero';
      targetFov = camTarget === 'wide' ? 40 : 35.5;
      desiredCamZ = camTarget === 'wide' ? 12.0 : 10.6;
      if (camTarget === 'ally') {
        desiredCenterX = toWorldX(ally.x + 8) * 0.65 + heroX * 0.35;
        desiredCamY = Math.max(2.7, toWorldY(ally.y) + 1.35);
      } else if (camTarget === 'boss' && boss) {
        desiredCenterX = toWorldX(boss.x + boss.w * 0.5) - 0.8;
        desiredCamY = 4.2;
        desiredCamZ = 12.4;
      } else if (camTarget === 'vanguard') {
        let vanguardX = heroX + 6.5;
        if (input.enemies.length > 0) {
          vanguardX = toWorldX(input.enemies[0].x + input.enemies[0].w * 0.5);
        }
        desiredCenterX = (heroX + vanguardX) * 0.52;
        desiredCamY = 3.2;
      } else if (camTarget === 'wide') {
        desiredCenterX = heroX + 3.4;
        desiredCamY = 3.5;
      } else {
        desiredCenterX = heroX + 0.8;
        desiredCamY = Math.max(2.6, heroY + 2.1);
      }
    } else if (boss && boss.introTimer > 35) {
      desiredCenterX += 2.4;
      desiredCamY = Math.max(2.9, 3.75 + heroY * 0.42);
    }

    this.camTargetX = THREE.MathUtils.damp(this.camTargetX, desiredCenterX, 5.5, dtSeconds);
    this.camTargetY = THREE.MathUtils.damp(this.camTargetY, desiredCamY, 5, dtSeconds);

    const nextFov = THREE.MathUtils.damp(this.currentFov, targetFov, 8, dtSeconds);
    if (Math.abs(nextFov - this.currentFov) > 0.02) {
      this.currentFov = nextFov;
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    const shakeX = shake > 0 ? (Math.random() - 0.5) * shake * 0.035 : 0;
    const shakeY = shake > 0 ? (Math.random() - 0.5) * shake * 0.035 : 0;

    this.camera.position.set(this.camTargetX + shakeX, this.camTargetY + shakeY, desiredCamZ);
    this.camera.lookAt(this.camTargetX, this.camTargetY - (input.storyActive ? 0.55 : 0.85), 0);

    if (this.keyLight.castShadow) {
      this.keyLight.position.set(this.camTargetX + 8, 18, 14);
      this.keyLight.target.position.set(this.camTargetX, 1, 0);
    }

    this.renderer.render(this.scene, this.camera);

    // Adaptive quality step-down if frame render exceeds 60fps budget (~16.8ms)
    if (!this.downgradedQuality) {
      const renderMs = performance.now() - renderStart;
      if (renderMs > 16.8) {
        this.slowFrameCount++;
        if (this.slowFrameCount >= 10) {
          this.downgradedQuality = true;
          this.renderer.setPixelRatio(1);
          this.renderer.shadowMap.enabled = false;
          this.keyLight.castShadow = false;
          this.handleResize();
        }
      } else if (this.slowFrameCount > 0) {
        this.slowFrameCount--;
      }
    }
  }

  public dispose(): void {
    this.destroyed = true;
    this.cancelScheduledFrame();
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    for (const tex of this.whisperTexCache.values()) tex.dispose();
    this.whisperTexCache.clear();
    for (const mat of this.whisperMatCache.values()) mat.dispose();
    this.whisperMatCache.clear();
    for (const tex of this.popupTexCache.values()) tex.dispose();
    this.popupTexCache.clear();

    this.levelTracker.dispose();
    this.persistentTracker.dispose();
    this.mistTex.dispose();
    this.sharedMats.dispose();
    if (this.envRT) {
      this.envRT.dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
