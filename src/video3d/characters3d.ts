import * as THREE from 'three';
import {
  createFaceController,
  FaceController,
  FaceEmotion,
  FaceGlowState,
} from './faceController';
import { mk, textures, toonGradient, toonMat } from './toonMaterials';

export type StoryDayId =
  | 'day1'
  | 'night-pjs'
  | 'day3'
  | 'day4'
  | 'day5'
  | 'week2'
  | 'week3'
  | 'sunday'
  | 'day30';

export type MomoOutfit3D =
  | 'hoodie'
  | 'pajamas'
  | 'plaid'
  | 'coral-tee'
  | 'butter-knit'
  | 'sage-sweat'
  | 'lavender-knit'
  | 'sunday-bow'
  | 'cardigan';

export type ToriOutfit3D =
  | 'day1-vest'
  | 'day3-denim'
  | 'day4-yellow'
  | 'day5-coral'
  | 'week2-mint'
  | 'week3-lavender'
  | 'sunday-berry'
  | 'day30-peach';

export type MomOutfit3D =
  | 'sage-cardi'
  | 'night-robe'
  | 'cream-knit'
  | 'blush-floral'
  | 'olive-jump'
  | 'navy-blouse'
  | 'lilac-trouser'
  | 'sunday-denim'
  | 'terracotta';

export interface DayWardrobePreset {
  id: StoryDayId;
  label: string;
  momo: MomoOutfit3D;
  momoGlow: FaceGlowState;
  tori: ToriOutfit3D;
  mom: MomOutfit3D;
}

// Guaranteed zero-repeat daily wardrobes across Momo, Tori, AND Mom!
export const DAY_WARDROBES: DayWardrobePreset[] = [
  { id: 'day1', label: 'Day 1', momo: 'hoodie', momoGlow: 'day1', tori: 'day1-vest', mom: 'sage-cardi' },
  { id: 'night-pjs', label: 'Night / 6:30 AM', momo: 'pajamas', momoGlow: 'normal', tori: 'day1-vest', mom: 'night-robe' },
  { id: 'day3', label: 'Day 3', momo: 'plaid', momoGlow: 'day3', tori: 'day3-denim', mom: 'cream-knit' },
  { id: 'day4', label: 'Day 4', momo: 'coral-tee', momoGlow: 'normal', tori: 'day4-yellow', mom: 'blush-floral' },
  { id: 'day5', label: 'Day 5', momo: 'butter-knit', momoGlow: 'day5', tori: 'day5-coral', mom: 'olive-jump' },
  { id: 'week2', label: 'Week 2', momo: 'sage-sweat', momoGlow: 'normal', tori: 'week2-mint', mom: 'navy-blouse' },
  { id: 'week3', label: 'Week 3', momo: 'lavender-knit', momoGlow: 'normal', tori: 'week3-lavender', mom: 'lilac-trouser' },
  { id: 'sunday', label: 'Sunday (New!)', momo: 'sunday-bow', momoGlow: 'normal', tori: 'sunday-berry', mom: 'sunday-denim' },
  { id: 'day30', label: 'Day 30', momo: 'cardigan', momoGlow: 'day30', tori: 'day30-peach', mom: 'terracotta' },
];

export type Pose3D =
  | 'idle'
  | 'walk'
  | 'wave'
  | 'celebrate'
  | 'sit'
  | 'sitWrite'
  | 'whisper'
  | 'phonePeek'
  | 'stretch'
  | 'point'
  | 'mirrorFix'
  | 'chinRest'
  | 'rubEyes'
  | 'reachOut'
  | 'holdUp'
  | 'panic'
  | 'shrug'
  | 'spoonEyes'
  | 'brushBrows'
  | 'mixOat'
  | 'rubMask'
  | 'splashWater'
  | 'pressLashes'
  | 'tapElbow'
  | 'brushTeeth'
  | 'elbowDropped'
  | 'dabLips'
  | 'scrubCheeks'
  | 'smoothHair'
  | 'wrapHair'
  | 'applyLotion'
  | 'holdHanger'
  | 'holdShirtSide'
  | 'frontTuck'
  | 'rollSleeves';

export type HandPose = 'relaxed' | 'grip' | 'open' | 'point' | 'pinch' | 'fist';

interface LimbJoints {
  hip: THREE.Group;
  knee: THREE.Group;
  upperMesh: THREE.Mesh;
  lowerMesh: THREE.Mesh;
  shoeMesh: THREE.Mesh;
  sockMesh?: THREE.Mesh;
}

interface FingerRig {
  base: THREE.Group;
  mid: THREE.Group;
}

export interface ArmJoints {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  propSocket: THREE.Group;
  sleeveMesh: THREE.Mesh;
  forearmMesh: THREE.Mesh;
  thumb?: FingerRig;
  fingers?: FingerRig[];
  side: -1 | 1;
}

export interface Character3D {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftLeg: LimbJoints;
  rightLeg: LimbJoints;
  leftArm: ArmJoints;
  rightArm: ArmJoints;
  faceCtrl: FaceController;
  shadowDisc: THREE.Mesh;
  baseHipY: number;
  getEyeWorldY: () => number;
  setOutfit?: (outfit: string) => void;
  setHairState?: (glow: FaceGlowState) => void;
}

function makeBow(color: string | number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = toonMat(color);
  const left = mk(new THREE.SphereGeometry(0.055, 10, 8), mat, -0.055, 0, 0, 1.06);
  left.scale.set(1.25, 0.78, 0.45);
  left.rotation.z = 0.22;
  const right = mk(new THREE.SphereGeometry(0.055, 10, 8), mat, 0.055, 0, 0, 1.06);
  right.scale.set(1.25, 0.78, 0.45);
  right.rotation.z = -0.22;
  const knot = mk(new THREE.SphereGeometry(0.028, 8, 8), mat, 0, 0, 0.015, 1.08);
  const tL = mk(new THREE.BoxGeometry(0.028, 0.14, 0.012), mat, -0.028, -0.075, -0.004, 1.08);
  tL.rotation.z = 0.2;
  const tR = mk(new THREE.BoxGeometry(0.028, 0.14, 0.012), mat, 0.028, -0.075, -0.004, 1.08);
  tR.rotation.z = -0.2;
  g.add(left, right, knot, tL, tR);
  g.scale.setScalar(scale);
  return g;
}

function makeLeg(side: -1 | 1, upperColor: string, lowerColor: string, shoeColor: string): LimbJoints {
  const hip = new THREE.Group();
  hip.position.set(side * 0.105, 0, 0);
  const knee = new THREE.Group();
  knee.position.set(0, -0.39, 0);

  const upperMesh = mk(new THREE.CapsuleGeometry(0.074, 0.28, 6, 10), toonMat(upperColor), 0, -0.195, 0, 1.04);
  const lowerMesh = mk(new THREE.CapsuleGeometry(0.068, 0.28, 6, 10), toonMat(lowerColor), 0, -0.195, 0, 1.04);
  const sockMesh = mk(new THREE.CylinderGeometry(0.074, 0.069, 0.18, 10), toonMat('#fff8f4'), 0, -0.27, 0, 1.04);
  sockMesh.visible = false;
  const shoeMesh = mk(new THREE.BoxGeometry(0.13, 0.1, 0.24), toonMat(shoeColor), 0, -0.39, 0.045, 1.05);
  const sole = mk(new THREE.BoxGeometry(0.136, 0.028, 0.25), toonMat('#f6eff2'), 0, -0.43, 0.045, 0);
  knee.add(lowerMesh, sockMesh, shoeMesh, sole);
  hip.add(upperMesh, knee);

  return { hip, knee, upperMesh, lowerMesh, shoeMesh, sockMesh };
}

function makeArm(side: -1 | 1, sleeveColor: string, skinColor: string, simple = false): ArmJoints {
  const shoulder = new THREE.Group();
  shoulder.position.set(side * 0.2, 0.36, 0);
  const elbow = new THREE.Group();
  elbow.position.set(0, -0.24, 0);

  const sleeveMesh = mk(new THREE.CapsuleGeometry(0.056, 0.2, 6, 10), toonMat(sleeveColor), 0, -0.125, 0, 1.05);
  const forearmMesh = mk(new THREE.CapsuleGeometry(0.04, 0.16, 6, 10), toonMat(skinColor), 0, -0.095, 0, 1.05);

  const wrist = new THREE.Group();
  wrist.position.set(0, -0.195, 0.005);
  const propSocket = new THREE.Group();
  propSocket.position.set(0, -0.042, 0.024);
  wrist.add(propSocket);

  if (simple) {
    // Lightweight mitten hand for background extras (keeps mobile Chrome super fast!)
    const hand = mk(new THREE.SphereGeometry(0.044, 8, 8), toonMat(skinColor), 0, -0.024, 0.005, 1.06);
    hand.scale.set(0.9, 1.1, 0.82);
    wrist.add(hand);
    elbow.add(forearmMesh, wrist);
    shoulder.add(sleeveMesh, elbow);
    return { shoulder, elbow, wrist, propSocket, sleeveMesh, forearmMesh, side };
  }

  // Real articulated hero hand (hero.md): flat sculpted palm + 4 bending 2-segment fingers + thumb!
  const skMat = toonMat(skinColor);
  const palm = mk(new THREE.BoxGeometry(0.072, 0.074, 0.028), skMat, 0, -0.036, 0.002, 1.06);
  wrist.add(palm);

  const fingerSpecs: { x: number; len1: number; len2: number; r: number }[] = [
    { x: -side * 0.025, len1: 0.032, len2: 0.025, r: 0.0092 }, // index
    { x: -side * 0.008, len1: 0.036, len2: 0.028, r: 0.0095 }, // middle
    { x: side * 0.009, len1: 0.033, len2: 0.026, r: 0.009 },   // ring
    { x: side * 0.025, len1: 0.026, len2: 0.02, r: 0.0078 },   // pinky
  ];

  const fingers: FingerRig[] = fingerSpecs.map((f) => {
    const base = new THREE.Group();
    base.position.set(f.x, -0.07, 0.003);
    const seg1 = mk(new THREE.CapsuleGeometry(f.r, Math.max(0.01, f.len1 - f.r * 1.4), 3, 6), skMat, 0, -f.len1 * 0.48, 0, 1.08);
    const mid = new THREE.Group();
    mid.position.set(0, -f.len1 * 0.92, 0);
    const seg2 = mk(new THREE.CapsuleGeometry(f.r * 0.88, Math.max(0.008, f.len2 - f.r * 1.2), 3, 6), skMat, 0, -f.len2 * 0.45, 0, 1.08);
    mid.add(seg2);
    base.add(seg1, mid);
    wrist.add(base);
    return { base, mid };
  });

  // Opposable thumb (2 segments)
  const thumbBase = new THREE.Group();
  thumbBase.position.set(-side * 0.038, -0.032, 0.01);
  thumbBase.rotation.set(-0.22, side * 0.35, -side * 0.55);
  const tSeg1 = mk(new THREE.CapsuleGeometry(0.011, 0.022, 3, 6), skMat, 0, -0.016, 0, 1.08);
  const thumbMid = new THREE.Group();
  thumbMid.position.set(0, -0.03, 0);
  const tSeg2 = mk(new THREE.CapsuleGeometry(0.0098, 0.018, 3, 6), skMat, 0, -0.013, 0, 1.08);
  thumbMid.add(tSeg2);
  thumbBase.add(tSeg1, thumbMid);
  wrist.add(thumbBase);

  const arm: ArmJoints = {
    shoulder,
    elbow,
    wrist,
    propSocket,
    sleeveMesh,
    forearmMesh,
    thumb: { base: thumbBase, mid: thumbMid },
    fingers,
    side,
  };
  applyHandPose(arm, 'relaxed');

  elbow.add(forearmMesh, wrist);
  shoulder.add(sleeveMesh, elbow);

  return arm;
}

