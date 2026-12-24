import * as THREE from 'three';
import {
  applyPose3D,
  BG_CAST_SPECS,
  buildBgStudent3D,
  Character3D,
  Pose3D,
  updateFace,
} from './characters3d';
import { brightMat, mk, textures, toonMat } from './toonMaterials';

export type RoomId =
  | 'cast-stage'
  | 'front-door'
  | 'bedroom'
  | 'kitchen'
  | 'classroom'
  | 'cafeteria'
  | 'hallway'
  | 'home-bathroom'
  | 'school-bathroom';

export interface RoomCameraPreset {
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

export interface RoomMeta {
  id: RoomId;
  label: string;
  note: string;
  group: THREE.Group;
  bgActors: { char: Character3D; action: Pose3D; phase: number }[];
  heroPlacement: {
    momo: { pos: [number, number, number]; rotY: number; pose: Pose3D; visible: boolean };
    tori: { pos: [number, number, number]; rotY: number; pose: Pose3D; visible: boolean };
    mom: { pos: [number, number, number]; rotY: number; pose: Pose3D; visible: boolean };
  };
  cameras: RoomCameraPreset[];
  ambientColor: string;
  ambientGround: string;
  ambientIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
}

function addPlant(p: THREE.Group, x: number, y: number, z: number, potCol = '#d8826a', scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  g.add(
    mk(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 10), toonMat(potCol), 0, 0.09, 0, 1.05),
    mk(new THREE.SphereGeometry(0.13, 10, 8), toonMat('#5ca878'), 0, 0.25, 0, 1.04),
    mk(new THREE.SphereGeometry(0.095, 8, 7), toonMat('#79c492'), -0.08, 0.29, 0.04, 1.04),
    mk(new THREE.SphereGeometry(0.09, 8, 7), toonMat('#4f9468'), 0.08, 0.27, -0.03, 1.04)
  );
  p.add(g);
}

function addBunting(p: THREE.Group, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, n = 9) {
  const cols = ['#ec7ca0', '#f7d572', '#70c4b2', '#82aee8', '#c29ce6'];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const f = mk(
      new THREE.ConeGeometry(0.13, 0.25, 3),
      toonMat(cols[i % cols.length]),
      THREE.MathUtils.lerp(x1, x2, t),
      THREE.MathUtils.lerp(y1, y2, t) - Math.sin(t * Math.PI) * 0.28,
      THREE.MathUtils.lerp(z1, z2, t),
      1.04,
      false
    );
    f.rotation.x = Math.PI;
    p.add(f);
  }
}

function makeDeskAndChair(x: number, z: number, rotY = 0, bagColor?: string): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const wood = toonMat('#c99d6e');
  const metal = toonMat('#6c7685');

  // Desk top (y = 0.72, sits cleanly in front of seated legs)
  g.add(
    mk(new THREE.BoxGeometry(0.92, 0.055, 0.6), wood, 0, 0.72, 0.44, 1.03),
    mk(new THREE.BoxGeometry(0.84, 0.14, 0.52), toonMat('#8c96a6'), 0, 0.62, 0.44, 1.02)
  );
  [[-0.4, 0.2], [0.4, 0.2], [-0.4, 0.68], [0.4, 0.68]].forEach(([lx, lz]) => {
    g.add(mk(new THREE.CylinderGeometry(0.022, 0.022, 0.7, 6), metal, lx, 0.35, lz, 1.04));
  });
  // Open notebook + pencil case on desk
  g.add(
    mk(new THREE.BoxGeometry(0.32, 0.022, 0.22), toonMat('#faf6f0'), -0.05, 0.76, 0.42, 1.04),
    mk(new THREE.BoxGeometry(0.18, 0.045, 0.08), toonMat(bagColor || '#d78cb8'), 0.24, 0.77, 0.36, 1.05)
  );

  // Chair (seat top = 0.44m — matches pose hip height EXACTLY!)
  g.add(
    mk(new THREE.BoxGeometry(0.46, 0.045, 0.44), wood, 0, 0.43, -0.02, 1.03),
    mk(new THREE.BoxGeometry(0.44, 0.32, 0.04), wood, 0, 0.69, -0.22, 1.03)
  );
  [[-0.19, -0.2], [0.19, -0.2], [-0.19, 0.17], [0.19, 0.17]].forEach(([lx, lz]) => {
    g.add(mk(new THREE.CylinderGeometry(0.018, 0.018, 0.43, 6), metal, lx, 0.215, lz, 1.04));
  });
  [[-0.19, -0.2], [0.19, -0.2]].forEach(([lx, lz]) => {
    g.add(mk(new THREE.CylinderGeometry(0.016, 0.016, 0.3, 6), metal, lx, 0.56, lz, 1.04));
  });

  if (bagColor) {
    g.add(mk(new THREE.BoxGeometry(0.28, 0.36, 0.18), toonMat(bagColor), 0, 0.18, 0.62, 1.04));
  }
  return g;
}

