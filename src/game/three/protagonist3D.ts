import * as THREE from 'three';
import type { SharedMaterialBundle } from './materials';
import type { GeometryTracker } from './models';

/**
 * Perfil visual del protagonista 3D esculpido a partir de /assets/aistudio/IMG_0592_80f3b036.jpeg:
 * - Rostro trigueño cálido, ojos café oscuros expresivos, cejas negras arqueadas
 * - Cabello negro voluminoso con flequillo partido ("curtain bangs")
 * - Cadena y pulsera plateadas
 * - Camiseta turquesa relajada con patrón geométrico en manga derecha y detalle ámbar en pecho izquierdo
 * - Pantalón cargo verde oliva oscuro con bolsillos laterales 3D
 * - Zapatillas trail con malla oliva-salvia, entresuela rojo coral y acento verde neón en el talón
 */
export const PROTAGONIST_PHOTO_PROFILE = {
  referenceImage: '/assets/aistudio/IMG_0592_80f3b036.jpeg',
  skinHex: 0xc98a64,
  hairHex: 0x0e0f14,
  eyeIrisHex: 0x3b2316,
  shirtTealHex: 0x228489,
  cargoOliveHex: 0x4b4734,
  sneakerUpperHex: 0x626b55,
  sneakerMidsoleHex: 0xe64545,
  sneakerLimeHex: 0xcbe83a,
  silverHex: 0xd9e1ea,
} as const;

export interface HeroRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  upperBodyGroup: THREE.Group;
  torsoMesh: THREE.Mesh;
  headGroup: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  skirtFront: THREE.Mesh;
  skirtBack: THREE.Mesh;
  swordArmPivot: THREE.Group;
  swordForearmPivot: THREE.Group;
  swordGroup: THREE.Group;
  swordBladeMesh: THREE.Mesh;
  swordAuraMesh: THREE.Mesh;
  swordAuraMat: THREE.MeshBasicMaterial;
  offArmPivot: THREE.Group;
  offForearmPivot: THREE.Group;
  bowArmPivot: THREE.Group;
  bowHolster: THREE.Group;
  bowArrow: THREE.Mesh;
  eyePupils: THREE.Group[];
  irisMeshes: THREE.Mesh[];
  eyelids: THREE.Mesh[];
  eyebrows: THREE.Mesh[];
  capeSegs: THREE.Group[];
  ribbonL: THREE.Group;
  ribbonL2: THREE.Group;
  ribbonR: THREE.Group;
  ribbonR2: THREE.Group;
  slashArcMesh: THREE.Mesh;
  slashArcMat: THREE.MeshBasicMaterial;
  slashOuterMesh: THREE.Mesh;
  slashOuterMat: THREE.MeshBasicMaterial;
  humorWaveMesh: THREE.Mesh;
  humorWaveMat: THREE.MeshBasicMaterial;
  humorDomeMesh: THREE.Mesh;
  humorDomeMat: THREE.MeshBasicMaterial;
  slamWaveMesh: THREE.Mesh;
  slamWaveMat: THREE.MeshBasicMaterial;
  slamDomeMesh: THREE.Mesh;
  slamDomeMat: THREE.MeshBasicMaterial;
  heroAuraRing: THREE.Mesh;
  heroAuraMat: THREE.MeshBasicMaterial;
  reviveRingMesh: THREE.Mesh;
  reviveRingMat: THREE.MeshBasicMaterial;
  phase2Group: THREE.Group;
  phase2Wings: THREE.Group[];
  phase2Crown: THREE.Mesh;
  phase2HaloRing: THREE.Mesh;
  phase2Orbs: THREE.Mesh[];
  shieldGroup: THREE.Group;
  shieldRing: THREE.Mesh;
  shieldRing2: THREE.Mesh;
  shieldInnerDome: THREE.Mesh;
  contactShadow: THREE.Mesh;
  facingYaw: number;
  flipAngle: number;
  didAirFlip: boolean;
}