function applyHandPose(arm: ArmJoints, pose: HandPose) {
  if (!arm.fingers || !arm.thumb) return;
  const s = arm.side;
  if (pose === 'open') {
    arm.fingers.forEach((f, i) => {
      f.base.rotation.set(-0.08, 0, (i - 1.5) * -s * 0.07);
      f.mid.rotation.set(-0.08, 0, 0);
    });
    arm.thumb.base.rotation.set(-0.18, s * 0.42, -s * 0.68);
    arm.thumb.mid.rotation.set(-0.06, 0, 0);
  } else if (pose === 'grip') {
    arm.fingers.forEach((f) => {
      f.base.rotation.set(-1.18, 0, 0);
      f.mid.rotation.set(-1.22, 0, 0);
    });
    arm.thumb.base.rotation.set(-0.52, -s * 0.35, -s * 0.15);
    arm.thumb.mid.rotation.set(-0.65, 0, 0);
  } else if (pose === 'fist') {
    arm.fingers.forEach((f) => {
      f.base.rotation.set(-1.42, 0, 0);
      f.mid.rotation.set(-1.45, 0, 0);
    });
    arm.thumb.base.rotation.set(-0.65, -s * 0.55, -s * 0.1);
    arm.thumb.mid.rotation.set(-0.82, 0, 0);
  } else if (pose === 'point') {
    arm.fingers.forEach((f, i) => {
      if (i === 0) {
        f.base.rotation.set(-0.06, 0, 0);
        f.mid.rotation.set(-0.04, 0, 0);
      } else {
        f.base.rotation.set(-1.32, 0, 0);
        f.mid.rotation.set(-1.36, 0, 0);
      }
    });
    arm.thumb.base.rotation.set(-0.55, -s * 0.45, -s * 0.18);
    arm.thumb.mid.rotation.set(-0.6, 0, 0);
  } else if (pose === 'pinch') {
    arm.fingers.forEach((f, i) => {
      if (i === 0) {
        f.base.rotation.set(-0.78, 0, s * 0.08);
        f.mid.rotation.set(-0.76, 0, 0);
      } else {
        f.base.rotation.set(-0.42, 0, (i - 1.5) * -s * 0.05);
        f.mid.rotation.set(-0.36, 0, 0);
      }
    });
    arm.thumb.base.rotation.set(-0.65, -s * 0.42, -s * 0.12);
    arm.thumb.mid.rotation.set(-0.58, 0, 0);
  } else {
    // Relaxed natural 18-24° curl per hero.md (hands are never flat boards!)
    arm.fingers.forEach((f, i) => {
      f.base.rotation.set(-0.28 - i * 0.04, 0, (i - 1.5) * -s * 0.03);
      f.mid.rotation.set(-0.32 - i * 0.03, 0, 0);
    });
    arm.thumb.base.rotation.set(-0.25, s * 0.25, -s * 0.46);
    arm.thumb.mid.rotation.set(-0.22, 0, 0);
  }
}

function makeShadowDisc(): THREE.Mesh {
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 20),
    new THREE.MeshBasicMaterial({ color: '#3b2434', transparent: true, opacity: 0.22, depthWrite: false })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.01;
  return disc;
}