export function buildAllRooms(): Record<RoomId, RoomMeta> {
  // ── 0. CAST LINEUP STUDIO STAGE ────────────────────────────────────────────
  const castStage = new THREE.Group();
  const stageFloor = mk(new THREE.CircleGeometry(6.5, 48), toonMat('#e9d2dc'), 0, 0, 0, 0, false, true);
  stageFloor.rotation.x = -Math.PI / 2;
  const stageRing = mk(new THREE.RingGeometry(2.6, 2.72, 48), brightMat('#f3a6c4'), 0, 0.01, 0, 0, false, false);
  stageRing.rotation.x = -Math.PI / 2;
  const stageBack = mk(new THREE.PlaneGeometry(14, 7), toonMat('#dac8e8'), 0, 3.5, -3.5, 0, false, true);
  const archLeft = mk(new THREE.CylinderGeometry(0.22, 0.22, 4.4, 12), toonMat('#f3d4df'), -4.2, 2.2, -3.1, 1.02);
  const archRight = mk(new THREE.CylinderGeometry(0.22, 0.22, 4.4, 12), toonMat('#f3d4df'), 4.2, 2.2, -3.1, 1.02);
  addPlant(castStage, -3.3, 0, -2.1, '#d8826a', 1.35);
  addPlant(castStage, 3.3, 0, -2.1, '#e8b694', 1.3);
  addBunting(castStage, -4.1, 3.8, -2.9, 4.1, 3.8, -2.9, 10);
  castStage.add(stageFloor, stageRing, stageBack, archLeft, archRight);

  // ── 1. FRONT ENTRYWAY: PASTEL PINK BOW ARCH (Ref 7af04e6b — curved cream arch, baby-pink door w/ giant 3D bow, calendar, slippers, plush dog & bear, star runner, white louvered closet, mint coat tree, striped circus lamp!) ──
  const frontDoor = new THREE.Group();
  const fdFloor = mk(new THREE.PlaneGeometry(11.5, 9), toonMat('#ffffff', { map: textures.oakFloor }), 0, 0, 0, 0, false, true);
  fdFloor.rotation.x = -Math.PI / 2;
  frontDoor.add(
    fdFloor,
    // Warm cream alcove walls
    mk(new THREE.BoxGeometry(10, 4.6, 0.2), toonMat('#fdf4e8'), 0, 2.3, -3.7, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.6, 8), toonMat('#f7ebdc'), -4.0, 2.3, -0.8, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.6, 8), toonMat('#f7ebdc'), 4.0, 2.3, -0.8, 0, false),
    // Outer foreground curved cream archway framing the alcove!
    mk(new THREE.BoxGeometry(1.9, 4.5, 0.28), toonMat('#fff8f0'), -3.45, 2.25, -0.1, 0, false),
    mk(new THREE.BoxGeometry(1.9, 4.5, 0.28), toonMat('#fff8f0'), 3.45, 2.25, -0.1, 0, false),
    mk(new THREE.BoxGeometry(5.6, 0.9, 0.28), toonMat('#fff8f0'), 0, 4.05, -0.1, 0, false),
    mk(new THREE.TorusGeometry(2.58, 0.14, 10, 32, Math.PI), toonMat('#f2e4de'), 0, 1.38, -0.02, 0, false),
    // Ceiling scalloped frosted-glass pendant lamp
    mk(new THREE.CylinderGeometry(0.015, 0.015, 1.35, 6), toonMat('#8c6b58'), 0, 3.85, -2.55, 0, false),
    mk(new THREE.ConeGeometry(0.32, 0.18, 16, 1, true), brightMat('#fff4c4', null, { side: THREE.DoubleSide }), 0, 3.16, -2.55, 1.03, false),
    mk(new THREE.SphereGeometry(0.08, 10, 8), brightMat('#fffbe0'), 0, 3.08, -2.55, 0, false),
    // Pastel baby-pink door w/ cream molding
    mk(new THREE.BoxGeometry(2.08, 3.08, 0.12), toonMat('#f5ebe0'), 0, 1.54, -3.56, 1.02),
    mk(new THREE.BoxGeometry(1.76, 2.94, 0.14), toonMat('#efc2d6'), 0, 1.47, -3.51, 1.02),
    // Giant 3D pastel-pink bow mounted on upper door!
    mk(new THREE.BoxGeometry(0.38, 0.28, 0.1), toonMat('#f594b5'), -0.28, 2.28, -3.38, 1.04).rotateZ(0.18) as unknown as THREE.Mesh,
    mk(new THREE.BoxGeometry(0.38, 0.28, 0.1), toonMat('#f594b5'), 0.28, 2.28, -3.38, 1.04).rotateZ(-0.18) as unknown as THREE.Mesh,
    mk(new THREE.BoxGeometry(0.14, 0.2, 0.14), toonMat('#ec7ea6'), 0, 2.28, -3.35, 1.05),
    // Hanging cute calendar + vertical black smart keypad lock w/ tiny pink pig on top
    mk(new THREE.PlaneGeometry(0.46, 0.62), brightMat('#ffffff', textures.pinkDoorCalendar), 0, 1.62, -3.42, 1.02, false),
    mk(new THREE.BoxGeometry(0.12, 0.44, 0.08), toonMat('#242730'), -0.74, 1.38, -3.4, 1.04),
    mk(new THREE.SphereGeometry(0.065, 10, 8), toonMat('#f4a6be'), -0.74, 1.64, -3.38, 1.04),
    // Two pairs of cute slippers mounted on lower pink door
    mk(new THREE.BoxGeometry(0.56, 0.06, 0.12), toonMat('#ffffff'), -0.34, 0.44, -3.4, 1.02),
    mk(new THREE.CapsuleGeometry(0.075, 0.22, 6, 8), toonMat('#a6c2e6'), -0.44, 0.56, -3.4, 1.04),
    mk(new THREE.CapsuleGeometry(0.075, 0.22, 6, 8), toonMat('#a6c2e6'), -0.24, 0.56, -3.4, 1.04),
    mk(new THREE.BoxGeometry(0.56, 0.06, 0.12), toonMat('#ffffff'), 0.34, 0.44, -3.4, 1.02),
    mk(new THREE.CapsuleGeometry(0.075, 0.22, 6, 8), toonMat('#f2e2c8'), 0.24, 0.56, -3.4, 1.04),
    mk(new THREE.CapsuleGeometry(0.075, 0.22, 6, 8), toonMat('#f2e2c8'), 0.44, 0.56, -3.4, 1.04),
    // Left wall cute vertical 4-panel animal sticker chart
    mk(new THREE.PlaneGeometry(0.32, 1.08), brightMat('#ffffff', textures.animalChart), -1.32, 1.88, -3.56, 1.03, false),
    // Pale blue-gray runner rug with red stars
    mk(new THREE.BoxGeometry(2.65, 0.025, 3.65), toonMat('#ffffff', { map: textures.starRunnerRug }), 0, 0.015, -1.78, 0, false),
    // Cute floor plush buddies: tan floppy-eared puppy (left) + white bear (right)
    mk(new THREE.SphereGeometry(0.24, 12, 10), toonMat('#e5c4a2'), -1.04, 0.28, -3.12, 1.04),
    mk(new THREE.SphereGeometry(0.18, 12, 10), toonMat('#e5c4a2'), -1.04, 0.58, -3.1, 1.04),
    mk(new THREE.SphereGeometry(0.09, 8, 8), toonMat('#cfa47e'), -1.24, 0.56, -3.1, 1.04),
    mk(new THREE.SphereGeometry(0.09, 8, 8), toonMat('#cfa47e'), -0.84, 0.56, -3.1, 1.04),
    mk(new THREE.SphereGeometry(0.22, 12, 10), toonMat('#f8f4f2'), 1.04, 0.28, -3.12, 1.04),
    mk(new THREE.SphereGeometry(0.17, 12, 10), toonMat('#f8f4f2'), 1.04, 0.56, -3.1, 1.04),
    mk(new THREE.SphereGeometry(0.06, 8, 8), toonMat('#f8f4f2'), 0.9, 0.7, -3.1, 1.04),
    mk(new THREE.SphereGeometry(0.06, 8, 8), toonMat('#f8f4f2'), 1.18, 0.7, -3.1, 1.04),
    // Built-in white louvered cabinet inside left alcove
    mk(new THREE.BoxGeometry(0.76, 3.2, 2.8), toonMat('#ffffff', { map: textures.whiteLouverDoor }), -2.15, 1.6, -2.05, 1.02),
    // Foreground left mint-blue coat tree with colorful knobs + panda keychain
    mk(new THREE.CylinderGeometry(0.055, 0.065, 2.65, 10), toonMat('#8fd4e0'), -2.42, 1.32, 0.35, 1.04),
    mk(new THREE.SphereGeometry(0.095, 10, 8), toonMat('#f28aa8'), -2.26, 2.28, 0.35, 1.04),
    mk(new THREE.SphereGeometry(0.095, 10, 8), toonMat('#ffd85c'), -2.56, 2.02, 0.38, 1.04),
    mk(new THREE.SphereGeometry(0.095, 10, 8), toonMat('#b89ae6'), -2.24, 1.72, 0.32, 1.04),
    mk(new THREE.SphereGeometry(0.09, 10, 8), toonMat('#ffffff'), -2.24, 1.48, 0.34, 1.04), // panda plush!
    // Right pastel yellow/pink/blue drawer chest + red-white striped circus lamp + teddy bear
    mk(new THREE.BoxGeometry(1.18, 1.12, 1.85), toonMat('#f28eb2'), 2.15, 0.56, -0.82, 1.02),
    mk(new THREE.BoxGeometry(1.22, 0.3, 0.85), toonMat('#fce28c'), 2.1, 0.88, -0.45, 1.03),
    mk(new THREE.BoxGeometry(1.22, 0.3, 0.85), toonMat('#fce28c'), 2.1, 0.52, -0.45, 1.03),
    mk(new THREE.BoxGeometry(1.12, 0.82, 0.85), toonMat('#9fd2f2'), 2.15, 0.41, 0.55, 1.02),
    // Striped circus lamp on chest!
    mk(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 12), toonMat('#d9a84e'), 2.05, 1.16, -0.68, 1.04),
    mk(new THREE.SphereGeometry(0.24, 14, 12), toonMat('#ffffff', { map: textures.redStripeShade }), 2.05, 1.42, -0.68, 1.03),
    mk(new THREE.ConeGeometry(0.42, 0.44, 16, 1, true), toonMat('#ffffff', { map: textures.redStripeShade, side: THREE.DoubleSide }), 2.05, 1.88, -0.68, 1.03),
    // Fluffy brown teddy bear wearing cute blue party hat perched on lamp!
    mk(new THREE.SphereGeometry(0.15, 12, 10), toonMat('#a6724c'), 2.05, 2.16, -0.68, 1.04),
    mk(new THREE.SphereGeometry(0.12, 12, 10), toonMat('#a6724c'), 2.05, 2.38, -0.68, 1.04),
    mk(new THREE.ConeGeometry(0.08, 0.16, 10), toonMat('#4ea8de'), 2.05, 2.54, -0.68, 1.04)
  );

  // ── 2. MOMO'S BEDROOM (Ref #1 — lilac star wall, star pendant, fluted bed, pegboard, sewing shelf, rainbow rug!) ──
  const bedroom = new THREE.Group();
  const brFloor = mk(new THREE.PlaneGeometry(10.5, 9), toonMat('#ffffff', { map: textures.pinkWoodFloor }), 0, 0, 0, 0, false, true);
  brFloor.rotation.x = -Math.PI / 2;
  bedroom.add(
    brFloor,
    mk(new THREE.BoxGeometry(10.5, 4.6, 0.2), toonMat('#ffffff', { map: textures.bedroomStarWall }), 0, 2.3, -3.8, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.6, 9), toonMat('#cdbde6'), -4.9, 2.3, 0, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.6, 9), toonMat('#cdbde6'), 4.9, 2.3, 0, 0, false),
    // Baseboard trim
    mk(new THREE.BoxGeometry(10.5, 0.16, 0.08), toonMat('#f2ebf2'), 0, 0.08, -3.68, 0, false),
    // Big rounded sunlit window behind bed
    mk(new THREE.PlaneGeometry(3.1, 1.85), brightMat('#ffffff', textures.sunnyWindow), 0, 2.45, -3.67, 1.02, false),
    // Hanging star pendant lamp
    mk(new THREE.CylinderGeometry(0.015, 0.015, 1.35, 6), toonMat('#6e5c7a'), 0, 3.85, -2.5, 0, false),
    mk(new THREE.OctahedronGeometry(0.28, 0), brightMat('#fff4b8'), 0, 3.15, -2.5, 1.05, false),
    // Fluted slate-blue headboard bed + cream duvet + polka-dot heart & square pillows
    mk(new THREE.BoxGeometry(2.3, 1.35, 0.18), toonMat('#4f5c73'), 0, 0.9, -3.45, 1.02),
    mk(new THREE.BoxGeometry(2.2, 0.56, 2.3), toonMat('#4f5c73'), 0, 0.28, -2.25, 1.02),
    mk(new THREE.BoxGeometry(2.14, 0.24, 2.2), toonMat('#f6e7dc'), 0, 0.64, -2.25, 1.02),
    mk(new THREE.BoxGeometry(0.88, 0.22, 0.48), toonMat('#f6dfd4'), -0.5, 0.85, -3.05, 1.04),
    mk(new THREE.BoxGeometry(0.88, 0.22, 0.48), toonMat('#f6dfd4'), 0.5, 0.85, -3.05, 1.04),
    mk(new THREE.BoxGeometry(0.56, 0.14, 0.52), toonMat('#ee8fb2'), -0.45, 0.86, -2.4, 1.04),
    mk(new THREE.BoxGeometry(0.62, 0.14, 0.52), toonMat('#f29ca8'), 0.45, 0.86, -2.4, 1.04),
    // Left shelving unit with books, sewing machine, camera & hanging plant
    mk(new THREE.BoxGeometry(1.45, 2.8, 0.52), toonMat('#95b2d4'), -3.15, 1.4, -3.4, 1.02),
    mk(new THREE.BoxGeometry(1.32, 0.08, 0.48), toonMat('#e59eb5'), -3.15, 2.2, -3.4, 0),
    mk(new THREE.BoxGeometry(1.32, 0.08, 0.48), toonMat('#98d4c8'), -3.15, 1.45, -3.4, 0),
    mk(new THREE.BoxGeometry(1.32, 0.08, 0.48), toonMat('#98d4c8'), -3.15, 0.72, -3.4, 0),
    mk(new THREE.BoxGeometry(0.45, 0.36, 0.26), toonMat('#f2b5cb'), -3.42, 1.66, -3.35, 1.04), // sewing machine
    mk(new THREE.BoxGeometry(0.28, 0.2, 0.12), toonMat('#f59db5'), -2.8, 0.86, -3.35, 1.04), // pink camera
    // Pink scalloped floor lamp
    mk(new THREE.CylinderGeometry(0.035, 0.04, 1.65, 8), toonMat('#d0c0dc'), -1.7, 0.84, -2.9, 1.04),
    mk(new THREE.ConeGeometry(0.32, 0.44, 14, 1, true), toonMat('#f2a5c0', { side: THREE.DoubleSide }), -1.7, 1.72, -2.9, 1.03),
    // Right pink pegboard desk area & swivel chair
    mk(new THREE.PlaneGeometry(1.9, 1.4), brightMat('#ffffff', textures.pegboard), 2.95, 2.15, -3.66, 1.03, false),
    mk(new THREE.BoxGeometry(2.0, 0.1, 0.82), toonMat('#ec9eb8'), 2.95, 0.82, -3.28, 1.02),
    // Cute open math homework notebook + pink pencil cup right on Momo's desk!
    mk(new THREE.BoxGeometry(0.54, 0.025, 0.38), toonMat('#f29ab8'), 2.55, 0.885, -3.14, 1.04),
    mk(new THREE.BoxGeometry(0.24, 0.032, 0.33), brightMat('#fffdf9'), 2.42, 0.892, -3.14, 1.02, false),
    mk(new THREE.BoxGeometry(0.24, 0.032, 0.33), brightMat('#fffdf9'), 2.68, 0.892, -3.14, 1.02, false),
    mk(new THREE.CylinderGeometry(0.055, 0.048, 0.14, 8), toonMat('#a7d9d4'), 3.18, 0.94, -3.32, 1.04),
    mk(new THREE.BoxGeometry(0.7, 0.12, 0.65), toonMat('#ec9eb8'), 2.55, 0.48, -2.52, 1.03), // desk chair
    mk(new THREE.BoxGeometry(0.68, 0.65, 0.12), toonMat('#f7e8ef'), 2.55, 0.85, -2.2, 1.03),
    // Rainbow rug + cream beanbag + pink low coffee table
    mk(new THREE.PlaneGeometry(2.4, 1.75), new THREE.MeshBasicMaterial({ map: textures.rainbowRug, transparent: true }), 2.35, 0.015, -0.5, 0, false),
    mk(new THREE.SphereGeometry(0.55, 14, 12), toonMat('#f0e5dc'), 2.75, 0.36, 0.45, 1.03),
    mk(new THREE.CylinderGeometry(0.58, 0.56, 0.1, 18), toonMat('#eb7fa7'), 1.3, 0.32, 0.35, 1.03),
    // Dark floor ottoman with cute bat plush
    mk(new THREE.BoxGeometry(1.65, 0.34, 0.88), toonMat('#4f5c73'), -2.4, 0.17, 0.15, 1.02),
    mk(new THREE.SphereGeometry(0.18, 12, 10), toonMat('#8e6fa6'), -2.0, 0.46, 0.18, 1.05)
  );
  // Rotate rainbow rug flat onto floor
  bedroom.children.forEach((c) => {
    if (c instanceof THREE.Mesh && c.geometry instanceof THREE.PlaneGeometry && c.position.y === 0.015) {
      c.rotation.x = -Math.PI / 2;
    }
  });
  addPlant(bedroom, -0.75, 1.56, -3.55, '#d7dceb', 0.65);
  addPlant(bedroom, 0.75, 1.56, -3.55, '#e6b89c', 0.65);
  addPlant(bedroom, -4.1, 0, -0.4, '#c97cb0', 1.45);
  addPlant(bedroom, 3.65, 2.95, -3.5, '#d49a6a', 0.9);

  // ── 3. KITCHEN (rich periwinkle-slate walls + warm oak floor so mint, pink, butter, lilac & peach cabinets POP!) ──
  const kitchen = new THREE.Group();
  const ktFloor = mk(new THREE.PlaneGeometry(11, 9), toonMat('#ffffff', { map: textures.oakFloor }), 0, 0, 0, 0, false, true);
  ktFloor.rotation.x = -Math.PI / 2;
  kitchen.add(
    ktFloor,
    // Rich contrasting periwinkle-slate walls with crisp cream crown molding & baseboard trim
    mk(new THREE.BoxGeometry(11, 4.6, 0.2), toonMat('#6372a8'), 0, 2.3, -3.8, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.6, 9), toonMat('#6372a8'), -5.1, 2.3, 0, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.6, 9), toonMat('#6372a8'), 5.1, 2.3, 0, 0, false),
    mk(new THREE.BoxGeometry(11, 0.16, 0.08), toonMat('#fbf6f2'), 0, 0.08, -3.68, 0, false),
    mk(new THREE.BoxGeometry(11, 0.22, 0.12), toonMat('#fbf6f2'), 0, 4.44, -3.68, 0, false),
    // Vibrant mint retro fridge on left
    mk(new THREE.BoxGeometry(1.38, 2.68, 1.1), toonMat('#7ee2d3'), -2.4, 1.34, -3.15, 1.02),
    mk(new THREE.BoxGeometry(0.34, 0.06, 0.08), toonMat('#f2f6fa'), -1.96, 1.78, -2.56, 1.05),
    mk(new THREE.BoxGeometry(0.34, 0.06, 0.08), toonMat('#f2f6fa'), -1.96, 1.32, -2.56, 1.05),
    // Crisp saturated upper pastel cabinets (peach, strawberry pink, buttercup yellow, bright lilac)
    mk(new THREE.BoxGeometry(1.4, 1.0, 0.55), toonMat('#f5a67f'), -2.4, 3.35, -3.42, 1.02),
    mk(new THREE.BoxGeometry(1.5, 1.3, 0.55), toonMat('#f28db2'), -0.55, 3.15, -3.42, 1.02),
    mk(new THREE.BoxGeometry(1.6, 1.25, 0.55), toonMat('#f7cf5e'), 1.15, 3.18, -3.42, 1.02),
    mk(new THREE.BoxGeometry(1.5, 1.25, 0.55), toonMat('#c5a0f2'), 2.8, 3.18, -3.42, 1.02),
    // Vibrant pastel grid backsplash pops sharply against slate wall & cream countertop
    mk(new THREE.PlaneGeometry(5.6, 1.2), toonMat('#ffffff', { map: textures.pastelGridTile }), 1.25, 1.56, -3.68, 0, false),
    // Lower cabinets with clean cream countertop
    mk(new THREE.BoxGeometry(5.6, 0.96, 0.95), toonMat('#f5ecf2'), 1.25, 0.48, -3.22, 1.02),
    mk(new THREE.BoxGeometry(5.72, 0.09, 1.04), toonMat('#faf4ef'), 1.25, 1.0, -3.2, 1.02),
    mk(new THREE.BoxGeometry(1.2, 0.8, 0.08), toonMat('#f288ad'), -0.65, 0.48, -2.72, 1.03),
    mk(new THREE.BoxGeometry(1.45, 0.8, 0.08), toonMat('#c69ef5'), 0.9, 0.48, -2.72, 1.03),
    mk(new THREE.BoxGeometry(1.45, 0.8, 0.08), toonMat('#f7b56b'), 2.65, 0.48, -2.72, 1.03),
    // Strawberry-pink countertop microwave & bright orange fruit bowl
    mk(new THREE.BoxGeometry(0.92, 0.52, 0.55), toonMat('#f28eb2'), -0.65, 1.3, -3.25, 1.03),
    mk(new THREE.BoxGeometry(0.52, 0.34, 0.05), toonMat('#4a3954'), -0.78, 1.3, -2.96, 1.04),
    mk(new THREE.CylinderGeometry(0.28, 0.16, 0.16, 14), toonMat('#faf4f0'), 1.15, 1.12, -3.15, 1.04),
    mk(new THREE.SphereGeometry(0.095, 10, 8), toonMat('#ff8c38'), 1.08, 1.22, -3.12, 1.05),
    mk(new THREE.SphereGeometry(0.095, 10, 8), toonMat('#ff9f43'), 1.24, 1.23, -3.16, 1.05),
    // Cozy morning dining table + pink chairs
    mk(new THREE.BoxGeometry(1.85, 0.09, 1.05), toonMat('#faf3ee'), -1.5, 0.78, -0.35, 1.02),
    mk(new THREE.BoxGeometry(0.52, 0.45, 0.5), toonMat('#f082a9'), -2.1, 0.25, 0.32, 1.03),
    mk(new THREE.BoxGeometry(0.52, 0.45, 0.5), toonMat('#f082a9'), -0.9, 0.25, 0.32, 1.03)
  );
  addPlant(kitchen, 0.25, 1.04, -3.2, '#7ee2d3', 0.95);
  addPlant(kitchen, 3.6, 1.04, -3.2, '#f28eb2', 0.9);

  // ── 4. CLASSROOM (Ref #5 + STRICT RULE: Chalkboard FRONT wall only; cork board, cubbies, globe, plants, clock, door BEHIND students!) ──
  const classroom = new THREE.Group();
  const crFloor = mk(new THREE.PlaneGeometry(12, 11), toonMat('#ffffff', { map: textures.oakFloor }), 0, 0, 0, 0, false, true);
  crFloor.rotation.x = -Math.PI / 2;
  classroom.add(
    crFloor,
    // Cream walls (back wall -Z is BEHIND students! Front wall +Z is TEACHER side!)
    mk(new THREE.BoxGeometry(12, 4.4, 0.2), toonMat('#ebdfd0'), 0, 2.2, -4.6, 0, false),
    mk(new THREE.BoxGeometry(12, 4.4, 0.2), toonMat('#ebdfd0'), 0, 2.2, 4.6, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.4, 11), toonMat('#ebdfd0'), -5.6, 2.2, 0, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.4, 11), toonMat('#ebdfd0'), 5.6, 2.2, 0, 0, false),
    // Soft multi-pane sunny windows on LEFT wall
    mk(new THREE.PlaneGeometry(2.6, 1.95), brightMat('#ffffff', textures.sunnyWindow), -5.48, 2.35, -1.6, 1.02, false).rotateY(Math.PI / 2) as unknown as THREE.Mesh,
    mk(new THREE.PlaneGeometry(2.6, 1.95), brightMat('#ffffff', textures.sunnyWindow), -5.48, 2.35, 1.8, 1.02, false).rotateY(Math.PI / 2) as unknown as THREE.Mesh,
    // BACK WALL (-Z, behind students): Cork bulletin board, posters, exit door, cubby shelves, books, globe, clock — ZERO chalkboard!
    mk(new THREE.PlaneGeometry(3.4, 1.5), brightMat('#ffffff', textures.corkBoard), -0.6, 2.25, -4.48, 1.02, false),
    mk(new THREE.PlaneGeometry(0.95, 1.2), brightMat('#ffffff', textures.posterGeo), -3.2, 2.2, -4.48, 1.03, false),
    mk(new THREE.CircleGeometry(0.32, 20), brightMat('#ffffff', textures.clockFace), 1.9, 3.25, -4.48, 1.03, false),
    mk(new THREE.PlaneGeometry(1.25, 2.45), brightMat('#ffffff', textures.classroomDoor), 3.7, 1.22, -4.48, 1.02, false),
    // Cubby shelves with colorful books & globe on BACK WALL
    mk(new THREE.BoxGeometry(3.2, 0.95, 0.56), toonMat('#c48f5a'), -0.6, 0.48, -4.2, 1.02),
    mk(new THREE.BoxGeometry(0.18, 0.34, 0.28), toonMat('#e588a8'), -1.5, 1.12, -4.2, 1.04),
    mk(new THREE.BoxGeometry(0.18, 0.34, 0.28), toonMat('#7eb8e8'), -1.25, 1.12, -4.2, 1.04),
    mk(new THREE.BoxGeometry(0.18, 0.34, 0.28), toonMat('#92cc98'), -1.0, 1.12, -4.2, 1.04),
    // Cute globe on cubbies
    mk(new THREE.CylinderGeometry(0.08, 0.11, 0.08, 10), toonMat('#b88b52'), 0.2, 1.0, -4.2, 1.04),
    mk(new THREE.SphereGeometry(0.2, 14, 12), toonMat('#5eb5c2'), 0.2, 1.25, -4.2, 1.04),
    // FRONT WALL (+Z, teacher side ONLY): Green chalkboard!
    mk(new THREE.PlaneGeometry(3.8, 1.75), brightMat('#ffffff', textures.chalkBoard), 0, 2.2, 4.48, 1.02, false).rotateY(Math.PI) as unknown as THREE.Mesh,
    mk(new THREE.BoxGeometry(1.9, 0.78, 0.85), toonMat('#b88652'), 0, 0.39, 3.3, 1.02)
  );
  // Orient left windows & front chalkboard cleanly
  classroom.children.forEach((c) => {
    if (c instanceof THREE.Mesh && c.geometry instanceof THREE.PlaneGeometry) {
      if (Math.abs(c.position.x + 5.48) < 0.05) c.rotation.set(0, Math.PI / 2, 0);
      if (Math.abs(c.position.z - 4.48) < 0.05) c.rotation.set(0, Math.PI, 0);
    }
  });
  addBunting(classroom, -4.2, 3.7, -4.2, 2.6, 3.7, -4.2, 11);
  addPlant(classroom, -2.5, 0.95, -4.2, '#e08b72', 0.95);
  addPlant(classroom, 2.2, 0, -4.05, '#c48f5a', 1.3);

  // Student desks grid facing teacher (+Z)
  const deskCoords: [number, number, string][] = [
    [-2.0, -2.2, '#a78bfa'],
    [0.0, -2.2, '#60a5fa'],
    [2.0, -2.2, '#f59e0b'],
    [-2.0, -0.35, '#86efac'],
    [0.0, -0.35, '#f472b6'], // Momo's desk (hero seated at EXACT same height!)
    [2.0, -0.35, '#38bdf8'],
  ];
  deskCoords.forEach(([dx, dz, bc]) => {
    classroom.add(makeDeskAndChair(dx, dz, 0, bc));
  });

  // Living seated diverse background classmates!
  const crActors: RoomMeta['bgActors'] = [];
  const seatSlots: [number, number, number][] = [
    [-2.0, -2.2, 0],
    [0.0, -2.2, 1],
    [2.0, -2.2, 2],
    [-2.0, -0.35, 3],
    [2.0, -0.35, 4],
  ];
  seatSlots.forEach(([sx, sz, specIdx], i) => {
    const ch = buildBgStudent3D(BG_CAST_SPECS[specIdx]);
    ch.root.position.set(sx, 0, sz);
    ch.root.rotation.y = 0; // facing front (+Z) toward teacher/camera!
    classroom.add(ch.root);
    crActors.push({ char: ch, action: i % 3 === 1 ? 'whisper' : i === 3 ? 'phonePeek' : 'sitWrite', phase: i * 0.9 });
  });

  // ── 5. CAFETERIA (Ref #4 — mint tile, clock, menu board, serving counter, checkered floor, smiling seated cast!) ──
  const cafeteria = new THREE.Group();
  const caFloor = mk(new THREE.PlaneGeometry(12, 10), toonMat('#ffffff', { map: textures.cafeFloor }), 0, 0, 0, 0, false, true);
  caFloor.rotation.x = -Math.PI / 2;
  cafeteria.add(
    caFloor,
    mk(new THREE.BoxGeometry(12, 4.6, 0.2), toonMat('#8cc4c4'), 0, 2.3, -4.4, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.6, 10), toonMat('#8cc4c4'), -5.6, 2.3, 0, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.6, 10), toonMat('#8cc4c4'), 5.6, 2.3, 0, 0, false),
    mk(new THREE.CircleGeometry(0.45, 22), brightMat('#ffffff', textures.clockFace), 0, 3.65, -4.28, 1.03, false),
    mk(new THREE.PlaneGeometry(3.2, 1.45), brightMat('#ffffff', textures.menuBoard), 0, 2.55, -4.28, 1.02, false),
    // Glass drink fridge + gray fridge on left
    mk(new THREE.BoxGeometry(1.15, 2.45, 0.85), toonMat('#a6cbd6'), -3.9, 1.22, -3.9, 1.02),
    mk(new THREE.BoxGeometry(0.95, 2.45, 0.85), toonMat('#8899ad'), -2.7, 1.22, -3.9, 1.02),
    // Serving counter with sneeze guard
    mk(new THREE.BoxGeometry(4.2, 1.02, 1.0), toonMat('#a89b94'), 0, 0.51, -2.9, 1.02),
    mk(new THREE.BoxGeometry(1.8, 0.55, 0.65), brightMat('#cbe8f5', null, { transparent: true, opacity: 0.45 }), -0.35, 1.32, -2.85, 1.02, false),
    // Double blue doors on right
    mk(new THREE.BoxGeometry(1.9, 2.6, 0.14), toonMat('#5e8cc4'), 4.0, 1.3, -4.3, 1.02),
    // Centered hero lunch table & bench (Momo & Tori sit solidly side-by-side — zero gap!)
    mk(new THREE.BoxGeometry(2.8, 0.08, 1.1), toonMat('#c49060'), 0, 0.72, 0.65, 1.02),
    mk(new THREE.BoxGeometry(2.8, 0.06, 0.38), toonMat('#b68252'), 0, 0.44, -0.05, 1.03),
    // Grounded legs under hero table & bench
    mk(new THREE.BoxGeometry(0.08, 0.7, 0.9), toonMat('#6c7685'), -1.15, 0.35, 0.65, 1.03),
    mk(new THREE.BoxGeometry(0.08, 0.7, 0.9), toonMat('#6c7685'), 1.15, 0.35, 0.65, 1.03),
    mk(new THREE.BoxGeometry(0.08, 0.42, 0.3), toonMat('#6c7685'), -1.15, 0.21, -0.05, 1.03),
    mk(new THREE.BoxGeometry(0.08, 0.42, 0.3), toonMat('#6c7685'), 1.15, 0.21, -0.05, 1.03),
    // Cute lunch trays, apples & cups on hero table
    mk(new THREE.BoxGeometry(0.68, 0.03, 0.46), toonMat('#f29ab8'), -0.58, 0.775, 0.56, 1.04),
    mk(new THREE.SphereGeometry(0.09, 10, 8), toonMat('#e54862'), -0.74, 0.87, 0.56, 1.05),
    mk(new THREE.CylinderGeometry(0.065, 0.055, 0.16, 10), toonMat('#fae078'), -0.4, 0.87, 0.5, 1.05),
    mk(new THREE.BoxGeometry(0.68, 0.03, 0.46), toonMat('#7ebde8'), 0.58, 0.775, 0.56, 1.04),
    mk(new THREE.SphereGeometry(0.09, 10, 8), toonMat('#6cc27e'), 0.42, 0.87, 0.56, 1.05),
    mk(new THREE.CylinderGeometry(0.065, 0.055, 0.16, 10), toonMat('#fff5e6'), 0.76, 0.87, 0.5, 1.05),
    // Side lunch tables & benches for background students
    mk(new THREE.BoxGeometry(2.1, 0.08, 1.05), toonMat('#c49060'), -3.45, 0.72, 0.65, 1.02),
    mk(new THREE.BoxGeometry(2.1, 0.06, 0.36), toonMat('#b68252'), -3.45, 0.44, -0.05, 1.03),
    mk(new THREE.BoxGeometry(0.08, 0.7, 0.85), toonMat('#6c7685'), -4.25, 0.35, 0.65, 1.03),
    mk(new THREE.BoxGeometry(0.08, 0.7, 0.85), toonMat('#6c7685'), -2.65, 0.35, 0.65, 1.03),
    mk(new THREE.BoxGeometry(0.08, 0.42, 0.28), toonMat('#6c7685'), -4.25, 0.21, -0.05, 1.03),
    mk(new THREE.BoxGeometry(0.08, 0.42, 0.28), toonMat('#6c7685'), -2.65, 0.21, -0.05, 1.03),
    mk(new THREE.BoxGeometry(2.1, 0.08, 1.05), toonMat('#c49060'), 3.45, 0.72, 0.65, 1.02),
    mk(new THREE.BoxGeometry(2.1, 0.06, 0.36), toonMat('#b68252'), 3.45, 0.44, -0.05, 1.03),
    mk(new THREE.BoxGeometry(0.08, 0.7, 0.85), toonMat('#6c7685'), 2.65, 0.35, 0.65, 1.03),
    mk(new THREE.BoxGeometry(0.08, 0.7, 0.85), toonMat('#6c7685'), 4.25, 0.35, 0.65, 1.03),
    mk(new THREE.BoxGeometry(0.08, 0.42, 0.28), toonMat('#6c7685'), 2.65, 0.21, -0.05, 1.03),
    mk(new THREE.BoxGeometry(0.08, 0.42, 0.28), toonMat('#6c7685'), 4.25, 0.21, -0.05, 1.03)
  );
  addBunting(cafeteria, -2.1, 1.85, -4.1, 2.1, 1.85, -4.1, 9);
  const caActors: RoomMeta['bgActors'] = [];
  // Friendly lunch worker behind counter + smiling students seated squarely on side benches
  const worker = buildBgStudent3D(BG_CAST_SPECS[5]);
  worker.root.position.set(1.0, 0, -3.55);
  cafeteria.add(worker.root);
  caActors.push({ char: worker, action: 'wave', phase: 0.4 });
  [[2.95, -0.05, 0], [3.95, -0.05, 1], [-3.45, -0.05, 4]].forEach(([sx, sz, sp], i) => {
    const ch = buildBgStudent3D(BG_CAST_SPECS[sp]);
    ch.root.position.set(sx, 0, sz);
    cafeteria.add(ch.root);
    caActors.push({ char: ch, action: i % 2 === 0 ? 'whisper' : 'sit', phase: i * 1.1 });
  });

  // ── 6. HALLWAY (3 distinct architectural sections along Z: A Lockers, B Trophy Gallery & Sunlit Windows, C Bathroom & Vending Alcove!) ──
  const hallway = new THREE.Group();
  const hwFloor = mk(new THREE.PlaneGeometry(7.6, 26), toonMat('#ebd4df'), 0, 0, -8.5, 0, false, true);
  hwFloor.rotation.x = -Math.PI / 2;
  hallway.add(
    hwFloor,
    // SECTION A (z = +3 to -6.5): Classic coral-pink lockers & golden sunbeams
    mk(new THREE.BoxGeometry(0.45, 2.75, 10.5), toonMat('#ffffff', { map: textures.pinkLockers }), -3.1, 1.37, -1.2, 0),
    mk(new THREE.BoxGeometry(0.45, 2.75, 10.5), toonMat('#ffffff', { map: textures.pinkLockers }), 3.1, 1.37, -1.2, 0),
    mk(new THREE.BoxGeometry(0.2, 2.2, 10.5), toonMat('#f0c4d0'), -3.25, 3.8, -1.2, 0, false),
    mk(new THREE.BoxGeometry(0.2, 2.2, 10.5), toonMat('#f0c4d0'), 3.25, 3.8, -1.2, 0, false),
    // SECTION B (z = -6.5 to -13.5): Mint/cream gallery corridor w/ sunlit windows, wooden trophy case, cork bulletin board & wooden bench!
    mk(new THREE.BoxGeometry(0.22, 4.9, 7.2), toonMat('#dcefe9'), -3.2, 2.45, -10.0, 0, false),
    mk(new THREE.BoxGeometry(0.22, 4.9, 7.2), toonMat('#f8ebd8'), 3.2, 2.45, -10.0, 0, false),
    mk(new THREE.BoxGeometry(7.4, 0.25, 7.2), toonMat('#d5e8e2'), 0, 4.75, -10.0, 0, false),
    // Giant sunlit courtyard windows along left wall (Section B)
    mk(new THREE.BoxGeometry(0.14, 2.35, 2.15), brightMat('#cbeeff'), -3.08, 2.35, -8.5, 1.02, false),
    mk(new THREE.BoxGeometry(0.14, 2.35, 2.15), brightMat('#cbeeff'), -3.08, 2.35, -11.4, 1.02, false),
    mk(new THREE.BoxGeometry(0.18, 0.14, 5.4), toonMat('#fffaf2'), -3.05, 1.15, -9.95, 1.02),
    // Wooden bench under the sunlit windows
    mk(new THREE.BoxGeometry(0.65, 0.08, 2.2), toonMat('#c99465'), -2.42, 0.48, -9.95, 1.03),
    mk(new THREE.BoxGeometry(0.48, 0.46, 0.09), toonMat('#7d6150'), -2.42, 0.23, -10.85, 1.03),
    mk(new THREE.BoxGeometry(0.48, 0.46, 0.09), toonMat('#7d6150'), -2.42, 0.23, -9.05, 1.03),
    // Wooden Trophy Display Case + golden cups on right wall (Section B)
    mk(new THREE.BoxGeometry(0.42, 2.25, 2.25), toonMat('#b88459'), 2.95, 1.85, -8.7, 1.02),
    mk(new THREE.BoxGeometry(0.12, 1.85, 1.92), brightMat('#e8f6ff', null, { transparent: true, opacity: 0.42 }), 2.72, 1.85, -8.7, 1.02, false),
    mk(new THREE.CylinderGeometry(0.12, 0.07, 0.28, 10), brightMat('#ffd44f'), 2.86, 1.92, -9.2, 1.05),
    mk(new THREE.CylinderGeometry(0.15, 0.08, 0.36, 10), brightMat('#ffe16e'), 2.86, 1.96, -8.7, 1.05),
    mk(new THREE.CylinderGeometry(0.11, 0.06, 0.24, 10), brightMat('#ffd44f'), 2.86, 1.9, -8.2, 1.05),
    // Cork school bulletin board w/ pastel flyers (Section B right wall)
    mk(new THREE.BoxGeometry(0.08, 1.35, 1.8), toonMat('#d49e6a'), 3.05, 2.15, -11.4, 1.03),
    mk(new THREE.BoxGeometry(0.04, 0.38, 0.28), brightMat('#ffe4ec'), 2.99, 2.38, -11.95, 1.02, false),
    mk(new THREE.BoxGeometry(0.04, 0.32, 0.34), brightMat('#fff4c2'), 2.99, 1.92, -11.35, 1.02, false),
    mk(new THREE.BoxGeometry(0.04, 0.42, 0.3), brightMat('#daf5ee'), 2.99, 2.32, -10.85, 1.02, false),
    // Distinct warm wood-trim archway separating Section A & B
    mk(new THREE.BoxGeometry(0.32, 4.8, 0.36), toonMat('#f7dfd4'), -2.95, 2.4, -6.55, 1.02),
    mk(new THREE.BoxGeometry(0.32, 4.8, 0.36), toonMat('#f7dfd4'), 2.95, 2.4, -6.55, 1.02),
    mk(new THREE.BoxGeometry(6.3, 0.48, 0.36), toonMat('#f7dfd4'), 0, 4.56, -6.55, 1.02),
    // SECTION C (z = -13.5 to -20.5): Restroom Doorway, Blue Water Fountain & Pastel Vending Machine Alcove!
    mk(new THREE.BoxGeometry(0.22, 4.9, 7.6), toonMat('#f4dbe6'), -3.2, 2.45, -17.0, 0, false),
    mk(new THREE.BoxGeometry(0.22, 4.9, 7.6), toonMat('#d9e2f5'), 3.2, 2.45, -17.0, 0, false),
    // Mint archway divider separating B & C
    mk(new THREE.BoxGeometry(0.32, 4.8, 0.36), toonMat('#d2ebe6'), -2.95, 2.4, -13.55, 1.02),
    mk(new THREE.BoxGeometry(0.32, 4.8, 0.36), toonMat('#d2ebe6'), 2.95, 2.4, -13.55, 1.02),
    mk(new THREE.BoxGeometry(6.3, 0.48, 0.36), toonMat('#d2ebe6'), 0, 4.56, -13.55, 1.02),
    // Pink Bathroom Door + sign on left wall (where Tori drags Momo on Day 5!)
    mk(new THREE.BoxGeometry(0.16, 2.75, 1.45), toonMat('#f28cb3'), -3.02, 1.38, -16.1, 1.02),
    mk(new THREE.BoxGeometry(0.12, 0.38, 0.96), brightMat('#ff6fa5'), -2.96, 3.08, -16.1, 1.03),
    // Pastel blue drinking fountain right next to bathroom door
    mk(new THREE.BoxGeometry(0.45, 0.65, 0.62), toonMat('#a6c9e8'), -2.85, 0.85, -14.75, 1.03),
    // Pastel yellow snack vending machine on right wall (Section C)
    mk(new THREE.BoxGeometry(0.82, 2.35, 1.38), toonMat('#ffd97d'), 2.65, 1.18, -15.8, 1.02),
    mk(new THREE.BoxGeometry(0.08, 1.25, 0.98), brightMat('#e3f4ff'), 2.22, 1.52, -15.8, 1.02, false),
    mk(new THREE.BoxGeometry(0.08, 0.28, 0.82), toonMat('#4d5566'), 2.22, 0.48, -15.8, 1.02),
    // Far end school double doors wall
    mk(new THREE.BoxGeometry(7.6, 4.9, 0.2), toonMat('#e2d4f0'), 0, 2.45, -20.5, 0, false),
    mk(new THREE.BoxGeometry(2.6, 2.8, 0.14), toonMat('#6e82b8'), 0, 1.4, -20.38, 1.02),
    // Warm golden diagonal sunlight beams across Section A & B floor
    new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 4.8),
      new THREE.MeshBasicMaterial({ color: '#ffecd0', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })
    ).rotateX(-Math.PI / 2 + 0.02)
  );
  addPlant(hallway, -2.55, 0, -7.2, '#e2947a', 1.15);
  addPlant(hallway, 2.55, 0, -12.6, '#b8a0d8', 1.1);
  addBunting(hallway, -2.9, 3.6, -4.5, 2.9, 3.6, -4.5, 10);
  addBunting(hallway, -2.9, 3.85, -10.0, 2.9, 3.85, -10.0, 9);
  const hwActors: RoomMeta['bgActors'] = [];
  // 7 diverse students so each hallway scene can show completely different people, pairings & walking directions!
  [
    [-1.85, -3.2, 0.5, 3, 'phonePeek'],
    [1.9, -4.1, -0.45, 1, 'whisper'],
    [-1.45, -5.6, 0.2, 6, 'stretch'],
    [1.4, -2.2, -0.35, 7, 'wave'],
    [-1.65, -4.6, 0.9, 0, 'walk'],
    [1.65, -5.8, -0.9, 2, 'walk'],
    [-1.15, -2.35, 0.25, 4, 'holdUp'],
  ].forEach(([x, z, ry, sp, act], i) => {
    const ch = buildBgStudent3D(BG_CAST_SPECS[sp as number]);
    ch.root.position.set(x as number, 0, z as number);
    ch.root.rotation.y = ry as number;
    hallway.add(ch.root);
    hwActors.push({ char: ch, action: act as Pose3D, phase: i * 1.15 });
  });

  // ── 7. HOME BATHROOM (Ref #13 — slate-blue walls, lilac vanity, tub w/ pink curtain, washer, heart mat!) ──
  const homeBath = new THREE.Group();
  const hbFloor = mk(new THREE.PlaneGeometry(9, 8), toonMat('#ffffff', { map: textures.blueCheckerTile }), 0, 0, 0, 0, false, true);
  hbFloor.rotation.x = -Math.PI / 2;
  homeBath.add(
    hbFloor,
    mk(new THREE.BoxGeometry(9, 4.2, 0.2), toonMat('#7299b5'), 0, 2.1, -3.5, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.2, 8), toonMat('#7299b5'), -4.2, 2.1, 0, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.2, 8), toonMat('#7299b5'), 4.2, 2.1, 0, 0, false),
    // Lilac vanity cabinet + sink + mirror (LEFT)
    mk(new THREE.BoxGeometry(1.15, 0.9, 1.85), toonMat('#bda4d9'), -3.35, 0.45, -1.25, 1.02),
    mk(new THREE.BoxGeometry(1.22, 0.09, 1.92), toonMat('#f2eef2'), -3.35, 0.94, -1.25, 1.02),
    mk(new THREE.BoxGeometry(0.08, 1.45, 1.3), toonMat('#d4c2eb'), -4.02, 2.05, -1.25, 1.02),
    mk(new THREE.PlaneGeometry(1.06, 1.24), brightMat('#cfe3f2'), -3.96, 2.05, -1.25, 0, false).rotateY(Math.PI / 2) as unknown as THREE.Mesh,
    // Skincare bottles on vanity
    mk(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 8), toonMat('#f29ab5'), -3.45, 1.09, -0.7, 1.05),
    mk(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 8), toonMat('#f9e084'), -3.25, 1.06, -0.82, 1.05),
    // Open doorway showing coral-pink hall behind
    mk(new THREE.BoxGeometry(1.5, 2.7, 0.14), toonMat('#f0ecf0'), -0.45, 1.35, -3.38, 1.02),
    mk(new THREE.PlaneGeometry(1.2, 2.52), brightMat('#b0385e'), -0.45, 1.3, -3.3, 0, false),
    // Washer unit + pink heart bath mat
    mk(new THREE.BoxGeometry(1.05, 1.05, 0.9), toonMat('#a4b6d4'), 1.15, 0.52, -2.85, 1.02),
    mk(new THREE.CircleGeometry(0.32, 18), toonMat('#4a5c7e'), 1.15, 0.52, -2.38, 1.04, false),
    mk(new THREE.CylinderGeometry(0.62, 0.62, 0.03, 18), toonMat('#efa0ba'), 1.55, 0.02, -1.25, 0, false),
    // Tub + pink shower curtain (RIGHT)
    mk(new THREE.BoxGeometry(1.4, 0.72, 2.5), toonMat('#508cb8'), 3.15, 0.36, -1.1, 1.02),
    mk(new THREE.BoxGeometry(0.14, 2.55, 2.5), toonMat('#ee98b2'), 2.48, 1.8, -1.1, 1.02)
  );
  homeBath.children.forEach((c) => {
    if (c instanceof THREE.Mesh && c.geometry instanceof THREE.PlaneGeometry && c.position.x === -3.96) {
      c.rotation.set(0, Math.PI / 2, 0);
    }
  });

  // ── 8. SCHOOL BATHROOM (Ref #14 — white subway tile, hot-pink trim, pink-white checker floor, gray stalls, mirrors!) ──
  const schoolBath = new THREE.Group();
  const sbFloor = mk(new THREE.PlaneGeometry(9, 10), toonMat('#ffffff', { map: textures.pinkCheckerTile }), 0, 0, 0, 0, false, true);
  sbFloor.rotation.x = -Math.PI / 2;
  schoolBath.add(
    sbFloor,
    mk(new THREE.BoxGeometry(9, 4.1, 0.2), toonMat('#ffffff', { map: textures.whiteSubwayTile }), 0, 2.05, -4.4, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.1, 10), toonMat('#ffffff', { map: textures.whiteSubwayTile }), -4.1, 2.05, 0, 0, false),
    mk(new THREE.BoxGeometry(0.2, 4.1, 10), toonMat('#ffffff', { map: textures.whiteSubwayTile }), 4.1, 2.05, 0, 0, false),
    // Signature hot-pink trim bands top & bottom!
    mk(new THREE.BoxGeometry(9, 0.14, 0.24), toonMat('#e85a8c'), 0, 3.65, -4.35, 0, false),
    mk(new THREE.BoxGeometry(9, 0.16, 0.24), toonMat('#e85a8c'), 0, 0.42, -4.35, 0, false),
    // Long floating white sink counter + row of mirrors (LEFT)
    mk(new THREE.BoxGeometry(1.05, 0.28, 6.2), toonMat('#ebe6ea'), -3.45, 0.92, -1.0, 1.02),
    mk(new THREE.PlaneGeometry(5.6, 1.55), brightMat('#d5dde8'), -3.96, 2.08, -1.0, 1.02, false).rotateY(Math.PI / 2) as unknown as THREE.Mesh,
    // Row of slate-gray stalls (RIGHT)
    mk(new THREE.BoxGeometry(1.8, 2.55, 5.8), toonMat('#7a828f'), 3.1, 1.28, -1.0, 1.02)
  );
  [-2.6, -1.1, 0.4].forEach((sz) => {
    schoolBath.add(
      mk(new THREE.BoxGeometry(0.18, 0.34, 0.14), toonMat('#cfd8e0'), -3.88, 1.24, sz, 1.04),
      mk(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 10), toonMat('#5e6673'), 2.18, 1.2, sz + 0.35, 1.04)
    );
  });
  schoolBath.children.forEach((c) => {
    if (c instanceof THREE.Mesh && c.geometry instanceof THREE.PlaneGeometry && c.position.x === -3.96) {
      c.rotation.set(0, Math.PI / 2, 0);
    }
  });
  // Strictly ONLY Momo and Tori appear in the school bathroom
  const sbActors: RoomMeta['bgActors'] = [];

  return {
    'cast-stage': {
      id: 'cast-stage',
      label: 'Cast Lineup',
      note: 'Momo, Tori & Mom side-by-side — switch Story Day above to verify zero repeated outfits!',
      group: castStage,
      bgActors: [],
      heroPlacement: {
        momo: { pos: [-1.15, 0, 0.2], rotY: 0.12, pose: 'wave', visible: true },
        tori: { pos: [0, 0, 0.2], rotY: 0, pose: 'idle', visible: true },
        mom: { pos: [1.2, 0, 0.12], rotY: -0.14, pose: 'idle', visible: true },
      },
      cameras: [
        { label: 'Wide Lineup', pos: [0, 1.55, 5.2], target: [0, 1.15, 0.15] },
        { label: 'Medium', pos: [0, 1.52, 3.2], target: [0, 1.32, 0.15] },
        { label: 'Momo Close-Up', pos: [-1.15, 1.54, 1.75], target: [-1.15, 1.58, 0.2] },
        { label: 'Tori Close-Up', pos: [0, 1.54, 1.75], target: [0, 1.58, 0.2] },
        { label: 'Mom Close-Up', pos: [1.2, 1.66, 1.75], target: [1.2, 1.7, 0.12] },
      ],
      ambientColor: '#fff5f8',
      ambientGround: '#e4bfd0',
      ambientIntensity: 1.38,
      sunColor: '#fff7e8',
      sunIntensity: 0.92,
      sunPos: [-4, 10, 9],
    },
    'front-door': {
      id: 'front-door',
      label: 'Front Entryway',
      note: 'Pink Bow Arch — curved cream arch, baby-pink door w/ giant 3D bow, calendar, slippers, plush puppy & bear, star runner, white louvered cabinet, coat tree & striped circus lamp.',
      group: frontDoor,
      bgActors: [],
      heroPlacement: {
        momo: { pos: [-0.72, 0, -1.45], rotY: 0.22, pose: 'idle', visible: true },
        tori: { pos: [0, 0, 0], rotY: 0, pose: 'idle', visible: false },
        mom: { pos: [0.72, 0, -1.45], rotY: -0.22, pose: 'wave', visible: true },
      },
      cameras: [
        { label: 'Wide Arch View', pos: [0, 1.68, 4.6], target: [0, 1.42, -2.4] },
        { label: 'Medium Two-Shot', pos: [0, 1.56, 1.55], target: [0, 1.38, -1.45] },
        { label: 'Pink Door & Bow', pos: [0, 1.65, -0.3], target: [0, 1.5, -3.5] },
        { label: 'Circus Lamp Side', pos: [-0.4, 1.8, 1.8], target: [2.05, 1.5, -0.68] },
      ],
      ambientColor: '#fff6ee',
      ambientGround: '#e8c8d4',
      ambientIntensity: 1.34,
      sunColor: '#fff3da',
      sunIntensity: 0.95,
      sunPos: [0, 10, 8],
    },
    bedroom: {
      id: 'bedroom',
      label: 'Momo Bedroom',
      note: 'Ref #1 — lilac star wall, star pendant, fluted bed, pink pegboard, sewing shelf, rainbow rug & cozy desk.',
      group: bedroom,
      bgActors: [],
      heroPlacement: {
        momo: { pos: [0.0, 0, -0.45], rotY: 0.08, pose: 'wave', visible: true },
        tori: { pos: [0, 0, 0], rotY: 0, pose: 'idle', visible: false },
        mom: { pos: [0, 0, 0], rotY: 0, pose: 'idle', visible: false },
      },
      cameras: [
        { label: 'Wide Room', pos: [0, 2.05, 4.5], target: [0, 1.45, -2.0] },
        { label: 'Host Medium', pos: [0, 1.58, 2.25], target: [0, 1.42, -0.45] },
        { label: 'Eye Close-Up', pos: [0, 1.58, 1.1], target: [0, 1.58, -0.45] },
      ],
      ambientColor: '#f6ecfa',
      ambientGround: '#e4bfd0',
      ambientIntensity: 1.32,
      sunColor: '#fff4df',
      sunIntensity: 0.9,
      sunPos: [-3, 9, 8],
    },
    kitchen: {
      id: 'kitchen',
      label: 'Kitchen',
      note: 'Ref #2 with richer periwinkle-slate walls & warm oak floor so the mint fridge, pink microwave, pastel grid backsplash & butter/lilac cabinets pop.',
      group: kitchen,
      bgActors: [],
      heroPlacement: {
        momo: { pos: [-0.35, 0, -1.3], rotY: 0.25, pose: 'idle', visible: true },
        tori: { pos: [0, 0, 0], rotY: 0, pose: 'idle', visible: false },
        mom: { pos: [1.05, 0, -1.45], rotY: -0.35, pose: 'wave', visible: true },
      },
      cameras: [
        { label: 'Wide Room', pos: [0, 1.9, 4.2], target: [0.1, 1.45, -2.4] },
        { label: 'Medium Two-Shot', pos: [0.3, 1.6, 1.4], target: [0.35, 1.42, -1.35] },
        { label: 'Eye Close-Up', pos: [-0.15, 1.56, 0.3], target: [-0.35, 1.58, -1.3] },
      ],
      ambientColor: '#f8f5ff',
      ambientGround: '#b0a2c8',
      ambientIntensity: 1.24,
      sunColor: '#fff1d2',
      sunIntensity: 1.05,
      sunPos: [4, 10, 8],
    },
    classroom: {
      id: 'classroom',
      label: 'Classroom',
      note: 'Ref #5 — ALL seated at exact desk height (no floor shadow). Back wall behind students = cork board, cubbies, globe & door; chalkboard ONLY on front wall!',
      group: classroom,
      bgActors: crActors,
      heroPlacement: {
        momo: { pos: [0.0, 0, -0.35], rotY: 0, pose: 'sitWrite', visible: true },
        tori: { pos: [0, 0, 0], rotY: 0, pose: 'idle', visible: false },
        mom: { pos: [0, 0, 0], rotY: 0, pose: 'idle', visible: false },
      },
      cameras: [
        { label: 'Wide (Back Wall Check)', pos: [0, 1.95, 3.65], target: [0, 1.3, -2.8] },
        { label: 'Seated Medium', pos: [0, 1.42, 1.95], target: [0, 1.18, -0.35] },
        { label: 'Seated Eye Close-Up', pos: [0, 1.28, 1.0], target: [0, 1.26, -0.35] },
        { label: 'Front Chalkboard', pos: [0, 1.9, -2.8], target: [0, 1.55, 4.4] },
      ],
      ambientColor: '#fff5e4',
      ambientGround: '#c8a684',
      ambientIntensity: 1.28,
      sunColor: '#fff1d2',
      sunIntensity: 0.98,
      sunPos: [-6, 10, 5],
    },
    cafeteria: {
      id: 'cafeteria',
      label: 'Cafeteria',
      note: 'Ref #4 — Momo & Tori seated solidly side-by-side on the centered lunch bench with trays, plus smiling classmates on side benches.',
      group: cafeteria,
      bgActors: caActors,
      heroPlacement: {
        momo: { pos: [-0.58, 0, -0.05], rotY: 0.2, pose: 'sit', visible: true },
        tori: { pos: [0.58, 0, -0.05], rotY: -0.2, pose: 'sit', visible: true },
        mom: { pos: [0, 0, 0], rotY: 0, pose: 'idle', visible: false },
      },
      cameras: [
        { label: 'Wide Room', pos: [0, 2.0, 4.8], target: [0, 1.25, -2.0] },
        { label: 'Lunch Two-Shot', pos: [0, 1.4, 2.55], target: [0, 1.18, -0.05] },
        { label: 'Momo Seated CU', pos: [-0.58, 1.28, 1.25], target: [-0.58, 1.26, -0.05] },
      ],
      ambientColor: '#eef8f8',
      ambientGround: '#aac9c9',
      ambientIntensity: 1.32,
      sunColor: '#fff7e0',
      sunIntensity: 0.9,
      sunPos: [4, 10, 8],
    },
    hallway: {
      id: 'hallway',
      label: 'Hallway Lockers',
      note: 'Ref #7 — coral-pink lockers w/ stickers, golden afternoon light & lively students chatting/peeking phones.',
      group: hallway,
      bgActors: hwActors,
      heroPlacement: {
        momo: { pos: [-0.55, 0, -0.6], rotY: 0.25, pose: 'walk', visible: true },
        tori: { pos: [0.55, 0, -0.6], rotY: -0.25, pose: 'wave', visible: true },
        mom: { pos: [0, 0, 0], rotY: 0, pose: 'idle', visible: false },
      },
      cameras: [
        { label: 'Wide Perspective', pos: [0, 1.85, 3.8], target: [0, 1.35, -4.0] },
        { label: 'Medium Two-Shot', pos: [0, 1.56, 1.9], target: [0, 1.4, -0.6] },
        { label: 'Eye Close-Up', pos: [-0.45, 1.56, 0.85], target: [-0.55, 1.58, -0.6] },
      ],
      ambientColor: '#fff0f2',
      ambientGround: '#d8a6b5',
      ambientIntensity: 1.3,
      sunColor: '#ffe8c6',
      sunIntensity: 0.98,
      sunPos: [-5, 10, 6],
    },
    'home-bathroom': {
      id: 'home-bathroom',
      label: 'Home Bathroom',
      note: 'Ref #13 — slate-blue walls, lilac vanity, washer w/ heart mat, pink shower curtain & doorway.',
      group: homeBath,
      bgActors: [],
      heroPlacement: {
        momo: { pos: [-0.75, 0, -0.8], rotY: -0.35, pose: 'mirrorFix', visible: true },
        tori: { pos: [0, 0, 0], rotY: 0, pose: 'idle', visible: false },
        mom: { pos: [0, 0, 0], rotY: 0, pose: 'idle', visible: false },
      },
      cameras: [
        { label: 'Wide Room', pos: [0.2, 1.9, 3.7], target: [-0.2, 1.25, -1.5] },
        { label: 'Vanity Medium', pos: [-0.1, 1.55, 1.3], target: [-1.2, 1.4, -0.8] },
        { label: 'Eye Close-Up', pos: [-0.3, 1.56, 0.55], target: [-0.75, 1.58, -0.8] },
      ],
      ambientColor: '#eef4fa',
      ambientGround: '#9fbcd4',
      ambientIntensity: 1.3,
      sunColor: '#fff5e6',
      sunIntensity: 0.88,
      sunPos: [3, 9, 8],
    },
    'school-bathroom': {
      id: 'school-bathroom',
      label: 'School Bathroom',
      note: 'Ref #14 — white tile, hot-pink trim, pink-white checkered floor & gray stalls with only Momo and Tori.',
      group: schoolBath,
      bgActors: sbActors,
      heroPlacement: {
        momo: { pos: [-0.6, 0, -0.5], rotY: 0.2, pose: 'mirrorFix', visible: true },
        tori: { pos: [0.55, 0, -0.4], rotY: -0.35, pose: 'wave', visible: true },
        mom: { pos: [0, 0, 0], rotY: 0, pose: 'idle', visible: false },
      },
      cameras: [
        { label: 'Wide Room', pos: [0, 1.85, 3.9], target: [0, 1.3, -2.0] },
        { label: 'Medium Two-Shot', pos: [0, 1.55, 1.95], target: [0, 1.4, -0.45] },
        { label: 'Eye Close-Up', pos: [-0.45, 1.56, 0.9], target: [-0.6, 1.58, -0.5] },
      ],
      ambientColor: '#f8eff4',
      ambientGround: '#d8a6ba',
      ambientIntensity: 1.3,
      sunColor: '#fff8fa',
      sunIntensity: 0.88,
      sunPos: [0, 10, 6],
    },
  };
}

