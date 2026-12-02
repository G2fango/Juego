import * as THREE from 'three';
import { EnemyKind, MiniBossKind } from '../types';
import { SharedMaterialBundle } from './materials';

export class GeometryTracker {
  public geometries: THREE.BufferGeometry[] = [];
  public materials: THREE.Material[] = [];

  public geo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  public mat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  public dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries = [];
    this.materials = [];
  }
}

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

export function createHeartGeometry(tracker: GeometryTracker): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.22);
  s.bezierCurveTo(0.26, -0.05, 0.3, 0.22, 0.14, 0.28);
  s.bezierCurveTo(0.05, 0.31, 0, 0.22, 0, 0.16);
  s.bezierCurveTo(0, 0.22, -0.05, 0.31, -0.14, 0.28);
  s.bezierCurveTo(-0.3, 0.22, -0.26, -0.05, 0, -0.22);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.center();
  return tracker.geo(geo);
}

export function createHeroRig(mats: SharedMaterialBundle, tracker: GeometryTracker): HeroRig {
  const root = new THREE.Group();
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

  // Articulated 2-joint legs: sculpted Lathe thigh + cuisse plate -> knee poleyn pivot -> sculpted greave & articulated sabaton boot (sole flush at y=0)
  const thighProfile = [
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.088, 0.08),
    new THREE.Vector2(0.104, 0.17),
    new THREE.Vector2(0.095, 0.24),
  ];
  const thighGeo = tracker.geo(new THREE.LatheGeometry(thighProfile, 14));
  const cuisseGeo = tracker.geo(
    new THREE.CylinderGeometry(0.102, 0.086, 0.16, 10, 1, false, -Math.PI * 0.42, Math.PI * 0.84)
  );
  const thighStrapGeo = tracker.geo(new THREE.TorusGeometry(0.094, 0.014, 6, 14));
  const kneeCapGeo = tracker.geo(new THREE.SphereGeometry(0.082, 12, 10));
  const kneeRimGeo = tracker.geo(new THREE.TorusGeometry(0.078, 0.015, 6, 14));
  const kneeFinGeo = tracker.geo(new THREE.ConeGeometry(0.028, 0.11, 5));

  const greaveProfile = [
    new THREE.Vector2(0.06, 0.0),
    new THREE.Vector2(0.068, 0.08),
    new THREE.Vector2(0.084, 0.16),
    new THREE.Vector2(0.076, 0.23),
  ];
  const greaveGeo = tracker.geo(new THREE.LatheGeometry(greaveProfile, 14));
  const shinGuardGeo = tracker.geo(
    new THREE.CylinderGeometry(0.082, 0.066, 0.18, 10, 1, false, -Math.PI * 0.35, Math.PI * 0.7)
  );
  const bootCuffGeo = tracker.geo(new THREE.CylinderGeometry(0.086, 0.076, 0.065, 12));
  const bootAnkleGeo = tracker.geo(new THREE.SphereGeometry(0.068, 10, 8));
  const bootVampGeo = tracker.geo(new THREE.SphereGeometry(0.082, 12, 10));
  const bootSoleGeo = tracker.geo(new THREE.BoxGeometry(0.245, 0.048, 0.162));
  const toeCapGeo = tracker.geo(new THREE.SphereGeometry(0.07, 12, 10));
  const heelSpurGeo = tracker.geo(new THREE.ConeGeometry(0.02, 0.085, 5));

  const makeLeg = (zOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(0, 0.48, zOffset);

    const thigh = new THREE.Mesh(thighGeo, mats.heroTunicMat);
    thigh.position.y = -0.24;
    thigh.castShadow = true;

    const cuisse = new THREE.Mesh(cuisseGeo, mats.darkArmorMat);
    cuisse.rotation.y = Math.PI * 0.5;
    cuisse.position.set(0.015, -0.12, 0);
    cuisse.castShadow = true;

    const strap = new THREE.Mesh(thighStrapGeo, mats.quiverMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.y = -0.13;

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.23, 0);

    const knee = new THREE.Mesh(kneeCapGeo, mats.heroArmorTrimMat);
    knee.scale.set(0.92, 1.05, 0.92);
    knee.position.set(0.028, 0, 0);

    const kneeRim = new THREE.Mesh(kneeRimGeo, mats.goldMat);
    kneeRim.rotation.y = Math.PI / 2;
    kneeRim.position.set(0.036, 0, 0);

    const kneeFin = new THREE.Mesh(kneeFinGeo, mats.goldMat);
    kneeFin.position.set(0.052, 0.042, 0);
    kneeFin.rotation.z = -0.34;

    const greave = new THREE.Mesh(greaveGeo, mats.darkArmorMat);
    greave.position.y = -0.22;
    greave.castShadow = true;

    const shinGuard = new THREE.Mesh(shinGuardGeo, mats.steelMat);
    shinGuard.rotation.y = Math.PI * 0.5;
    shinGuard.position.set(0.016, -0.11, 0);
    shinGuard.castShadow = true;

    const bootCuff = new THREE.Mesh(bootCuffGeo, mats.quiverMat);
    bootCuff.position.set(0.005, -0.16, 0);

    const bootAnkle = new THREE.Mesh(bootAnkleGeo, mats.quiverMat);
    bootAnkle.position.set(0, -0.195, 0);

    const bootVamp = new THREE.Mesh(bootVampGeo, mats.quiverMat);
    bootVamp.scale.set(1.38, 0.62, 0.92);
    bootVamp.position.set(0.072, -0.205, 0);

    const bootSole = new THREE.Mesh(bootSoleGeo, mats.darkArmorMat);
    bootSole.position.set(0.056, -0.226, 0);

    const toeCap = new THREE.Mesh(toeCapGeo, mats.steelMat);
    toeCap.scale.set(1.08, 0.62, 0.9);
    toeCap.position.set(0.145, -0.208, 0);

    const heelSpur = new THREE.Mesh(heelSpurGeo, mats.goldMat);
    heelSpur.position.set(-0.072, -0.198, 0);
    heelSpur.rotation.z = 1.32;

    kneePivot.add(
      knee,
      kneeRim,
      kneeFin,
      greave,
      shinGuard,
      bootCuff,
      bootAnkle,
      bootVamp,
      bootSole,
      toeCap,
      heelSpur
    );
    legPivot.add(thigh, cuisse, strap, kneePivot);
    return { legPivot, kneePivot };
  };

  const legBuiltL = makeLeg(0.125);
  const legBuiltR = makeLeg(-0.125);
  const legL = legBuiltL.legPivot;
  const legR = legBuiltR.legPivot;
  const kneeL = legBuiltL.kneePivot;
  const kneeR = legBuiltR.kneePivot;
  bodyGroup.add(legL, legR);

  // Anatomically Sculpted Hero Torso (Lathe athletic taper: hips -> waist -> broad ribcage -> shoulders)
  const torsoProfile = [
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.21, 0.08),
    new THREE.Vector2(0.168, 0.19),
    new THREE.Vector2(0.22, 0.34),
    new THREE.Vector2(0.252, 0.48),
    new THREE.Vector2(0.155, 0.56),
  ];
  const torsoMesh = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(torsoProfile, 18)),
    mats.heroTunicMat
  );
  torsoMesh.scale.set(0.92, 1, 1.12);
  torsoMesh.castShadow = true;
  upperBodyGroup.add(torsoMesh);

  // Sculpted Layered Steel Cuirass (contoured chestplate shell + golden sternum ridge + segmented abdominal lames + dorsal plate)
  const cuirassShell = new THREE.Mesh(
    tracker.geo(
      new THREE.CylinderGeometry(0.238, 0.195, 0.25, 16, 1, false, -Math.PI * 0.48, Math.PI * 0.96)
    ),
    mats.darkArmorMat
  );
  cuirassShell.rotation.y = Math.PI * 0.5;
  cuirassShell.scale.set(1.06, 1, 0.94);
  cuirassShell.position.set(0.025, 0.37, 0);
  cuirassShell.castShadow = true;
  upperBodyGroup.add(cuirassShell);

  const breastBevel = new THREE.Mesh(
    tracker.geo(
      new THREE.CylinderGeometry(0.244, 0.215, 0.14, 14, 1, false, -Math.PI * 0.4, Math.PI * 0.8)
    ),
    mats.steelMat
  );
  breastBevel.rotation.y = Math.PI * 0.5;
  breastBevel.scale.set(1.04, 1, 0.98);
  breastBevel.position.set(0.032, 0.405, 0);
  upperBodyGroup.add(breastBevel);

  // Overlapping abdominal fauld lames (3 articulated steel plates)
  for (let i = 0; i < 3; i++) {
    const rTop = 0.198 - i * 0.008;
    const rBot = 0.186 - i * 0.006;
    const lame = new THREE.Mesh(
      tracker.geo(
        new THREE.CylinderGeometry(rTop, rBot, 0.056, 14, 1, false, -Math.PI * 0.44, Math.PI * 0.88)
      ),
      i === 1 ? mats.steelMat : mats.darkArmorMat
    );
    lame.rotation.y = Math.PI * 0.5;
    lame.scale.set(1.04, 1, 0.93);
    lame.position.set(0.02, 0.22 - i * 0.05, 0);
    upperBodyGroup.add(lame);
  }

  const backPlate = new THREE.Mesh(
    tracker.geo(
      new THREE.CylinderGeometry(0.22, 0.175, 0.34, 14, 1, false, -Math.PI * 0.46, Math.PI * 0.92)
    ),
    mats.darkArmorMat
  );
  backPlate.rotation.y = -Math.PI * 0.5;
  backPlate.position.set(-0.025, 0.34, 0);
  upperBodyGroup.add(backPlate);

  // Forged golden filigree chest trim
  const harnessBarGeo = tracker.geo(new THREE.BoxGeometry(0.032, 0.26, 0.04));
  for (const zs of [1, -1]) {
    const bar = new THREE.Mesh(harnessBarGeo, mats.goldMat);
    bar.position.set(0.222, 0.36, zs * 0.105);
    bar.rotation.x = zs * 0.36;
    upperBodyGroup.add(bar);
  }

  // Glowing Heroic Rune Core in forged golden bezel
  const chestCrestOuter = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.105, 0)),
    mats.heroArmorTrimMat
  );
  chestCrestOuter.scale.set(0.42, 1.12, 0.92);
  chestCrestOuter.position.set(0.236, 0.365, 0);
  upperBodyGroup.add(chestCrestOuter);

  const chestRuneCore = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.062, 0)),
    mats.heroRuneMat
  );
  chestRuneCore.scale.set(0.55, 1.05, 0.75);
  chestRuneCore.position.set(0.262, 0.365, 0);
  upperBodyGroup.add(chestRuneCore);

  // Stitched Leather Belt + Gold Rune Buckle + Side Tassets + Waist Scabbard
  const belt = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.205, 0.22, 0.088, 16)),
    mats.quiverMat
  );
  belt.scale.set(0.96, 1, 1.14);
  belt.position.y = 0.04;
  upperBodyGroup.add(belt);

  const buckle = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.046, 6)),
    mats.heroArmorTrimMat
  );
  buckle.rotation.z = Math.PI / 2;
  buckle.position.set(0.21, 0.04, 0);
  const buckleGem = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.034, 0)),
    mats.heroRuneMat
  );
  buckleGem.position.set(0.238, 0.04, 0);
  upperBodyGroup.add(buckle, buckleGem);

  // Overlapping armored hip tasset plates & brass trim
  const tassetGeo = tracker.geo(new THREE.BoxGeometry(0.21, 0.17, 0.042));
  const tassetTrimGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.03, 0.048));
  for (const zs of [-1, 1]) {
    const tasset = new THREE.Mesh(tassetGeo, mats.quiverMat);
    tasset.position.set(0.02, -0.06, zs * 0.24);
    tasset.rotation.x = zs * -0.18;
    const tTrim = new THREE.Mesh(tassetTrimGeo, mats.goldMat);
    tTrim.position.set(0.02, -0.135, zs * 0.252);
    tTrim.rotation.x = zs * -0.18;
    upperBodyGroup.add(tasset, tTrim);
  }

  // Leather shoulder harness straps with brass studs
  const strapGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.032, 0.26));
  for (const zs of [-1, 1]) {
    const strap = new THREE.Mesh(strapGeo, mats.quiverMat);
    strap.position.set(0.04, 0.495, zs * 0.16);
    strap.rotation.z = -0.18;
    upperBodyGroup.add(strap);
  }

  // Waist Sword Scabbard at left hip
  const scabbardGroup = new THREE.Group();
  scabbardGroup.position.set(-0.08, 0.02, -0.25);
  scabbardGroup.rotation.z = 1.05;
  const scabbardBody = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.036, 0.028, 0.72, 10)),
    mats.quiverMat
  );
  const scabbardThroat = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.046, 0.044, 0.1, 10)),
    mats.goldMat
  );
  scabbardThroat.position.y = 0.33;
  const scabbardTip = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.036, 0.12, 8)),
    mats.goldMat
  );
  scabbardTip.rotation.z = Math.PI;
  scabbardTip.position.y = -0.39;
  scabbardGroup.add(scabbardBody, scabbardThroat, scabbardTip);
  upperBodyGroup.add(scabbardGroup);

  const skirtGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 0.24, 12, 1, false, -0.7, 1.4));
  const skirtFront = new THREE.Mesh(skirtGeo, mats.heroTunicMat);
  skirtFront.rotation.y = Math.PI / 2;
  skirtFront.position.set(0.07, -0.09, 0);
  skirtFront.rotation.z = 0.12;
  const skirtBack = new THREE.Mesh(skirtGeo, mats.heroTunicMat);
  skirtBack.rotation.y = -Math.PI / 2;
  skirtBack.position.set(-0.07, -0.09, 0);
  skirtBack.rotation.z = -0.14;
  upperBodyGroup.add(skirtFront, skirtBack);

  // Curved Forged Steel & Gold Shoulder Pauldrons + Mantle Clasp
  const pauldronCapGeo = tracker.geo(new THREE.SphereGeometry(0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58));
  const pauldronTierGeo = tracker.geo(new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const pauldronRimGeo = tracker.geo(new THREE.TorusGeometry(0.14, 0.022, 8, 16));
  const pauldronWingGeo = tracker.geo(new THREE.ConeGeometry(0.048, 0.18, 5));
  const pauldronRuneGeo = tracker.geo(new THREE.OctahedronGeometry(0.034, 0));
  const claspGeo = tracker.geo(new THREE.OctahedronGeometry(0.05, 0));
  for (const zSign of [1, -1]) {
    const pGroup = new THREE.Group();
    pGroup.position.set(0.01, 0.48, zSign * 0.27);
    pGroup.rotation.x = zSign * -0.28;
    const pPlate = new THREE.Mesh(pauldronCapGeo, mats.steelMat);
    pPlate.scale.set(1.14, 0.92, 1.02);
    pPlate.castShadow = true;
    const pTier2 = new THREE.Mesh(pauldronTierGeo, mats.darkArmorMat);
    pTier2.position.set(0, -0.045, zSign * 0.025);
    pTier2.scale.set(1.1, 0.85, 0.96);
    const pRim = new THREE.Mesh(pauldronRimGeo, mats.goldMat);
    pRim.rotation.x = Math.PI / 2;
    const pWing = new THREE.Mesh(pauldronWingGeo, mats.goldMat);
    pWing.position.set(-0.08, 0.11, zSign * 0.06);
    pWing.rotation.x = zSign * -0.45;
    const pRune = new THREE.Mesh(pauldronRuneGeo, mats.heroRuneMat);
    pRune.position.set(0.04, 0.09, zSign * 0.06);
    pGroup.add(pPlate, pTier2, pRim, pWing, pRune);
    upperBodyGroup.add(pGroup);

    const clasp = new THREE.Mesh(claspGeo, mats.goldMat);
    clasp.position.set(0.16, 0.48, zSign * 0.15);
    upperBodyGroup.add(clasp);
  }

  const collarClasp = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.17, 0.034, 10, 18)),
    mats.heroArmorTrimMat
  );
  collarClasp.rotation.x = Math.PI / 2;
  collarClasp.position.set(0, 0.535, 0);
  const gorgetGem = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.038, 0)),
    mats.heroRuneMat
  );
  gorgetGem.position.set(0.175, 0.525, 0);
  upperBodyGroup.add(collarClasp, gorgetGem);

  // Draped crimson shoulder mantle & diagonal stitched leather quiver chest strap
  const mantleScarf = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.215, 0.285, 0.13, 16)),
    mats.heroCapeMat
  );
  mantleScarf.position.set(-0.02, 0.5, 0);
  const quiverStrap = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.24, 0.026, 8, 18)),
    mats.quiverMat
  );
  quiverStrap.scale.set(0.95, 1.28, 0.85);
  quiverStrap.position.set(0.01, 0.31, 0);
  quiverStrap.rotation.y = Math.PI / 2;
  quiverStrap.rotation.x = 0.58;
  upperBodyGroup.add(mantleScarf, quiverStrap);

  // Leather Quiver + Fletched Arrows on Back
  const quiverGroup = new THREE.Group();
  quiverGroup.position.set(-0.22, 0.28, -0.11);
  quiverGroup.rotation.z = 0.38;
  const quiverBody = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.065, 0.048, 0.42, 12)),
    mats.quiverMat
  );
  const quiverBand = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12)),
    mats.heroArmorTrimMat
  );
  quiverBand.position.y = 0.14;
  quiverGroup.add(quiverBody, quiverBand);
  const fletchGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.1, 4));
  for (const [fx, fz] of [
    [-0.02, 0.02],
    [0.02, -0.02],
    [0, 0.025],
  ]) {
    const fletch = new THREE.Mesh(fletchGeo, mats.bowGlowMat);
    fletch.position.set(fx, 0.26, fz);
    quiverGroup.add(fletch);
  }
  upperBodyGroup.add(quiverGroup);

  // Holstered Sculpted Recurve Bow on Back (TubeGeometry S-curve limbs)
  const bowHolster = new THREE.Group();
  bowHolster.position.set(-0.24, 0.31, 0.06);
  bowHolster.rotation.set(0.25, Math.PI * 0.5, -0.45);
  const recurveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, -0.34, 0),
    new THREE.Vector3(0.08, -0.2, 0),
    new THREE.Vector3(0.14, 0, 0),
    new THREE.Vector3(0.08, 0.2, 0),
    new THREE.Vector3(-0.08, 0.34, 0),
  ]);
  const recurveBowGeo = tracker.geo(new THREE.TubeGeometry(recurveCurve, 22, 0.026, 10, false));
  const holsterArc = new THREE.Mesh(recurveBowGeo, mats.bowWoodMat);
  const holsterStr = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.66, 4)),
    mats.bowGlowMat
  );
  holsterStr.position.x = -0.07;
  bowHolster.add(holsterArc, holsterStr);
  upperBodyGroup.add(bowHolster);

  // Anatomically Sculpted Head Group (neck, sculpted cranium & jaw, cheekbones, nose, lips, ears, lit cornea eyes, flowing TubeGeometry hair locks, woven headband)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.54, 0);
  upperBodyGroup.add(headGroup);

  const neck = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.074, 0.094, 0.13, 14)),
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

  // Sculpted cheekbones & jawline taper + defined chin
  const jawProfile = [
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.092, 0.035),
    new THREE.Vector2(0.128, 0.09),
    new THREE.Vector2(0.15, 0.14),
  ];
  const jaw = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(jawProfile, 16)),
    mats.heroSkinMat
  );
  jaw.scale.set(1.02, 1, 0.88);
  jaw.position.set(0.024, 0.068, 0);
  headGroup.add(jaw);

  // Subtle sculpted brow ridge, cheekbones, tapered nose bridge + tip, & contoured upper/lower lips
  const cheekGeo = tracker.geo(new THREE.SphereGeometry(0.052, 10, 8));
  for (const zSign of [1, -1]) {
    const cheek = new THREE.Mesh(cheekGeo, mats.heroSkinMat);
    cheek.scale.set(0.85, 0.72, 0.78);
    cheek.position.set(0.132, 0.168, zSign * 0.088);
    headGroup.add(cheek);
  }
  const browRidge = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.165, 10)),
    mats.heroSkinMat
  );
  browRidge.rotation.x = Math.PI / 2;
  browRidge.position.set(0.156, 0.246, 0);
  const noseBridge = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.014, 0.024, 0.068, 8)),
    mats.heroSkinMat
  );
  noseBridge.position.set(0.18, 0.198, 0);
  noseBridge.rotation.z = -0.34;
  const noseTip = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.019, 10, 8)),
    mats.heroSkinMat
  );
  noseTip.scale.set(1.05, 0.85, 0.92);
  noseTip.position.set(0.194, 0.172, 0);

  const lipMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0xb56d5c, roughness: 0.48, metalness: 0 })
  );
  const mouthLine = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.009, 0.008, 0.056, 8)),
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

  // Sculpted ears with inner recess
  const earGeo = tracker.geo(new THREE.SphereGeometry(0.04, 10, 8));
  const earInnerGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 6));
  for (const zSign of [1, -1]) {
    const ear = new THREE.Mesh(earGeo, mats.heroSkinMat);
    ear.scale.set(0.55, 1.16, 0.42);
    ear.position.set(-0.015, 0.2, zSign * 0.17);
    const earInner = new THREE.Mesh(earInnerGeo, mats.quiverMat);
    earInner.scale.set(0.45, 0.85, 0.3);
    earInner.position.set(-0.012, 0.2, zSign * 0.176);
    headGroup.add(ear, earInner);
  }

  // Realistic Multi-Layer Lit Eyes (shaded sclera, switchable sapphire/Fase II iris, dark pupil, glossy clearcoat cornea dome, sharp catchlight, curved eyelids & arched TubeGeometry brows)
  const eyeWhiteMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.2, metalness: 0.0 })
  );
  const pupilCoreMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0x050814, roughness: 0.08 })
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
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.58 })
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
    new THREE.Vector3(0, -0.004, -0.034),
    new THREE.Vector3(0.006, 0.007, 0),
    new THREE.Vector3(-0.002, -0.002, 0.034),
  ]);
  const browGeo = tracker.geo(new THREE.TubeGeometry(browCurve, 8, 0.008, 6, false));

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

  // Sculpted Hair Crown + 15 Flowing Curved TubeGeometry Hair Strands (organic windswept silhouette)
  const hairCrown = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.194, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    mats.heroHairMat
  );
  hairCrown.scale.set(1.04, 1.02, 1.0);
  hairCrown.position.set(-0.02, 0.23, 0);
  hairCrown.castShadow = true;
  headGroup.add(hairCrown);

  const lockSpecs: Array<[THREE.Vector3[], number]> = [
    // Swept crown locks arching back
    [[new THREE.Vector3(0.05, 0.39, 0), new THREE.Vector3(-0.06, 0.46, 0), new THREE.Vector3(-0.22, 0.42, 0)], 0.044],
    [[new THREE.Vector3(0.03, 0.38, 0.08), new THREE.Vector3(-0.08, 0.44, 0.12), new THREE.Vector3(-0.22, 0.36, 0.14)], 0.042],
    [[new THREE.Vector3(0.03, 0.38, -0.08), new THREE.Vector3(-0.08, 0.44, -0.12), new THREE.Vector3(-0.22, 0.36, -0.14)], 0.042],
    [[new THREE.Vector3(-0.04, 0.36, 0.05), new THREE.Vector3(-0.16, 0.38, 0.08), new THREE.Vector3(-0.28, 0.27, 0.1)], 0.045],
    [[new THREE.Vector3(-0.04, 0.36, -0.05), new THREE.Vector3(-0.16, 0.38, -0.08), new THREE.Vector3(-0.28, 0.27, -0.1)], 0.045],
    // Back nape cascading strands
    [[new THREE.Vector3(-0.12, 0.32, 0), new THREE.Vector3(-0.22, 0.24, 0), new THREE.Vector3(-0.25, 0.11, 0)], 0.048],
    [[new THREE.Vector3(-0.1, 0.3, 0.1), new THREE.Vector3(-0.19, 0.21, 0.13), new THREE.Vector3(-0.22, 0.1, 0.11)], 0.04],
    [[new THREE.Vector3(-0.1, 0.3, -0.1), new THREE.Vector3(-0.19, 0.21, -0.13), new THREE.Vector3(-0.22, 0.1, -0.11)], 0.04],
    // Front forehead & temple framing locks
    [[new THREE.Vector3(0.08, 0.37, 0.02), new THREE.Vector3(0.16, 0.34, 0.04), new THREE.Vector3(0.21, 0.27, 0.02)], 0.034],
    [[new THREE.Vector3(0.07, 0.36, -0.03), new THREE.Vector3(0.15, 0.32, -0.05), new THREE.Vector3(0.19, 0.25, -0.03)], 0.03],
    [[new THREE.Vector3(0.06, 0.35, 0.1), new THREE.Vector3(0.14, 0.29, 0.14), new THREE.Vector3(0.16, 0.19, 0.14)], 0.032],
    [[new THREE.Vector3(0.06, 0.35, -0.1), new THREE.Vector3(0.14, 0.29, -0.14), new THREE.Vector3(0.16, 0.19, -0.14)], 0.032],
    [[new THREE.Vector3(0.01, 0.33, 0.15), new THREE.Vector3(0.04, 0.25, 0.18), new THREE.Vector3(0.07, 0.15, 0.17)], 0.03],
    [[new THREE.Vector3(0.01, 0.33, -0.15), new THREE.Vector3(0.04, 0.25, -0.18), new THREE.Vector3(0.07, 0.15, -0.17)], 0.03],
  ];
  for (const [pts, radius] of lockSpecs) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const lockGeo = tracker.geo(new THREE.TubeGeometry(curve, 10, radius, 8, false));
    const lock = new THREE.Mesh(lockGeo, mats.heroHairMat);
    headGroup.add(lock);
  }

  // Woven Cloth Headband wrapped organically around brow + gold rivets & back knot
  const headband = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.19, 0.188, 0.062, 20)),
    mats.heroCapeMat
  );
  headband.position.set(-0.005, 0.305, 0);
  const headbandKnot = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.046, 10, 8)),
    mats.heroCapeMat
  );
  headbandKnot.scale.set(0.85, 0.95, 1.25);
  headbandKnot.position.set(-0.192, 0.305, 0);
  headGroup.add(headband, headbandKnot);

  const headbandGem = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.044, 0)),
    mats.heroRuneMat
  );
  headbandGem.scale.set(0.5, 1.05, 1.05);
  headbandGem.position.set(0.188, 0.305, 0);
  headGroup.add(headbandGem);

  // Sculpted Royal Champion V-Crest & Winged Headband Fins
  const vCrestGeo = tracker.geo(new THREE.ConeGeometry(0.03, 0.18, 5));
  for (const zs of [-1, 1]) {
    const vHorn = new THREE.Mesh(vCrestGeo, mats.heroArmorTrimMat);
    vHorn.position.set(0.168, 0.38, zs * 0.062);
    vHorn.rotation.z = -0.26;
    vHorn.rotation.x = zs * -0.48;
    headGroup.add(vHorn);
  }

  const hWingGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.18, 5));
  for (const zs of [-1, 1]) {
    const hWing = new THREE.Mesh(hWingGeo, mats.goldMat);
    hWing.position.set(-0.02, 0.355, zs * 0.195);
    hWing.rotation.z = 0.65;
    hWing.rotation.x = zs * 0.35;
    headGroup.add(hWing);
  }

  // Dual-joint flowing headband cloth ribbons (fluid S-wave ripple)
  const ribbonGeo1 = tracker.geo(new THREE.BoxGeometry(0.18, 0.04, 0.02));
  ribbonGeo1.translate(-0.09, 0, 0);
  const ribbonGeo2 = tracker.geo(new THREE.BoxGeometry(0.18, 0.032, 0.016));
  ribbonGeo2.translate(-0.09, 0, 0);

  const ribbonL = new THREE.Group();
  ribbonL.position.set(-0.18, 0.31, 0.07);
  ribbonL.add(new THREE.Mesh(ribbonGeo1, mats.heroCapeMat));
  const ribbonL2 = new THREE.Group();
  ribbonL2.position.set(-0.175, 0, 0);
  ribbonL2.add(new THREE.Mesh(ribbonGeo2, mats.heroCapeMat));
  ribbonL.add(ribbonL2);

  const ribbonR = new THREE.Group();
  ribbonR.position.set(-0.18, 0.29, -0.07);
  ribbonR.add(new THREE.Mesh(ribbonGeo1, mats.heroCapeMat));
  const ribbonR2 = new THREE.Group();
  ribbonR2.position.set(-0.175, 0, 0);
  ribbonR2.add(new THREE.Mesh(ribbonGeo2, mats.heroCapeMat));
  ribbonR.add(ribbonR2);
  headGroup.add(ribbonL, ribbonR);

  // Flowing 4-segment curved draped crimson cloak with dark inner lining & woven gold hem trim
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
    cloth.castShadow = true;

    const innerGeo = tracker.geo(
      new THREE.CylinderGeometry(
        radiusTop * 0.97,
        radiusBot * 0.97,
        len * 0.96,
        10,
        1,
        true,
        -Math.PI * 0.35,
        Math.PI * 0.7
      )
    );
    innerGeo.translate(0, -len * 0.5, 0);
    const lining = new THREE.Mesh(innerGeo, mats.darkArmorMat);
    lining.rotation.y = -Math.PI * 0.5;
    segGroup.add(cloth, lining);

    if (i === 3) {
      const hemGeo = tracker.geo(
        new THREE.CylinderGeometry(
          radiusBot * 1.005,
          radiusBot * 1.01,
          0.045,
          12,
          1,
          true,
          -Math.PI * 0.38,
          Math.PI * 0.76
        )
      );
      const goldEdge = new THREE.Mesh(hemGeo, mats.heroArmorTrimMat);
      goldEdge.rotation.y = -Math.PI * 0.5;
      goldEdge.position.y = -len + 0.022;
      segGroup.add(goldEdge);
    }

    segGroup.position.set(i === 0 ? -0.02 : 0, i === 0 ? 0.48 : -0.19, 0);
    segGroup.rotation.z = i === 0 ? -0.28 : -0.08;
    if (i === 0) {
      upperBodyGroup.add(segGroup);
    } else {
      capeSegs[i - 1].add(segGroup);
    }
    capeSegs.push(segGroup);
  }

  // Articulated 2-joint Sword Arm (Shoulder -> Elbow/Forearm Vambrace -> Gauntlet Fist -> Forged Master Rune Sword)
  const swordArmPivot = new THREE.Group();
  swordArmPivot.position.set(0.06, 0.42, 0.285);

  const armMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.066, 0.056, 0.16, 12)),
    mats.heroTunicMat
  );
  armMesh.position.y = -0.08;
  armMesh.castShadow = true;

  const swordForearmPivot = new THREE.Group();
  swordForearmPivot.position.set(0, -0.15, 0);

  const elbowGuard = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.06, 10, 8)),
    mats.steelMat
  );
  elbowGuard.position.set(-0.015, 0, 0);
  const vambrace = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.06, 0.048, 0.15, 12)),
    mats.steelMat
  );
  vambrace.position.y = -0.07;
  vambrace.castShadow = true;
  const vambraceRune = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.02, 0.1, 0.064)),
    mats.heroRuneMat
  );
  vambraceRune.position.set(0.044, -0.07, 0);
  const gauntlet = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.056, 10, 8)),
    mats.heroArmorTrimMat
  );
  gauntlet.scale.set(1.12, 0.94, 0.96);
  gauntlet.position.y = -0.145;
  const fingerGuard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.055, 0.052, 0.072)),
    mats.darkArmorMat
  );
  fingerGuard.position.set(0.042, -0.155, 0);
  const thumbPlate = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.035, 0.038, 0.026)),
    mats.goldMat
  );
  thumbPlate.position.set(0.046, -0.132, 0.038);
  swordForearmPivot.add(elbowGuard, vambrace, vambraceRune, gauntlet, fingerGuard, thumbPlate);
  swordArmPivot.add(armMesh, swordForearmPivot);

  const swordGroup = new THREE.Group();
  swordGroup.position.set(0.09, -0.155, 0);
  swordGroup.rotation.z = -0.52;

  const pommel = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.048, 0)),
    mats.heroRuneMat
  );
  pommel.position.y = -0.11;
  const hilt = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.026, 0.03, 0.2, 10)),
    mats.quiverMat
  );

  // Winged Golden Crossguard + Sapphire Jewel
  const guardCore = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.28, 0.06, 0.095)),
    mats.heroArmorTrimMat
  );
  guardCore.position.y = 0.11;
  const guardGem = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.038, 0)),
    mats.heroRuneMat
  );
  guardGem.position.set(0, 0.11, 0.052);
  const wingGuardGeo = tracker.geo(new THREE.ConeGeometry(0.04, 0.14, 5));
  const guardWingL = new THREE.Mesh(wingGuardGeo, mats.goldMat);
  guardWingL.position.set(0.15, 0.15, 0);
  guardWingL.rotation.z = -0.55;
  const guardWingR = new THREE.Mesh(wingGuardGeo, mats.goldMat);
  guardWingR.position.set(-0.15, 0.15, 0);
  guardWingR.rotation.z = 0.55;

  // Sculpted Tapered Forged Steel + Energy Blade + Bright Rune Spine
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.052, 0);
  bladeShape.lineTo(0.052, 0);
  bladeShape.lineTo(0.038, 0.76);
  bladeShape.lineTo(0, 0.98);
  bladeShape.lineTo(-0.038, 0.76);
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

  // Articulated 2-joint Left Off-Arm + Elbow Couter + Fluted Steel Vambrace & Gauntlet
  const offArmPivot = new THREE.Group();
  offArmPivot.position.set(0.04, 0.42, -0.295);
  const offSleeve = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.064, 0.054, 0.15, 12)),
    mats.heroTunicMat
  );
  offSleeve.position.y = -0.075;
  offSleeve.castShadow = true;

  const offForearmPivot = new THREE.Group();
  offForearmPivot.position.set(0, -0.145, 0);
  const offElbow = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.056, 10, 8)),
    mats.steelMat
  );
  const offBracer = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.06, 0.048, 0.14, 12)),
    mats.steelMat
  );
  offBracer.position.y = -0.065;
  const offTrim = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.063, 0.063, 0.028, 12)),
    mats.goldMat
  );
  offTrim.position.y = -0.02;
  const offGauntlet = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.054, 10, 8)),
    mats.darkArmorMat
  );
  offGauntlet.position.y = -0.135;
  const offKnuckles = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.048, 0.042, 0.068)),
    mats.steelMat
  );
  offKnuckles.position.set(0.026, -0.152, 0);
  offForearmPivot.add(offElbow, offBracer, offTrim, offGauntlet, offKnuckles);
  offArmPivot.add(offSleeve, offForearmPivot);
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

  // Light Bow Aiming Arm (snaps out forward when firing!)
  const bowArmPivot = new THREE.Group();
  bowArmPivot.position.set(0.14, 0.38, -0.26);

  const bowArmSleeve = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.062, 0.055, 0.24, 10)),
    mats.heroTunicMat
  );
  bowArmSleeve.rotation.z = Math.PI / 2;
  bowArmSleeve.position.x = 0.12;
  bowArmPivot.add(bowArmSleeve);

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
  // Attach wings visibility toggling under phase2Group by proxying or keeping wing array toggled alongside phase2Group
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