// ── MOMO ────────────────────────────────────────────────────────────────────
export function buildMomo3D(initialOutfit: MomoOutfit3D = 'cardigan'): Character3D {
  const root = new THREE.Group();
  const shadowDisc = makeShadowDisc();
  root.add(shadowDisc);

  const skin = '#f2c2a2';
  const skMat = toonMat(skin);
  const hairMat = toonMat('#3a231f');

  const hips = new THREE.Group();
  hips.position.y = 0.82;
  root.add(hips);

  const leftLeg = makeLeg(-1, '#688cb3', '#688cb3', '#ee9fbd');
  const rightLeg = makeLeg(1, '#688cb3', '#688cb3', '#ee9fbd');
  const pelvis = mk(new THREE.CylinderGeometry(0.145, 0.175, 0.18, 14), toonMat('#688cb3'), 0, 0.02, 0, 1.04);

  // Toggleable skirt (for plaid Day 3 and sunday-bow!)
  const skirt = mk(
    new THREE.LatheGeometry([
      new THREE.Vector2(0.27, -0.24),
      new THREE.Vector2(0.21, -0.06),
      new THREE.Vector2(0.145, 0.1),
    ], 16),
    toonMat('#ffffff', { map: textures.pinkPlaid }),
    0, 0.03, 0, 1.04
  );
  skirt.visible = false;
  hips.add(leftLeg.hip, rightLeg.hip, pelvis, skirt);

  const torso = new THREE.Group();
  torso.position.y = 0.11;
  hips.add(torso);

  const torsoMesh = mk(new THREE.CylinderGeometry(0.165, 0.15, 0.42, 16), toonMat('#f5b8c9'), 0, 0.21, 0, 1.04);
  const neck = mk(new THREE.CylinderGeometry(0.05, 0.058, 0.12, 10), skMat, 0, 0.44, 0, 1.05);

  // Outfit-specific accent details
  const innerTee = mk(new THREE.CylinderGeometry(0.085, 0.065, 0.36, 12), toonMat('#fff8f2'), 0, 0.22, 0.105, 0);
  const buttons = new THREE.Group();
  [0.14, 0.22, 0.3].forEach((by) => {
    buttons.add(mk(new THREE.SphereGeometry(0.014, 8, 8), toonMat('#fff8f2'), 0, by, 0.168, 1.08));
  });
  const hoodRing = mk(new THREE.TorusGeometry(0.125, 0.038, 8, 16), toonMat('#c9b6e4'), 0, 0.4, -0.01, 1.03);
  hoodRing.rotation.x = Math.PI / 2.25;
  const collarTrim = mk(new THREE.TorusGeometry(0.095, 0.02, 8, 14), toonMat('#fff8f2'), 0, 0.39, 0.02, 0);
  collarTrim.rotation.x = Math.PI / 2.2;
  const necklace = mk(new THREE.TorusGeometry(0.065, 0.008, 6, 16, Math.PI), toonMat('#e8b23a'), 0, 0.39, 0.05, 0);
  necklace.rotation.x = Math.PI * 0.65;
  const heartPatch = mk(new THREE.SphereGeometry(0.036, 8, 8), toonMat('#f48fb1'), 0.075, 0.28, 0.145, 0);
  heartPatch.scale.set(1, 0.9, 0.4);
  const starPatch = mk(new THREE.OctahedronGeometry(0.048, 0), toonMat('#ffe082'), 0, 0.25, 0.155, 0);
  starPatch.scale.set(1, 1, 0.35);

  torso.add(torsoMesh, neck, innerTee, buttons, hoodRing, collarTrim, necklace, heartPatch, starPatch);

  // Arms
  const leftArm = makeArm(-1, '#f5b8c9', skin);
  const rightArm = makeArm(1, '#f5b8c9', skin);
  torso.add(leftArm.shoulder, rightArm.shoulder);

  // Head + 1024x1024 expressive face
  const faceCtrl = createFaceController({
    skin,
    eyeColor: '#5c7c77',
    eyeHi: '#8eb5ae',
    lipColor: '#d96678',
    lashes: true,
  });
  const head = new THREE.Group();
  head.position.y = 0.69;
  torso.add(head);

  const headGeo = new THREE.SphereGeometry(0.24, 24, 20);
  headGeo.scale(0.92, 1.04, 0.96);
  const headMesh = mk(
    headGeo,
    new THREE.MeshToonMaterial({ map: faceCtrl.texture, gradientMap: toonGradient }),
    0, 0, 0, 1.04
  );
  headMesh.rotation.y = -Math.PI / 2;

  // Hair cap, bangs, flowing back hair & side face-framing strands
  const hairCap = mk(
    new THREE.SphereGeometry(0.252, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMat, 0, 0.072, -0.01, 1.03
  );
  hairCap.rotation.x = -0.14;
  const backHair = mk(new THREE.CapsuleGeometry(0.2, 0.44, 6, 12), hairMat, 0, -0.11, -0.14, 1.035);
  const sideL = mk(new THREE.CapsuleGeometry(0.082, 0.36, 6, 10), hairMat, -0.2, -0.06, -0.01, 1.04);
  const sideR = mk(new THREE.CapsuleGeometry(0.082, 0.36, 6, 10), hairMat, 0.2, -0.06, -0.01, 1.04);
  const bangsL = mk(new THREE.BoxGeometry(0.14, 0.09, 0.06), hairMat, -0.07, 0.17, 0.19, 1.04);
  bangsL.rotation.z = 0.14;
  const bangsR = mk(new THREE.BoxGeometry(0.14, 0.09, 0.06), hairMat, 0.07, 0.17, 0.19, 1.04);
  bangsR.rotation.z = -0.14;

  // Day 1 messy bedhead ahoge/flyaways (hidden on sleek Day 30!)
  const flyaways = new THREE.Group();
  const f1 = mk(new THREE.TorusGeometry(0.065, 0.014, 6, 10, Math.PI * 1.1), hairMat, -0.09, 0.28, 0.02, 0);
  f1.rotation.z = 0.5;
  const f2 = mk(new THREE.TorusGeometry(0.055, 0.013, 6, 10, Math.PI), hairMat, 0.11, 0.26, 0.03, 0);
  f2.rotation.z = -0.6;
  flyaways.add(f1, f2);
  flyaways.visible = false;

  // Signature twin bows!
  const bowL = makeBow('#f7bfd4', 0.95);
  bowL.position.set(-0.22, 0.11, 0.08);
  bowL.rotation.set(0, -0.35, 0.25);
  const bowR = makeBow('#f7bfd4', 0.95);
  bowR.position.set(0.22, 0.11, 0.08);
  bowR.rotation.set(0, 0.35, -0.25);

  head.add(headMesh, hairCap, backHair, sideL, sideR, bangsL, bangsR, flyaways, bowL, bowR);

  function setHairState(glow: FaceGlowState) {
    if (glow === 'day1') {
      faceCtrl.setSkin('#e6b898');
      hairMat.color.set('#442c27');
      flyaways.visible = true;
      bowL.rotation.z = 0.45;
      bowR.rotation.z = -0.08;
    } else if (glow === 'day3') {
      faceCtrl.setSkin('#e8bd9e');
      hairMat.color.set('#3a231f');
      flyaways.visible = false;
      bowL.rotation.z = 0.25;
      bowR.rotation.z = -0.25;
    } else if (glow === 'day30') {
      faceCtrl.setSkin('#f6cdb4');
      hairMat.color.set('#2a1816');
      flyaways.visible = false;
      bowL.rotation.z = 0.22;
      bowR.rotation.z = -0.22;
    } else {
      faceCtrl.setSkin(skin);
      hairMat.color.set('#3a231f');
      flyaways.visible = glow === 'day5';
      bowL.rotation.z = 0.25;
      bowR.rotation.z = -0.25;
    }
  }

  function setBowColor(hex: string) {
    bowL.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshToonMaterial) o.material.color.set(hex);
    });
    bowR.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshToonMaterial) o.material.color.set(hex);
    });
  }

  function setOutfit(outfit: string) {
    const tMat = torsoMesh.material as THREE.MeshToonMaterial;
    const pMat = pelvis.material as THREE.MeshToonMaterial;
    const slL = leftArm.sleeveMesh.material as THREE.MeshToonMaterial;
    const slR = rightArm.sleeveMesh.material as THREE.MeshToonMaterial;
    const uL = leftLeg.upperMesh.material as THREE.MeshToonMaterial;
    const uR = rightLeg.upperMesh.material as THREE.MeshToonMaterial;
    const lL = leftLeg.lowerMesh.material as THREE.MeshToonMaterial;
    const lR = rightLeg.lowerMesh.material as THREE.MeshToonMaterial;
    const shL = leftLeg.shoeMesh.material as THREE.MeshToonMaterial;
    const shR = rightLeg.shoeMesh.material as THREE.MeshToonMaterial;
    const skM = skirt.material as THREE.MeshToonMaterial;

    tMat.map = null;
    pMat.map = null;
    uL.map = null; uR.map = null;
    lL.map = null; lR.map = null;
    skM.map = null;

    innerTee.visible = false;
    buttons.visible = false;
    hoodRing.visible = false;
    collarTrim.visible = false;
    necklace.visible = false;
    heartPatch.visible = false;
    starPatch.visible = false;
    skirt.visible = false;
    leftLeg.sockMesh!.visible = false;
    rightLeg.sockMesh!.visible = false;
    leftArm.forearmMesh.visible = true;
    rightArm.forearmMesh.visible = true;

    const applyBottom = (col: string, bareLegs = false) => {
      pMat.color.set(col);
      uL.color.set(bareLegs ? skin : col);
      uR.color.set(bareLegs ? skin : col);
      lL.color.set(bareLegs ? skin : col);
      lR.color.set(bareLegs ? skin : col);
    };
    const applyTop = (col: string, longSleeve = true) => {
      tMat.color.set(col);
      slL.color.set(col);
      slR.color.set(col);
      leftArm.sleeveMesh.scale.y = longSleeve ? 1.0 : 0.65;
      rightArm.sleeveMesh.scale.y = longSleeve ? 1.0 : 0.65;
    };
    const applyShoes = (col: string) => {
      shL.color.set(col);
      shR.color.set(col);
    };

    switch (outfit) {
      case 'pajamas': // Pinterest Ref #15 blue gingham + pink bow PJs!
        tMat.map = textures.ginghamBowPjs;
        pMat.map = textures.ginghamBowPjs;
        tMat.color.set('#ffffff');
        pMat.color.set('#ffffff');
        slL.color.set('#c4dff2');
        slR.color.set('#c4dff2');
        leftArm.sleeveMesh.scale.y = 0.65;
        rightArm.sleeveMesh.scale.y = 0.65;
        uL.color.set('#c4dff2'); uR.color.set('#c4dff2');
        lL.color.set(skin); lR.color.set(skin);
        collarTrim.visible = true;
        (collarTrim.material as THREE.MeshToonMaterial).color.set('#e998b8');
        buttons.visible = true;
        applyShoes('#f4bfd4');
        setBowColor('#f3a6c4');
        break;
      case 'hoodie': // Day 1 upgraded layered berry-rose zip hoodie over crisp white tee + star patch + indigo jeans!
        applyTop('#e87fa6', true);
        innerTee.visible = true;
        buttons.visible = true;
        starPatch.visible = true;
        (starPatch.material as THREE.MeshToonMaterial).color.set('#ffe27a');
        hoodRing.visible = true;
        (hoodRing.material as THREE.MeshToonMaterial).color.set('#f5a6c3');
        collarTrim.visible = true;
        (collarTrim.material as THREE.MeshToonMaterial).color.set('#fff8f4');
        applyBottom('#5278ad', false);
        applyShoes('#ffffff');
        setBowColor('#f7b5cc');
        break;
      case 'plaid': // Day 3 cream top + pink plaid skirt
        applyTop('#fff6ee', false);
        collarTrim.visible = true;
        (collarTrim.material as THREE.MeshToonMaterial).color.set('#e9b5c9');
        applyBottom('#e7a0ba', true);
        skirt.visible = true;
        skM.map = textures.pinkPlaid;
        skM.color.set('#ffffff');
        leftLeg.sockMesh!.visible = true;
        rightLeg.sockMesh!.visible = true;
        applyShoes('#ee9fbd');
        setBowColor('#f3a8c4');
        break;
      case 'coral-tee': // Day 4 coral graphic tee + denim
        applyTop('#f59aa3', false);
        starPatch.visible = true;
        applyBottom('#698fb8', false);
        applyShoes('#ffffff');
        setBowColor('#f5a5b2');
        break;
      case 'butter-knit': // Day 5 butter-yellow knit sweater + denim
        applyTop('#fde18f', true);
        collarTrim.visible = true;
        (collarTrim.material as THREE.MeshToonMaterial).color.set('#ffffff');
        applyBottom('#5e7da6', false);
        applyShoes('#ffffff');
        setBowColor('#ffe082');
        break;
      case 'sage-sweat': // Week 2 sage crewneck + cream trousers
        applyTop('#a8cfb0', true);
        heartPatch.visible = true;
        applyBottom('#efe6d8', false);
        applyShoes('#f7c2d2');
        setBowColor('#bde3c5');
        break;
      case 'lavender-knit': // Week 3 lavender knit + dark denim
        applyTop('#d4bdf2', true);
        collarTrim.visible = true;
        (collarTrim.material as THREE.MeshToonMaterial).color.set('#fff8f2');
        applyBottom('#566482', false);
        applyShoes('#ffffff');
        setBowColor('#d9c2f5');
        break;
      case 'sunday-bow': // BRAND NEW SUNDAY OUTFIT (Ref #3 cream bow cardigan + chocolate ruffle skirt + leg warmers!)
        applyTop('#fff6eb', true);
        buttons.visible = true;
        heartPatch.visible = true;
        (heartPatch.material as THREE.MeshToonMaterial).color.set('#ec8fb2');
        applyBottom('#6d4939', true);
        skirt.visible = true;
        skM.color.set('#6d4939');
        leftLeg.sockMesh!.visible = true;
        rightLeg.sockMesh!.visible = true;
        applyShoes('#6b4232');
        setBowColor('#f3bfd4');
        break;
      case 'cardigan': // Day 30 blush pink button cardigan + gold necklace + jeans
      default:
        applyTop('#f5b8c9', true);
        innerTee.visible = true;
        buttons.visible = true;
        necklace.visible = true;
        applyBottom('#688cb3', false);
        applyShoes('#ee9fbd');
        setBowColor('#f7bfd4');
        break;
    }

    tMat.needsUpdate = true;
    pMat.needsUpdate = true;
    skM.needsUpdate = true;
  }

  setOutfit(initialOutfit);

  return {
    root,
    hips,
    torso,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    faceCtrl,
    shadowDisc,
    baseHipY: 0.82,
    setOutfit,
    setHairState,
    getEyeWorldY: () => root.position.y + hips.position.y + torso.position.y + head.position.y + 0.02,
  };
}