export function createProtagonist3DRig(
  mats: SharedMaterialBundle,
  tracker: GeometryTracker
): HeroRig {
  const root = new THREE.Group();
  root.name = 'G2fango_Protagonist_3D';
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const upperBodyGroup = new THREE.Group();
  upperBodyGroup.position.set(0, 0.49, 0);
  bodyGroup.add(upperBodyGroup);

  const shadowGeo = tracker.geo(new THREE.PlaneGeometry(1.24, 0.82));
  const contactShadow = new THREE.Mesh(shadowGeo, mats.contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // Articulated 2-joint legs: relaxed olive-brown cargo pants + 3D side thigh pockets -> flexible knee fold -> ankle cuff -> trail running sneakers (sole flush at y=0)
  const thighProfile = [
    new THREE.Vector2(0.082, 0.0),
    new THREE.Vector2(0.096, 0.08),
    new THREE.Vector2(0.112, 0.17),
    new THREE.Vector2(0.104, 0.24),
  ];
  const thighGeo = tracker.geo(new THREE.LatheGeometry(thighProfile, 14));
  const pocketPouchGeo = tracker.geo(new THREE.BoxGeometry(0.095, 0.11, 0.036));
  const pocketFlapGeo = tracker.geo(new THREE.BoxGeometry(0.098, 0.032, 0.04));
  const kneeClothGeo = tracker.geo(new THREE.SphereGeometry(0.082, 12, 10));

  const calfProfile = [
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.078, 0.07),
    new THREE.Vector2(0.088, 0.15),
    new THREE.Vector2(0.082, 0.23),
  ];
  const calfGeo = tracker.geo(new THREE.LatheGeometry(calfProfile, 14));
  const pantCuffGeo = tracker.geo(new THREE.TorusGeometry(0.072, 0.018, 6, 14));
  const shoeUpperGeo = tracker.geo(new THREE.SphereGeometry(0.08, 12, 10));
  const shoeCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.072, 0.055, 12));
  const shoeMidsoleGeo = tracker.geo(new THREE.BoxGeometry(0.242, 0.044, 0.154));
  const shoeOutsoleGeo = tracker.geo(new THREE.BoxGeometry(0.252, 0.022, 0.16));
  const shoeToeCapGeo = tracker.geo(new THREE.SphereGeometry(0.07, 12, 10));
  const shoeLimeBadgeGeo = tracker.geo(new THREE.BoxGeometry(0.068, 0.024, 0.016));
  const shoeHeelTabGeo = tracker.geo(new THREE.BoxGeometry(0.024, 0.036, 0.042));
  const laceBarGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.016, 0.065));

  const makeLeg = (zOffset: number) => {
    const zSign = zOffset >= 0 ? 1 : -1;
    const legPivot = new THREE.Group();
    legPivot.position.set(0, 0.48, zOffset);

    const thigh = new THREE.Mesh(thighGeo, mats.heroCargoMat);
    thigh.position.y = -0.24;
    thigh.castShadow = true;

    const cargoPocket = new THREE.Mesh(pocketPouchGeo, mats.heroCargoMat);
    cargoPocket.position.set(0.01, -0.145, zSign * 0.096);
    cargoPocket.castShadow = true;
    const cargoFlap = new THREE.Mesh(pocketFlapGeo, mats.heroCargoMat);
    cargoFlap.position.set(0.01, -0.095, zSign * 0.1);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.23, 0);

    const knee = new THREE.Mesh(kneeClothGeo, mats.heroCargoMat);
    knee.scale.set(1.0, 1.0, 0.96);

    const calf = new THREE.Mesh(calfGeo, mats.heroCargoMat);
    calf.position.y = -0.21;
    calf.castShadow = true;

    const pantCuff = new THREE.Mesh(pantCuffGeo, mats.heroCargoMat);
    pantCuff.rotation.x = Math.PI / 2;
    pantCuff.position.set(0.004, -0.155, 0);

    // Signature Trail Running Sneakers (Olive-sage mesh upper + bright coral-red midsole + neon-lime heel accent + dark lug sole)
    const shoeCollar = new THREE.Mesh(shoeCollarGeo, mats.heroSneakerUpperMat);
    shoeCollar.position.set(0.002, -0.178, 0);

    const shoeUpper = new THREE.Mesh(shoeUpperGeo, mats.heroSneakerUpperMat);
    shoeUpper.scale.set(1.36, 0.64, 0.9);
    shoeUpper.position.set(0.066, -0.194, 0);
    shoeUpper.castShadow = true;

    const shoeLaces = new THREE.Mesh(laceBarGeo, mats.heroSneakerOutsoleMat);
    shoeLaces.position.set(0.068, -0.166, 0);
    shoeLaces.rotation.z = -0.32;

    const shoeMidsole = new THREE.Mesh(shoeMidsoleGeo, mats.heroSneakerMidsoleMat);
    shoeMidsole.position.set(0.058, -0.214, 0);
    shoeMidsole.castShadow = true;

    const shoeOutsole = new THREE.Mesh(shoeOutsoleGeo, mats.heroSneakerOutsoleMat);
    shoeOutsole.position.set(0.058, -0.236, 0);

    const shoeToe = new THREE.Mesh(shoeToeCapGeo, mats.heroSneakerMidsoleMat);
    shoeToe.scale.set(0.95, 0.44, 0.94);
    shoeToe.position.set(0.148, -0.208, 0);

    const shoeLimeL = new THREE.Mesh(shoeLimeBadgeGeo, mats.heroSneakerLimeMat);
    shoeLimeL.position.set(-0.008, -0.205, 0.075);
    shoeLimeL.rotation.z = 0.24;
    const shoeLimeR = new THREE.Mesh(shoeLimeBadgeGeo, mats.heroSneakerLimeMat);
    shoeLimeR.position.set(-0.008, -0.205, -0.075);
    shoeLimeR.rotation.z = 0.24;

    const shoeHeelTab = new THREE.Mesh(shoeHeelTabGeo, mats.heroSneakerMidsoleMat);
    shoeHeelTab.position.set(-0.062, -0.175, 0);
    shoeHeelTab.rotation.z = 0.35;

    kneePivot.add(
      knee,
      calf,
      pantCuff,
      shoeCollar,
      shoeUpper,
      shoeLaces,
      shoeMidsole,
      shoeOutsole,
      shoeToe,
      shoeLimeL,
      shoeLimeR,
      shoeHeelTab
    );
    legPivot.add(thigh, cargoPocket, cargoFlap, kneePivot);
    return { legPivot, kneePivot };
  };

  const legBuiltL = makeLeg(0.125);
  const legBuiltR = makeLeg(-0.125);
  const legL = legBuiltL.legPivot;
  const legR = legBuiltR.legPivot;
  const kneeL = legBuiltL.kneePivot;
  const kneeR = legBuiltR.kneePivot;
  bodyGroup.add(legL, legR);

  // Athletic Relaxed Turquoise-Teal T-Shirt Torso + Open Crew Neckline + Silver Chain Necklace
  const torsoProfile = [
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.205, 0.09),
    new THREE.Vector2(0.188, 0.21),
    new THREE.Vector2(0.215, 0.35),
    new THREE.Vector2(0.242, 0.47),
    new THREE.Vector2(0.155, 0.54),
  ];
  const torsoMesh = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(torsoProfile, 18)),
    mats.heroTunicMat
  );
  torsoMesh.scale.set(0.92, 1, 1.1);
  torsoMesh.castShadow = true;
  upperBodyGroup.add(torsoMesh);

  // Subtle exposed collarbone skin notch & crew-neck t-shirt rib + sterling silver chain necklace
  const collarSkin = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.112, 0.135, 0.065, 14)),
    mats.heroSkinMat
  );
  collarSkin.position.set(0.015, 0.515, 0);
  const shirtNeckRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.145, 0.022, 8, 18)),
    mats.heroTunicMat
  );
  shirtNeckRing.rotation.x = Math.PI / 2 + 0.18;
  shirtNeckRing.position.set(0.018, 0.505, 0);
  const silverNecklace = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.128, 0.0085, 8, 24)),
    mats.heroSilverMat
  );
  silverNecklace.rotation.x = Math.PI / 2 + 0.34;
  silverNecklace.position.set(0.032, 0.495, 0);
  upperBodyGroup.add(collarSkin, shirtNeckRing, silverNecklace);

  // Small subtle warm amber chest graphic matching left chest print in reference photo
  const chestPrint = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.018, 0.044, 0.056)),
    mats.heroArmorTrimMat
  );
  chestPrint.position.set(0.214, 0.365, -0.105);
  chestPrint.rotation.y = 0.28;
  upperBodyGroup.add(chestPrint);

  // Relaxed Cargo Waistband & Draped T-Shirt Hem Flaps
  const belt = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.2, 0.21, 0.075, 16)),
    mats.heroCargoMat
  );
  belt.scale.set(0.95, 1, 1.1);
  belt.position.y = 0.02;
  upperBodyGroup.add(belt);

  const skirtGeo = tracker.geo(
    new THREE.CylinderGeometry(0.188, 0.212, 0.15, 12, 1, false, -0.75, 1.5)
  );
  const skirtFront = new THREE.Mesh(skirtGeo, mats.heroTunicMat);
  skirtFront.rotation.y = Math.PI / 2;
  skirtFront.position.set(0.055, -0.03, 0);
  skirtFront.rotation.z = 0.08;
  const skirtBack = new THREE.Mesh(skirtGeo, mats.heroTunicMat);
  skirtBack.rotation.y = -Math.PI / 2;
  skirtBack.position.set(-0.055, -0.03, 0);
  skirtBack.rotation.z = -0.1;
  upperBodyGroup.add(skirtFront, skirtBack);

  // Holstered Sculpted Recurve Bow on Back (compact athletic carry)
  const bowHolster = new THREE.Group();
  bowHolster.position.set(-0.22, 0.3, 0.05);
  bowHolster.rotation.set(0.25, Math.PI * 0.5, -0.45);
  const recurveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, -0.32, 0),
    new THREE.Vector3(0.08, -0.19, 0),
    new THREE.Vector3(0.14, 0, 0),
    new THREE.Vector3(0.08, 0.19, 0),
    new THREE.Vector3(-0.08, 0.32, 0),
  ]);
  const recurveBowGeo = tracker.geo(new THREE.TubeGeometry(recurveCurve, 22, 0.024, 10, false));
  const holsterArc = new THREE.Mesh(recurveBowGeo, mats.bowWoodMat);
  const holsterStr = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.62, 4)),
    mats.bowGlowMat
  );
  holsterStr.position.x = -0.07;
  bowHolster.add(holsterArc, holsterStr);
  upperBodyGroup.add(bowHolster);

  // Anatomically Sculpted Head Group (faithful likeness: warm olive-tan face, defined jaw, expressive brown eyes, arched black eyebrows & textured curtain-fringe hair)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.54, 0);
  upperBodyGroup.add(headGroup);

  const neck = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.074, 0.092, 0.135, 14)),
    mats.heroSkinMat
  );
  neck.position.y = 0.035;
  headGroup.add(neck);

  const cranium = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.18, 24, 18)),
    mats.heroSkinMat
  );
  cranium.scale.set(0.98, 1.06, 0.94);
  cranium.position.set(0, 0.22, 0);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const jawProfile = [
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.09, 0.035),
    new THREE.Vector2(0.126, 0.09),
    new THREE.Vector2(0.15, 0.14),
  ];
  const jaw = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(jawProfile, 16)),
    mats.heroSkinMat
  );
  jaw.scale.set(1.02, 1, 0.88);
  jaw.position.set(0.024, 0.068, 0);
  headGroup.add(jaw);

  const cheekGeo = tracker.geo(new THREE.SphereGeometry(0.052, 10, 8));
  for (const zSign of [1, -1]) {
    const cheek = new THREE.Mesh(cheekGeo, mats.heroSkinMat);
    cheek.scale.set(0.85, 0.72, 0.78);
    cheek.position.set(0.132, 0.168, zSign * 0.088);
    headGroup.add(cheek);
  }
  const browRidge = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10)),
    mats.heroSkinMat
  );
  browRidge.rotation.x = Math.PI / 2;
  browRidge.position.set(0.154, 0.244, 0);
  const noseBridge = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.015, 0.025, 0.068, 8)),
    mats.heroSkinMat
  );
  noseBridge.position.set(0.18, 0.198, 0);
  noseBridge.rotation.z = -0.32;
  const noseTip = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.02, 10, 8)),
    mats.heroSkinMat
  );
  noseTip.scale.set(1.06, 0.88, 0.96);
  noseTip.position.set(0.194, 0.172, 0);

  const lipMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0xa15e4f, roughness: 0.48, metalness: 0 })
  );
  const mouthLine = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.009, 0.008, 0.058, 8)),
    lipMat
  );
  mouthLine.rotation.x = Math.PI / 2;
  mouthLine.position.set(0.162, 0.136, 0);
  const lowerLip = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.018, 8, 6)),
    lipMat
  );
  lowerLip.scale.set(0.55, 0.45, 1.35);
  lowerLip.position.set(0.16, 0.128, 0);
  headGroup.add(browRidge, noseBridge, noseTip, mouthLine, lowerLip);

  const earGeo = tracker.geo(new THREE.SphereGeometry(0.04, 10, 8));
  const earInnerGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 6));
  const earInnerMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0x9c6244, roughness: 0.65 })
  );
  for (const zSign of [1, -1]) {
    const ear = new THREE.Mesh(earGeo, mats.heroSkinMat);
    ear.scale.set(0.55, 1.15, 0.42);
    ear.position.set(-0.015, 0.2, zSign * 0.17);
    const earInner = new THREE.Mesh(earInnerGeo, earInnerMat);
    earInner.scale.set(0.45, 0.85, 0.3);
    earInner.position.set(-0.012, 0.2, zSign * 0.176);
    headGroup.add(ear, earInner);
  }

  // Expressive Dark Brown Eyes + Glossy Cornea + Catchlight + Strong Dark Eyebrows
  const eyeWhiteMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.2, metalness: 0.0 })
  );
  const pupilCoreMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0x060405, roughness: 0.08 })
  );
  const corneaMat = tracker.mat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.04,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  const catchlightMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const browMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0x0d0d11, roughness: 0.56 })
  );
  const eyeGeo = tracker.geo(new THREE.SphereGeometry(0.036, 12, 10));
  const irisGeo = tracker.geo(new THREE.SphereGeometry(0.023, 12, 10));
  const pupilGeo = tracker.geo(new THREE.SphereGeometry(0.013, 10, 8));
  const corneaGeo = tracker.geo(new THREE.SphereGeometry(0.037, 12, 10));
  const catchlightGeo = tracker.geo(new THREE.SphereGeometry(0.0055, 6, 6));
  const eyelidGeo = tracker.geo(
    new THREE.CylinderGeometry(0.038, 0.038, 0.068, 10, 1, false, -0.52, 1.04)
  );
  eyelidGeo.rotateZ(Math.PI / 2);
  const browCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.003, -0.036),
    new THREE.Vector3(0.006, 0.007, 0),
    new THREE.Vector3(-0.002, -0.002, 0.036),
  ]);
  const browGeo = tracker.geo(new THREE.TubeGeometry(browCurve, 8, 0.0095, 6, false));

  const eyePupils: THREE.Group[] = [];
  const irisMeshes: THREE.Mesh[] = [];
  const eyelids: THREE.Mesh[] = [];
  const eyebrows: THREE.Mesh[] = [];

  for (const zSign of [1, -1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    eye.scale.set(0.48, 0.84, 1.04);
    eye.position.set(0.16, 0.214, zSign * 0.066);

    const eyelid = new THREE.Mesh(eyelidGeo, mats.heroSkinMat);
    eyelid.position.set(0.154, 0.236, zSign * 0.066);
    eyelid.rotation.y = zSign * -0.12;
    eyelids.push(eyelid);

    const irisGroup = new THREE.Group();
    irisGroup.position.set(0.17, 0.214, zSign * 0.066);

    const iris = new THREE.Mesh(irisGeo, mats.heroIrisNormalMat);
    iris.scale.set(0.44, 0.9, 0.9);
    irisMeshes.push(iris);

    const pupilCore = new THREE.Mesh(pupilGeo, pupilCoreMat);
    pupilCore.scale.set(0.44, 0.9, 0.9);
    pupilCore.position.x = 0.004;

    const catchlight = new THREE.Mesh(catchlightGeo, catchlightMat);
    catchlight.position.set(0.008, 0.008, -zSign * 0.005);

    irisGroup.add(iris, pupilCore, catchlight);
    eyePupils.push(irisGroup);

    const cornea = new THREE.Mesh(corneaGeo, corneaMat);
    cornea.scale.set(0.5, 0.86, 1.06);
    cornea.position.set(0.162, 0.214, zSign * 0.066);

    const brow = new THREE.Mesh(browGeo, browMat);
    brow.position.set(0.174, 0.256, zSign * 0.068);
    brow.rotation.x = zSign * 0.14;
    brow.rotation.y = zSign * -0.14;
    eyebrows.push(brow);
    headGroup.add(eye, eyelid, irisGroup, cornea, brow);
  }

  // Thick Jet-Black Textured Curtain Fringe Hair (faithful to reference photo — rounded volume + layered bangs over forehead & temples)
  const hairCrown = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.198, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    mats.heroHairMat
  );
  hairCrown.scale.set(1.06, 1.06, 1.03);
  hairCrown.position.set(-0.015, 0.235, 0);
  hairCrown.castShadow = true;
  headGroup.add(hairCrown);

  const lockSpecs: Array<[THREE.Vector3[], number]> = [
    // Layered forward-swept curtain bangs over forehead (subtle center-left part like photo)
    [[new THREE.Vector3(0.05, 0.39, 0.01), new THREE.Vector3(0.15, 0.36, 0.03), new THREE.Vector3(0.195, 0.282, 0.015)], 0.034],
    [[new THREE.Vector3(0.05, 0.385, 0.05), new THREE.Vector3(0.15, 0.345, 0.075), new THREE.Vector3(0.185, 0.268, 0.068)], 0.034],
    [[new THREE.Vector3(0.05, 0.385, -0.045), new THREE.Vector3(0.15, 0.345, -0.07), new THREE.Vector3(0.185, 0.268, -0.062)], 0.034],
    [[new THREE.Vector3(0.04, 0.37, 0.1), new THREE.Vector3(0.125, 0.315, 0.135), new THREE.Vector3(0.145, 0.225, 0.142)], 0.035],
    [[new THREE.Vector3(0.04, 0.37, -0.1), new THREE.Vector3(0.125, 0.315, -0.135), new THREE.Vector3(0.145, 0.225, -0.142)], 0.035],
    // Temple & sideburn coverage
    [[new THREE.Vector3(-0.01, 0.35, 0.15), new THREE.Vector3(0.03, 0.27, 0.185), new THREE.Vector3(0.05, 0.185, 0.175)], 0.034],
    [[new THREE.Vector3(-0.01, 0.35, -0.15), new THREE.Vector3(0.03, 0.27, -0.185), new THREE.Vector3(0.05, 0.185, -0.175)], 0.034],
    // Full rounded top/crown volume
    [[new THREE.Vector3(0.04, 0.41, 0), new THREE.Vector3(-0.06, 0.435, 0), new THREE.Vector3(-0.18, 0.38, 0)], 0.052],
    [[new THREE.Vector3(0.02, 0.4, 0.08), new THREE.Vector3(-0.08, 0.415, 0.11), new THREE.Vector3(-0.19, 0.34, 0.12)], 0.046],
    [[new THREE.Vector3(0.02, 0.4, -0.08), new THREE.Vector3(-0.08, 0.415, -0.11), new THREE.Vector3(-0.19, 0.34, -0.12)], 0.046],
    // Clean tapered back nape locks
    [[new THREE.Vector3(-0.1, 0.34, 0), new THREE.Vector3(-0.19, 0.25, 0), new THREE.Vector3(-0.195, 0.12, 0)], 0.054],
    [[new THREE.Vector3(-0.08, 0.32, 0.1), new THREE.Vector3(-0.165, 0.22, 0.13), new THREE.Vector3(-0.17, 0.125, 0.11)], 0.044],
    [[new THREE.Vector3(-0.08, 0.32, -0.1), new THREE.Vector3(-0.165, 0.22, -0.13), new THREE.Vector3(-0.17, 0.125, -0.11)], 0.044],
  ];
  for (const [pts, radius] of lockSpecs) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const lockGeo = tracker.geo(new THREE.TubeGeometry(curve, 10, radius, 8, false));
    const lock = new THREE.Mesh(lockGeo, mats.heroHairMat);
    headGroup.add(lock);
  }

  // Hidden Phase II astral ribbons (hidden in normal form to preserve natural hair silhouette)
  const ribbonGeo1 = tracker.geo(new THREE.BoxGeometry(0.16, 0.032, 0.016));
  ribbonGeo1.translate(-0.08, 0, 0);
  const ribbonGeo2 = tracker.geo(new THREE.BoxGeometry(0.16, 0.024, 0.012));
  ribbonGeo2.translate(-0.08, 0, 0);

  const ribbonL = new THREE.Group();
  ribbonL.position.set(-0.18, 0.31, 0.07);
  ribbonL.add(new THREE.Mesh(ribbonGeo1, mats.astralGoldMat));
  const ribbonL2 = new THREE.Group();
  ribbonL2.position.set(-0.155, 0, 0);
  ribbonL2.add(new THREE.Mesh(ribbonGeo2, mats.astralGoldMat));
  ribbonL.add(ribbonL2);
  ribbonL.visible = false;

  const ribbonR = new THREE.Group();
  ribbonR.position.set(-0.18, 0.29, -0.07);
  ribbonR.add(new THREE.Mesh(ribbonGeo1, mats.astralGoldMat));
  const ribbonR2 = new THREE.Group();
  ribbonR2.position.set(-0.155, 0, 0);
  ribbonR2.add(new THREE.Mesh(ribbonGeo2, mats.astralGoldMat));
  ribbonR.add(ribbonR2);
  ribbonR.visible = false;
  headGroup.add(ribbonL, ribbonR);

  // Astral Energy Cloak (toggled visible ONLY during Segunda Fase in sceneRenderer.ts)
  const capeSegs: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const segGroup = new THREE.Group();
    const len = 0.22;
    const radiusTop = 0.22 + i * 0.036;
    const radiusBot = 0.256 + i * 0.04;
    const arcGeo = tracker.geo(
      new THREE.CylinderGeometry(
        radiusTop,
        radiusBot,
        len,
        12,
        1,
        true,
        -Math.PI * 0.38,
        Math.PI * 0.76
      )
    );
    arcGeo.translate(0, -len * 0.5, 0);
    const cloth = new THREE.Mesh(arcGeo, mats.heroCapeMat);
    cloth.rotation.y = -Math.PI * 0.5;
    segGroup.add(cloth);

    if (i === 3) {
      const hemGeo = tracker.geo(
        new THREE.CylinderGeometry(
          radiusBot * 1.005,
          radiusBot * 1.01,
          0.04,
          12,
          1,
          true,
          -Math.PI * 0.38,
          Math.PI * 0.76
        )
      );
      const goldEdge = new THREE.Mesh(hemGeo, mats.astralGoldMat);
      goldEdge.rotation.y = -Math.PI * 0.5;
      goldEdge.position.y = -len + 0.02;
      segGroup.add(goldEdge);
    }

    segGroup.position.set(i === 0 ? -0.02 : 0, i === 0 ? 0.48 : -0.19, 0);
    segGroup.rotation.z = i === 0 ? -0.28 : -0.08;
    if (i === 0) {
      segGroup.visible = false;
      upperBodyGroup.add(segGroup);
    } else {
      capeSegs[i - 1].add(segGroup);
    }
    capeSegs.push(segGroup);
  }

  // Articulated 2-joint Right Sword Arm (Patterned Teal Short Sleeve -> Bare Warm Tan Forearm -> Silver Chain Bracelet -> Bare Hand -> Master Energy Sword)
  const swordArmPivot = new THREE.Group();
  swordArmPivot.position.set(0.05, 0.42, 0.28);

  const armMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.08, 0.086, 0.145, 12)),
    mats.heroSleevePatternMat
  );
  armMesh.position.y = -0.07;
  armMesh.castShadow = true;
  const armSkinBicep = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.056, 0.05, 0.055, 10)),
    mats.heroSkinMat
  );
  armSkinBicep.position.y = -0.13;

  const swordForearmPivot = new THREE.Group();
  swordForearmPivot.position.set(0, -0.155, 0);

  const elbowSkin = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.05, 10, 8)),
    mats.heroSkinMat
  );
  const forearmSkin = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.05, 0.04, 0.145, 12)),
    mats.heroSkinMat
  );
  forearmSkin.position.y = -0.07;
  forearmSkin.castShadow = true;

  // Sterling silver chain bracelet on right wrist matching photo
  const wristBracelet = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.043, 0.008, 8, 18)),
    mats.heroSilverMat
  );
  wristBracelet.rotation.x = Math.PI / 2;
  wristBracelet.position.y = -0.125;

  const rightHand = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.048, 10, 8)),
    mats.heroSkinMat
  );
  rightHand.scale.set(1.06, 0.96, 0.88);
  rightHand.position.y = -0.15;
  const fingerCurl = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.042, 0.044, 0.062)),
    mats.heroSkinMat
  );
  fingerCurl.position.set(0.032, -0.156, 0);
  const thumbSkin = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.022, 8, 6)),
    mats.heroSkinMat
  );
  thumbSkin.scale.set(1.25, 0.85, 0.85);
  thumbSkin.position.set(0.036, -0.138, 0.034);
  swordForearmPivot.add(elbowSkin, forearmSkin, wristBracelet, rightHand, fingerCurl, thumbSkin);
  swordArmPivot.add(armMesh, armSkinBicep, swordForearmPivot);

  const swordGroup = new THREE.Group();
  swordGroup.position.set(0.08, -0.155, 0);
  swordGroup.rotation.z = -0.52;

  const pommel = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.046, 0)),
    mats.heroRuneMat
  );
  pommel.position.y = -0.11;
  const hilt = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.025, 0.028, 0.2, 10)),
    mats.quiverMat
  );

  const guardCore = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.27, 0.056, 0.09)),
    mats.heroArmorTrimMat
  );
  guardCore.position.y = 0.11;
  const guardGem = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.036, 0)),
    mats.heroRuneMat
  );
  guardGem.position.set(0, 0.11, 0.05);
  const wingGuardGeo = tracker.geo(new THREE.ConeGeometry(0.038, 0.13, 5));
  const guardWingL = new THREE.Mesh(wingGuardGeo, mats.goldMat);
  guardWingL.position.set(0.14, 0.145, 0);
  guardWingL.rotation.z = -0.55;
  const guardWingR = new THREE.Mesh(wingGuardGeo, mats.goldMat);
  guardWingR.position.set(-0.14, 0.145, 0);
  guardWingR.rotation.z = 0.55;

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.05, 0);
  bladeShape.lineTo(0.05, 0);
  bladeShape.lineTo(0.036, 0.76);
  bladeShape.lineTo(0, 0.98);
  bladeShape.lineTo(-0.036, 0.76);
  bladeShape.closePath();
  const bladeGeo = tracker.geo(
    new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    })
  );
  bladeGeo.translate(0, 0, -0.011);
  const bladeSteelEdge = new THREE.Mesh(bladeGeo, mats.steelMat);
  bladeSteelEdge.position.y = 0.14;
  bladeSteelEdge.scale.set(1.14, 1.01, 0.72);
  const blade = new THREE.Mesh(bladeGeo, mats.swordGlowMat);
  blade.position.y = 0.14;

  const bladeSpine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.024, 0.78, 0.054)),
    mats.heroRuneMat
  );
  bladeSpine.position.y = 0.54;

  const swordAuraMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  const swordAuraMesh = new THREE.Mesh(bladeGeo, swordAuraMat);
  swordAuraMesh.position.y = 0.14;
  swordAuraMesh.scale.set(1.45, 1.05, 2.2);
  swordAuraMesh.visible = false;

  swordGroup.add(
    pommel,
    hilt,
    guardCore,
    guardGem,
    guardWingL,
    guardWingR,
    bladeSteelEdge,
    blade,
    bladeSpine,
    swordAuraMesh
  );
  swordForearmPivot.add(swordGroup);
  upperBodyGroup.add(swordArmPivot);

  // Articulated 2-joint Left Off-Arm (Solid Teal Short Sleeve -> Bare Tan Forearm & Hand)
  const offArmPivot = new THREE.Group();
  offArmPivot.position.set(0.03, 0.42, -0.28);
  const offSleeve = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.078, 0.084, 0.145, 12)),
    mats.heroTunicMat
  );
  offSleeve.position.y = -0.07;
  offSleeve.castShadow = true;
  const offBicepSkin = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.054, 0.048, 0.055, 10)),
    mats.heroSkinMat
  );
  offBicepSkin.position.y = -0.13;

  const offForearmPivot = new THREE.Group();
  offForearmPivot.position.set(0, -0.15, 0);
  const offElbow = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.048, 10, 8)),
    mats.heroSkinMat
  );
  const offForearmSkin = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.048, 0.038, 0.14, 12)),
    mats.heroSkinMat
  );
  offForearmSkin.position.y = -0.068;
  offForearmSkin.castShadow = true;
  const offHand = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.046, 10, 8)),
    mats.heroSkinMat
  );
  offHand.scale.set(1.05, 0.95, 0.85);
  offHand.position.y = -0.142;
  const offFingers = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.038, 0.04, 0.056)),
    mats.heroSkinMat
  );
  offFingers.position.set(0.022, -0.154, 0);
  offForearmPivot.add(offElbow, offForearmSkin, offHand, offFingers);
  offArmPivot.add(offSleeve, offBicepSkin, offForearmPivot);
  upperBodyGroup.add(offArmPivot);

  // 3D Double-Layer Sword Slash Crescent FX
  const slashArcMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const slashArcMesh = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(0.62, 1.42, 18, 1, -Math.PI * 0.45, Math.PI * 0.9)),
    slashArcMat
  );
  slashArcMesh.position.set(0.56, 0.82, 0.12);
  slashArcMesh.visible = false;
  bodyGroup.add(slashArcMesh);

  const slashOuterMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const slashOuterMesh = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(1.22, 1.56, 18, 1, -Math.PI * 0.38, Math.PI * 0.76)),
    slashOuterMat
  );
  slashOuterMesh.position.set(0.56, 0.82, 0.14);
  slashOuterMesh.visible = false;
  bodyGroup.add(slashOuterMesh);

  // 3D Humor Shockwave Ring + Harmonic Dome FX
  const humorWaveMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const humorWaveMesh = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.0, 0.085, 6, 28)),
    humorWaveMat
  );
  humorWaveMesh.rotation.x = Math.PI / 2;
  humorWaveMesh.position.y = 0.65;
  humorWaveMesh.visible = false;
  root.add(humorWaveMesh);

  const humorDomeMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const humorDomeMesh = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.95, 18, 12)),
    humorDomeMat
  );
  humorDomeMesh.position.y = 0.65;
  humorDomeMesh.visible = false;
  root.add(humorDomeMesh);

  // 3D Meteor Slam Seismic Shockwave Ring + Crater Dome FX
  const slamWaveMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const slamWaveMesh = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(0.55, 1.08, 28)),
    slamWaveMat
  );
  slamWaveMesh.rotation.x = -Math.PI / 2;
  slamWaveMesh.position.y = 0.08;
  slamWaveMesh.visible = false;
  root.add(slamWaveMesh);

  const slamDomeMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const slamDomeMesh = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.88, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    slamDomeMat
  );
  slamDomeMesh.position.y = 0.04;
  slamDomeMesh.visible = false;
  root.add(slamDomeMesh);

  // Light Bow Aiming Arm (bare athletic forearm emerging from teal t-shirt sleeve)
  const bowArmPivot = new THREE.Group();
  bowArmPivot.position.set(0.14, 0.38, -0.26);

  const bowArmSleeve = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.064, 0.056, 0.12, 10)),
    mats.heroTunicMat
  );
  bowArmSleeve.rotation.z = Math.PI / 2;
  bowArmSleeve.position.x = 0.055;
  const bowArmSkin = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.048, 0.04, 0.14, 10)),
    mats.heroSkinMat
  );
  bowArmSkin.rotation.z = Math.PI / 2;
  bowArmSkin.position.x = 0.155;
  bowArmPivot.add(bowArmSleeve, bowArmSkin);

  const bowArc = new THREE.Mesh(recurveBowGeo, mats.bowWoodMat);
  bowArc.position.x = 0.18;
  bowArmPivot.add(bowArc);

  const bowTipGeo = tracker.geo(new THREE.OctahedronGeometry(0.045, 0));
  const bowTipTop = new THREE.Mesh(bowTipGeo, mats.heroArmorTrimMat);
  bowTipTop.position.set(0.1, 0.34, 0);
  const bowTipBot = new THREE.Mesh(bowTipGeo, mats.heroArmorTrimMat);
  bowTipBot.position.set(0.1, -0.34, 0);
  bowArmPivot.add(bowTipTop, bowTipBot);

  const bowString = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.66, 4)),
    mats.bowGlowMat
  );
  bowString.position.x = 0.1;
  bowArmPivot.add(bowString);

  const bowArrow = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6)),
    mats.bowGlowMat
  );
  bowArrow.rotation.z = Math.PI / 2;
  bowArrow.position.set(0.36, 0, 0);
  bowArrow.visible = false;
  bowArmPivot.add(bowArrow);
  bowArmPivot.visible = false;

  upperBodyGroup.add(bowArmPivot);

  // Heroic Battle Aura Ring at Hero's Feet
  const heroAuraMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const heroAuraRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(0.46, 0.68, 24)),
    heroAuraMat
  );
  heroAuraRing.rotation.x = -Math.PI / 2;
  heroAuraRing.position.y = 0.045;
  root.add(heroAuraRing);

  // Golden Phoenix Reassembly Ring for Extra-Life Revival
  const reviveRingMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const reviveRingMesh = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.92, 0.06, 8, 32)),
    reviveRingMat
  );
  reviveRingMesh.rotation.x = Math.PI / 2;
  reviveRingMesh.position.y = 0.55;
  reviveRingMesh.visible = false;
  root.add(reviveRingMesh);

  // Discipline Shield bubble + inner geodesic shimmer + dual counter-rotating runic rings
  const shieldGroup = new THREE.Group();
  shieldGroup.position.y = 0.74;
  shieldGroup.visible = false;

  const shieldSphere = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.9, 16, 12)),
    mats.shieldMat
  );
  const shieldInnerDome = new THREE.Mesh(
    tracker.geo(new THREE.IcosahedronGeometry(0.84, 1)),
    tracker.mat(
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        wireframe: true,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    )
  );
  const shieldRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.96, 0.035, 6, 24)),
    mats.swordGlowMat
  );
  shieldRing.rotation.x = Math.PI / 2.6;
  const shieldRing2 = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.04, 0.026, 6, 6)),
    mats.goldMat
  );
  shieldRing2.rotation.y = Math.PI / 3;
  shieldGroup.add(shieldSphere, shieldInnerDome, shieldRing, shieldRing2);
  root.add(shieldGroup);

  // Hero Phase 2 Awakening Form ("Segunda Fase" — Astral Light Wings, Crown, Halo & Orbiting Runes)
  const phase2Group = new THREE.Group();
  phase2Group.visible = false;

  const phase2Wings: THREE.Group[] = [];
  const p2WingShape = new THREE.Shape();
  p2WingShape.moveTo(0, -0.05);
  p2WingShape.quadraticCurveTo(-0.38, -0.08, -0.84, 0.14);
  p2WingShape.lineTo(-0.98, 0.22);
  p2WingShape.quadraticCurveTo(-0.46, 0.14, 0, 0.09);
  p2WingShape.closePath();
  const p2WingGeo = tracker.geo(
    new THREE.ExtrudeGeometry(p2WingShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 2,
    })
  );
  p2WingGeo.translate(0, 0, -0.014);
  const p2TipGeo = tracker.geo(new THREE.ConeGeometry(0.065, 0.34, 5));
  for (const side of [-1, 1] as const) {
    for (let tier = 0; tier < 3; tier++) {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(-0.2, 0.44 - tier * 0.11, side * 0.18);
      wingPivot.rotation.y = side * (0.48 - tier * 0.08);
      wingPivot.rotation.z = 0.42 - tier * 0.28;

      const bladePlate = new THREE.Mesh(
        p2WingGeo,
        tier === 1 ? mats.heroRuneMat : mats.astralGoldMat
      );
      bladePlate.scale.set(1 - tier * 0.14, 1, 1);
      const tipCone = new THREE.Mesh(p2TipGeo, mats.astralBladeMat);
      tipCone.position.set(-0.94 + tier * 0.13, 0.22 - tier * 0.02, 0);
      tipCone.rotation.z = Math.PI / 2 - 0.16;

      wingPivot.add(bladePlate, tipCone);
      upperBodyGroup.add(wingPivot);
      phase2Wings.push(wingPivot);
    }
  }
  const phase2HaloRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.42, 0.032, 8, 28)),
    mats.astralGoldMat
  );
  phase2HaloRing.position.set(-0.14, 0.78, 0);
  phase2HaloRing.rotation.y = Math.PI / 2;
  phase2Group.add(phase2HaloRing);

  const phase2Crown = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.22, 0.028, 6, 16)),
    mats.astralBladeMat
  );
  phase2Crown.rotation.x = Math.PI / 2;
  phase2Crown.position.set(0, 0.98, 0);
  phase2Group.add(phase2Crown);

  const phase2Orbs: THREE.Mesh[] = [];
  const p2OrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  for (let i = 0; i < 4; i++) {
    const orb = new THREE.Mesh(p2OrbGeo, i % 2 === 0 ? mats.astralGoldMat : mats.heroRuneMat);
    phase2Group.add(orb);
    phase2Orbs.push(orb);
  }
  upperBodyGroup.add(phase2Group);

  return {
    root,
    bodyGroup,
    upperBodyGroup,
    torsoMesh,
    headGroup,
    legL,
    legR,
    kneeL,
    kneeR,
    skirtFront,
    skirtBack,
    swordArmPivot,
    swordForearmPivot,
    swordGroup,
    swordBladeMesh: blade,
    swordAuraMesh,
    swordAuraMat,
    offArmPivot,
    offForearmPivot,
    bowArmPivot,
    bowHolster,
    bowArrow,
    eyePupils,
    irisMeshes,
    eyelids,
    eyebrows,
    capeSegs,
    ribbonL,
    ribbonL2,
    ribbonR,
    ribbonR2,
    slashArcMesh,
    slashArcMat,
    slashOuterMesh,
    slashOuterMat,
    humorWaveMesh,
    humorWaveMat,
    humorDomeMesh,
    humorDomeMat,
    slamWaveMesh,
    slamWaveMat,
    slamDomeMesh,
    slamDomeMat,
    heroAuraRing,
    heroAuraMat,
    reviveRingMesh,
    reviveRingMat,
    phase2Group,
    phase2Wings,
    phase2Crown,
    phase2HaloRing,
    phase2Orbs,
    shieldGroup,
    shieldRing,
    shieldRing2,
    shieldInnerDome,
    contactShadow,
    facingYaw: 0,
    flipAngle: 0,
    didAirFlip: false,
  };
}