export interface AllyRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  eyelids: THREE.Mesh[];
  hairTailL: THREE.Group;
  hairTailR: THREE.Group;
  wandArmPivot: THREE.Group;
  offArmPivot: THREE.Group;
  wandOrb: THREE.Mesh;
  dressSkirt: THREE.Mesh;
  core: THREE.Mesh;
  wings: THREE.Object3D[];
  halo: THREE.Mesh;
  halo2: THREE.Mesh;
  auraFloorRing: THREE.Mesh;
  motes: THREE.Mesh[];
  beamMesh: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  chainBeamMesh: THREE.Mesh;
  chainBeamMat: THREE.MeshBasicMaterial;
  novaRingMesh: THREE.Mesh;
  novaRingMat: THREE.MeshBasicMaterial;
  healRingMesh: THREE.Mesh;
  healRingMat: THREE.MeshBasicMaterial;
  facingYaw: number;
}

export function createAllyRig(mats: SharedMaterialBundle, tracker: GeometryTracker): AllyRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Sculpted Sylph Torso + Layered Shimmering Silk Dress + Petal Overskirts
  const torsoProfile = [
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.072, 0.08),
    new THREE.Vector2(0.105, 0.19),
    new THREE.Vector2(0.118, 0.28),
    new THREE.Vector2(0.056, 0.34),
  ];
  const bodice = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(torsoProfile, 16)),
    mats.allyDressMat
  );
  bodice.position.y = -0.08;
  bodice.castShadow = true;
  bodyGroup.add(bodice);

  // Luminous Emerald Heart-Core jewel on bodice sternum
  const core = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.068, 1)),
    mats.allyCoreMat
  );
  core.position.set(0.1, 0.14, 0);
  core.scale.set(0.65, 1.15, 0.9);
  bodyGroup.add(core);

  // Golden Waist Girdle & Gem Clasp
  const waistSash = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.092, 0.016, 8, 18)),
    mats.goldMat
  );
  waistSash.rotation.x = Math.PI / 2;
  waistSash.position.y = 0.0;
  bodyGroup.add(waistSash);

  // Layered Bell Silk Skirt (Lathe flared silhouette) + Translucent Gossamer Petal Panels
  const skirtProfile = [
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.19, 0.12),
    new THREE.Vector2(0.125, 0.25),
    new THREE.Vector2(0.082, 0.34),
  ];
  const dressSkirt = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(skirtProfile, 18)),
    mats.allyDressMat
  );
  dressSkirt.position.y = -0.34;
  dressSkirt.castShadow = true;
  bodyGroup.add(dressSkirt);

  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.quadraticCurveTo(0.08, -0.14, 0.05, -0.32);
  petalShape.lineTo(0, -0.36);
  petalShape.lineTo(-0.05, -0.32);
  petalShape.quadraticCurveTo(-0.08, -0.14, 0, 0);
  const petalGeo = tracker.geo(
    new THREE.ExtrudeGeometry(petalShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 1,
    })
  );
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI * 2) / 6;
    const petal = new THREE.Mesh(petalGeo, mats.allyWingGossamerMat);
    petal.position.set(Math.cos(ang) * 0.09, -0.02, Math.sin(ang) * 0.09);
    petal.rotation.y = -ang + Math.PI * 0.5;
    petal.rotation.x = -0.26;
    bodyGroup.add(petal);
  }

  // Sculpted Head, Delicate Facial Features, Multi-Layer Eyes, Elfin Ears, Crescent Circlet & Flowing Emerald Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.27, 0);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.036, 0.048, 0.09, 12)),
    mats.allySkinMat
  );
  neck.position.y = 0.03;
  headGroup.add(neck);

  const cranium = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.118, 20, 16)),
    mats.allySkinMat
  );
  cranium.scale.set(0.95, 1.04, 0.92);
  cranium.position.y = 0.145;
  cranium.castShadow = true;
  headGroup.add(cranium);

  const jawProfile = [
    new THREE.Vector2(0.024, 0.0),
    new THREE.Vector2(0.056, 0.024),
    new THREE.Vector2(0.088, 0.062),
    new THREE.Vector2(0.104, 0.095),
  ];
  const jaw = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(jawProfile, 14)),
    mats.allySkinMat
  );
  jaw.scale.set(0.96, 1, 0.86);
  jaw.position.set(0.012, 0.046, 0);
  headGroup.add(jaw);

  // Delicate sculpted nose & soft rose lips
  const nose = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.012, 8, 8)),
    mats.allySkinMat
  );
  nose.scale.set(1.25, 0.9, 0.85);
  nose.position.set(0.118, 0.128, 0);
  const allyLipMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0xe17b8c, roughness: 0.44, metalness: 0 })
  );
  const lips = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.0055, 0.0055, 0.034, 8)),
    allyLipMat
  );
  lips.rotation.x = Math.PI / 2;
  lips.position.set(0.106, 0.092, 0);
  headGroup.add(nose, lips);

  // Sculpted Pointed Fairy Ears
  const earGeo = tracker.geo(new THREE.ConeGeometry(0.022, 0.095, 6));
  for (const zs of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, mats.allySkinMat);
    ear.position.set(-0.02, 0.145, zs * 0.118);
    ear.rotation.x = zs * 1.15;
    ear.rotation.z = 0.35;
    headGroup.add(ear);
  }

  // Luminous Multi-Layer Eyes + Curved Blinking Eyelids + Delicate Brows
  const eyeWhiteMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18 })
  );
  const allyIrisMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.15,
      roughness: 0.18,
    })
  );
  const allyPupilMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0x042f2e, roughness: 0.1 })
  );
  const allyCorneaMat = tracker.mat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );
  const allyCatchMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const allyBrowMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.5 })
  );
  const eyeGeo = tracker.geo(new THREE.SphereGeometry(0.024, 10, 8));
  const irisGeo = tracker.geo(new THREE.SphereGeometry(0.016, 10, 8));
  const pupilGeo = tracker.geo(new THREE.SphereGeometry(0.0085, 8, 6));
  const corneaGeo = tracker.geo(new THREE.SphereGeometry(0.025, 10, 8));
  const catchGeo = tracker.geo(new THREE.SphereGeometry(0.004, 6, 6));
  const lidGeo = tracker.geo(
    new THREE.CylinderGeometry(0.025, 0.025, 0.046, 10, 1, false, -0.5, 1.0)
  );
  lidGeo.rotateZ(Math.PI / 2);
  const browGeo = tracker.geo(new THREE.BoxGeometry(0.014, 0.007, 0.044));
  const eyelids: THREE.Mesh[] = [];

  for (const zs of [1, -1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    eye.scale.set(0.46, 0.9, 1.04);
    eye.position.set(0.104, 0.145, zs * 0.044);

    const lid = new THREE.Mesh(lidGeo, mats.allySkinMat);
    lid.position.set(0.1, 0.16, zs * 0.044);
    lid.rotation.y = zs * -0.14;
    eyelids.push(lid);

    const iris = new THREE.Mesh(irisGeo, allyIrisMat);
    iris.scale.set(0.44, 0.92, 0.92);
    iris.position.set(0.111, 0.145, zs * 0.044);

    const pupil = new THREE.Mesh(pupilGeo, allyPupilMat);
    pupil.scale.set(0.44, 0.92, 0.92);
    pupil.position.set(0.114, 0.145, zs * 0.044);

    const catchlight = new THREE.Mesh(catchGeo, allyCatchMat);
    catchlight.position.set(0.118, 0.151, zs * 0.04);

    const cornea = new THREE.Mesh(corneaGeo, allyCorneaMat);
    cornea.scale.set(0.48, 0.92, 1.06);
    cornea.position.set(0.105, 0.145, zs * 0.044);

    const brow = new THREE.Mesh(browGeo, allyBrowMat);
    brow.position.set(0.11, 0.175, zs * 0.046);
    brow.rotation.x = zs * 0.16;
    brow.rotation.y = zs * -0.15;

    headGroup.add(eye, lid, iris, pupil, catchlight, cornea, brow);
  }

  // Flowing Emerald-Jade Fairy Hair Crown + Swept Bangs + Animated Twin Cascades
  const hairCrown = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.128, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    mats.allyHairMat
  );
  hairCrown.position.set(-0.015, 0.152, 0);
  headGroup.add(hairCrown);

  const frontLockSpecs: Array<[THREE.Vector3[], number]> = [
    [[new THREE.Vector3(0.05, 0.26, 0.02), new THREE.Vector3(0.11, 0.22, 0.055), new THREE.Vector3(0.11, 0.15, 0.08)], 0.022],
    [[new THREE.Vector3(0.05, 0.26, -0.02), new THREE.Vector3(0.11, 0.22, -0.055), new THREE.Vector3(0.11, 0.15, -0.08)], 0.022],
    [[new THREE.Vector3(-0.06, 0.25, 0), new THREE.Vector3(-0.14, 0.19, 0), new THREE.Vector3(-0.18, 0.04, 0)], 0.038],
  ];
  for (const [pts, rad] of frontLockSpecs) {
    const c = new THREE.CatmullRomCurve3(pts);
    headGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(c, 8, rad, 7, false)), mats.allyHairMat));
  }

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.08, -0.1, 0.04),
    new THREE.Vector3(-0.16, -0.25, 0.02),
    new THREE.Vector3(-0.22, -0.38, 0.06),
  ]);
  const tailGeo = tracker.geo(new THREE.TubeGeometry(tailCurve, 12, 0.028, 7, false));
  const hairTailL = new THREE.Group();
  hairTailL.position.set(-0.07, 0.16, 0.095);
  hairTailL.add(new THREE.Mesh(tailGeo, mats.allyHairMat));
  const hairTailR = new THREE.Group();
  hairTailR.position.set(-0.07, 0.16, -0.095);
  const tailMeshR = new THREE.Mesh(tailGeo, mats.allyHairMat);
  tailMeshR.scale.z = -1;
  hairTailR.add(tailMeshR);
  headGroup.add(hairTailL, hairTailR);

  // Golden Crescent Circlet Tiara + Emerald Star Gem
  const tiaraRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.126, 0.012, 8, 20)),
    mats.goldMat
  );
  tiaraRing.rotation.x = Math.PI / 2 - 0.18;
  tiaraRing.position.set(0, 0.225, 0);
  const tiaraGem = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.028, 0)),
    mats.electricMat
  );
  tiaraGem.position.set(0.128, 0.236, 0);
  headGroup.add(tiaraRing, tiaraGem);

  // Articulated Left Arm & Right Star-Wand Arm
  const armGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.02, 0.18, 10));
  const handGeo = tracker.geo(new THREE.SphereGeometry(0.026, 8, 8));

  const offArmPivot = new THREE.Group();
  offArmPivot.position.set(0.01, 0.2, -0.12);
  const offArmMesh = new THREE.Mesh(armGeo, mats.allySkinMat);
  offArmMesh.position.y = -0.09;
  const offHandMesh = new THREE.Mesh(handGeo, mats.allySkinMat);
  offHandMesh.position.y = -0.18;
  offArmPivot.add(offArmMesh, offHandMesh);
  bodyGroup.add(offArmPivot);

  const wandArmPivot = new THREE.Group();
  wandArmPivot.position.set(0.03, 0.2, 0.12);
  const wandArmMesh = new THREE.Mesh(armGeo, mats.allySkinMat);
  wandArmMesh.position.y = -0.09;
  const wandHandMesh = new THREE.Mesh(handGeo, mats.allySkinMat);
  wandHandMesh.position.y = -0.18;

  const wandShaft = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.011, 0.014, 0.34, 8)),
    mats.goldMat
  );
  wandShaft.position.set(0.12, -0.14, 0);
  wandShaft.rotation.z = -1.12;
  const wandOrb = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.052, 0)),
    mats.electricMat
  );
  wandOrb.position.set(0.28, -0.07, 0);
  const wandHalo = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.07, 0.009, 6, 16)),
    mats.goldMat
  );
  wandHalo.position.copy(wandOrb.position);
  wandArmPivot.add(wandArmMesh, wandHandMesh, wandShaft, wandOrb, wandHalo);
  bodyGroup.add(wandArmPivot);

  // 4 Sculpted Anatomically Curved Iridescent Butterfly Wings + Golden Filigree Vein Ribs
  const upperWingShape = new THREE.Shape();
  upperWingShape.moveTo(0, 0);
  upperWingShape.bezierCurveTo(-0.12, 0.24, -0.44, 0.38, -0.58, 0.22);
  upperWingShape.bezierCurveTo(-0.62, 0.06, -0.42, -0.08, 0, -0.04);
  upperWingShape.closePath();
  const upperWingGeo = tracker.geo(
    new THREE.ExtrudeGeometry(upperWingShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    })
  );
  upperWingGeo.translate(0, 0, -0.006);

  const lowerWingShape = new THREE.Shape();
  lowerWingShape.moveTo(0, 0);
  lowerWingShape.bezierCurveTo(-0.16, -0.02, -0.42, -0.14, -0.38, -0.28);
  lowerWingShape.bezierCurveTo(-0.28, -0.34, -0.12, -0.22, 0, -0.06);
  lowerWingShape.closePath();
  const lowerWingGeo = tracker.geo(
    new THREE.ExtrudeGeometry(lowerWingShape, {
      depth: 0.01,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    })
  );
  lowerWingGeo.translate(0, 0, -0.005);

  const upperVeinCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.22, 0.2, 0),
    new THREE.Vector3(-0.52, 0.21, 0),
  ]);
  const upperVeinGeo = tracker.geo(new THREE.TubeGeometry(upperVeinCurve, 10, 0.01, 6, false));
  const lowerVeinCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.18, -0.11, 0),
    new THREE.Vector3(-0.35, -0.24, 0),
  ]);
  const lowerVeinGeo = tracker.geo(new THREE.TubeGeometry(lowerVeinCurve, 8, 0.008, 6, false));

  const wings: THREE.Object3D[] = [];
  const wingSpecs: Array<[number, number, number, number, boolean]> = [
    [-0.08, 0.16, 0.055, 0.42, true],
    [-0.08, 0.16, -0.055, -0.42, true],
    [-0.07, 0.06, 0.048, 0.3, false],
    [-0.07, 0.06, -0.048, -0.3, false],
  ];
  for (const [wx, wy, wz, ry, upper] of wingSpecs) {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(wx, wy, wz);
    wingPivot.rotation.y = ry;
    const blade = new THREE.Mesh(
      upper ? upperWingGeo : lowerWingGeo,
      mats.allyWingGossamerMat
    );
    const vein = new THREE.Mesh(upper ? upperVeinGeo : lowerVeinGeo, mats.goldMat);
    wingPivot.add(blade, vein);
    bodyGroup.add(wingPivot);
    wings.push(wingPivot);
  }

  // Celestial Halo Behind Head + Orbiting Astral Ring + 3 Fairy Motes + Floor Aura Ring
  const halo = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.28, 0.018, 8, 24)),
    mats.goldMat
  );
  halo.position.set(-0.08, 0.42, 0);
  halo.rotation.y = Math.PI / 2;
  bodyGroup.add(halo);

  const halo2 = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.46, 0.014, 6, 22)),
    mats.healGlowMat
  );
  halo2.rotation.x = Math.PI / 2.2;
  root.add(halo2);

  const auraFloorRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(0.24, 0.36, 20)),
    tracker.mat(
      new THREE.MeshBasicMaterial({
        color: 0x6ee7b7,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  auraFloorRing.rotation.x = -Math.PI / 2;
  auraFloorRing.position.y = -0.38;
  root.add(auraFloorRing);

  const moteGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));
  const motes: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(moteGeo, i === 0 ? mats.goldMat : mats.healGlowMat);
    const a = (i * Math.PI * 2) / 3;
    m.position.set(Math.cos(a) * 0.46, Math.sin(a) * 0.22, Math.sin(a) * 0.46);
    root.add(m);
    motes.push(m);
  }

  const beamMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.92,
    })
  );
  const beamMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.048, 0.048, 1, 6)),
    beamMat
  );
  beamMesh.visible = false;

  const chainBeamMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.88,
    })
  );
  const chainBeamMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 1, 6)),
    chainBeamMat
  );
  chainBeamMesh.visible = false;

  const novaRingMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xa7f3d0,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const novaRingMesh = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.0, 0.075, 8, 28)),
    novaRingMat
  );
  novaRingMesh.visible = false;

  const healRingMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const healRingMesh = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.7, 0.065, 8, 24)),
    healRingMat
  );
  healRingMesh.rotation.x = Math.PI / 2;
  healRingMesh.visible = false;

  return {
    root,
    bodyGroup,
    headGroup,
    eyelids,
    hairTailL,
    hairTailR,
    wandArmPivot,
    offArmPivot,
    wandOrb,
    dressSkirt,
    core,
    wings,
    halo,
    halo2,
    auraFloorRing,
    motes,
    beamMesh,
    beamMat,
    chainBeamMesh,
    chainBeamMat,
    novaRingMesh,
    novaRingMat,
    healRingMesh,
    healRingMat,
    facingYaw: 0,
  };
}