export function animateRoomActors(meta: RoomMeta, t: number, sceneVariant = 0) {
  if (meta.id === 'hallway') {
    // Bustling varied school hallway: each shot variant swaps WHO is visible, WHERE they stand, and HOW they walk!
    const v = Math.abs(sceneVariant) % 4;
    meta.bgActors.forEach((entry, i) => {
      const { char, phase } = entry;
      // Rotate visible subset + distinct walking trajectories per shot so scenes never feel cloned
      const show = v === 0 ? i < 5 : v === 1 ? i >= 2 : v === 2 ? i % 2 === 0 || i === 5 : i !== 1 && i !== 3;
      char.root.visible = show;
      if (!show) return;

      if (v === 0) {
        // Morning bell rush: pairs walking up & down the corridor + locker phone peek
        if (i === 0) { char.root.position.set(-2.05, 0, -3.0); char.root.rotation.y = 0.85; applyPose3D(char, 'phonePeek', t + phase); updateFace(char, t, phase, 'sweet'); }
        else if (i === 1) { char.root.position.set(1.92, 0, -3.8); char.root.rotation.y = -0.65; applyPose3D(char, 'whisper', t + phase, true); updateFace(char, t, phase, 'laugh', 'normal', true); }
        else if (i === 2) { char.root.position.set(-1.35, 0, -6.2 + ((t * 0.65 + phase) % 3.6)); char.root.rotation.y = 0.08; applyPose3D(char, 'walk', t + phase, false, 1); updateFace(char, t, phase, 'sweet'); }
        else if (i === 3) { char.root.position.set(1.45, 0, -2.1 - ((t * 0.52 + phase) % 4.2)); char.root.rotation.y = Math.PI - 0.1; applyPose3D(char, 'walk', t + phase, false, 1); updateFace(char, t, phase, 'sweet'); }
        else { char.root.position.set(-1.75, 0, -5.0); char.root.rotation.y = 1.25; applyPose3D(char, 'holdUp', t + phase); updateFace(char, t, phase, 'sweet'); }
      } else if (v === 1) {
        // Afternoon lockers: different students chatting on right + stretching + strolling past!
        if (i === 2) { char.root.position.set(2.02, 0, -3.3); char.root.rotation.y = -1.1; applyPose3D(char, 'mirrorFix', t + phase); updateFace(char, t, phase, 'sweet'); }
        else if (i === 3) { char.root.position.set(-1.95, 0, -3.9); char.root.rotation.y = 0.72; applyPose3D(char, 'wave', t + phase); updateFace(char, t, phase, 'happy'); }
        else if (i === 4) { char.root.position.set(1.28, 0, -6.0 + ((t * 0.72 + phase) % 4.0)); char.root.rotation.y = -0.06; applyPose3D(char, 'walk', t + phase, false, 1); updateFace(char, t, phase, 'sweet'); }
        else if (i === 5) { char.root.position.set(-1.25, 0, -2.2 - ((t * 0.58 + phase) % 4.1)); char.root.rotation.y = Math.PI + 0.08; applyPose3D(char, 'walk', t + phase, false, 1); updateFace(char, t, phase, 'sweet'); }
        else { char.root.position.set(1.98, 0, -5.1); char.root.rotation.y = -0.8; applyPose3D(char, 'phonePeek', t + phase); updateFace(char, t, phase, 'sweet'); }
      } else if (v === 2) {
        // Section C — Panic Day 5 hallway (outside restroom & vending machine alcove, z = -14 to -19)!
        if (i === 0) { char.root.position.set(1.85, 0, -14.8); char.root.rotation.y = -1.05; applyPose3D(char, 'shrug', t + phase); updateFace(char, t, phase, 'shock'); }
        else if (i === 2) { char.root.position.set(-1.95, 0, -17.4); char.root.rotation.y = 0.88; applyPose3D(char, 'point', t + phase); updateFace(char, t, phase, 'shock'); }
        else if (i === 4) { char.root.position.set(-0.95, 0, -18.5 + ((t * 0.9 + phase) % 3.0)); char.root.rotation.y = 0.05; applyPose3D(char, 'walk', t + phase, false, 1); updateFace(char, t, phase, 'sweet'); }
        else if (i === 5) { char.root.position.set(1.75, 0, -17.6); char.root.rotation.y = -1.05; applyPose3D(char, 'wave', t + phase); updateFace(char, t, phase, 'sweet'); }
        else { char.root.position.set(1.3, 0, -19.0); char.root.rotation.y = -0.35; applyPose3D(char, 'idle', t + phase); updateFace(char, t, phase, 'shock'); }
      } else {
        // Section B — Week 2 Trophy Gallery & Sunlit Windows (z = -7.5 to -13)!
        if (i === 0) { char.root.position.set(-1.45, 0, -12.6 + ((t * 0.62 + phase) % 4.0)); char.root.rotation.y = 0.1; applyPose3D(char, 'walk', t + phase, false, 1); updateFace(char, t, phase, 'sweet'); }
        else if (i === 2) { char.root.position.set(2.02, 0, -9.8); char.root.rotation.y = -0.85; applyPose3D(char, 'whisper', t + phase, true); updateFace(char, t, phase, 'happy', 'normal', true); }
        else if (i === 4) { char.root.position.set(-1.95, 0, -11.4); char.root.rotation.y = 1.05; applyPose3D(char, 'holdUp', t + phase); updateFace(char, t, phase, 'sweet'); }
        else if (i === 5) { char.root.position.set(1.35, 0, -8.5 - ((t * 0.55 + phase) % 3.8)); char.root.rotation.y = Math.PI - 0.08; applyPose3D(char, 'walk', t + phase, false, 1); updateFace(char, t, phase, 'sweet'); }
        else { char.root.position.set(-1.82, 0, -8.3); char.root.rotation.y = 0.65; applyPose3D(char, 'stretch', t + phase); updateFace(char, t, phase, 'sweet'); }
      }
    });
    return;
  }

  meta.bgActors.forEach(({ char, action, phase }) => {
    applyPose3D(char, action, t + phase, action === 'whisper');
    updateFace(char, t, phase, action === 'whisper' ? 'laugh' : 'happy', 'normal', action === 'whisper');
  });
}