/** Alias kept for compatibility with sceneRenderer and models re-exports */
export const createHeroRig = createProtagonist3DRig;

/**
 * Construye una versión independiente y exportable (sin texturas Canvas ni efectos de combate)
 * del personaje 3D listo para inspección o exportación a GLTF/GLB.
 */
export function createStandaloneProtagonist3D(): THREE.Group {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const trackerLike: GeometryTracker = {
    geometries,
    materials,
    geo<T extends THREE.BufferGeometry>(g: T): T {
      geometries.push(g);
      return g;
    },
    mat<T extends THREE.Material>(m: T): T {
      materials.push(m);
      return m;
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };

  const p = PROTAGONIST_PHOTO_PROFILE;
  const standaloneMats = {
    contactShadowMat: new THREE.MeshBasicMaterial({ visible: false }),
    heroSkinMat: new THREE.MeshStandardMaterial({ color: p.skinHex, roughness: 0.62, metalness: 0.02 }),
    heroHairMat: new THREE.MeshStandardMaterial({ color: p.hairHex, roughness: 0.5, metalness: 0.06 }),
    heroIrisNormalMat: new THREE.MeshStandardMaterial({ color: p.eyeIrisHex, roughness: 0.16, metalness: 0.02 }),
    heroTunicMat: new THREE.MeshStandardMaterial({ color: p.shirtTealHex, roughness: 0.72, metalness: 0.02 }),
    heroSleevePatternMat: new THREE.MeshStandardMaterial({ color: 0x1e767b, roughness: 0.68, metalness: 0.04 }),
    heroCargoMat: new THREE.MeshStandardMaterial({ color: p.cargoOliveHex, roughness: 0.82, metalness: 0.02 }),
    heroSilverMat: new THREE.MeshStandardMaterial({ color: p.silverHex, roughness: 0.2, metalness: 0.92 }),
    heroArmorTrimMat: new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.35, metalness: 0.7 }),
    heroSneakerUpperMat: new THREE.MeshStandardMaterial({ color: p.sneakerUpperHex, roughness: 0.76, metalness: 0.03 }),
    heroSneakerMidsoleMat: new THREE.MeshStandardMaterial({ color: p.sneakerMidsoleHex, roughness: 0.44, metalness: 0.02 }),
    heroSneakerOutsoleMat: new THREE.MeshStandardMaterial({ color: 0x1d211b, roughness: 0.86, metalness: 0.02 }),
    heroSneakerLimeMat: new THREE.MeshStandardMaterial({ color: p.sneakerLimeHex, roughness: 0.42, metalness: 0.04 }),
    heroRuneMat: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6 }),
    heroCapeMat: new THREE.MeshStandardMaterial({ color: 0x165e68, visible: false }),
    bowWoodMat: new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.6 }),
    bowGlowMat: new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.5 }),
    quiverMat: new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.72 }),
    steelMat: new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.22, metalness: 0.88 }),
    swordGlowMat: new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x0891b2, emissiveIntensity: 0.65 }),
    goldMat: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 }),
    astralGoldMat: new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.22, metalness: 0.8 }),
    astralBladeMat: new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.2, metalness: 0.75 }),
    shieldMat: new THREE.MeshStandardMaterial({ color: 0x38bdf8, visible: false }),
  } as unknown as SharedMaterialBundle;

  const rig = createProtagonist3DRig(standaloneMats, trackerLike);
  rig.contactShadow.visible = false;
  rig.heroAuraRing.visible = false;
  rig.bowHolster.visible = false;
  return rig.root;
}