export interface EnemyRig {
  root: THREE.Group;
  body: THREE.Group;
  stunGroup: THREE.Group;
  hpBarGroup: THREE.Group;
  hpBarFill: THREE.Mesh;
  contactShadow: THREE.Mesh;
  orbiters: THREE.Object3D[];
  limbL?: THREE.Object3D;
  limbR?: THREE.Object3D;
  wingL?: THREE.Object3D;
  wingR?: THREE.Object3D;
  telegraphRing?: THREE.Mesh;
  enragedRing?: THREE.Mesh;
  shieldMesh?: THREE.Mesh;
  warnLight?: THREE.Mesh;
  scaleBeam?: THREE.Group;
  eyePupil?: THREE.Mesh;
  plume?: THREE.Mesh;
  flashMeshes: Array<{ mesh: THREE.Mesh; origMat: THREE.Material }>;
}

export function createEnemyRig(
  kind: EnemyKind,
  mats: SharedMaterialBundle,
  tracker: GeometryTracker
): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const shadowGeo = tracker.geo(new THREE.PlaneGeometry(1.18, 0.8));
  const contactShadow = new THREE.Mesh(shadowGeo, mats.contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  const orbiters: THREE.Object3D[] = [];
  const flashMeshes: Array<{ mesh: THREE.Mesh; origMat: THREE.Material }> = [];
  const trackFlash = (mesh: THREE.Mesh, cast = false) => {
    mesh.castShadow = cast;
    flashMeshes.push({ mesh, origMat: mesh.material as THREE.Material });
    return mesh;
  };

  let limbL: THREE.Object3D | undefined;
  let limbR: THREE.Object3D | undefined;
  let wingL: THREE.Object3D | undefined;
  let wingR: THREE.Object3D | undefined;
  let telegraphRing: THREE.Mesh | undefined;
  let enragedRing: THREE.Mesh | undefined;
  let shieldMesh: THREE.Mesh | undefined;
  let warnLight: THREE.Mesh | undefined;
  let scaleBeam: THREE.Group | undefined;
  let eyePupil: THREE.Mesh | undefined;
  let plume: THREE.Mesh | undefined;

  // Telegraph ring for enemies with charge/shoot windups
  const teleMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    })
  );
  telegraphRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(0.45, 0.64, 18)),
    teleMat
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.05;
  telegraphRing.visible = false;
  root.add(telegraphRing);

  const enragedMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    })
  );
  enragedRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(0.58, 0.72, 18)),
    enragedMat
  );
  enragedRing.rotation.x = -Math.PI / 2;
  enragedRing.position.y = 0.04;
  enragedRing.visible = false;
  root.add(enragedRing);

  if (kind === 'phone') {
    // Detailed Smartphone Demon: metallic bezel chassis, side volume buttons, camera bump, angry pixel eyes, antenna, articulated boots
    const chassis = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 1.02, 0.24)), mats.darkArmorMat),
      true
    );
    chassis.position.y = 0.66;
    body.add(chassis);

    const bezelTrim = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 1.06, 0.14)), mats.steelMat)
    );
    bezelTrim.position.y = 0.66;
    body.add(bezelTrim);

    // Side power & volume buttons
    const btnGeo = tracker.geo(new THREE.BoxGeometry(0.06, 0.14, 0.08));
    const btn1 = new THREE.Mesh(btnGeo, mats.goldMat);
    btn1.position.set(0.39, 0.84, 0);
    const btn2 = new THREE.Mesh(btnGeo, mats.goldMat);
    btn2.position.set(0.39, 0.64, 0);
    body.add(btn1, btn2);

    // Dual-sided screen
    const screen = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.58, 0.84)),
      mats.phoneScreenMat
    );
    screen.position.set(0, 0.66, 0.125);
    const screenBack = screen.clone();
    screenBack.rotation.y = Math.PI;
    screenBack.position.z = -0.125;
    body.add(screen, screenBack);

    // Rear Camera Bump + Twin Glowing Lenses
    const camBump = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.24, 0.24, 0.08)),
      mats.obsidianMat
    );
    camBump.position.set(-0.14, 0.92, -0.13);
    const lensGeo = tracker.geo(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 8));
    const lens1 = new THREE.Mesh(lensGeo, mats.crimsonMat);
    lens1.rotation.x = Math.PI / 2;
    lens1.position.set(-0.18, 0.96, -0.16);
    const lens2 = new THREE.Mesh(lensGeo, mats.swordGlowMat);
    lens2.rotation.x = Math.PI / 2;
    lens2.position.set(-0.09, 0.87, -0.16);
    body.add(camBump, lens1, lens2);

    // Angry slanted glowing eyes above screen + antenna horn
    const eyeGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.055, 0.04));
    for (const xs of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, mats.crimsonMat);
      eye.position.set(xs * 0.14, 1.0, 0.13);
      eye.rotation.z = xs * 0.25;
      body.add(eye);
    }

    const antenna = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.02, 0.03, 0.22, 6)),
      mats.steelMat
    );
    antenna.position.set(0.22, 1.24, 0);
    body.add(antenna);

    // Articulated legs + shoes
    const legGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.2, 0.14));
    const shoeGeo = tracker.geo(new THREE.BoxGeometry(0.2, 0.08, 0.16));
    const legLPivot = new THREE.Group();
    legLPivot.position.set(0, 0.2, 0.15);
    const lMesh = trackFlash(new THREE.Mesh(legGeo, mats.steelMat));
    lMesh.position.y = -0.09;
    const lShoe = new THREE.Mesh(shoeGeo, mats.crimsonMat);
    lShoe.position.set(0.03, -0.18, 0);
    legLPivot.add(lMesh, lShoe);

    const legRPivot = new THREE.Group();
    legRPivot.position.set(0, 0.2, -0.15);
    const rMesh = trackFlash(new THREE.Mesh(legGeo, mats.steelMat));
    rMesh.position.y = -0.09;
    const rShoe = new THREE.Mesh(shoeGeo, mats.crimsonMat);
    rShoe.position.set(0.03, -0.18, 0);
    legRPivot.add(rMesh, rShoe);

    body.add(legLPivot, legRPivot);
    limbL = legLPivot;
    limbR = legRPivot;

    const pingRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.32, 0.035, 6, 16)),
      mats.crimsonMat
    );
    pingRing.position.set(0, 1.36, 0);
    const glitchFrame = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.44, 0.025, 6, 4)),
      mats.swordGlowMat
    );
    glitchFrame.position.set(0, 0.66, 0.15);
    glitchFrame.rotation.z = Math.PI / 4;
    body.add(pingRing, glitchFrame);
    warnLight = pingRing;
    orbiters.push(pingRing, glitchFrame);
  } else if (kind === 'scroll') {
    // Cyber Feed Drone: sleek hull, glowing visor slit, twin rear thrusters, swept wings with tips, orbiting holographic cards
    const droneMat = tracker.mat(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.78 })
    );
    const core = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.38, 12, 10)), droneMat),
      true
    );
    core.scale.set(1.3, 0.85, 0.92);
    core.position.y = 0.56;
    body.add(core);

    const topPlate = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.6, 0.12, 0.44)), mats.steelMat)
    );
    topPlate.position.set(-0.04, 0.78, 0);
    body.add(topPlate);

    const visor = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.62, 0.16, 0.44)),
      mats.swordGlowMat
    );
    visor.position.set(0.14, 0.58, 0);
    body.add(visor);
    warnLight = visor;

    // Twin rear jet thrusters + glowing cores
    const podGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.09, 0.26, 8));
    const exhaustGeo = tracker.geo(new THREE.ConeGeometry(0.09, 0.24, 6));
    for (const zs of [-0.18, 0.18]) {
      const pod = trackFlash(new THREE.Mesh(podGeo, mats.darkArmorMat));
      pod.rotation.z = Math.PI / 2;
      pod.position.set(-0.46, 0.56, zs);
      const exhaust = new THREE.Mesh(exhaustGeo, mats.heroRuneMat);
      exhaust.rotation.z = Math.PI / 2;
      exhaust.position.set(-0.66, 0.56, zs);
      body.add(pod, exhaust);
    }

    // Twin antennae
    const antennaGeo = tracker.geo(new THREE.CylinderGeometry(0.02, 0.025, 0.34, 5));
    for (const zs of [-0.12, 0.12]) {
      const antenna = new THREE.Mesh(antennaGeo, mats.steelMat);
      antenna.position.set(-0.14, 0.98, zs);
      antenna.rotation.z = 0.22;
      body.add(antenna);
    }

    // Swept energy wings + wingtip fins
    const wingGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.07, 0.28));
    const finGeo = tracker.geo(new THREE.ConeGeometry(0.1, 0.26, 4));
    const wLPivot = new THREE.Group();
    wLPivot.position.set(-0.08, 0.68, 0.32);
    const wLMesh = trackFlash(new THREE.Mesh(wingGeo, mats.swordGlowMat));
    wLMesh.position.z = 0.26;
    const finL = new THREE.Mesh(finGeo, mats.goldMat);
    finL.rotation.x = Math.PI / 2;
    finL.position.z = 0.44;
    wLPivot.add(wLMesh, finL);

    const wRPivot = new THREE.Group();
    wRPivot.position.set(-0.08, 0.68, -0.32);
    const wRMesh = trackFlash(new THREE.Mesh(wingGeo, mats.swordGlowMat));
    wRMesh.position.z = -0.26;
    const finR = new THREE.Mesh(finGeo, mats.goldMat);
    finR.rotation.x = -Math.PI / 2;
    finR.position.z = -0.44;
    wRPivot.add(wRMesh, finR);

    body.add(wLPivot, wRPivot);
    wingL = wLPivot;
    wingR = wRPivot;

    // Orbiting holographic feed cards
    const cardGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.24, 0.04));
    for (let i = 0; i < 3; i++) {
      const card = new THREE.Mesh(cardGeo, mats.phoneScreenMat);
      const a = (i * Math.PI * 2) / 3;
      card.position.set(Math.cos(a) * 0.62, 0.22, Math.sin(a) * 0.62);
      body.add(card);
      orbiters.push(card);
    }
  } else if (kind === 'mirror') {
    // Gilded Baroque Mirror Phantom: golden ornate frame + faceted magenta crystal core + glowing inner eye + orbiting shards
    const prism = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.54, 0)), mats.crystalMirrorMat),
      true
    );
    prism.scale.set(0.84, 1.26, 0.68);
    prism.position.y = 0.76;
    body.add(prism);

    const frameRing = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.065, 6, 8)), mats.goldMat)
    );
    frameRing.scale.set(0.85, 1.28, 1);
    frameRing.position.y = 0.76;
    body.add(frameRing);

    const crestCrown = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.16, 0)),
      mats.goldMat
    );
    crestCrown.position.y = 1.62;
    body.add(crestCrown);

    const innerEye = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.14, 10, 10)),
      mats.crimsonMat
    );
    innerEye.position.set(0.24, 0.78, 0);
    body.add(innerEye);
    warnLight = innerEye;

    const shardGeo = tracker.geo(new THREE.TetrahedronGeometry(0.19, 0));
    for (let i = 0; i < 4; i++) {
      const shard = trackFlash(new THREE.Mesh(shardGeo, mats.crystalMirrorMat));
      const a = (i * Math.PI) / 2;
      shard.position.set(Math.cos(a) * 0.78, 0.76, Math.sin(a) * 0.56);
      body.add(shard);
      orbiters.push(shard);
    }
  } else if (kind === 'judge') {
    // Judgment Monolith: obsidian obelisk, golden justice balance beam + hanging pans, glowing laser iris, twin counter-rotating rune rings
    const pyramid = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.5, 1.02, 4)), mats.obsidianMat),
      true
    );
    pyramid.position.y = 0.64;
    body.add(pyramid);

    const haloCrown = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.32, 0.04, 6, 12)),
      mats.goldMat
    );
    haloCrown.rotation.x = Math.PI / 2;
    haloCrown.position.y = 1.18;
    body.add(haloCrown);

    // Golden Justice Scales crossbar & hanging spheres (grouped for rocking balance animation)
    const scaleBeamGroup = new THREE.Group();
    scaleBeamGroup.position.y = 0.96;
    const beamBar = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.1, 0.06, 1.32)),
      mats.goldMat
    );
    scaleBeamGroup.add(beamBar);
    const panGeo = tracker.geo(new THREE.ConeGeometry(0.14, 0.18, 6));
    for (const zs of [-0.6, 0.6]) {
      const pan = new THREE.Mesh(panGeo, mats.goldMat);
      pan.rotation.x = Math.PI;
      pan.position.set(0, -0.22, zs);
      scaleBeamGroup.add(pan);
    }
    body.add(scaleBeamGroup);
    scaleBeam = scaleBeamGroup;

    // Glowing Cyclops Iris
    const eye = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.19, 10, 10)),
      mats.crystalMirrorMat
    );
    eye.position.set(0, 0.64, 0.34);
    const pupil = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.08, 8, 8)),
      mats.electricMat
    );
    pupil.position.set(0, 0.64, 0.48);
    body.add(eye, pupil);
    warnLight = eye;
    eyePupil = pupil;

    const ring1 = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.72, 0.036, 6, 18)),
      mats.goldMat
    );
    ring1.position.y = 0.64;
    const ring2 = ring1.clone();
    ring2.rotation.y = Math.PI / 2;
    body.add(ring1, ring2);
    orbiters.push(ring1, ring2);
  } else if (kind === 'rage') {
    // Magma Demon Brute: sculpted volcanic torso, cracked magma core, articulated horned skull & gauntlets
    const torsoProfile = [
      new THREE.Vector2(0.22, 0.0),
      new THREE.Vector2(0.32, 0.22),
      new THREE.Vector2(0.42, 0.46),
      new THREE.Vector2(0.38, 0.64),
      new THREE.Vector2(0.24, 0.72),
    ];
    const torso = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(torsoProfile, 12)), mats.magmaMat),
      true
    );
    torso.scale.set(1.06, 1.0, 0.88);
    torso.position.y = 0.28;
    body.add(torso);

    const carapace = trackFlash(
      new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.4, 0.3, 0.28, 8, 1, false, -Math.PI * 0.48, Math.PI * 0.96)),
        mats.obsidianMat
      )
    );
    carapace.rotation.y = Math.PI * 0.5;
    carapace.position.set(0.03, 0.78, 0);
    body.add(carapace);

    const chestCore = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.19, 1)),
      mats.flameMat
    );
    chestCore.position.set(0.34, 0.68, 0);
    body.add(chestCore);
    warnLight = chestCore;

    // Articulated stout volcanic legs with armored greaves
    const legUpperGeo = tracker.geo(new THREE.CylinderGeometry(0.12, 0.095, 0.28, 8));
    const hoofGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 0.09, 8));
    const legLPivot = new THREE.Group();
    legLPivot.position.set(0, 0.3, 0.18);
    const lLeg = trackFlash(new THREE.Mesh(legUpperGeo, mats.obsidianMat));
    lLeg.position.y = -0.14;
    const lHoof = trackFlash(new THREE.Mesh(hoofGeo, mats.magmaMat));
    lHoof.position.set(0.03, -0.26, 0);
    legLPivot.add(lLeg, lHoof);
    const legRPivot = new THREE.Group();
    legRPivot.position.set(0, 0.3, -0.18);
    const rLeg = trackFlash(new THREE.Mesh(legUpperGeo, mats.obsidianMat));
    rLeg.position.y = -0.14;
    const rHoof = trackFlash(new THREE.Mesh(hoofGeo, mats.magmaMat));
    rHoof.position.set(0.03, -0.26, 0);
    legRPivot.add(rLeg, rHoof);
    body.add(legLPivot, legRPivot);

    // Sculpted pauldrons & furnace vents
    const shDomeGeo = tracker.geo(new THREE.SphereGeometry(0.2, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6));
    const shSpikeGeo = tracker.geo(new THREE.ConeGeometry(0.11, 0.34, 6));
    const ventGeo = tracker.geo(new THREE.CylinderGeometry(0.075, 0.1, 0.2, 8));
    for (const zs of [-0.36, 0.36]) {
      const shDome = trackFlash(new THREE.Mesh(shDomeGeo, mats.obsidianMat));
      shDome.position.set(0, 0.88, zs);
      shDome.rotation.x = zs > 0 ? 0.35 : -0.35;
      const sh = trackFlash(new THREE.Mesh(shSpikeGeo, mats.obsidianMat));
      sh.position.set(0, 1.06, zs * 1.06);
      sh.rotation.x = zs > 0 ? 0.38 : -0.38;
      const vent = new THREE.Mesh(ventGeo, mats.flameMat);
      vent.position.set(-0.22, 0.9, zs * 0.82);
      vent.rotation.z = 0.52;
      body.add(shDome, sh, vent);
    }

    // Sculpted demon head + armored brow + jaw + curved horns
    const head = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.27, 12, 10)), mats.magmaMat)
    );
    head.scale.set(1.08, 0.92, 0.98);
    head.position.set(0.04, 1.12, 0);
    const browPlate = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.24, 0.14, 10)), mats.obsidianMat)
    );
    browPlate.position.set(0.05, 1.24, 0);
    browPlate.rotation.z = -0.14;
    body.add(head, browPlate);

    const hornGeo = tracker.geo(new THREE.ConeGeometry(0.105, 0.48, 7));
    const hornL = trackFlash(new THREE.Mesh(hornGeo, mats.flameMat));
    hornL.position.set(0.08, 1.44, 0.17);
    hornL.rotation.set(0.24, 0, -0.38);
    const hornR = trackFlash(new THREE.Mesh(hornGeo, mats.flameMat));
    hornR.position.set(0.08, 1.44, -0.17);
    hornR.rotation.set(-0.24, 0, -0.38);
    const flameMohawk = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.13, 0.46, 6)),
      mats.flameMat
    );
    flameMohawk.position.set(-0.08, 1.46, 0);
    body.add(hornL, hornR, flameMohawk);

    // Sculpted muscular forearm gauntlets & glowing claws
    const upperArmGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 0.4, 8));
    const fistGeo = tracker.geo(new THREE.DodecahedronGeometry(0.15, 0));
    const clawGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.19, 5));
    const armLPivot = new THREE.Group();
    armLPivot.position.set(0.12, 0.84, 0.4);
    const armLMesh = trackFlash(new THREE.Mesh(upperArmGeo, mats.flameMat));
    armLMesh.position.y = -0.17;
    const fistL = trackFlash(new THREE.Mesh(fistGeo, mats.obsidianMat));
    fistL.position.set(0.03, -0.37, 0);
    const clawL = new THREE.Mesh(clawGeo, mats.electricMat);
    clawL.rotation.z = Math.PI;
    clawL.position.set(0.05, -0.49, 0);
    armLPivot.add(armLMesh, fistL, clawL);

    const armRPivot = new THREE.Group();
    armRPivot.position.set(0.12, 0.84, -0.4);
    const armRMesh = trackFlash(new THREE.Mesh(upperArmGeo, mats.flameMat));
    armRMesh.position.y = -0.17;
    const fistR = trackFlash(new THREE.Mesh(fistGeo, mats.obsidianMat));
    fistR.position.set(0.03, -0.37, 0);
    const clawR = new THREE.Mesh(clawGeo, mats.electricMat);
    clawR.rotation.z = Math.PI;
    clawR.position.set(0.05, -0.49, 0);
    armRPivot.add(armRMesh, fistR, clawR);

    body.add(armLPivot, armRPivot);
    limbL = armLPivot;
    limbR = armRPivot;

    const eyeGeo = tracker.geo(new THREE.SphereGeometry(0.062, 8, 8));
    for (const zs of [1, -1]) {
      const eye = new THREE.Mesh(eyeGeo, mats.electricMat);
      eye.scale.set(0.85, 0.72, 1.25);
      eye.position.set(0.28, 1.15, zs * 0.12);
      body.add(eye);
    }
  } else if (kind === 'totem') {
    // Ancient Carved Basalt Totem: fluted octagonal obelisk, carved obsidian mask & tusks, molten rune collar
    const pillarProfile = [
      new THREE.Vector2(0.52, 0.0),
      new THREE.Vector2(0.46, 0.16),
      new THREE.Vector2(0.41, 0.42),
      new THREE.Vector2(0.45, 0.68),
      new THREE.Vector2(0.43, 1.05),
      new THREE.Vector2(0.48, 1.32),
      new THREE.Vector2(0.36, 1.42),
    ];
    const base = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pillarProfile, 8)), mats.magmaMat),
      true
    );
    base.position.y = 0.02;
    body.add(base);

    const runeBand = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.45, 0.075, 8, 16)),
      mats.flameMat
    );
    runeBand.rotation.x = Math.PI / 2;
    runeBand.position.y = 0.56;
    body.add(runeBand);
    warnLight = runeBand;

    // Carved Tribal Mask Crest, Eyes & Ivory/Ember Fangs
    const maskEyeGeo = tracker.geo(new THREE.OctahedronGeometry(0.095, 0));
    for (const xs of [-0.19, 0.19]) {
      const mEye = new THREE.Mesh(maskEyeGeo, mats.electricMat);
      mEye.scale.set(1.25, 0.68, 0.65);
      mEye.position.set(xs, 1.04, 0.42);
      mEye.rotation.z = xs < 0 ? -0.25 : 0.25;
      body.add(mEye);
    }
    const jawPlate = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.3, 0.22, 8)), mats.obsidianMat)
    );
    jawPlate.scale.set(1.0, 1.0, 0.68);
    jawPlate.position.set(0, 0.78, 0.28);
    body.add(jawPlate);
    const toothGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.15, 5));
    for (const tx of [-0.17, 0, 0.17]) {
      const tooth = new THREE.Mesh(toothGeo, mats.electricMat);
      tooth.position.set(tx, 0.84, 0.44);
      body.add(tooth);
    }

    const crown = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.5, 0.38, 8)), mats.obsidianMat)
    );
    crown.position.y = 1.58;
    body.add(crown);
    orbiters.push(crown);

    // Orbiting volcanic stones
    const stoneGeo = tracker.geo(new THREE.DodecahedronGeometry(0.14, 0));
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const stone = trackFlash(new THREE.Mesh(stoneGeo, mats.flameMat));
      stone.position.set(Math.cos(a) * 0.78, 1.15, Math.sin(a) * 0.78);
      body.add(stone);
      orbiters.push(stone);
    }
  } else if (kind === 'storm') {
    // Thunderhead Elemental: 6-puff dark storm cloud, twin copper Tesla coils, crackling electric core & lightning arc ring
    const puffs: Array<[number, number, number, number]> = [
      [0, 0.72, 0, 0.5],
      [-0.4, 0.62, 0.1, 0.36],
      [0.4, 0.62, -0.1, 0.36],
      [0.16, 0.92, 0.12, 0.34],
      [-0.2, 0.88, -0.14, 0.32],
      [0, 0.52, 0.24, 0.28],
    ];
    for (let idx = 0; idx < puffs.length; idx++) {
      const [px, py, pz, r] = puffs[idx];
      const puff = trackFlash(
        new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(r, 10, 8)), mats.stormCloudMat),
        idx === 0
      );
      puff.position.set(px, py, pz);
      body.add(puff);
    }

    // Twin Copper-Gold Tesla Coils
    const coilGeo = tracker.geo(new THREE.CylinderGeometry(0.08, 0.11, 0.38, 8));
    for (const xs of [-0.48, 0.48]) {
      const coil = trackFlash(new THREE.Mesh(coilGeo, mats.copperMat));
      coil.position.set(xs, 0.88, 0);
      const cap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.03, 6, 12)), mats.electricMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(xs, 1.06, 0);
      body.add(coil, cap);
    }

    const boltCore = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.24, 0)),
      mats.electricMat
    );
    boltCore.position.y = 0.22;
    const arcRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.38, 0.028, 6, 16)),
      mats.electricMat
    );
    arcRing.rotation.x = Math.PI / 2;
    arcRing.position.y = 0.26;
    body.add(boltCore, arcRing);
    warnLight = boltCore;
    orbiters.push(boltCore, arcRing);
  } else if (kind === 'pressure') {
    // pressure: Sculpted Sentinel Knight with contoured cuirass, curved pauldrons, domed barbute helm, crimson plume & beveled tower shield
    const cuirassProfile = [
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.26, 0.22),
      new THREE.Vector2(0.39, 0.52),
      new THREE.Vector2(0.38, 0.78),
      new THREE.Vector2(0.22, 0.9),
    ];
    const knight = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cuirassProfile, 12)), mats.steelMat),
      true
    );
    knight.scale.set(1.06, 1.0, 0.84);
    knight.position.y = 0.28;
    body.add(knight);

    const gorget = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.27, 0.055, 8, 16)), mats.goldMat)
    );
    gorget.rotation.x = Math.PI / 2;
    gorget.position.y = 1.15;
    body.add(gorget);

    // Curved layered pauldrons
    const pauldronGeo = tracker.geo(new THREE.SphereGeometry(0.22, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62));
    for (const zs of [-0.36, 0.36]) {
      const p = trackFlash(new THREE.Mesh(pauldronGeo, mats.goldMat));
      p.scale.set(1.08, 0.95, 1.12);
      p.position.set(0, 1.04, zs);
      p.rotation.x = zs > 0 ? 0.28 : -0.28;
      body.add(p);
    }

    // Articulated armored greaves & sabatons
    const greaveGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.088, 0.29, 8));
    const bootVampGeo = tracker.geo(new THREE.SphereGeometry(0.092, 10, 8));
    const legLPivot = new THREE.Group();
    legLPivot.position.set(0, 0.3, 0.18);
    const lMesh = trackFlash(new THREE.Mesh(greaveGeo, mats.darkArmorMat));
    lMesh.position.y = -0.14;
    const lBoot = trackFlash(new THREE.Mesh(bootVampGeo, mats.steelMat));
    lBoot.scale.set(1.38, 0.56, 0.92);
    lBoot.position.set(0.055, -0.25, 0);
    legLPivot.add(lMesh, lBoot);

    const legRPivot = new THREE.Group();
    legRPivot.position.set(0, 0.3, -0.18);
    const rMesh = trackFlash(new THREE.Mesh(greaveGeo, mats.darkArmorMat));
    rMesh.position.y = -0.14;
    const rBoot = trackFlash(new THREE.Mesh(bootVampGeo, mats.steelMat));
    rBoot.scale.set(1.38, 0.56, 0.92);
    rBoot.position.set(0.055, -0.25, 0);
    legRPivot.add(rMesh, rBoot);
    body.add(legLPivot, legRPivot);
    limbL = legLPivot;
    limbR = legRPivot;

    // Domed Barbute Knight Helm + curved faceplate
    const helmProfile = [
      new THREE.Vector2(0.22, 0.0),
      new THREE.Vector2(0.28, 0.16),
      new THREE.Vector2(0.29, 0.36),
      new THREE.Vector2(0.18, 0.52),
      new THREE.Vector2(0.0, 0.56),
    ];
    const helm = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(helmProfile, 12)), mats.darkArmorMat)
    );
    helm.scale.set(1.05, 1.0, 0.95);
    helm.position.y = 1.16;
    body.add(helm);

    // Glowing Curved Visor Slit
    const visorSlit = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.292, 0.292, 0.075, 12, 1, false, -0.45, 0.9)),
      mats.electricMat
    );
    visorSlit.rotation.y = Math.PI * 0.5;
    visorSlit.position.set(0.02, 1.4, 0);
    body.add(visorSlit);

    // Swept crimson helmet plume on gold crest
    const crest = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.12, 0.3, 6)),
      mats.goldMat
    );
    crest.position.y = 1.76;
    const plumeShape = new THREE.Shape();
    plumeShape.moveTo(0, 0);
    plumeShape.quadraticCurveTo(-0.22, 0.14, -0.44, 0.02);
    plumeShape.quadraticCurveTo(-0.34, -0.14, -0.06, -0.1);
    plumeShape.closePath();
    const helmetPlume = new THREE.Mesh(
      tracker.geo(
        new THREE.ExtrudeGeometry(plumeShape, {
          depth: 0.09,
          bevelEnabled: true,
          bevelThickness: 0.02,
          bevelSize: 0.02,
          bevelSegments: 2,
        })
      ),
      mats.crimsonMat
    );
    helmetPlume.position.set(-0.04, 1.72, -0.045);
    body.add(crest, helmetPlume);
    plume = helmetPlume;

    // Ornate Beveled Hexagonal Energy Tower Shield + Golden Rim
    const shieldShape = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3;
      const sx = Math.cos(ang) * 0.52;
      const sy = Math.sin(ang) * 0.66;
      if (i === 0) shieldShape.moveTo(sx, sy);
      else shieldShape.lineTo(sx, sy);
    }
    shieldShape.closePath();
    const shieldGeo = tracker.geo(
      new THREE.ExtrudeGeometry(shieldShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 2,
      })
    );
    shieldGeo.center();
    shieldMesh = new THREE.Mesh(shieldGeo, mats.swordGlowMat);
    shieldMesh.rotation.y = Math.PI / 2;
    shieldMesh.position.set(0.58, 0.78, 0);
    const shieldBoss = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.17, 0)),
      mats.goldMat
    );
    shieldBoss.position.set(0, 0, 0.09);
    shieldMesh.add(shieldBoss);
    body.add(shieldMesh);
  } else if (kind === 'glacier') {
    // Centinela Glacial: Floating frost crystal core + icy crown horns + orbiting frost prism ring
    const core = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.56, 0)), mats.iceCrystalMat),
      true
    );
    core.scale.set(0.86, 1.32, 0.78);
    core.position.y = 0.78;
    body.add(core);

    const frostHornGeo = tracker.geo(new THREE.ConeGeometry(0.11, 0.36, 4));
    for (const xs of [-0.22, 0, 0.22]) {
      const horn = trackFlash(new THREE.Mesh(frostHornGeo, mats.swordGlowMat));
      horn.position.set(xs, 1.46 - Math.abs(xs) * 0.4, 0);
      horn.rotation.z = -xs * 0.7;
      body.add(horn);
    }

    const eyeGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.1, 0.14));
    for (const zs of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(eyeGeo, mats.electricMat);
      eye.position.set(0.34, 0.86, zs);
      body.add(eye);
    }

    const iceRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.68, 0.042, 6, 16)),
      mats.iceCrystalMat
    );
    iceRing.rotation.x = Math.PI / 2.2;
    iceRing.position.y = 0.78;
    body.add(iceRing);
    warnLight = core;
    orbiters.push(iceRing);
  } else if (kind === 'clock_bot') {
    // Autómata del Reloj: Copper/brass clockwork chassis, glowing amber boiler visor, back wind-up key & spinning gear
    const chassis = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.46, 0.82, 8)), mats.copperMat),
      true
    );
    chassis.position.y = 0.72;
    body.add(chassis);

    const dial = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 12)),
      mats.goldMat
    );
    dial.rotation.z = Math.PI / 2;
    dial.position.set(0.38, 0.78, 0);
    const dialEye = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.12, 8, 8)),
      mats.electricMat
    );
    dialEye.position.set(0.45, 0.78, 0);
    body.add(dial, dialEye);
    warnLight = dialEye;

    const gearRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.48, 0.075, 6, 8)),
      mats.goldMat
    );
    gearRing.position.set(-0.28, 0.92, 0);
    body.add(gearRing);
    orbiters.push(gearRing);

    const legGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.28, 0.16));
    const legLPivot = new THREE.Group();
    legLPivot.position.set(0, 0.3, 0.18);
    const lMesh = trackFlash(new THREE.Mesh(legGeo, mats.steelMat));
    lMesh.position.y = -0.14;
    legLPivot.add(lMesh);
    const legRPivot = new THREE.Group();
    legRPivot.position.set(0, 0.3, -0.18);
    const rMesh = trackFlash(new THREE.Mesh(legGeo, mats.steelMat));
    rMesh.position.y = -0.14;
    legRPivot.add(rMesh);
    body.add(legLPivot, legRPivot);
    limbL = legLPivot;
    limbR = legRPivot;
  } else if (kind === 'phantom') {
    // Lupa Perfeccionista: Gilded precision lens orb + counter-rotating gimbal rings + crimson aiming eye + delicate swept wings
    const bezel = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.08, 8, 20)), mats.goldMat),
      true
    );
    bezel.position.y = 0.78;
    const lens = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.44, 12, 10)), mats.crystalMirrorMat)
    );
    lens.scale.set(0.65, 1, 1);
    lens.position.y = 0.78;
    const pupil = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.16, 8, 8)),
      mats.crimsonMat
    );
    pupil.position.set(0.28, 0.78, 0);
    body.add(bezel, lens, pupil);
    warnLight = pupil;
    eyePupil = pupil;

    const ringA = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.72, 0.032, 6, 18)),
      mats.goldMat
    );
    ringA.position.y = 0.78;
    const ringB = ringA.clone();
    ringB.rotation.x = Math.PI / 2;
    body.add(ringA, ringB);
    orbiters.push(ringA, ringB);

    const pWingShape = new THREE.Shape();
    pWingShape.moveTo(0, 0);
    pWingShape.quadraticCurveTo(0.22, 0.28, 0.54, 0.18);
    pWingShape.quadraticCurveTo(0.36, 0.02, 0.04, -0.08);
    pWingShape.closePath();
    const wGeo = tracker.geo(
      new THREE.ExtrudeGeometry(pWingShape, {
        depth: 0.04,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
      })
    );
    const wLPivot = new THREE.Group();
    wLPivot.position.set(-0.1, 0.84, 0.36);
    const wLMesh = trackFlash(new THREE.Mesh(wGeo, mats.goldMat));
    wLMesh.rotation.x = Math.PI / 2;
    wLMesh.rotation.z = Math.PI / 2;
    wLPivot.add(wLMesh);
    const wRPivot = new THREE.Group();
    wRPivot.position.set(-0.1, 0.84, -0.36);
    const wRMesh = trackFlash(new THREE.Mesh(wGeo, mats.goldMat));
    wRMesh.rotation.x = Math.PI / 2;
    wRMesh.rotation.z = -Math.PI / 2;
    wRPivot.add(wRMesh);
    body.add(wLPivot, wRPivot);
    wingL = wLPivot;
    wingR = wRPivot;
  } else if (kind === 'siren') {
    // Espectro de Frustración: Winged ember harpy with horned crown, blazing magma core & swept flame wings
    const torso = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.42, 1.05, 8)), mats.magmaMat),
      true
    );
    torso.rotation.x = Math.PI;
    torso.position.y = 0.68;
    const emberCore = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.22, 1)),
      mats.flameMat
    );
    emberCore.position.set(0.2, 0.76, 0);
    const crownHornGeo = tracker.geo(new THREE.ConeGeometry(0.09, 0.38, 6));
    for (const zs of [-0.18, 0.18]) {
      const horn = trackFlash(new THREE.Mesh(crownHornGeo, mats.crimsonMat));
      horn.position.set(0.06, 1.26, zs);
      horn.rotation.z = -0.3;
      body.add(horn);
    }
    body.add(torso, emberCore);
    warnLight = emberCore;

    const sWingShape = new THREE.Shape();
    sWingShape.moveTo(0, 0);
    sWingShape.quadraticCurveTo(0.28, 0.42, 0.72, 0.24);
    sWingShape.quadraticCurveTo(0.48, 0.02, 0.34, -0.14);
    sWingShape.quadraticCurveTo(0.18, -0.02, 0.02, -0.1);
    sWingShape.closePath();
    const wingGeo = tracker.geo(
      new THREE.ExtrudeGeometry(sWingShape, {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
      })
    );
    const wLPivot = new THREE.Group();
    wLPivot.position.set(-0.08, 0.88, 0.28);
    const wLMesh = trackFlash(new THREE.Mesh(wingGeo, mats.flameMat));
    wLMesh.rotation.x = Math.PI / 2;
    wLMesh.rotation.z = Math.PI / 2;
    wLPivot.add(wLMesh);
    const wRPivot = new THREE.Group();
    wRPivot.position.set(-0.08, 0.88, -0.28);
    const wRMesh = trackFlash(new THREE.Mesh(wingGeo, mats.flameMat));
    wRMesh.rotation.x = Math.PI / 2;
    wRMesh.rotation.z = -Math.PI / 2;
    wRPivot.add(wRMesh);
    body.add(wLPivot, wRPivot);
    wingL = wLPivot;
    wingR = wRPivot;
  } else if (kind === 'leech') {
    // Sombra de Desánimo: Crouched shadow wraith with arched chitin carapace, dorsal spines & scythe limbs
    const shell = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.42, 12, 10)), mats.obsidianMat),
      true
    );
    shell.scale.set(1.16, 0.72, 0.76);
    shell.position.y = 0.54;
    body.add(shell);

    const spineGeo = tracker.geo(new THREE.ConeGeometry(0.11, 0.38, 5));
    for (const sx of [-0.24, 0, 0.24]) {
      const spine = new THREE.Mesh(spineGeo, mats.voidCoreMat);
      spine.position.set(sx, 0.94, 0);
      spine.rotation.z = 0.32;
      body.add(spine);
    }

    const maskCore = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.18, 0)),
      mats.voidCoreMat
    );
    maskCore.position.set(0.44, 0.54, 0);
    body.add(maskCore);
    warnLight = maskCore;

    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.06, 0.3, 7));
    const scytheBladeGeo = tracker.geo(new THREE.ConeGeometry(0.075, 0.44, 5));
    const legLPivot = new THREE.Group();
    legLPivot.position.set(0.14, 0.26, 0.22);
    const lMesh = trackFlash(new THREE.Mesh(legGeo, mats.voidArmorMat));
    lMesh.position.y = -0.14;
    const scytheL = new THREE.Mesh(scytheBladeGeo, mats.crimsonMat);
    scytheL.position.set(0.18, 0.26, 0.14);
    scytheL.rotation.z = -1.15;
    legLPivot.add(lMesh, scytheL);
    const legRPivot = new THREE.Group();
    legRPivot.position.set(-0.14, 0.26, -0.22);
    const rMesh = trackFlash(new THREE.Mesh(legGeo, mats.voidArmorMat));
    rMesh.position.y = -0.14;
    const scytheR = new THREE.Mesh(scytheBladeGeo, mats.crimsonMat);
    scytheR.position.set(0.18, 0.26, -0.14);
    scytheR.rotation.z = -1.15;
    legRPivot.add(rMesh, scytheR);
    body.add(legLPivot, legRPivot);
    limbL = legLPivot;
    limbR = legRPivot;
  } else {
    // colossus: Guardián del Umbral — sculpted golden sanctuary sentinel with emerald core & sun halo crest
    const colProfile = [
      new THREE.Vector2(0.28, 0.0),
      new THREE.Vector2(0.32, 0.3),
      new THREE.Vector2(0.45, 0.65),
      new THREE.Vector2(0.44, 0.96),
      new THREE.Vector2(0.26, 1.08),
    ];
    const bodyCore = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(colProfile, 12)), mats.goldMat),
      true
    );
    bodyCore.scale.set(1.04, 1.0, 0.86);
    bodyCore.position.y = 0.4;
    body.add(bodyCore);

    const chestReactor = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.24, 1)),
      mats.emeraldGlowMat
    );
    chestReactor.position.set(0.41, 0.98, 0);
    body.add(chestReactor);
    warnLight = chestReactor;

    const sunHalo = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.56, 0.055, 8, 20)),
      mats.goldMat
    );
    sunHalo.position.set(-0.1, 1.62, 0);
    body.add(sunHalo);
    orbiters.push(sunHalo);

    // Shoulder Emerald Plasma Cannons
    const cannonGeo = tracker.geo(new THREE.CylinderGeometry(0.1, 0.13, 0.56, 10));
    const muzzleGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
    for (const zs of [-0.42, 0.42]) {
      const cannon = trackFlash(new THREE.Mesh(cannonGeo, mats.darkArmorMat));
      cannon.rotation.z = Math.PI / 2;
      cannon.position.set(0.22, 1.38, zs);
      const muzzle = new THREE.Mesh(muzzleGeo, mats.emeraldGlowMat);
      muzzle.position.set(0.52, 1.38, zs);
      body.add(cannon, muzzle);
    }

    const helm = trackFlash(
      new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.27, 12, 10)), mats.darkArmorMat)
    );
    helm.scale.set(1.0, 1.05, 0.96);
    helm.position.y = 1.66;
    const visor = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.275, 0.275, 0.085, 12, 1, false, -0.45, 0.9)),
      mats.emeraldGlowMat
    );
    visor.rotation.y = Math.PI * 0.5;
    visor.position.set(0.02, 1.67, 0);
    body.add(helm, visor);

    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.12, 0.095, 0.42, 8));
    const bootGeo = tracker.geo(new THREE.SphereGeometry(0.11, 10, 8));
    const legLPivot = new THREE.Group();
    legLPivot.position.set(0, 0.4, 0.2);
    const lMesh = trackFlash(new THREE.Mesh(legGeo, mats.steelMat));
    lMesh.position.y = -0.2;
    const lBoot = trackFlash(new THREE.Mesh(bootGeo, mats.goldMat));
    lBoot.scale.set(1.4, 0.56, 0.9);
    lBoot.position.set(0.05, -0.36, 0);
    legLPivot.add(lMesh, lBoot);
    const legRPivot = new THREE.Group();
    legRPivot.position.set(0, 0.4, -0.2);
    const rMesh = trackFlash(new THREE.Mesh(legGeo, mats.steelMat));
    rMesh.position.y = -0.2;
    const rBoot = trackFlash(new THREE.Mesh(bootGeo, mats.goldMat));
    rBoot.scale.set(1.4, 0.56, 0.9);
    rBoot.position.set(0.05, -0.36, 0);
    legRPivot.add(rMesh, rBoot);
    body.add(legLPivot, legRPivot);
    limbL = legLPivot;
    limbR = legRPivot;
  }

  // Overhead Compact Enemy HP Bar (shown when damaged on multi-HP enemies)
  const hpBarGroup = new THREE.Group();
  const barY =
    kind === 'colossus' ? 2.25 : kind === 'pressure' || kind === 'totem' ? 2.02 : 1.72;
  hpBarGroup.position.y = barY;
  hpBarGroup.visible = false;

  const barBg = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.86, 0.11, 0.04)),
    mats.darkArmorMat
  );
  const hpFillMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
  const hpFillGeo = tracker.geo(new THREE.BoxGeometry(0.8, 0.065, 0.055));
  const hpBarFill = new THREE.Mesh(hpFillGeo, hpFillMat);
  hpBarGroup.add(barBg, hpBarFill);
  root.add(hpBarGroup);

  // Stun halo stars
  const stunGroup = new THREE.Group();
  stunGroup.position.y = barY + 0.14;
  stunGroup.visible = false;
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.1, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const star = new THREE.Mesh(starGeo, mats.stunStarMat);
    star.position.set(Math.cos(a) * 0.44, 0, Math.sin(a) * 0.44);
    stunGroup.add(star);
  }
  root.add(stunGroup);

  return {
    root,
    body,
    stunGroup,
    hpBarGroup,
    hpBarFill,
    contactShadow,
    orbiters,
    limbL,
    limbR,
    wingL,
    wingR,
    telegraphRing,
    enragedRing,
    shieldMesh,
    warnLight,
    scaleBeam,
    eyePupil,
    plume,
    flashMeshes,
  };
}