// ── TORI ────────────────────────────────────────────────────────────────────
export function buildTori3D(initialOutfit: ToriOutfit3D = 'day1-vest'): Character3D {
  const root = new THREE.Group();
  const shadowDisc = makeShadowDisc();
  root.add(shadowDisc);

  const skin = '#f2c2a2';
  const skMat = toonMat(skin);
  const hairMat = toonMat('#8a4b2d');

  const hips = new THREE.Group();
  hips.position.y = 0.82;
  root.add(hips);

  const leftLeg = makeLeg(-1, '#4f6d8f', '#4f6d8f', '#ffffff');
  const rightLeg = makeLeg(1, '#4f6d8f', '#4f6d8f', '#ffffff');
  const pelvis = mk(new THREE.CylinderGeometry(0.145, 0.175, 0.18, 14), toonMat('#4f6d8f'), 0, 0.02, 0, 1.04);
  hips.add(leftLeg.hip, rightLeg.hip, pelvis);

  const torso = new THREE.Group();
  torso.position.y = 0.11;
  hips.add(torso);

  const torsoMesh = mk(new THREE.CylinderGeometry(0.162, 0.145, 0.42, 16), toonMat('#ffffff'), 0, 0.21, 0, 1.04);
  const neck = mk(new THREE.CylinderGeometry(0.05, 0.058, 0.12, 10), skMat, 0, 0.44, 0, 1.05);
  const vestPanel = mk(new THREE.CylinderGeometry(0.17, 0.153, 0.38, 16), toonMat('#3157c8'), 0, 0.2, -0.015, 1.03);
  const innerWhite = mk(new THREE.BoxGeometry(0.11, 0.37, 0.06), toonMat('#fff8f2'), 0, 0.21, 0.138, 0);
  const stripe1 = mk(new THREE.CylinderGeometry(0.166, 0.162, 0.036, 16), toonMat('#ffffff'), 0, 0.28, 0, 0);
  const stripe2 = mk(new THREE.CylinderGeometry(0.16, 0.155, 0.036, 16), toonMat('#ffffff'), 0, 0.17, 0, 0);
  const starPin = mk(new THREE.OctahedronGeometry(0.036, 0), toonMat('#ffd447'), 0.085, 0.29, 0.155, 0);
  torso.add(torsoMesh, neck, vestPanel, innerWhite, stripe1, stripe2, starPin);

  const leftArm = makeArm(-1, '#3157c8', skin);
  const rightArm = makeArm(1, '#3157c8', skin);
  torso.add(leftArm.shoulder, rightArm.shoulder);

  const faceCtrl = createFaceController({
    skin,
    eyeColor: '#1fa9a6',
    eyeHi: '#62dad7',
    lipColor: '#d9606c',
    lashes: true,
  });
  const head = new THREE.Group();
  head.position.y = 0.69;
  torso.add(head);

  const headGeo = new THREE.SphereGeometry(0.236, 24, 20);
  headGeo.scale(0.92, 1.04, 0.96);
  const headMesh = mk(
    headGeo,
    new THREE.MeshToonMaterial({ map: faceCtrl.texture, gradientMap: toonGradient }),
    0, 0, 0, 1.04
  );
  headMesh.rotation.y = -Math.PI / 2;

  // Signature Tori chestnut hair + cute TOP BUN + mint & yellow clips + gold hoops!
  const hairCap = mk(
    new THREE.SphereGeometry(0.246, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat, 0, 0.072, -0.015, 1.03
  );
  hairCap.rotation.x = -0.14;
  const topBun = mk(new THREE.SphereGeometry(0.115, 14, 12), hairMat, 0, 0.31, -0.04, 1.04);
  const bunBand = mk(new THREE.TorusGeometry(0.085, 0.018, 6, 14), toonMat('#8fe3c4'), 0, 0.245, -0.035, 0);
  bunBand.rotation.x = Math.PI / 2;
  const bangs = mk(new THREE.BoxGeometry(0.24, 0.09, 0.07), hairMat, 0, 0.165, 0.185, 1.04);
  const clipMint = mk(new THREE.BoxGeometry(0.09, 0.024, 0.02), toonMat('#8fe3c4'), -0.135, 0.125, 0.18, 1.08);
  clipMint.rotation.z = 0.28;
  const clipYellow = mk(new THREE.BoxGeometry(0.09, 0.024, 0.02), toonMat('#ffd447'), -0.13, 0.09, 0.185, 1.08);
  clipYellow.rotation.z = 0.25;
  const hoopL = mk(new THREE.TorusGeometry(0.036, 0.008, 6, 14), toonMat('#e8b23a'), -0.225, -0.02, 0.02, 0);
  hoopL.rotation.y = Math.PI / 2;
  const hoopR = mk(new THREE.TorusGeometry(0.036, 0.008, 6, 14), toonMat('#e8b23a'), 0.225, -0.02, 0.02, 0);
  hoopR.rotation.y = Math.PI / 2;
  head.add(headMesh, hairCap, topBun, bunBand, bangs, clipMint, clipYellow, hoopL, hoopR);

  function setOutfit(outfit: string) {
    const tMat = torsoMesh.material as THREE.MeshToonMaterial;
    const vMat = vestPanel.material as THREE.MeshToonMaterial;
    const pMat = pelvis.material as THREE.MeshToonMaterial;
    const slL = leftArm.sleeveMesh.material as THREE.MeshToonMaterial;
    const slR = rightArm.sleeveMesh.material as THREE.MeshToonMaterial;
    const uL = leftLeg.upperMesh.material as THREE.MeshToonMaterial;
    const uR = rightLeg.upperMesh.material as THREE.MeshToonMaterial;
    const lL = leftLeg.lowerMesh.material as THREE.MeshToonMaterial;
    const lR = rightLeg.lowerMesh.material as THREE.MeshToonMaterial;
    const shL = leftLeg.shoeMesh.material as THREE.MeshToonMaterial;
    const shR = rightLeg.shoeMesh.material as THREE.MeshToonMaterial;

    vestPanel.visible = false;
    innerWhite.visible = false;
    stripe1.visible = false;
    stripe2.visible = false;
    starPin.visible = false;

    const map: Record<string, { base: string; outer?: string; pants: string; shoe: string; long: boolean; stripes?: boolean; star?: boolean }> = {
      'day1-vest': { base: '#ffffff', outer: '#3157c8', pants: '#4f6d8f', shoe: '#ffffff', long: false, star: true },
      'day3-denim': { base: '#f7d8b5', outer: '#6b94bf', pants: '#3c4a62', shoe: '#ffe082', long: true },
      'day4-yellow': { base: '#ffd84d', pants: '#587ea6', shoe: '#ffffff', long: false },
      'day5-coral': { base: '#e45c7d', pants: '#455f85', shoe: '#fff2f4', long: true, stripes: true },
      'week2-mint': { base: '#45ab96', pants: '#434b5e', shoe: '#ffffff', long: true },
      'week3-lavender': { base: '#8c69c7', pants: '#56759c', shoe: '#ffffff', long: true },
      'sunday-berry': { base: '#fff5f7', outer: '#c95c84', pants: '#e9d8cc', shoe: '#c95c84', long: true },
      'day30-peach': { base: '#fff7ee', outer: '#2c9c92', pants: '#3f5b82', shoe: '#ffffff', long: true },
    };
    const w = map[outfit] || map['day1-vest'];

    tMat.color.set(w.base);
    if (w.outer) {
      vestPanel.visible = true;
      innerWhite.visible = true;
      vMat.color.set(w.outer);
    }
    stripe1.visible = Boolean(w.stripes);
    stripe2.visible = Boolean(w.stripes);
    starPin.visible = Boolean(w.star);
    const sleeveCol = w.outer || w.base;
    slL.color.set(sleeveCol); slR.color.set(sleeveCol);
    leftArm.sleeveMesh.scale.y = w.long ? 1.0 : 0.65;
    rightArm.sleeveMesh.scale.y = w.long ? 1.0 : 0.65;
    pMat.color.set(w.pants);
    uL.color.set(w.pants); uR.color.set(w.pants);
    lL.color.set(w.pants); lR.color.set(w.pants);
    shL.color.set(w.shoe); shR.color.set(w.shoe);
  }

  setOutfit(initialOutfit);

  return {
    root,
    hips,
    torso,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    faceCtrl,
    shadowDisc,
    baseHipY: 0.82,
    setOutfit,
    getEyeWorldY: () => root.position.y + hips.position.y + torso.position.y + head.position.y + 0.02,
  };
}

// ── MOM ─────────────────────────────────────────────────────────────────────
export function buildMom3D(initialOutfit: MomOutfit3D = 'sage-cardi'): Character3D {
  const root = new THREE.Group();
  const shadowDisc = makeShadowDisc();
  root.add(shadowDisc);

  const skin = '#f2c2a2';
  const skMat = toonMat(skin);
  const hairMat = toonMat('#33201d');

  const hips = new THREE.Group();
  hips.position.y = 0.94; // clearly taller mature mom proportion (preserved by baseHipY!)
  root.add(hips);

  const leftLeg = makeLeg(-1, '#6c6a80', '#6c6a80', '#b9788a');
  const rightLeg = makeLeg(1, '#6c6a80', '#6c6a80', '#b9788a');
  leftLeg.hip.scale.set(1.02, 1.14, 1.02);
  rightLeg.hip.scale.set(1.02, 1.14, 1.02);
  const pelvis = mk(new THREE.CylinderGeometry(0.15, 0.195, 0.2, 14), toonMat('#6c6a80'), 0, 0.02, 0, 1.04);
  hips.add(leftLeg.hip, rightLeg.hip, pelvis);

  const torso = new THREE.Group();
  torso.position.y = 0.12;
  hips.add(torso);

  const torsoMesh = mk(new THREE.CylinderGeometry(0.186, 0.142, 0.49, 16), toonMat('#9dbb98'), 0, 0.24, 0, 1.04);
  const innerBlouse = mk(new THREE.BoxGeometry(0.12, 0.45, 0.06), toonMat('#fff3e2'), 0, 0.24, 0.152, 0);
  const belt = mk(new THREE.CylinderGeometry(0.156, 0.156, 0.045, 16), toonMat('#d6a46c'), 0, 0.055, 0, 0);
  const necklace = mk(new THREE.TorusGeometry(0.072, 0.009, 6, 16, Math.PI), toonMat('#e8b23a'), 0, 0.45, 0.055, 0);
  necklace.rotation.x = Math.PI * 0.65;
  const neck = mk(new THREE.CylinderGeometry(0.046, 0.054, 0.15, 10), skMat, 0, 0.52, 0, 1.05);
  torso.add(torsoMesh, innerBlouse, belt, necklace, neck);

  const leftArm = makeArm(-1, '#9dbb98', skin);
  const rightArm = makeArm(1, '#9dbb98', skin);
  leftArm.shoulder.position.set(-0.215, 0.41, 0);
  rightArm.shoulder.position.set(0.215, 0.41, 0);
  leftArm.shoulder.scale.set(1.0, 1.08, 1.0);
  rightArm.shoulder.scale.set(1.0, 1.08, 1.0);
  torso.add(leftArm.shoulder, rightArm.shoulder);

  const faceCtrl = createFaceController({
    skin,
    eyeColor: '#6b4430',
    eyeHi: '#9b6c50',
    lipColor: '#c95c6e',
    lashes: false,
    mature: true,
  });
  const head = new THREE.Group();
  head.position.y = 0.74;
  torso.add(head);

  // Slightly smaller, more oval adult head-to-body ratio so Mom reads distinctly grown-up!
  const headGeo = new THREE.SphereGeometry(0.205, 24, 20);
  headGeo.scale(0.9, 1.07, 0.94);
  const headMesh = mk(
    headGeo,
    new THREE.MeshToonMaterial({ map: faceCtrl.texture, gradientMap: toonGradient }),
    0, 0, 0, 1.04
  );
  headMesh.rotation.y = -Math.PI / 2;

  // Sleek chin/shoulder-length glossy espresso bob + pearl-gold teardrop earrings
  const hairCap = mk(
    new THREE.SphereGeometry(0.222, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat, 0, 0.068, -0.015, 1.03
  );
  hairCap.rotation.x = -0.14;
  const bobBack = mk(new THREE.CapsuleGeometry(0.18, 0.28, 6, 12), hairMat, 0, -0.075, -0.11, 1.035);
  const bobL = mk(new THREE.CapsuleGeometry(0.068, 0.26, 6, 10), hairMat, -0.175, -0.065, -0.01, 1.04);
  const bobR = mk(new THREE.CapsuleGeometry(0.068, 0.26, 6, 10), hairMat, 0.175, -0.065, -0.01, 1.04);
  const sideSweep = mk(new THREE.BoxGeometry(0.19, 0.075, 0.065), hairMat, -0.04, 0.155, 0.16, 1.04);
  sideSweep.rotation.z = 0.22;
  const earL = mk(new THREE.CylinderGeometry(0.01, 0.022, 0.055, 8), toonMat('#f2c14e'), -0.198, -0.042, 0.02, 1.08);
  const earR = mk(new THREE.CylinderGeometry(0.01, 0.022, 0.055, 8), toonMat('#f2c14e'), 0.198, -0.042, 0.02, 1.08);
  head.add(headMesh, hairCap, bobBack, bobL, bobR, sideSweep, earL, earR);

  function setOutfit(outfit: string) {
    const tMat = torsoMesh.material as THREE.MeshToonMaterial;
    const iMat = innerBlouse.material as THREE.MeshToonMaterial;
    const pMat = pelvis.material as THREE.MeshToonMaterial;
    const slL = leftArm.sleeveMesh.material as THREE.MeshToonMaterial;
    const slR = rightArm.sleeveMesh.material as THREE.MeshToonMaterial;
    const uL = leftLeg.upperMesh.material as THREE.MeshToonMaterial;
    const uR = rightLeg.upperMesh.material as THREE.MeshToonMaterial;
    const lL = leftLeg.lowerMesh.material as THREE.MeshToonMaterial;
    const lR = rightLeg.lowerMesh.material as THREE.MeshToonMaterial;
    const shL = leftLeg.shoeMesh.material as THREE.MeshToonMaterial;
    const shR = rightLeg.shoeMesh.material as THREE.MeshToonMaterial;

    // Inspired by Pinterest Ref #10 (diverse stylish Mom wardrobe!)
    const map: Record<string, { inner: string; outer: string; pants: string; shoe: string; showInner: boolean; showBelt: boolean }> = {
      'sage-cardi': { inner: '#fff3e2', outer: '#9dbb98', pants: '#6c6a80', shoe: '#b9788a', showInner: true, showBelt: false },
      'night-robe': { inner: '#f8dbe5', outer: '#f2adc6', pants: '#f2adc6', shoe: '#fff0f5', showInner: true, showBelt: true },
      'cream-knit': { inner: '#fff8ef', outer: '#ebd8c0', pants: '#5e5a6b', shoe: '#8f695b', showInner: true, showBelt: false },
      'blush-floral': { inner: '#fff2f4', outer: '#f09aa6', pants: '#3e4e6e', shoe: '#b68a6d', showInner: false, showBelt: true },
      'olive-jump': { inner: '#8fa06f', outer: '#8fa06f', pants: '#8fa06f', shoe: '#c9a682', showInner: false, showBelt: true },
      'navy-blouse': { inner: '#edf3fa', outer: '#6f8eb0', pants: '#cfc4b4', shoe: '#6e5c56', showInner: true, showBelt: false },
      'lilac-trouser': { inner: '#c3b0e8', outer: '#c3b0e8', pants: '#a493cf', shoe: '#7c6aa8', showInner: false, showBelt: true },
      'sunday-denim': { inner: '#f7d6e4', outer: '#6e96bf', pants: '#f7d6e4', shoe: '#f2f0f2', showInner: true, showBelt: true },
      terracotta: { inner: '#fff2e8', outer: '#d6896d', pants: '#4d5d73', shoe: '#7c584e', showInner: true, showBelt: false },
    };
    const w = map[outfit] || map['sage-cardi'];
    tMat.color.set(w.outer);
    iMat.color.set(w.inner);
    innerBlouse.visible = w.showInner;
    belt.visible = w.showBelt;
    slL.color.set(w.outer); slR.color.set(w.outer);
    pMat.color.set(w.pants);
    uL.color.set(w.pants); uR.color.set(w.pants);
    lL.color.set(w.pants); lR.color.set(w.pants);
    shL.color.set(w.shoe); shR.color.set(w.shoe);
  }

  setOutfit(initialOutfit);

  return {
    root,
    hips,
    torso,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    faceCtrl,
    shadowDisc,
    baseHipY: 0.94,
    setOutfit,
    getEyeWorldY: () => root.position.y + hips.position.y + torso.position.y + head.position.y + 0.02,
  };
}

// ── DIVERSE, CUTE BACKGROUND STUDENT CAST ───────────────────────────────────
export interface BgStudentSpec {
  skin: string;
  hair: string;
  eye: string;
  top: string;
  bottom: string;
  shoe: string;
  skirt?: boolean;
  bow?: string;
  hairStyle: 'long' | 'bob' | 'puff' | 'ponytail' | 'short';
  action: Pose3D;
}

export const BG_CAST_SPECS: BgStudentSpec[] = [
  { skin: '#f5ccb0', hair: '#523426', eye: '#4b6b5e', top: '#f5a5be', bottom: '#4d5f82', shoe: '#fff', skirt: true, bow: '#ffe082', hairStyle: 'long', action: 'sitWrite' },
  { skin: '#9d6647', hair: '#231715', eye: '#3b241d', top: '#8ccbb4', bottom: '#3f495e', shoe: '#fff', skirt: false, bow: '#f48fb1', hairStyle: 'puff', action: 'whisper' },
  { skin: '#d9a17a', hair: '#2d1e1b', eye: '#4d3a2f', top: '#f7d47c', bottom: '#586d91', shoe: '#e8eff5', skirt: false, hairStyle: 'short', action: 'sitWrite' },
  { skin: '#f7d4bc', hair: '#a86538', eye: '#3e7eb0', top: '#b8a0e6', bottom: '#52627c', shoe: '#f5b8c9', skirt: true, bow: '#a7f3d0', hairStyle: 'ponytail', action: 'phonePeek' },
  { skin: '#744831', hair: '#1d1414', eye: '#2a1a16', top: '#6cb8e0', bottom: '#485266', shoe: '#fff', skirt: true, bow: '#ffd6e0', hairStyle: 'bob', action: 'stretch' },
  { skin: '#e8bc9c', hair: '#694433', eye: '#5d4037', top: '#f2937c', bottom: '#4b5c78', shoe: '#fff', skirt: false, hairStyle: 'short', action: 'whisper' },
  { skin: '#f2c4a8', hair: '#3d2822', eye: '#4c7a72', top: '#e0d2f5', bottom: '#688cb3', shoe: '#ee9fbd', skirt: true, bow: '#f7b2cb', hairStyle: 'long', action: 'mirrorFix' },
  { skin: '#c48a64', hair: '#281b18', eye: '#3f2c24', top: '#94cf9a', bottom: '#4d5c72', shoe: '#fff', skirt: false, hairStyle: 'ponytail', action: 'wave' },
];

export function buildBgStudent3D(spec: BgStudentSpec): Character3D {
  const root = new THREE.Group();
  const shadowDisc = makeShadowDisc();
  root.add(shadowDisc);

  const hairMat = toonMat(spec.hair);
  const skMat = toonMat(spec.skin);

  const hips = new THREE.Group();
  hips.position.y = 0.8;
  root.add(hips);

  const legCol = spec.skirt ? spec.skin : spec.bottom;
  const leftLeg = makeLeg(-1, legCol, legCol, spec.shoe);
  const rightLeg = makeLeg(1, legCol, legCol, spec.shoe);
  if (spec.skirt) {
    leftLeg.sockMesh!.visible = true;
    rightLeg.sockMesh!.visible = true;
  }
  const pelvis = mk(new THREE.CylinderGeometry(0.14, 0.17, 0.18, 12), toonMat(spec.bottom), 0, 0.02, 0, 1.04);
  hips.add(leftLeg.hip, rightLeg.hip, pelvis);

  if (spec.skirt) {
    const sk = mk(
      new THREE.LatheGeometry([
        new THREE.Vector2(0.26, -0.22),
        new THREE.Vector2(0.2, -0.05),
        new THREE.Vector2(0.14, 0.09),
      ], 14),
      toonMat(spec.bottom), 0, 0.02, 0, 1.04
    );
    hips.add(sk);
  }

  const torso = new THREE.Group();
  torso.position.y = 0.11;
  hips.add(torso);
  const tMesh = mk(new THREE.CylinderGeometry(0.16, 0.145, 0.4, 14), toonMat(spec.top), 0, 0.2, 0, 1.04);
  const neck = mk(new THREE.CylinderGeometry(0.048, 0.056, 0.11, 8), skMat, 0, 0.42, 0, 1.05);
  torso.add(tMesh, neck);

  const leftArm = makeArm(-1, spec.top, spec.skin, true);
  const rightArm = makeArm(1, spec.top, spec.skin, true);
  torso.add(leftArm.shoulder, rightArm.shoulder);

  const faceCtrl = createFaceController({
    skin: spec.skin,
    eyeColor: spec.eye,
    eyeHi: '#85b0ba',
    lipColor: '#d07480',
    lashes: Boolean(spec.skirt),
  });
  faceCtrl.draw({ emotion: 'happy' });

  const head = new THREE.Group();
  head.position.y = 0.66;
  torso.add(head);
  const headMesh = mk(
    new THREE.SphereGeometry(0.225, 20, 16),
    new THREE.MeshToonMaterial({ map: faceCtrl.texture, gradientMap: toonGradient }),
    0, 0, 0, 1.04
  );
  headMesh.rotation.y = -Math.PI / 2;
  const cap = mk(
    new THREE.SphereGeometry(0.236, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat, 0, 0.068, -0.015, 1.03
  );
  cap.rotation.x = -0.12;
  head.add(headMesh, cap);

  if (spec.hairStyle === 'long') {
    head.add(mk(new THREE.CapsuleGeometry(0.18, 0.36, 6, 10), hairMat, 0, -0.09, -0.13, 1.03));
  } else if (spec.hairStyle === 'bob') {
    head.add(
      mk(new THREE.CapsuleGeometry(0.075, 0.2, 6, 8), hairMat, -0.18, -0.04, 0, 1.04),
      mk(new THREE.CapsuleGeometry(0.075, 0.2, 6, 8), hairMat, 0.18, -0.04, 0, 1.04)
    );
  } else if (spec.hairStyle === 'puff') {
    head.add(
      mk(new THREE.SphereGeometry(0.11, 10, 10), hairMat, -0.18, 0.22, -0.04, 1.04),
      mk(new THREE.SphereGeometry(0.11, 10, 10), hairMat, 0.18, 0.22, -0.04, 1.04)
    );
  } else if (spec.hairStyle === 'ponytail') {
    head.add(mk(new THREE.CapsuleGeometry(0.09, 0.28, 6, 8), hairMat, 0, 0.04, -0.22, 1.04));
  } else {
    const tuft = mk(new THREE.BoxGeometry(0.18, 0.08, 0.12), hairMat, 0.02, 0.22, 0.06, 1.04);
    tuft.rotation.z = -0.12;
    head.add(tuft);
  }

  if (spec.bow) {
    const bow = makeBow(spec.bow, 0.72);
    bow.position.set(0.17, 0.16, 0.08);
    bow.rotation.set(0, 0.35, -0.2);
    head.add(bow);
  }

  // Tiny prop for phonePeek / sitWrite
  if (spec.action === 'phonePeek') {
    const phone = mk(new THREE.BoxGeometry(0.07, 0.13, 0.015), toonMat('#7dd3fc'), 0, -0.23, 0.05, 1.05);
    rightArm.elbow.add(phone);
  } else if (spec.action === 'sitWrite') {
    const pencil = mk(new THREE.CylinderGeometry(0.008, 0.004, 0.16, 6), toonMat('#ffd447'), 0, -0.22, 0.04, 0);
    pencil.rotation.x = 0.7;
    rightArm.elbow.add(pencil);
  }

  return {
    root,
    hips,
    torso,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    faceCtrl,
    shadowDisc,
    baseHipY: 0.8,
    getEyeWorldY: () => root.position.y + hips.position.y + torso.position.y + head.position.y + 0.02,
  };
}

// ── Shared Smooth Pose Controller (Seated EXACT desk/chair match!) ──────────
export function applyPose3D(
  char: Character3D,
  pose: Pose3D,
  t: number,
  isTalking = false,
  walkAmount = 0,
  forceSeated = false
) {
  char.hips.rotation.set(0, 0, 0);
  char.torso.rotation.set(0, 0, 0);

  const isSeatedPose =
    pose === 'sit' || pose === 'sitWrite' || pose === 'whisper' || pose === 'phonePeek' || pose === 'chinRest';
  const isSeated = forceSeated || isSeatedPose;
  char.shadowDisc.visible = !isSeated; // Never draw floating floor shadow when seated!

  if (isSeated) {
    // Exact chair/bench height match (seat = 0.44m, hip center sits cleanly on seat!)
    char.hips.position.y = 0.5 + Math.sin(t * 1.8) * 0.002;
    char.leftLeg.hip.rotation.set(-1.48, 0, 0.05);
    char.rightLeg.hip.rotation.set(-1.48, 0, -0.05);
    char.leftLeg.knee.rotation.set(1.45, 0, 0);
    char.rightLeg.knee.rotation.set(1.45, 0, 0);
  } else {
    char.hips.position.y = char.baseHipY + Math.sin(t * 2.1) * 0.004;
    char.leftLeg.hip.rotation.set(0, 0, 0.035);
    char.rightLeg.hip.rotation.set(0, 0, -0.035);
    char.leftLeg.knee.rotation.set(0, 0, 0);
    char.rightLeg.knee.rotation.set(0, 0, 0);

    const isWalkPose = pose === 'walk';
    const effectiveWalk = isWalkPose ? 1 : Math.max(0, Math.min(1, walkAmount));
    const ph = t * (isWalkPose ? 5.0 : 5.6);

    if (effectiveWalk > 0.01) {
      // Genuine stepping stride cycle (prevents sliding across floor!)
      char.hips.position.y = char.baseHipY + Math.abs(Math.cos(ph)) * 0.018 * effectiveWalk;
      char.leftLeg.hip.rotation.set(Math.sin(ph) * 0.42 * effectiveWalk, 0, 0.03);
      char.rightLeg.hip.rotation.set(-Math.sin(ph) * 0.42 * effectiveWalk, 0, -0.03);
      char.leftLeg.knee.rotation.set(Math.max(0, -Math.sin(ph) * 0.34 * effectiveWalk), 0, 0);
      char.rightLeg.knee.rotation.set(Math.max(0, Math.sin(ph) * 0.34 * effectiveWalk), 0, 0);
    }
  }

  // Reset wrist orientation + default relaxed hands before applying pose
  char.leftArm.wrist.rotation.set(0, 0, 0);
  char.rightArm.wrist.rotation.set(0, 0, 0);
  let lHand: HandPose = 'relaxed';
  let rHand: HandPose = 'relaxed';

  // Upper-body pose (works seamlessly both standing AND seated!)
  const ph = t * (pose === 'walk' ? 5.0 : 5.6);
  if (pose === 'sitWrite') {
    char.torso.rotation.x = 0.18 + Math.sin(t * 2.5) * 0.015;
    char.leftArm.shoulder.rotation.set(-0.95, 0.15, 0.1);
    char.leftArm.elbow.rotation.set(-0.45, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.0, -0.15, -0.08);
    char.rightArm.elbow.rotation.set(-0.55 + Math.sin(t * 7.5) * 0.08, 0, Math.cos(t * 5) * 0.06);
    lHand = 'open';
    rHand = 'pinch';
  } else if (pose === 'whisper') {
    char.torso.rotation.z = 0.12 + Math.sin(t * 2.2) * 0.03;
    char.rightArm.shoulder.rotation.set(-1.25, -0.25, -0.18);
    char.rightArm.elbow.rotation.set(-0.85, 0, 0);
    char.leftArm.shoulder.rotation.set(-0.55, 0, 0.12);
    char.leftArm.elbow.rotation.set(-0.6, 0, 0);
    rHand = 'open';
  } else if (pose === 'phonePeek') {
    char.torso.rotation.x = 0.14;
    char.rightArm.shoulder.rotation.set(-1.05, -0.2, -0.12);
    char.rightArm.elbow.rotation.set(-0.7 + Math.sin(t * 2) * 0.04, 0, 0);
    char.leftArm.shoulder.rotation.set(-0.75, 0.15, 0.12);
    char.leftArm.elbow.rotation.set(-0.5, 0, 0);
    rHand = 'grip';
  } else if (pose === 'chinRest') {
    // Left elbow anchored on desk, open palm cupped cleanly beneath her chin/jaw!
    char.torso.rotation.x = 0.24;
    char.leftArm.shoulder.rotation.set(-1.18, 0.26, 0.16);
    char.leftArm.elbow.rotation.set(-1.38, 0.08, -0.06);
    char.leftArm.wrist.rotation.set(-0.32, 0.12, 0);
    char.rightArm.shoulder.rotation.set(-0.78, -0.18, -0.16);
    char.rightArm.elbow.rotation.set(-0.62, 0, 0);
    lHand = 'open';
  } else if (pose === 'elbowDropped') {
    // Arm startled down off chin onto desk right after Tori knocks her elbow!
    char.torso.rotation.x = 0.06;
    char.leftArm.shoulder.rotation.set(-0.68, 0.12, 0.34);
    char.leftArm.elbow.rotation.set(-0.42, 0, 0);
    char.rightArm.shoulder.rotation.set(-0.85, -0.12, -0.22);
    char.rightArm.elbow.rotation.set(-0.52, 0, 0);
    lHand = 'open';
    rHand = 'open';
  } else if (pose === 'sit') {
    char.leftArm.shoulder.rotation.set(-0.45, 0, 0.14);
    char.rightArm.shoulder.rotation.set(-0.45, 0, -0.14);
    char.leftArm.elbow.rotation.set(-0.5, 0, 0);
    char.rightArm.elbow.rotation.set(-0.5, 0, 0);
  } else if (pose === 'walk' && !isSeated) {
    char.leftArm.shoulder.rotation.set(-Math.sin(ph) * 0.24, 0, 0.14);
    char.rightArm.shoulder.rotation.set(Math.sin(ph) * 0.24, 0, -0.14);
    char.leftArm.elbow.rotation.set(-0.2, 0, 0);
    char.rightArm.elbow.rotation.set(-0.2, 0, 0);
  } else if (pose === 'wave') {
    char.leftArm.shoulder.rotation.set(-0.1, 0, 0.15);
    char.leftArm.elbow.rotation.set(-0.2, 0, 0);
    char.rightArm.shoulder.rotation.set(-2.2, 0, -0.5 + Math.sin(t * 5.5) * 0.2);
    char.rightArm.elbow.rotation.set(-0.35 + Math.sin(t * 5.5) * 0.18, 0, 0);
    char.rightArm.wrist.rotation.set(0, 0, Math.sin(t * 6.5) * 0.25);
    rHand = 'open';
  } else if (pose === 'celebrate') {
    if (!isSeated) char.hips.position.y = char.baseHipY + Math.abs(Math.sin(t * 4.5)) * 0.03;
    char.leftArm.shoulder.rotation.set(-2.35, 0, 0.45 + Math.sin(t * 5) * 0.1);
    char.rightArm.shoulder.rotation.set(-2.35, 0, -0.45 - Math.sin(t * 5) * 0.1);
    char.leftArm.elbow.rotation.set(-0.2, 0, 0);
    char.rightArm.elbow.rotation.set(-0.2, 0, 0);
    lHand = 'open';
    rHand = 'open';
  } else if (pose === 'stretch') {
    char.leftArm.shoulder.rotation.set(-2.55, 0, 0.25 + Math.sin(t * 1.8) * 0.08);
    char.rightArm.shoulder.rotation.set(-2.55, 0, -0.25 - Math.sin(t * 1.8) * 0.08);
    char.leftArm.elbow.rotation.set(-0.15, 0, 0);
    char.rightArm.elbow.rotation.set(-0.15, 0, 0);
    lHand = 'open';
    rHand = 'open';
  } else if (pose === 'mirrorFix') {
    char.leftArm.shoulder.rotation.set(-1.35, 0.2, 0.25);
    char.leftArm.elbow.rotation.set(-0.8, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.55 + Math.sin(t * 3.5) * 0.08, -0.2, -0.2);
    char.rightArm.elbow.rotation.set(-0.85, 0, 0);
    lHand = 'pinch';
    rHand = 'pinch';
  } else if (pose === 'point') {
    char.leftArm.shoulder.rotation.set(-0.1, 0, 0.14);
    char.leftArm.elbow.rotation.set(-0.2, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.35, -0.15, 0.1);
    char.rightArm.elbow.rotation.set(-0.12, 0, 0);
    char.rightArm.wrist.rotation.set(-0.15, 0, 0);
    rHand = 'point';
  } else if (pose === 'rubEyes') {
    char.torso.rotation.x = 0.08 + Math.sin(t * 2.1) * 0.02;
    char.leftArm.shoulder.rotation.set(-1.68, 0.25, 0.28);
    char.leftArm.elbow.rotation.set(-1.02 + Math.sin(t * 5.2) * 0.1, 0, Math.cos(t * 5.2) * 0.08);
    char.leftArm.wrist.rotation.set(-0.25, 0.2, 0);
    char.rightArm.shoulder.rotation.set(-0.72, -0.12, -0.15);
    char.rightArm.elbow.rotation.set(-0.62, 0, 0);
    lHand = 'fist';
    rHand = 'grip';
  } else if (pose === 'reachOut') {
    char.torso.rotation.x = 0.08;
    char.leftArm.shoulder.rotation.set(-0.18, 0, 0.16);
    char.leftArm.elbow.rotation.set(-0.25, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.28 + Math.sin(t * 2.8) * 0.06, -0.22, -0.12);
    char.rightArm.elbow.rotation.set(-0.18, 0, 0);
    char.rightArm.wrist.rotation.set(-0.12, 0, 0);
    rHand = 'pinch';
  } else if (pose === 'holdUp') {
    char.leftArm.shoulder.rotation.set(-0.22, 0, 0.16);
    char.leftArm.elbow.rotation.set(-0.32, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.48 + Math.sin(t * 3.0) * 0.05, -0.15, -0.28);
    char.rightArm.elbow.rotation.set(-0.72, 0, 0);
    char.rightArm.wrist.rotation.set(0.18, -0.15, 0);
    rHand = 'grip';
  } else if (pose === 'panic') {
    if (!isSeated) char.hips.position.y = char.baseHipY + Math.abs(Math.sin(t * 9.0)) * 0.012;
    char.leftArm.shoulder.rotation.set(-1.75, 0.15, 0.55 + Math.sin(t * 10) * 0.1);
    char.rightArm.shoulder.rotation.set(-1.75, -0.15, -0.55 - Math.sin(t * 10) * 0.1);
    char.leftArm.elbow.rotation.set(-0.6, 0, 0);
    char.rightArm.elbow.rotation.set(-0.6, 0, 0);
    lHand = 'open';
    rHand = 'open';
  } else if (pose === 'shrug') {
    char.leftArm.shoulder.rotation.set(-0.55, 0.1, 0.62);
    char.rightArm.shoulder.rotation.set(-0.55, -0.1, -0.62);
    char.leftArm.elbow.rotation.set(-1.15, 0, 0);
    char.rightArm.elbow.rotation.set(-1.15, 0, 0);
    char.leftArm.wrist.rotation.set(-0.35, 0.4, 0.25);
    char.rightArm.wrist.rotation.set(-0.35, -0.4, -0.25);
    lHand = 'open';
    rHand = 'open';
  } else if (pose === 'spoonEyes') {
    // Both spoons gripped cleanly & gliding gently under eyes (clear of center face!)
    const glide = Math.sin(t * 2.2) * 0.07;
    char.leftArm.shoulder.rotation.set(-1.68, 0.26 + glide, 0.32);
    char.rightArm.shoulder.rotation.set(-1.68, -0.26 - glide, -0.32);
    char.leftArm.elbow.rotation.set(-0.98, 0, -0.06);
    char.rightArm.elbow.rotation.set(-0.98, 0, 0.06);
    lHand = 'grip';
    rHand = 'grip';
  } else if (pose === 'brushBrows') {
    // Clean toothbrush gripped & brushing gently upward across brow arch
    char.leftArm.shoulder.rotation.set(-0.32, 0, 0.16);
    char.leftArm.elbow.rotation.set(-0.38, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.74 + Math.sin(t * 6.5) * 0.05, -0.22, -0.24);
    char.rightArm.elbow.rotation.set(-0.94 + Math.sin(t * 6.5) * 0.1, 0, 0.08);
    rHand = 'pinch';
  } else if (pose === 'mixOat') {
    // Holding oat bowl in left hand, stirring happily with right!
    char.torso.rotation.x = 0.08;
    char.leftArm.shoulder.rotation.set(-1.05, 0.28, 0.12);
    char.leftArm.elbow.rotation.set(-0.82, 0, 0);
    char.leftArm.wrist.rotation.set(-0.22, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.08, -0.22 + Math.sin(t * 6.0) * 0.14, -0.18 + Math.cos(t * 6.0) * 0.1);
    char.rightArm.elbow.rotation.set(-0.78 + Math.cos(t * 6.0) * 0.08, 0, 0);
    lHand = 'open';
    rHand = 'grip';
  } else if (pose === 'rubMask') {
    // Soft circular cheek massage with both open hands (eyes & nose visible!)
    char.leftArm.shoulder.rotation.set(-1.58, 0.28, 0.28 + Math.sin(t * 4.5) * 0.07);
    char.rightArm.shoulder.rotation.set(-1.58, -0.28, -0.28 - Math.sin(t * 4.5) * 0.07);
    char.leftArm.elbow.rotation.set(-1.0 + Math.cos(t * 4.5) * 0.09, 0, 0);
    char.rightArm.elbow.rotation.set(-1.0 + Math.cos(t * 4.5) * 0.09, 0, 0);
    lHand = 'open';
    rHand = 'open';
  } else if (pose === 'splashWater') {
    // Playful splashing rinse toward cheeks with cupped open hands
    const sp = Math.abs(Math.sin(t * 5.2));
    char.torso.rotation.x = 0.12 - sp * 0.06;
    char.leftArm.shoulder.rotation.set(-1.32 - sp * 0.32, 0.24, 0.24);
    char.rightArm.shoulder.rotation.set(-1.32 - sp * 0.32, -0.24, -0.24);
    char.leftArm.elbow.rotation.set(-0.82, 0, 0);
    char.rightArm.elbow.rotation.set(-0.82, 0, 0);
    lHand = 'open';
    rHand = 'open';
  } else if (pose === 'pressLashes') {
    // Gentle upward fingertip press holding lashes against lid
    char.leftArm.shoulder.rotation.set(-0.62, 0.15, 0.14);
    char.leftArm.elbow.rotation.set(-0.55, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.7, -0.25, -0.2);
    char.rightArm.elbow.rotation.set(-1.02 + Math.sin(t * 2.5) * 0.04, 0, 0);
    rHand = 'point';
  } else if (pose === 'tapElbow') {
    // Reaching right across to physically tap a classmate's elbow off the desk!
    char.torso.rotation.x = 0.16;
    char.leftArm.shoulder.rotation.set(-0.28, 0, 0.18);
    char.leftArm.elbow.rotation.set(-0.32, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.24, -0.32, -0.24 + Math.sin(t * 10.0) * 0.08);
    char.rightArm.elbow.rotation.set(-0.22, 0, 0);
    rHand = 'point';
  } else if (pose === 'brushTeeth') {
    // Toothbrush held horizontally right at mouth height, scrubbing briskly side-to-side!
    const scrub = Math.sin(t * 13.0) * 0.08;
    char.torso.rotation.x = 0.06;
    char.leftArm.shoulder.rotation.set(-0.22, 0, 0.16);
    char.leftArm.elbow.rotation.set(-0.3, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.42, -0.22 + scrub, -0.22);
    char.rightArm.elbow.rotation.set(-1.04 + scrub * 0.4, 0, 0.14);
    rHand = 'grip';
  } else if (pose === 'dabLips') {
    // Delicate fingertip tapping berry tint onto lips & blending high cheekbones
    const tap = Math.sin(t * 7.5) * 0.06;
    char.leftArm.shoulder.rotation.set(-0.38, 0.1, 0.18);
    char.leftArm.elbow.rotation.set(-0.48, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.58 + tap, -0.24, -0.18);
    char.rightArm.elbow.rotation.set(-1.1, 0, 0);
    rHand = 'pinch';
  } else if (pose === 'scrubCheeks') {
    // Frantic Day 5 both-hands wet towel cheek scrubbing!
    const sc = Math.sin(t * 14.0) * 0.1;
    char.torso.rotation.x = 0.14;
    char.leftArm.shoulder.rotation.set(-1.52, 0.3 + sc, 0.32);
    char.rightArm.shoulder.rotation.set(-1.52, -0.3 + sc, -0.32);
    char.leftArm.elbow.rotation.set(-1.02, 0, 0);
    char.rightArm.elbow.rotation.set(-1.02, 0, 0);
    lHand = 'open';
    rHand = 'grip';
  } else if (pose === 'smoothHair') {
    // Softly smoothing loose hair strands & crown flyaways down sides (face clear!)
    const sw = Math.sin(t * 3.8) * 0.08;
    char.leftArm.shoulder.rotation.set(-1.82, 0.2, 0.44 + sw);
    char.rightArm.shoulder.rotation.set(-1.82, -0.2, -0.44 - sw);
    char.leftArm.elbow.rotation.set(-0.78, 0, 0);
    char.rightArm.elbow.rotation.set(-0.78, 0, 0);
    lHand = 'open';
    rHand = 'open';
  } else if (pose === 'wrapHair') {
    // FIXED: Hands gently framing the CROWN & SIDES of head holding satin scarf — FACE 100% CLEAR!
    const lift = Math.sin(t * 3.0) * 0.05;
    char.leftArm.shoulder.rotation.set(-1.92 + lift, 0.12, 0.54);
    char.rightArm.shoulder.rotation.set(-1.92 + lift, -0.12, -0.54);
    char.leftArm.elbow.rotation.set(-0.56, 0, -0.18);
    char.rightArm.elbow.rotation.set(-0.56, 0, 0.18);
    char.leftArm.wrist.rotation.set(0.1, 0, -0.22);
    char.rightArm.wrist.rotation.set(0.1, 0, 0.22);
    lHand = 'pinch';
    rHand = 'pinch';
  } else if (pose === 'applyLotion') {
    // Smoothly rubbing body lotion along forearm & wrists
    const rub = Math.sin(t * 6.5) * 0.1;
    char.leftArm.shoulder.rotation.set(-1.08, 0.24, 0.16);
    char.leftArm.elbow.rotation.set(-0.74, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.14 + rub, -0.24, -0.14);
    char.rightArm.elbow.rotation.set(-0.78 - rub, 0, 0);
    lHand = 'open';
    rHand = 'open';
  } else if (pose === 'holdHanger') {
    // Holding a wooden clothes hanger cleanly out to the right side (never blocking face!)
    char.leftArm.shoulder.rotation.set(-0.28, 0, 0.18);
    char.leftArm.elbow.rotation.set(-0.34, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.42 + Math.sin(t * 2.5) * 0.04, -0.1, -0.46);
    char.rightArm.elbow.rotation.set(-0.52, 0, 0);
    char.rightArm.wrist.rotation.set(0.25, -0.2, 0.15);
    rHand = 'grip';
  } else if (pose === 'holdShirtSide') {
    // Daylight color test: holds shirt hanger cleanly beside cheek/shoulder to compare color!
    const bob = Math.sin(t * 2.6) * 0.04;
    char.leftArm.shoulder.rotation.set(-0.24, 0, 0.2);
    char.leftArm.elbow.rotation.set(-0.38, 0, 0);
    char.rightArm.shoulder.rotation.set(-1.48 + bob, -0.05, -0.58);
    char.rightArm.elbow.rotation.set(-0.48, 0, 0.08);
    char.rightArm.wrist.rotation.set(0.32, 0.15, 0.22);
    rHand = 'grip';
  } else if (pose === 'frontTuck') {
    // Outfit tweak #1: Both articulated hands pinching & tucking the front shirt hem at waistband!
    const tuck = Math.sin(t * 4.8) * 0.09;
    char.torso.rotation.x = 0.1 + Math.abs(tuck) * 0.25;
    char.leftArm.shoulder.rotation.set(-0.62 - tuck * 0.5, 0.34, 0.16);
    char.rightArm.shoulder.rotation.set(-0.62 - tuck * 0.5, -0.34, -0.16);
    char.leftArm.elbow.rotation.set(-0.88 - tuck, 0.12, -0.1);
    char.rightArm.elbow.rotation.set(-0.88 - tuck, -0.12, 0.1);
    char.leftArm.wrist.rotation.set(-0.28, 0.22, 0);
    char.rightArm.wrist.rotation.set(-0.28, -0.22, 0);
    lHand = 'pinch';
    rHand = 'pinch';
  } else if (pose === 'rollSleeves') {
    // Outfit tweak #2: Left forearm raised comfortably across chest while right hand rolls sleeve cuff up twice!
    const roll = Math.sin(t * 5.6) * 0.14;
    char.torso.rotation.x = 0.08;
    char.leftArm.shoulder.rotation.set(-1.05, 0.42, 0.14);
    char.leftArm.elbow.rotation.set(-0.92, 0.18, 0.12);
    char.leftArm.wrist.rotation.set(0.15, 0.2, 0);
    char.rightArm.shoulder.rotation.set(-1.12 + roll * 0.4, -0.46, -0.18);
    char.rightArm.elbow.rotation.set(-0.95 - roll, -0.15, 0.08);
    char.rightArm.wrist.rotation.set(roll * 0.9, -0.25, 0);
    lHand = 'open';
    rHand = 'pinch';
  } else {
    const sw = isTalking ? Math.sin(t * 4.5) * 0.14 : Math.sin(t * 1.8) * 0.03;
    char.leftArm.shoulder.rotation.set(-sw, 0, 0.14);
    char.rightArm.shoulder.rotation.set(sw, 0, -0.14);
    char.leftArm.elbow.rotation.set(isTalking ? -0.35 : -0.16, 0, 0);
    char.rightArm.elbow.rotation.set(isTalking ? -0.35 : -0.16, 0, 0);
    lHand = isTalking ? 'open' : 'relaxed';
    rHand = isTalking ? 'open' : 'relaxed';
  }

  applyHandPose(char.leftArm, lHand);
  applyHandPose(char.rightArm, rHand);

  // Subtle ~0.3Hz natural breathing per hero.md
  char.torso.position.y = 0.11 + Math.sin(t * 1.9) * 0.004;
  char.head.rotation.x = isTalking ? Math.sin(t * 4.0) * 0.035 : Math.sin(t * 1.5) * 0.014;
  char.head.rotation.y = isTalking ? Math.sin(t * 2.4) * 0.045 : Math.sin(t * 0.9) * 0.02;
}

export function updateFace(
  char: Character3D,
  t: number,
  phaseOffset: number,
  emotion: FaceEmotion,
  glowState: FaceGlowState = 'normal',
  isTalking = false
) {
  const blink = ((t + phaseOffset) % 3.6) > 3.45;
  const mouthOpen = isTalking ? Math.max(0, Math.sin(t * 11 + phaseOffset) * 0.45 + 0.45) : 0;
  char.faceCtrl.draw({ blink, emotion, mouthOpen, glowState });
}