export interface BossRig {
  root: THREE.Group;
  body: THREE.Group;
  jawPivot: THREE.Group;
  capeWingL: THREE.Group;
  capeWingR: THREE.Group;
  capeBack: THREE.Mesh;
  eyeL: THREE.Mesh;
  eyeR: THREE.Mesh;
  eclipseDisc: THREE.Mesh;
  eclipseRing: THREE.Mesh;
  eclipseMoonMat: THREE.MeshBasicMaterial;
  eclipseAuraMat: THREE.MeshBasicMaterial;
  eyeMat: THREE.MeshBasicMaterial;
  phase2Horns: THREE.Group;
  phase3Wings: THREE.Group;
  phase4Crown: THREE.Group;
  shardGroup: THREE.Group;
  phaseAuraRing: THREE.Mesh;
  phaseAuraMat: THREE.MeshBasicMaterial;
  riftFloorRing: THREE.Mesh;
  armPivotL: THREE.Group;
  armPivotR: THREE.Group;
  handL: THREE.Mesh;
  handR: THREE.Mesh;
  voidWallGroup: THREE.Group;
  wallSlabL: THREE.Mesh;
  wallSlabR: THREE.Mesh;
  riftCore: THREE.Mesh;
  riftRing: THREE.Mesh;
  tendrilWarn1: THREE.Mesh;
  tendrilWarn2: THREE.Mesh;
  tendrilWarn3: THREE.Mesh;
  tendrilSpike1: THREE.Mesh;
  tendrilSpike2: THREE.Mesh;
  tendrilSpike3: THREE.Mesh;
  voidBeamWarn: THREE.Mesh;
  voidBeamLaser: THREE.Mesh;
  voidBeamWarn2: THREE.Mesh;
  voidBeamLaser2: THREE.Mesh;
  voidBeamWarn3: THREE.Mesh;
  voidBeamLaser3: THREE.Mesh;
  flashMeshes: Array<{ mesh: THREE.Mesh; origMat: THREE.Material }>;
}

export function createBossRig(mats: SharedMaterialBundle, tracker: GeometryTracker): BossRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const flashMeshes: Array<{ mesh: THREE.Mesh; origMat: THREE.Material }> = [];
  const track = (m: THREE.Mesh) => {
    m.castShadow = true;
    m.receiveShadow = true;
    flashMeshes.push({ mesh: m, origMat: m.material as THREE.Material });
    return m;
  };

  // Pitch-black silhouette + moonlight rim edge materials with woven cloth sheen & micro-texture
  const silhouetteMat = tracker.mat(
    new THREE.MeshPhysicalMaterial({
      color: 0x06060c,
      roughness: 0.68,
      metalness: 0.22,
      bumpMap: mats.leatherBump,
      bumpScale: 0.025,
      clearcoat: 0.22,
      clearcoatRoughness: 0.35,
    })
  );
  const capeInnerMat = tracker.mat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0c0918,
      emissive: 0x1a102b,
      emissiveIntensity: 0.28,
      roughness: 0.74,
      bumpMap: mats.fabricBump,
      bumpScale: 0.032,
      sheen: 0.92,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(0x8b5cf6),
      side: THREE.DoubleSide,
    })
  );
  const capeRimMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.7,
      roughness: 0.28,
    })
  );
  const whiteEyeMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
    })
  );
  const eclipseMoonMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    })
  );
  const eclipseAuraMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xc4b5fd,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    })
  );

  // Radiant Eclipse Moon Disc behind head
  const eclipseDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(1.05, 36)),
    eclipseMoonMat
  );
  eclipseDisc.position.set(0, 4.12, -0.45);
  body.add(eclipseDisc);

  const eclipseRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(1.06, 1.24, 36)),
    eclipseAuraMat
  );
  eclipseRing.position.set(0, 4.12, -0.46);
  body.add(eclipseRing);

  // Orbiting Shattered Obsidian Eclipse Shards around the moon halo
  const shardGroup = new THREE.Group();
  shardGroup.position.set(0, 4.12, -0.42);
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const shard = track(new THREE.Mesh(shardGeo, silhouetteMat));
    shard.position.set(Math.cos(a) * 1.48, Math.sin(a) * 1.48, 0);
    shard.scale.set(0.65, 1.6, 0.45);
    shard.rotation.z = a + Math.PI / 2;
    shardGroup.add(shard);
  }
  body.add(shardGroup);

  // Phase 2 Unfurled Abyssal Horns & Crimson Crown Spikes
  const phase2Horns = new THREE.Group();
  phase2Horns.visible = false;
  const p2HornGeo = tracker.geo(new THREE.ConeGeometry(0.16, 1.08, 7));
  const hornConfigs: Array<[number, number, number, number]> = [
    [-0.42, 4.55, 0.05, 0.55],
    [0.42, 4.55, 0.05, -0.55],
    [-0.82, 4.05, -0.1, 1.05],
    [0.82, 4.05, -0.1, -1.05],
  ];
  for (const [hx, hy, hz, rz] of hornConfigs) {
    const horn = new THREE.Mesh(p2HornGeo, mats.crimsonMat);
    horn.position.set(hx, hy, hz);
    horn.rotation.z = rz;
    phase2Horns.add(horn);
  }
  body.add(phase2Horns);

  // Phase 3 Unfurled Sculpted Abyssal Wing Blades (curved ExtrudeGeometry)
  const phase3Wings = new THREE.Group();
  phase3Wings.visible = false;
  const p3WingShape = new THREE.Shape();
  p3WingShape.moveTo(0, 0);
  p3WingShape.quadraticCurveTo(0.9, 0.62, 1.85, 0.25);
  p3WingShape.quadraticCurveTo(1.38, -0.05, 1.08, -0.26);
  p3WingShape.quadraticCurveTo(0.65, -0.04, 0.06, -0.22);
  p3WingShape.closePath();
  const p3WingGeo = tracker.geo(
    new THREE.ExtrudeGeometry(p3WingShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 2,
    })
  );
  const p3TipGeo = tracker.geo(new THREE.ConeGeometry(0.15, 0.72, 5));
  for (const side of [-1, 1]) {
    for (let tier = 0; tier < 2; tier++) {
      const wing = new THREE.Mesh(p3WingGeo, mats.voidArmorMat);
      wing.position.set(side * 0.52, 3.62 - tier * 0.52, -0.35);
      wing.scale.set(side * (1.0 - tier * 0.14), 1.0 - tier * 0.12, 1);
      wing.rotation.z = side * (0.34 - tier * 0.3);
      const bladeTip = new THREE.Mesh(p3TipGeo, mats.voidCoreMat);
      bladeTip.position.set(side * (2.15 + tier * 0.14), 4.02 - tier * 0.62, -0.34);
      bladeTip.rotation.z = side * (-1.1 + tier * 0.25);
      phase3Wings.add(wing, bladeTip);
    }
  }
  body.add(phase3Wings);

  // Phase 4 Blazing Eclipse Corona Halo & Orbiting Void-Sun Swords
  const phase4Crown = new THREE.Group();
  phase4Crown.position.set(0, 4.12, -0.44);
  phase4Crown.visible = false;
  const coronaRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.78, 0.065, 8, 36)),
    mats.solarGlowMat
  );
  phase4Crown.add(coronaRing);
  const coronaBladeGeo = tracker.geo(new THREE.ConeGeometry(0.14, 0.82, 5));
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const cBlade = new THREE.Mesh(coronaBladeGeo, i % 2 === 0 ? mats.goldMat : mats.crimsonMat);
    cBlade.position.set(Math.cos(a) * 2.15, Math.sin(a) * 2.15, 0);
    cBlade.rotation.z = a - Math.PI / 2;
    phase4Crown.add(cBlade);
  }
  const spearGeo = tracker.geo(new THREE.ConeGeometry(0.18, 1.25, 5));
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const spear = new THREE.Mesh(spearGeo, mats.voidCoreMat);
    spear.position.set(Math.cos(a) * 2.85, Math.sin(a) * 2.85, 0.25);
    spear.rotation.z = a - Math.PI / 2;
    phase4Crown.add(spear);
  }
  body.add(phase4Crown);

  // Inner Phase 2/3 Vortex Aura Ring & Floor Dimensional Rift Ring
  const phaseAuraMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const phaseAuraRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.55, 0.065, 8, 32)),
    phaseAuraMat
  );
  phaseAuraRing.position.set(0, 2.75, -0.15);
  phaseAuraRing.visible = false;
  body.add(phaseAuraRing);

  const riftFloorRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(1.15, 1.65, 32)),
    eclipseAuraMat
  );
  riftFloorRing.rotation.x = -Math.PI / 2;
  riftFloorRing.position.set(0, 0.06, 0);
  root.add(riftFloorRing);

  // Sculpted floating silhouette legs with armored greaves
  const legProfile = [
    new THREE.Vector2(0.1, 0.0),
    new THREE.Vector2(0.13, 0.55),
    new THREE.Vector2(0.18, 1.1),
    new THREE.Vector2(0.21, 1.65),
  ];
  const legGeo = tracker.geo(new THREE.LatheGeometry(legProfile, 12));
  const legL = track(new THREE.Mesh(legGeo, silhouetteMat));
  legL.position.set(-0.22, 0.42, 0.06);
  legL.rotation.x = 0.14;
  const legR = track(new THREE.Mesh(legGeo, silhouetteMat));
  legR.position.set(0.2, 0.17, -0.05);
  legR.rotation.x = -0.06;
  body.add(legL, legR);

  const footGeo = tracker.geo(new THREE.SphereGeometry(0.15, 10, 8));
  const footL = track(new THREE.Mesh(footGeo, silhouetteMat));
  footL.scale.set(0.88, 0.52, 1.45);
  footL.position.set(-0.22, 0.44, 0.18);
  footL.rotation.x = 0.45;
  const footR = track(new THREE.Mesh(footGeo, silhouetteMat));
  footR.scale.set(0.88, 0.52, 1.45);
  footR.position.set(0.2, 0.22, 0.04);
  footR.rotation.x = 0.35;
  body.add(footL, footR);

  // Sculpted Lathe obsidian torso + angled rib-plates + sculpted broad mantle
  const bossTorsoProfile = [
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.32, 0.45),
    new THREE.Vector2(0.49, 1.15),
    new THREE.Vector2(0.56, 1.56),
    new THREE.Vector2(0.34, 1.72),
  ];
  const torso = track(
    new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bossTorsoProfile, 14)), silhouetteMat)
  );
  torso.scale.set(1.06, 1.0, 0.78);
  torso.position.y = 1.88;
  body.add(torso);

  const chestCore = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.26, 1)),
    mats.voidCoreMat
  );
  chestCore.position.set(0, 2.95, 0.42);
  body.add(chestCore);

  const ribGeo = tracker.geo(
    new THREE.CylinderGeometry(0.48, 0.44, 0.11, 10, 1, false, -Math.PI * 0.42, Math.PI * 0.84)
  );
  for (let r = 0; r < 3; r++) {
    const rib = track(new THREE.Mesh(ribGeo, mats.voidArmorMat));
    rib.position.set(0, 2.35 + r * 0.34, 0.04);
    rib.scale.set(1.08 + r * 0.08, 1.0, 0.86);
    body.add(rib);
  }

  const mantleShape = new THREE.Shape();
  mantleShape.moveTo(-0.96, 0.16);
  mantleShape.quadraticCurveTo(0, 0.34, 0.96, 0.16);
  mantleShape.quadraticCurveTo(0.84, -0.22, 0.42, -0.26);
  mantleShape.lineTo(-0.42, -0.26);
  mantleShape.quadraticCurveTo(-0.84, -0.22, -0.96, 0.16);
  const mantleGeo = tracker.geo(
    new THREE.ExtrudeGeometry(mantleShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    })
  );
  mantleGeo.center();
  const mantle = track(new THREE.Mesh(mantleGeo, silhouetteMat));
  mantle.position.y = 3.48;
  body.add(mantle);

  // Floating Void Pauldron Spikes
  const bossSpikeGeo = tracker.geo(new THREE.ConeGeometry(0.16, 0.64, 6));
  for (const xs of [-0.96, 0.96]) {
    const sp = track(new THREE.Mesh(bossSpikeGeo, mats.voidArmorMat));
    sp.position.set(xs, 3.85, 0);
    sp.rotation.z = xs < 0 ? 0.38 : -0.38;
    body.add(sp);
  }

  const collar = track(
    new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.34, 12, 1, true)), silhouetteMat)
  );
  collar.position.y = 3.68;
  body.add(collar);

  // Sweeping tattered sculpted 3-panel billowing dark cape with glowing moonlight rim trim
  const backCapeShape = new THREE.Shape();
  backCapeShape.moveTo(-0.74, 1.6);
  backCapeShape.lineTo(0.74, 1.6);
  backCapeShape.lineTo(0.92, -1.35);
  backCapeShape.lineTo(0.45, -1.62);
  backCapeShape.lineTo(0.14, -1.32);
  backCapeShape.lineTo(-0.18, -1.68);
  backCapeShape.lineTo(-0.54, -1.35);
  backCapeShape.lineTo(-0.92, -1.56);
  backCapeShape.closePath();
  const capeBackGeo = tracker.geo(
    new THREE.ExtrudeGeometry(backCapeShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 1,
    })
  );
  capeBackGeo.center();
  const capeBack = track(new THREE.Mesh(capeBackGeo, capeInnerMat));
  capeBack.position.set(0, 1.92, -0.36);
  capeBack.rotation.x = 0.14;
  body.add(capeBack);

  const makeCapeWing = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.72, 3.48, -0.18);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(side * 0.56, -0.16);
    wingShape.lineTo(side * 0.88, -2.95);
    wingShape.lineTo(side * 0.46, -3.22);
    wingShape.lineTo(side * 0.16, -2.85);
    wingShape.lineTo(-side * 0.08, -3.12);
    wingShape.closePath();

    const panel = track(
      new THREE.Mesh(
        tracker.geo(
          new THREE.ExtrudeGeometry(wingShape, {
            depth: 0.06,
            bevelEnabled: true,
            bevelThickness: 0.012,
            bevelSize: 0.012,
            bevelSegments: 1,
          })
        ),
        capeInnerMat
      )
    );
    const rim = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.028, 0.014, 3.05, 6)),
      capeRimMat
    );
    rim.position.set(side * 0.7, -1.56, 0.03);
    rim.rotation.z = side * 0.11;

    pivot.add(panel, rim);
    return pivot;
  };

  const capeWingL = makeCapeWing(-1);
  const capeWingR = makeCapeWing(1);
  body.add(capeWingL, capeWingR);

  // Sculpted Skull Crown Head + Articulated Hinged Mandible Jaw + Piercing White Pinpoint Eyes
  const head = track(
    new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.36, 16, 14)), silhouetteMat)
  );
  head.scale.set(0.96, 1.06, 1.02);
  head.position.y = 4.08;
  body.add(head);

  const browRidge = track(
    new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.32, 0.12, 12, 1, false, -0.8, 1.6)), mats.voidArmorMat)
  );
  browRidge.position.set(0, 4.18, 0.06);
  browRidge.rotation.x = 0.18;
  body.add(browRidge);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, 3.88, 0.06);
  const jawBase = track(
    new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.16, 0.22, 10)), silhouetteMat)
  );
  jawBase.scale.set(1.0, 1.0, 0.88);
  jawBase.position.set(0, -0.04, 0.14);
  const fangGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.12, 4));
  for (const fx of [-0.11, 0, 0.11]) {
    const fang = new THREE.Mesh(fangGeo, whiteEyeMat);
    fang.position.set(fx, 0.06, 0.29);
    jawPivot.add(fang);
  }
  jawPivot.add(jawBase);
  body.add(jawPivot);

  const hairGeo = tracker.geo(new THREE.ConeGeometry(0.14, 0.38, 5));
  const hairSpecs: Array<[number, number, number, number, number]> = [
    [0, 4.4, 0.04, 0.2, 0],
    [-0.22, 4.32, 0.08, 0.15, 0.55],
    [0.22, 4.32, 0.08, 0.15, -0.55],
    [-0.32, 4.1, 0.06, 0.1, 1.05],
    [0.32, 4.1, 0.06, 0.1, -1.05],
    [-0.14, 4.26, 0.24, 0.5, 0.35],
    [0.14, 4.26, 0.24, 0.5, -0.35],
  ];
  for (const [hx, hy, hz, rx, rz] of hairSpecs) {
    const tuft = track(new THREE.Mesh(hairGeo, silhouetteMat));
    tuft.position.set(hx, hy, hz);
    tuft.rotation.set(rx, 0, rz);
    body.add(tuft);
  }

  const eyeGeo = tracker.geo(new THREE.SphereGeometry(0.058, 10, 8));
  const eyeL = new THREE.Mesh(eyeGeo, whiteEyeMat);
  eyeL.position.set(-0.12, 4.09, 0.34);
  eyeL.scale.set(1.3, 0.72, 0.6);
  const eyeR = new THREE.Mesh(eyeGeo, whiteEyeMat);
  eyeR.position.set(0.12, 4.09, 0.34);
  eyeR.scale.set(1.3, 0.72, 0.6);
  body.add(eyeL, eyeR);

  // Articulated silhouette arms + glowing clawed shadow gauntlets
  const makeBossArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.88, 3.35, 0.08);
    const upper = track(
      new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.11, 0.95, 7)), silhouetteMat)
    );
    upper.position.set(side * 0.22, -0.42, 0.08);
    upper.rotation.z = side * 0.42;
    const clawHand = track(new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.32, 0)), silhouetteMat));
    clawHand.position.set(side * 0.48, -0.95, 0.22);
    const clawGeo = tracker.geo(new THREE.ConeGeometry(0.055, 0.26, 4));
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(clawGeo, whiteEyeMat);
      claw.position.set(side * 0.06, -0.24, c * 0.11);
      claw.rotation.z = Math.PI + side * 0.2;
      clawHand.add(claw);
    }
    armPivot.add(upper, clawHand);
    return { armPivot, clawHand };
  };

  const leftArm = makeBossArm(-1);
  const rightArm = makeBossArm(1);
  const armPivotL = leftArm.armPivot;
  const armPivotR = rightArm.armPivot;
  const handL = leftArm.clawHand;
  const handR = rightArm.clawHand;
  body.add(armPivotL, armPivotR);

  // Towering 3D Void Wall & Dimensional Rift (for Boss Intro wall-emergence animation)
  const voidWallGroup = new THREE.Group();
  voidWallGroup.visible = false;

  const wallMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: 0x110c1c,
      emissive: 0x1e1136,
      emissiveIntensity: 0.45,
      roughness: 0.85,
      metalness: 0.25,
    })
  );
  const slabGeo = tracker.geo(new THREE.BoxGeometry(2.6, 6.8, 0.85));
  const wallSlabL = new THREE.Mesh(slabGeo, wallMat);
  wallSlabL.position.set(-1.35, 3.2, 0);
  const wallSlabR = new THREE.Mesh(slabGeo, wallMat);
  wallSlabR.position.set(1.35, 3.2, 0);

  const riftMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    })
  );
  const riftCore = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.4, 5.8)),
    riftMat
  );
  riftCore.position.set(0, 3.1, 0.44);

  const riftRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(2.3, 0.11, 8, 36)),
    mats.voidCoreMat
  );
  riftRing.position.set(0, 3.1, 0.48);

  voidWallGroup.add(wallSlabL, wallSlabR, riftCore, riftRing);

  // Tendril hazard columns (placed in world coordinates inside scene)
  const warnMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    })
  );
  const warnGeo = tracker.geo(new THREE.CylinderGeometry(0.55, 0.65, 4.4, 12, 1, true));
  const tendrilWarn1 = new THREE.Mesh(warnGeo, warnMat);
  tendrilWarn1.position.y = 2.2;
  tendrilWarn1.visible = false;
  const tendrilWarn2 = new THREE.Mesh(warnGeo, warnMat);
  tendrilWarn2.position.y = 2.2;
  tendrilWarn2.visible = false;
  const tendrilWarn3 = new THREE.Mesh(warnGeo, warnMat);
  tendrilWarn3.position.y = 2.2;
  tendrilWarn3.visible = false;

  const spikeGeo = tracker.geo(new THREE.ConeGeometry(0.65, 4.5, 7));
  const tendrilSpike1 = new THREE.Mesh(spikeGeo, mats.voidCoreMat);
  tendrilSpike1.position.y = 2.25;
  tendrilSpike1.visible = false;
  const tendrilSpike2 = new THREE.Mesh(spikeGeo, mats.voidCoreMat);
  tendrilSpike2.position.y = 2.25;
  tendrilSpike2.visible = false;
  const tendrilSpike3 = new THREE.Mesh(spikeGeo, mats.voidCoreMat);
  tendrilSpike3.position.y = 2.25;
  tendrilSpike3.visible = false;

  // Horizontal Boss Arena Void Beam Telegraph & Sweeping Laser (up to 3 simultaneous layers in Phase 4)
  const voidBeamWarnMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const voidBeamWarn = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(32, 0.38, 0.45)),
    voidBeamWarnMat
  );
  voidBeamWarn.position.set(15, 1.5, 0);
  voidBeamWarn.visible = false;

  const voidBeamLaserMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.92,
    })
  );
  const voidBeamLaser = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.28, 0.28, 32, 10)),
    voidBeamLaserMat
  );
  voidBeamLaser.rotation.z = Math.PI / 2;
  voidBeamLaser.position.set(15, 1.5, 0);
  voidBeamLaser.visible = false;

  const voidBeamWarn2 = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(32, 0.38, 0.45)),
    voidBeamWarnMat
  );
  voidBeamWarn2.position.set(15, 3.5, 0);
  voidBeamWarn2.visible = false;

  const voidBeamLaser2 = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.28, 0.28, 32, 10)),
    voidBeamLaserMat
  );
  voidBeamLaser2.rotation.z = Math.PI / 2;
  voidBeamLaser2.position.set(15, 3.5, 0);
  voidBeamLaser2.visible = false;

  const voidBeamWarn3 = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(32, 0.38, 0.45)),
    voidBeamWarnMat
  );
  voidBeamWarn3.position.set(15, 5.2, 0);
  voidBeamWarn3.visible = false;

  const voidBeamLaser3 = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.28, 0.28, 32, 10)),
    voidBeamLaserMat
  );
  voidBeamLaser3.rotation.z = Math.PI / 2;
  voidBeamLaser3.position.set(15, 5.2, 0);
  voidBeamLaser3.visible = false;

  return {
    root,
    body,
    jawPivot,
    capeWingL,
    capeWingR,
    capeBack,
    eyeL,
    eyeR,
    eclipseDisc,
    eclipseRing,
    eclipseMoonMat,
    eclipseAuraMat,
    eyeMat: whiteEyeMat,
    phase2Horns,
    phase3Wings,
    phase4Crown,
    shardGroup,
    phaseAuraRing,
    phaseAuraMat,
    riftFloorRing,
    armPivotL,
    armPivotR,
    handL,
    handR,
    voidWallGroup,
    wallSlabL,
    wallSlabR,
    riftCore,
    riftRing,
    tendrilWarn1,
    tendrilWarn2,
    tendrilWarn3,
    tendrilSpike1,
    tendrilSpike2,
    tendrilSpike3,
    voidBeamWarn,
    voidBeamLaser,
    voidBeamWarn2,
    voidBeamLaser2,
    voidBeamWarn3,
    voidBeamLaser3,
    flashMeshes,
  };
}

export interface MiniBossRig {
  root: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshBasicMaterial;
  phase2Group: THREE.Group;
  phase3Group: THREE.Group;
  phase4Group: THREE.Group;
  auraRing: THREE.Mesh;
  auraMat: THREE.MeshBasicMaterial;
  limbL: THREE.Group;
  limbR: THREE.Group;
  wingL: THREE.Group | null;
  wingR: THREE.Group | null;
  orbiters: THREE.Mesh[];
  stunGroup: THREE.Group;
  contactShadow: THREE.Mesh;
  flashMeshes: Array<{ mesh: THREE.Mesh; origMat: THREE.Material }>;
}

export function createMiniBossRig(
  kind: MiniBossKind,
  mats: SharedMaterialBundle,
  tracker: GeometryTracker
): MiniBossRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const flashMeshes: Array<{ mesh: THREE.Mesh; origMat: THREE.Material }> = [];
  const track = <T extends THREE.Mesh>(m: T): T => {
    m.castShadow = true;
    flashMeshes.push({ mesh: m, origMat: m.material as THREE.Material });
    return m;
  };

  const contactShadow = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(2.15, 1.45)),
    mats.contactShadowMat
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  const coreMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: kind === 'abyss_warden' ? 0xc084fc : kind === 'prism_seraph' ? 0x67e8f9 : 0xf97316,
    })
  );
  const auraMat = tracker.mat(
    new THREE.MeshBasicMaterial({
      color: kind === 'abyss_warden' ? 0xa855f7 : kind === 'prism_seraph' ? 0xe879f9 : 0xfb7185,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const auraRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.18, 0.055, 8, 28)),
    auraMat
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.08;
  root.add(auraRing);

  const headGroup = new THREE.Group();
  const limbL = new THREE.Group();
  const limbR = new THREE.Group();
  let wingL: THREE.Group | null = null;
  let wingR: THREE.Group | null = null;
  const orbiters: THREE.Mesh[] = [];

  const phase2Group = new THREE.Group();
  phase2Group.visible = false;
  const phase3Group = new THREE.Group();
  phase3Group.visible = false;
  const phase4Group = new THREE.Group();
  phase4Group.visible = false;

  let coreMesh: THREE.Mesh;

  if (kind === 'abyss_warden') {
    // Sculpted Armored Obsidian Chaos Sentinel
    const awTorsoProfile = [
      new THREE.Vector2(0.28, 0.0),
      new THREE.Vector2(0.35, 0.35),
      new THREE.Vector2(0.5, 0.78),
      new THREE.Vector2(0.47, 1.06),
      new THREE.Vector2(0.28, 1.18),
    ];
    const torso = track(
      new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(awTorsoProfile, 12)), mats.voidArmorMat)
    );
    torso.scale.set(1.06, 1.0, 0.78);
    torso.position.y = 0.68;
    body.add(torso);

    const chestPlate = track(
      new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.52, 0.44, 0.5, 10, 1, false, -Math.PI * 0.46, Math.PI * 0.92)),
        mats.obsidianMat
      )
    );
    chestPlate.position.set(0, 1.48, 0.04);
    body.add(chestPlate);

    coreMesh = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 1)), coreMat);
    coreMesh.position.set(0, 1.48, 0.42);
    body.add(coreMesh);

    const shoulderGeo = tracker.geo(new THREE.SphereGeometry(0.26, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62));
    const shL = track(new THREE.Mesh(shoulderGeo, mats.obsidianMat));
    shL.position.set(-0.66, 1.64, 0);
    shL.rotation.z = 0.25;
    const shR = track(new THREE.Mesh(shoulderGeo, mats.obsidianMat));
    shR.position.set(0.66, 1.64, 0);
    shR.rotation.z = -0.25;
    body.add(shL, shR);

    headGroup.position.set(0, 2.05, 0);
    const helmProfile = [
      new THREE.Vector2(0.21, -0.28),
      new THREE.Vector2(0.28, -0.05),
      new THREE.Vector2(0.27, 0.18),
      new THREE.Vector2(0.14, 0.32),
    ];
    const helm = track(
      new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(helmProfile, 10)), mats.voidArmorMat)
    );
    const visor = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.285, 0.285, 0.11, 10, 1, false, -0.5, 1.0)),
      coreMat
    );
    visor.position.set(0, 0.04, 0.02);
    headGroup.add(helm, visor);
    body.add(headGroup);

    // Sculpted Legs & Greaves
    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.17, 0.13, 0.72, 10));
    const greaveFootGeo = tracker.geo(new THREE.SphereGeometry(0.14, 10, 8));
    const legL = track(new THREE.Mesh(legGeo, mats.darkArmorMat));
    legL.position.set(-0.26, 0.38, 0);
    const footL = track(new THREE.Mesh(greaveFootGeo, mats.obsidianMat));
    footL.scale.set(0.95, 0.52, 1.45);
    footL.position.set(-0.26, 0.07, 0.08);
    const legR = track(new THREE.Mesh(legGeo, mats.darkArmorMat));
    legR.position.set(0.26, 0.38, 0);
    const footR = track(new THREE.Mesh(greaveFootGeo, mats.obsidianMat));
    footR.scale.set(0.95, 0.52, 1.45);
    footR.position.set(0.26, 0.07, 0.08);
    body.add(legL, footL, legR, footR);

    // Articulated Beveled Shield & Tapered Abyssal Greatsword Arms
    limbL.position.set(-0.72, 1.56, 0);
    const awShieldShape = new THREE.Shape();
    awShieldShape.moveTo(0, 0.45);
    awShieldShape.lineTo(0.28, 0.22);
    awShieldShape.lineTo(0.22, -0.36);
    awShieldShape.lineTo(0, -0.52);
    awShieldShape.lineTo(-0.22, -0.36);
    awShieldShape.lineTo(-0.28, 0.22);
    awShieldShape.closePath();
    const awShieldGeo = tracker.geo(
      new THREE.ExtrudeGeometry(awShieldShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 2,
      })
    );
    awShieldGeo.center();
    const shieldArm = track(new THREE.Mesh(awShieldGeo, mats.voidArmorMat));
    shieldArm.rotation.y = Math.PI / 2;
    shieldArm.position.set(-0.1, -0.35, 0.08);
    limbL.add(shieldArm);

    limbR.position.set(0.72, 1.56, 0);
    const armRMesh = track(
      new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.11, 0.72, 8)), mats.obsidianMat)
    );
    armRMesh.position.set(0.05, -0.3, 0);
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.07, 0);
    bladeShape.lineTo(0.07, 0);
    bladeShape.lineTo(0.09, 0.92);
    bladeShape.lineTo(0, 1.28);
    bladeShape.lineTo(-0.09, 0.92);
    bladeShape.closePath();
    const bladeGeo = tracker.geo(
      new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
      })
    );
    bladeGeo.center();
    const blade = track(new THREE.Mesh(bladeGeo, mats.voidCoreMat));
    blade.rotation.y = Math.PI / 2;
    blade.position.set(0.12, -0.78, 0.34);
    blade.rotation.x = 0.55;
    limbR.add(armRMesh, blade);
    body.add(limbL, limbR);

    // Phase 2: Crimson Horns
    const hornGeo = tracker.geo(new THREE.ConeGeometry(0.12, 0.65, 6));
    const hL = new THREE.Mesh(hornGeo, mats.crimsonMat);
    hL.position.set(-0.28, 2.38, 0);
    hL.rotation.z = 0.45;
    const hR = new THREE.Mesh(hornGeo, mats.crimsonMat);
    hR.position.set(0.28, 2.38, 0);
    hR.rotation.z = -0.45;
    phase2Group.add(hL, hR);

    // Phase 3: Winged Abyssal Curved Blade Fins
    wingL = new THREE.Group();
    wingL.position.set(-0.45, 1.55, -0.32);
    wingR = new THREE.Group();
    wingR.position.set(0.45, 1.55, -0.32);
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.quadraticCurveTo(0.48, 0.32, 0.98, 0.14);
    finShape.quadraticCurveTo(0.62, -0.08, 0.04, -0.14);
    finShape.closePath();
    const finGeo = tracker.geo(
      new THREE.ExtrudeGeometry(finShape, {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
      })
    );
    for (let i = 0; i < 2; i++) {
      const fL = new THREE.Mesh(finGeo, mats.crimsonMat);
      fL.scale.set(-1, 1, 1);
      fL.position.set(-0.1, 0.16 - i * 0.36, 0);
      fL.rotation.z = 0.34 - i * 0.28;
      const fR = new THREE.Mesh(finGeo, mats.crimsonMat);
      fR.position.set(0.1, 0.16 - i * 0.36, 0);
      fR.rotation.z = -0.34 + i * 0.28;
      wingL.add(fL);
      wingR.add(fR);
    }
    phase3Group.add(wingL, wingR);

    // Phase 4: Solar-Void Crown Halo
    const crownRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.75, 0.05, 8, 24)),
      mats.goldMat
    );
    crownRing.position.set(0, 2.08, -0.36);
    phase4Group.add(crownRing);

    const orbGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
    for (let i = 0; i < 3; i++) {
      const orb = new THREE.Mesh(orbGeo, mats.voidCoreMat);
      orb.position.set(0, 1.4, 0);
      body.add(orb);
      orbiters.push(orb);
    }
  } else if (kind === 'prism_seraph') {
    // Astral Floating Mirror Seraph with sculpted beveled crystal wings
    coreMesh = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.48, 1)), coreMat);
    coreMesh.scale.set(0.95, 1.38, 0.95);
    coreMesh.position.y = 1.25;
    body.add(coreMesh);

    const cage = track(
      new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.06, 8, 28)), mats.crystalMirrorMat)
    );
    cage.position.y = 1.25;
    body.add(cage);

    headGroup.position.set(0, 2.02, 0);
    const haloFace = track(
      new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.32, 0)), mats.crystalMirrorMat)
    );
    const eye = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 10)), coreMat);
    eye.position.set(0, 0, 0.26);
    headGroup.add(haloFace, eye);
    body.add(headGroup);

    // Inner Prism Feathered Crystal Wings (ExtrudeGeometry)
    wingL = new THREE.Group();
    wingL.position.set(-0.48, 1.38, -0.15);
    wingR = new THREE.Group();
    wingR.position.set(0.48, 1.38, -0.15);
    const pWingShape = new THREE.Shape();
    pWingShape.moveTo(0, 0);
    pWingShape.quadraticCurveTo(0.54, 0.36, 1.12, 0.14);
    pWingShape.quadraticCurveTo(0.7, -0.12, 0.05, -0.16);
    pWingShape.closePath();
    const wingBladeGeo = tracker.geo(
      new THREE.ExtrudeGeometry(pWingShape, {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
      })
    );
    for (let i = 0; i < 3; i++) {
      const wL = track(new THREE.Mesh(wingBladeGeo, mats.iceCrystalMat));
      wL.scale.set(-1, 1, 1);
      wL.position.set(-0.08, 0.25 - i * 0.34, 0);
      wL.rotation.z = 0.38 - i * 0.28;
      const wR = track(new THREE.Mesh(wingBladeGeo, mats.iceCrystalMat));
      wR.position.set(0.08, 0.25 - i * 0.34, 0);
      wR.rotation.z = -0.38 + i * 0.28;
      wingL.add(wL);
      wingR.add(wR);
    }
    body.add(wingL, wingR);

    limbL.position.set(-0.55, 1.0, 0.2);
    limbR.position.set(0.55, 1.0, 0.2);
    const wandGeo = tracker.geo(new THREE.ConeGeometry(0.11, 0.65, 6));
    limbL.add(new THREE.Mesh(wandGeo, mats.crystalMirrorMat));
    limbR.add(new THREE.Mesh(wandGeo, mats.crystalMirrorMat));
    body.add(limbL, limbR);

    // Phase 2: Outer Mirror Blades
    const mirrorShardGeo = tracker.geo(new THREE.ConeGeometry(0.14, 0.72, 4));
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI * 2) / 4;
      const sh = new THREE.Mesh(mirrorShardGeo, mats.crystalMirrorMat);
      sh.position.set(Math.cos(ang) * 1.15, 1.32 + Math.sin(ang) * 0.85, -0.15);
      sh.rotation.z = ang - Math.PI / 2;
      phase2Group.add(sh);
    }

    // Phase 3: Storm Electric Ring
    const stormHalo = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.92, 0.045, 8, 28)),
      mats.electricMat
    );
    stormHalo.position.set(0, 1.45, -0.22);
    phase3Group.add(stormHalo);

    // Phase 4: Solar-Prism Crown
    const sunHalo = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(1.18, 0.06, 8, 28)),
      mats.goldMat
    );
    sunHalo.position.set(0, 1.45, -0.25);
    phase4Group.add(sunHalo);

    const orbGeo = tracker.geo(new THREE.OctahedronGeometry(0.15, 0));
    for (let i = 0; i < 4; i++) {
      const orb = new THREE.Mesh(orbGeo, mats.electricMat);
      orb.position.set(0, 1.35, 0);
      body.add(orb);
      orbiters.push(orb);
    }
  } else {
    // Magma Titan (Sculpted Ash & Furnace Colossus)
    const titanProfile = [
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.56, 0.35),
      new THREE.Vector2(0.48, 0.78),
      new THREE.Vector2(0.7, 1.24),
      new THREE.Vector2(0.68, 1.66),
      new THREE.Vector2(0.42, 1.84),
    ];
    const upperHull = track(
      new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(titanProfile, 12)), mats.obsidianMat)
    );
    upperHull.scale.set(1.06, 1.0, 0.82);
    upperHull.position.y = 0.42;
    body.add(upperHull);

    const waistArmor = track(
      new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.54, 0.5, 0.46, 10)), mats.darkArmorMat)
    );
    waistArmor.scale.set(1.1, 1.0, 0.84);
    waistArmor.position.y = 0.82;
    body.add(waistArmor);

    coreMesh = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.32, 14, 12)), coreMat);
    coreMesh.position.set(0, 1.56, 0.46);
    body.add(coreMesh);

    headGroup.position.set(0, 2.28, 0.08);
    const skullHelm = track(
      new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.34, 12, 10)), mats.copperMat)
    );
    skullHelm.scale.set(1.04, 0.9, 0.96);
    const skullCrown = track(
      new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.32, 0.18, 10)), mats.obsidianMat)
    );
    skullCrown.position.y = 0.2;
    const browEye = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.35, 0.35, 0.11, 10, 1, false, -0.55, 1.1)),
      coreMat
    );
    browEye.position.set(0, 0.04, 0.02);
    headGroup.add(skullHelm, skullCrown, browEye);
    body.add(headGroup);

    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.17, 0.54, 10));
    const footGeo = tracker.geo(new THREE.SphereGeometry(0.2, 10, 8));
    const lL = track(new THREE.Mesh(legGeo, mats.steelMat));
    lL.position.set(-0.36, 0.28, 0);
    const fL = track(new THREE.Mesh(footGeo, mats.darkArmorMat));
    fL.scale.set(0.95, 0.52, 1.38);
    fL.position.set(-0.36, 0.08, 0.08);
    const lR = track(new THREE.Mesh(legGeo, mats.steelMat));
    lR.position.set(0.36, 0.28, 0);
    const fR = track(new THREE.Mesh(footGeo, mats.darkArmorMat));
    fR.scale.set(0.95, 0.52, 1.38);
    fR.position.set(0.36, 0.08, 0.08);
    body.add(lL, fL, lR, fR);

    // Massive Sculpted Magma Gauntlets
    const armCylGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.19, 1.02, 10));
    const fistGeo = tracker.geo(new THREE.DodecahedronGeometry(0.28, 0));
    limbL.position.set(-0.92, 1.68, 0);
    const armL = track(new THREE.Mesh(armCylGeo, mats.copperMat));
    armL.position.set(-0.08, -0.42, 0.08);
    const fistL = track(new THREE.Mesh(fistGeo, mats.magmaMat));
    fistL.position.set(-0.08, -0.94, 0.12);
    limbL.add(armL, fistL);

    limbR.position.set(0.92, 1.68, 0);
    const armR = track(new THREE.Mesh(armCylGeo, mats.copperMat));
    armR.position.set(0.08, -0.42, 0.08);
    const fistR = track(new THREE.Mesh(fistGeo, mats.magmaMat));
    fistR.position.set(0.08, -0.94, 0.12);
    limbR.add(armR, fistR);
    body.add(limbL, limbR);

    // Phase 2: Shoulder Magma Vents
    const ventGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.22, 0.58, 8));
    const vL = new THREE.Mesh(ventGeo, mats.magmaMat);
    vL.position.set(-0.62, 2.25, -0.15);
    vL.rotation.z = 0.28;
    const vR = new THREE.Mesh(ventGeo, mats.magmaMat);
    vR.position.set(0.62, 2.25, -0.15);
    vR.rotation.z = -0.28;
    phase2Group.add(vL, vR);

    // Phase 3: Twin Back Furnace Cannons
    const cannonGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.2, 0.85, 8));
    const cL = new THREE.Mesh(cannonGeo, mats.flameMat);
    cL.position.set(-0.85, 2.2, -0.35);
    cL.rotation.x = 0.45;
    const cR = new THREE.Mesh(cannonGeo, mats.flameMat);
    cR.position.set(0.85, 2.2, -0.35);
    cR.rotation.x = 0.45;
    phase3Group.add(cL, cR);

    // Phase 4: Molten Solar Reactor Ring
    const reactorRing = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.98, 0.07, 8, 28)),
      mats.solarGlowMat
    );
    reactorRing.position.set(0, 1.62, -0.42);
    phase4Group.add(reactorRing);

    const orbGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));
    for (let i = 0; i < 3; i++) {
      const orb = new THREE.Mesh(orbGeo, mats.flameMat);
      orb.position.set(0, 1.5, 0);
      body.add(orb);
      orbiters.push(orb);
    }
  }

  body.add(phase2Group, phase3Group, phase4Group);

  const stunGroup = new THREE.Group();
  stunGroup.position.set(0, 2.75, 0);
  stunGroup.visible = false;
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const star = new THREE.Mesh(starGeo, mats.stunStarMat);
    star.position.set(Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48);
    stunGroup.add(star);
  }
  root.add(stunGroup);

  return {
    root,
    body,
    headGroup,
    coreMesh,
    coreMat,
    phase2Group,
    phase3Group,
    phase4Group,
    auraRing,
    auraMat,
    limbL,
    limbR,
    wingL,
    wingR,
    orbiters,
    stunGroup,
    contactShadow,
    flashMeshes,
  };
}

