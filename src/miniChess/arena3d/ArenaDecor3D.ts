import * as THREE from 'three';
import type { ArenaThemeId } from '../types';
import { BOARD_SPAN_X, BOARD_SPAN_Z, TILE_HEIGHT } from './BoardAdapter';
import { arena3dCache } from './sharedResources';

export interface ArenaDecorHandle {
  group: THREE.Group;
  setTheme: (themeId: ArenaThemeId) => void;
  setLowQuality: (low: boolean) => void;
  step: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

interface FloatingLeafItem {
  mesh: THREE.Mesh;
  baseX: number;
  baseZ: number;
  baseY: number;
  speed: number;
  swayAmp: number;
  phase: number;
  spinSpeed: number;
}

interface BubbleItem {
  mesh: THREE.Mesh;
  baseX: number;
  baseZ: number;
  minY: number;
  maxY: number;
  speed: number;
  wobbleAmp: number;
  phase: number;
}

interface KelpItem {
  group: THREE.Group;
  baseRotZ: number;
  baseRotX: number;
  phase: number;
  speed: number;
}

interface SeaCreatureItem {
  group: THREE.Group;
  orbitRadiusX: number;
  orbitRadiusZ: number;
  baseY: number;
  speed: number;
  phase: number;
  bobAmp: number;
  tail?: THREE.Mesh;
  leftWing?: THREE.Mesh;
  rightWing?: THREE.Mesh;
  direction: 1 | -1;
}

function createForestTreeGroup(
  trunkGeo: THREE.BufferGeometry,
  rootGeo: THREE.BufferGeometry,
  canopyLowGeo: THREE.BufferGeometry,
  canopyMidGeo: THREE.BufferGeometry,
  canopyTopGeo: THREE.BufferGeometry,
  trunkMat: THREE.Material,
  canopyDarkMat: THREE.Material,
  canopyMidMat: THREE.Material,
  canopyLightMat: THREE.Material,
  castShadow: boolean,
  scale: number,
  seed: number
): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 0.62;
  trunk.castShadow = castShadow;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Subtle root buttresses so tree sits grounded on the woodland floor
  for (let i = 0; i < 3; i++) {
    const root = new THREE.Mesh(rootGeo, trunkMat);
    const angle = seed + (i * Math.PI * 2) / 3;
    root.position.set(Math.cos(angle) * 0.22, 0.08, Math.sin(angle) * 0.22);
    root.rotation.y = -angle;
    root.rotation.z = 0.45;
    g.add(root);
  }

  const c1 = new THREE.Mesh(canopyLowGeo, canopyDarkMat);
  c1.position.y = 1.18;
  c1.rotation.y = seed * 1.1;
  c1.castShadow = castShadow;
  g.add(c1);

  const c2 = new THREE.Mesh(canopyMidGeo, canopyMidMat);
  c2.position.y = 1.66;
  c2.rotation.y = seed * 2.3;
  c2.castShadow = castShadow;
  g.add(c2);

  const c3 = new THREE.Mesh(canopyTopGeo, canopyLightMat);
  c3.position.y = 2.08;
  c3.rotation.y = seed * 0.7;
  g.add(c3);

  g.scale.setScalar(scale);
  return g;
}

function createForestBushGroup(
  puffGeo: THREE.BufferGeometry,
  berryGeo: THREE.BufferGeometry,
  bushMatA: THREE.Material,
  bushMatB: THREE.Material,
  berryMat: THREE.Material,
  scale: number,
  withBerries: boolean
): THREE.Group {
  const g = new THREE.Group();
  const p0 = new THREE.Mesh(puffGeo, bushMatA);
  p0.position.set(0, 0.22, 0);
  p0.scale.set(1.15, 0.85, 1.0);
  g.add(p0);

  const p1 = new THREE.Mesh(puffGeo, bushMatB);
  p1.position.set(0.24, 0.16, 0.1);
  p1.scale.set(0.75, 0.65, 0.75);
  g.add(p1);

  const p2 = new THREE.Mesh(puffGeo, bushMatB);
  p2.position.set(-0.22, 0.15, -0.08);
  p2.scale.set(0.7, 0.62, 0.72);
  g.add(p2);

  if (withBerries) {
    const bCoords = [
      [0.14, 0.34, 0.24],
      [-0.12, 0.29, 0.26],
      [0.02, 0.39, -0.18],
    ];
    for (let i = 0; i < bCoords.length; i++) {
      const b = new THREE.Mesh(berryGeo, berryMat);
      b.position.set(bCoords[i][0], bCoords[i][1], bCoords[i][2]);
      g.add(b);
    }
  }
  g.scale.setScalar(scale);
  return g;
}

function createCoralClusterGroup(
  stemGeo: THREE.BufferGeometry,
  tipGeo: THREE.BufferGeometry,
  rockGeo: THREE.BufferGeometry,
  rockMat: THREE.Material,
  coralMatA: THREE.Material,
  coralMatB: THREE.Material,
  scale: number,
  seed: number
): THREE.Group {
  const g = new THREE.Group();
  const baseRock = new THREE.Mesh(rockGeo, rockMat);
  baseRock.position.y = 0.12;
  baseRock.scale.set(1.25, 0.55, 1.15);
  baseRock.receiveShadow = true;
  g.add(baseRock);

  const branches = [
    { x: 0, z: 0, h: 1.15, rx: 0.08, rz: -0.06, mat: coralMatA },
    { x: 0.22, z: 0.12, h: 0.85, rx: 0.25, rz: -0.32, mat: coralMatB },
    { x: -0.2, z: 0.1, h: 0.92, rx: -0.18, rz: 0.3, mat: coralMatA },
    { x: 0.08, z: -0.2, h: 0.72, rx: -0.32, rz: 0.12, mat: coralMatB },
  ];
  for (let i = 0; i < branches.length; i++) {
    const b = branches[i];
    const stem = new THREE.Mesh(stemGeo, b.mat);
    stem.scale.set(0.9, b.h, 0.9);
    stem.position.set(b.x, 0.18 + 0.22 * b.h, b.z);
    stem.rotation.set(b.rx, seed + i * 0.9, b.rz);
    g.add(stem);

    const tip = new THREE.Mesh(tipGeo, b.mat);
    tip.position.set(b.x * 1.45, 0.28 + 0.44 * b.h, b.z * 1.45);
    g.add(tip);
  }
  g.scale.setScalar(scale);
  return g;
}

function createFishGroup(
  bodyGeo: THREE.BufferGeometry,
  tailGeo: THREE.BufferGeometry,
  finGeo: THREE.BufferGeometry,
  bodyMat: THREE.Material,
  accentMat: THREE.Material,
  scale: number
): { group: THREE.Group; tail: THREE.Mesh } {
  const g = new THREE.Group();
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.scale.set(0.7, 0.9, 1.85);
  g.add(body);

  const dorsal = new THREE.Mesh(finGeo, accentMat);
  dorsal.position.set(0, 0.16, -0.02);
  dorsal.rotation.x = -0.35;
  g.add(dorsal);

  const tail = new THREE.Mesh(tailGeo, accentMat);
  tail.position.set(0, 0, -0.28);
  tail.rotation.x = -Math.PI / 2;
  g.add(tail);

  g.scale.setScalar(scale);
  return { group: g, tail };
}

function createMantaRayGroup(
  bodyGeo: THREE.BufferGeometry,
  wingGeo: THREE.BufferGeometry,
  tailGeo: THREE.BufferGeometry,
  bodyMat: THREE.Material,
  bellyMat: THREE.Material,
  scale: number
): { group: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh } {
  const g = new THREE.Group();
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.scale.set(1.1, 0.24, 1.35);
  g.add(body);

  const leftWing = new THREE.Mesh(wingGeo, bodyMat);
  leftWing.position.set(-0.32, 0, 0.02);
  leftWing.rotation.z = 0.08;
  leftWing.rotation.y = -0.22;
  g.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, bodyMat);
  rightWing.position.set(0.32, 0, 0.02);
  rightWing.rotation.z = -0.08;
  rightWing.rotation.y = 0.22;
  g.add(rightWing);

  const tail = new THREE.Mesh(tailGeo, bellyMat);
  tail.position.set(0, -0.02, -0.44);
  tail.rotation.x = -Math.PI / 2;
  g.add(tail);

  g.scale.setScalar(scale);
  return { group: g, leftWing, rightWing };
}

/**
 * Builds non-interactive outer-board 3D perimeter environments for the 3 Arena Themes:
 * - emerald_meadow: tranquil mossy outcrops, low meadow grass & lantern fireflies
 * - forest_grove: composite trees, berry bushes, boulders, fallen log & drifting leaves
 * - deep_ocean: coral clusters, swaying kelp/seaweed, rising bubbles & swimming fish/manta rays
 *
 * Strictly placed outside the playable 6x7 board and supports Eco (`low`) mode reduction.
 */
export function createArenaDecorManager(
  initialTheme: ArenaThemeId,
  initialLow: boolean
): ArenaDecorHandle {
  const group = new THREE.Group();
  group.name = 'arena_outer_decor';

  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];

  const meadowGroup = new THREE.Group();
  meadowGroup.name = 'decor_emerald_meadow';
  const meadowDetailGroup = new THREE.Group();
  meadowGroup.add(meadowDetailGroup);

  const forestGroup = new THREE.Group();
  forestGroup.name = 'decor_forest_grove';
  const forestDetailGroup = new THREE.Group();
  forestGroup.add(forestDetailGroup);

  const oceanGroup = new THREE.Group();
  oceanGroup.name = 'decor_deep_ocean';
  const oceanDetailGroup = new THREE.Group();
  oceanGroup.add(oceanDetailGroup);

  group.add(meadowGroup, forestGroup, oceanGroup);

  const groundY = -TILE_HEIGHT - 0.72;
  const castShadow = !initialLow;

  // Shared outer natural horizon floor ring so arena never looks like a floating box
  const maxBoardSpan = Math.max(BOARD_SPAN_X, BOARD_SPAN_Z);
  const horizonGeo = new THREE.CylinderGeometry(maxBoardSpan * 2.1, maxBoardSpan * 2.6, 0.28, 24);
  ownedGeos.push(horizonGeo);
  const meadowFloorMat = arena3dCache.getToonMaterial('#1d2e26');
  const meadowFloor = new THREE.Mesh(horizonGeo, meadowFloorMat);
  meadowFloor.position.y = groundY - 0.56;
  meadowFloor.receiveShadow = true;
  meadowGroup.add(meadowFloor);

  const forestFloorMat = arena3dCache.getToonMaterial('#1b2a14');
  const forestFloor = new THREE.Mesh(horizonGeo, forestFloorMat);
  forestFloor.position.y = groundY - 0.56;
  forestFloor.receiveShadow = true;
  forestGroup.add(forestFloor);

  const oceanFloorMat = arena3dCache.getToonMaterial('#0e2f44');
  const oceanFloor = new THREE.Mesh(horizonGeo, oceanFloorMat);
  oceanFloor.position.y = groundY - 0.56;
  oceanFloor.receiveShadow = true;
  oceanGroup.add(oceanFloor);

  // Common rock geometry
  const rockGeo = new THREE.DodecahedronGeometry(0.45, 0);
  ownedGeos.push(rockGeo);

  // ---------------------------------------------------------------------------
  // 1) EMERALD MEADOW (Default — clean, classic sanctuary outcrops + soft flora)
  // ---------------------------------------------------------------------------
  const mRockMat = arena3dCache.getToonMaterial('#475950');
  const mGrassGeo = new THREE.ConeGeometry(0.11, 0.34, 5);
  const mBloomGeo = new THREE.OctahedronGeometry(0.08, 0);
  ownedGeos.push(mGrassGeo, mBloomGeo);
  const mGrassMatA = arena3dCache.getToonMaterial('#2d7a5e');
  const mGrassMatB = arena3dCache.getToonMaterial('#3ea079');
  const mBloomMat = arena3dCache.getToonMaterial('#fef08a', {
    emissive: '#d97706',
    emissiveIntensity: 0.35,
  });

  const decorScaleX = BOARD_SPAN_X / 6;
  const decorScaleZ = Math.max(1.02, BOARD_SPAN_Z / 6);

  const meadowOutcrops = [
    { x: -4.85, z: -2.9, s: 1.05 },
    { x: 4.9, z: -2.6, s: 0.98 },
    { x: -5.1, z: 1.1, s: 0.86 },
    { x: 5.05, z: 1.35, s: 0.92 },
  ];
  for (let i = 0; i < meadowOutcrops.length; i++) {
    const o = meadowOutcrops[i];
    const r = new THREE.Mesh(rockGeo, mRockMat);
    r.position.set(o.x * decorScaleX, groundY + 0.16, o.z * decorScaleZ);
    r.scale.set(o.s * 1.2, o.s * 0.68, o.s);
    r.rotation.set(0.1, i * 1.4, 0.08);
    r.receiveShadow = true;
    meadowGroup.add(r);
  }

  const meadowTufts = [
    [-4.35, -3.3], [-4.55, -2.1], [-4.75, -0.4], [-4.65, 1.9],
    [4.45, -3.1], [4.65, -1.7], [4.85, 0.25], [4.55, 2.05],
    [-2.4, -4.4], [0.1, -4.65], [2.5, -4.35],
  ];
  for (let i = 0; i < meadowTufts.length; i++) {
    const [rawX, rawZ] = meadowTufts[i];
    const x = rawX * decorScaleX;
    const z = rawZ * decorScaleZ;
    const tuft = new THREE.Mesh(mGrassGeo, i % 2 === 0 ? mGrassMatA : mGrassMatB);
    tuft.position.set(x, groundY + 0.02, z);
    tuft.scale.setScalar(0.85 + (i % 3) * 0.25);
    tuft.rotation.y = i * 0.9;
    meadowDetailGroup.add(tuft);
    if (i % 3 === 0) {
      const bloom = new THREE.Mesh(mBloomGeo, mBloomMat);
      bloom.position.set(x + 0.12, groundY + 0.24, z + 0.06);
      meadowDetailGroup.add(bloom);
    }
  }

  // ---------------------------------------------------------------------------
  // 2) FOREST GROVE (Multi-part trees, bushes, mossy rocks, log & falling leaves)
  // ---------------------------------------------------------------------------
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.22, 1.24, 7);
  const rootGeo = new THREE.BoxGeometry(0.32, 0.14, 0.14);
  const canopyLowGeo = new THREE.ConeGeometry(0.82, 0.92, 7);
  const canopyMidGeo = new THREE.ConeGeometry(0.64, 0.84, 7);
  const canopyTopGeo = new THREE.ConeGeometry(0.42, 0.68, 7);
  const bushPuffGeo = new THREE.DodecahedronGeometry(0.3, 0);
  const berryGeo = new THREE.SphereGeometry(0.055, 6, 5);
  const logGeo = new THREE.CylinderGeometry(0.18, 0.21, 1.7, 7);
  const leafGeo = new THREE.BoxGeometry(0.16, 0.025, 0.1);
  ownedGeos.push(
    trunkGeo,
    rootGeo,
    canopyLowGeo,
    canopyMidGeo,
    canopyTopGeo,
    bushPuffGeo,
    berryGeo,
    logGeo,
    leafGeo
  );

  const trunkMat = arena3dCache.getToonMaterial('#5b3a24');
  const canopyDarkMat = arena3dCache.getToonMaterial('#165a2d');
  const canopyMidMat = arena3dCache.getToonMaterial('#1e7a3b');
  const canopyLightMat = arena3dCache.getToonMaterial('#4ade80');
  const bushMatA = arena3dCache.getToonMaterial('#1f6f36');
  const bushMatB = arena3dCache.getToonMaterial('#358a42');
  const berryMat = arena3dCache.getToonMaterial('#f59e0b', {
    emissive: '#b45309',
    emissiveIntensity: 0.28,
  });
  const mossRockMat = arena3dCache.getToonMaterial('#3d4d3a');
  const leafMatA = new THREE.MeshBasicMaterial({ color: '#84cc16', side: THREE.DoubleSide });
  const leafMatB = new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide });
  ownedMats.push(leafMatA, leafMatB);

  // Core trees always visible (both High and Eco modes)
  const coreTrees = [
    { x: -4.85, z: -2.9, s: 1.08 },
    { x: 4.85, z: -2.8, s: 1.12 },
    { x: -5.15, z: 0.55, s: 0.96 },
    { x: 5.15, z: 0.7, s: 1.0 },
    { x: -2.35, z: -4.75, s: 1.15 },
    { x: 2.4, z: -4.7, s: 1.06 },
  ];
  for (let i = 0; i < coreTrees.length; i++) {
    const t = coreTrees[i];
    const tree = createForestTreeGroup(
      trunkGeo,
      rootGeo,
      canopyLowGeo,
      canopyMidGeo,
      canopyTopGeo,
      trunkMat,
      canopyDarkMat,
      canopyMidMat,
      canopyLightMat,
      castShadow,
      t.s,
      i * 1.7 + 0.3
    );
    tree.position.set(t.x * decorScaleX, groundY - 0.14, t.z * decorScaleZ);
    forestGroup.add(tree);
  }

  // Secondary trees hidden in Eco (`low`) mode
  const detailTrees = [
    { x: -6.1, z: -1.1, s: 1.24 },
    { x: 6.1, z: -1.0, s: 1.2 },
    { x: -4.95, z: 2.95, s: 0.78 },
    { x: 4.95, z: 2.9, s: 0.8 },
    { x: 0.0, z: -5.3, s: 1.32 },
  ];
  for (let i = 0; i < detailTrees.length; i++) {
    const t = detailTrees[i];
    const tree = createForestTreeGroup(
      trunkGeo,
      rootGeo,
      canopyLowGeo,
      canopyMidGeo,
      canopyTopGeo,
      trunkMat,
      canopyDarkMat,
      canopyMidMat,
      canopyLightMat,
      false,
      t.s,
      i * 2.1 + 1.2
    );
    tree.position.set(t.x * decorScaleX, groundY - 0.18, t.z * decorScaleZ);
    forestDetailGroup.add(tree);
  }

  // Shrubs & bushes
  const bushSpots = [
    { x: -4.35, z: -1.9, s: 0.9, core: true, berries: true },
    { x: 4.38, z: -1.85, s: 0.92, core: true, berries: true },
    { x: -4.45, z: 1.8, s: 0.82, core: false, berries: false },
    { x: 4.45, z: 1.85, s: 0.85, core: false, berries: true },
    { x: -1.3, z: -4.35, s: 0.95, core: false, berries: true },
    { x: 1.35, z: -4.4, s: 0.88, core: false, berries: false },
  ];
  for (let i = 0; i < bushSpots.length; i++) {
    const b = bushSpots[i];
    const bush = createForestBushGroup(
      bushPuffGeo,
      berryGeo,
      bushMatA,
      bushMatB,
      berryMat,
      b.s,
      b.berries
    );
    bush.position.set(b.x * decorScaleX, groundY - 0.12, b.z * decorScaleZ);
    if (b.core) forestGroup.add(bush);
    else forestDetailGroup.add(bush);
  }

  // Fallen mossy log & boulders
  const fallenLog = new THREE.Mesh(logGeo, trunkMat);
  fallenLog.rotation.set(0.08, 0.55, Math.PI / 2);
  fallenLog.position.set(-4.65 * decorScaleX, groundY - 0.02, -0.35 * decorScaleZ);
  forestDetailGroup.add(fallenLog);

  const fBoulderPositions = [
    { x: 4.55, z: -0.45, s: 0.95 },
    { x: -3.55, z: -4.2, s: 0.72 },
    { x: 3.65, z: -4.15, s: 0.76 },
  ];
  for (let i = 0; i < fBoulderPositions.length; i++) {
    const b = fBoulderPositions[i];
    const rock = new THREE.Mesh(rockGeo, mossRockMat);
    rock.position.set(b.x * decorScaleX, groundY + 0.08, b.z * decorScaleZ);
    rock.scale.set(b.s * 1.15, b.s * 0.65, b.s);
    rock.rotation.y = i * 1.2;
    forestDetailGroup.add(rock);
  }

  // Gently drifting falling leaves (Eco mode hides these)
  const leaves: FloatingLeafItem[] = [];
  for (let i = 0; i < 14; i++) {
    const leaf = new THREE.Mesh(leafGeo, i % 3 === 0 ? leafMatB : leafMatA);
    const side = i % 2 === 0 ? -1 : 1;
    const baseX = side * (3.9 + (i % 4) * 0.55) * decorScaleX;
    const baseZ = (-3.8 + (i % 7) * 1.05) * decorScaleZ;
    const baseY = 0.6 + (i % 5) * 0.65;
    leaf.position.set(baseX, baseY, baseZ);
    forestDetailGroup.add(leaf);
    leaves.push({
      mesh: leaf,
      baseX,
      baseZ,
      baseY,
      speed: 0.35 + (i % 4) * 0.09,
      swayAmp: 0.25 + (i % 3) * 0.12,
      phase: i * 1.37,
      spinSpeed: 1.1 + (i % 3) * 0.45,
    });
  }

  // ---------------------------------------------------------------------------
  // 3) DEEP OCEAN (Corals, swaying kelp/seaweed, bubbles & swimming sea life)
  // ---------------------------------------------------------------------------
  const coralStemGeo = new THREE.CylinderGeometry(0.06, 0.12, 0.52, 6);
  const coralTipGeo = new THREE.SphereGeometry(0.075, 6, 5);
  const kelpSegGeo = new THREE.BoxGeometry(0.11, 0.58, 0.03);
  const bubbleGeo = new THREE.SphereGeometry(0.09, 8, 6);
  const fishBodyGeo = new THREE.SphereGeometry(0.14, 8, 6);
  const fishTailGeo = new THREE.ConeGeometry(0.11, 0.2, 4);
  const fishFinGeo = new THREE.BoxGeometry(0.025, 0.14, 0.12);
  const mantaBodyGeo = new THREE.OctahedronGeometry(0.26, 0);
  const mantaWingGeo = new THREE.BoxGeometry(0.54, 0.04, 0.34);
  const mantaTailGeo = new THREE.ConeGeometry(0.035, 0.68, 4);
  ownedGeos.push(
    coralStemGeo,
    coralTipGeo,
    kelpSegGeo,
    bubbleGeo,
    fishBodyGeo,
    fishTailGeo,
    fishFinGeo,
    mantaBodyGeo,
    mantaWingGeo,
    mantaTailGeo
  );

  const seaRockMat = arena3dCache.getToonMaterial('#1e3d54');
  const coralPinkMat = arena3dCache.getToonMaterial('#f472b6', {
    emissive: '#be185d',
    emissiveIntensity: 0.25,
  });
  const coralOrangeMat = arena3dCache.getToonMaterial('#fb923c', {
    emissive: '#c2410c',
    emissiveIntensity: 0.22,
  });
  const coralCyanMat = arena3dCache.getToonMaterial('#22d3ee', {
    emissive: '#0284c7',
    emissiveIntensity: 0.35,
  });
  const coralVioletMat = arena3dCache.getToonMaterial('#a78bfa', {
    emissive: '#6d28d9',
    emissiveIntensity: 0.28,
  });
  const kelpMatA = arena3dCache.getToonMaterial('#0f766e');
  const kelpMatB = arena3dCache.getToonMaterial('#14b8a6');
  const bubbleMat = new THREE.MeshBasicMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const fishGoldMat = arena3dCache.getToonMaterial('#fbbf24', {
    emissive: '#d97706',
    emissiveIntensity: 0.22,
  });
  const fishCoralMat = arena3dCache.getToonMaterial('#fb7185');
  const fishCyanMat = arena3dCache.getToonMaterial('#38bdf8', {
    emissive: '#0369a1',
    emissiveIntensity: 0.25,
  });
  const mantaBodyMat = arena3dCache.getToonMaterial('#1e3a5f');
  const mantaAccentMat = arena3dCache.getToonMaterial('#7dd3fc', {
    emissive: '#0284c7',
    emissiveIntensity: 0.25,
  });
  ownedMats.push(bubbleMat);

  // Core coral clusters (always visible)
  const coreCorals = [
    { x: -4.75, z: -2.6, s: 1.15, a: coralPinkMat, b: coralOrangeMat },
    { x: 4.8, z: -2.4, s: 1.2, a: coralCyanMat, b: coralVioletMat },
    { x: -4.95, z: 1.2, s: 0.96, a: coralOrangeMat, b: coralPinkMat },
    { x: 4.95, z: 1.35, s: 1.0, a: coralVioletMat, b: coralCyanMat },
  ];
  for (let i = 0; i < coreCorals.length; i++) {
    const c = coreCorals[i];
    const cluster = createCoralClusterGroup(
      coralStemGeo,
      coralTipGeo,
      rockGeo,
      seaRockMat,
      c.a,
      c.b,
      c.s,
      i * 1.4
    );
    cluster.position.set(c.x * decorScaleX, groundY - 0.14, c.z * decorScaleZ);
    oceanGroup.add(cluster);
  }

  // Detail corals (hidden in Eco mode)
  const detailCorals = [
    { x: -2.5, z: -4.45, s: 1.05, a: coralCyanMat, b: coralPinkMat },
    { x: 2.55, z: -4.4, s: 1.02, a: coralOrangeMat, b: coralVioletMat },
    { x: 0.0, z: -4.85, s: 1.18, a: coralPinkMat, b: coralCyanMat },
  ];
  for (let i = 0; i < detailCorals.length; i++) {
    const c = detailCorals[i];
    const cluster = createCoralClusterGroup(
      coralStemGeo,
      coralTipGeo,
      rockGeo,
      seaRockMat,
      c.a,
      c.b,
      c.s,
      i * 2.2 + 0.5
    );
    cluster.position.set(c.x * decorScaleX, groundY - 0.16, c.z * decorScaleZ);
    oceanDetailGroup.add(cluster);
  }

  // Swaying kelp / seaweed strands
  const kelps: KelpItem[] = [];
  const kelpSpots = [
    { x: -4.3, z: -1.1, h: 3, core: true },
    { x: 4.35, z: -0.95, h: 3, core: true },
    { x: -4.55, z: 0.1, h: 2, core: false },
    { x: 4.55, z: 0.15, h: 2, core: false },
    { x: -1.35, z: -4.25, h: 3, core: false },
    { x: 1.4, z: -4.3, h: 3, core: false },
    { x: -5.45, z: -1.8, h: 4, core: false },
    { x: 5.5, z: -1.7, h: 4, core: false },
  ];
  for (let i = 0; i < kelpSpots.length; i++) {
    const k = kelpSpots[i];
    const kg = new THREE.Group();
    kg.position.set(k.x * decorScaleX, groundY - 0.1, k.z * decorScaleZ);
    for (let s = 0; s < k.h; s++) {
      const seg = new THREE.Mesh(kelpSegGeo, (s + i) % 2 === 0 ? kelpMatA : kelpMatB);
      seg.position.set(Math.sin(s * 0.9) * 0.06, 0.28 + s * 0.5, 0);
      seg.rotation.y = s * 0.35 + i * 0.6;
      kg.add(seg);
    }
    if (k.core) oceanGroup.add(kg);
    else oceanDetailGroup.add(kg);
    kelps.push({
      group: kg,
      baseRotZ: 0,
      baseRotX: 0,
      phase: i * 1.15,
      speed: 1.2 + (i % 3) * 0.25,
    });
  }

  // Rising bubbles (hidden in Eco mode)
  const bubbles: BubbleItem[] = [];
  for (let i = 0; i < 16; i++) {
    const mesh = new THREE.Mesh(bubbleGeo, bubbleMat);
    const side = i % 2 === 0 ? -1 : 1;
    const baseX = side * (3.95 + (i % 4) * 0.45) * decorScaleX;
    const baseZ = (-3.6 + (i % 6) * 1.1) * decorScaleZ;
    const scale = 0.55 + (i % 4) * 0.32;
    mesh.scale.setScalar(scale);
    const minY = groundY + 0.1;
    const maxY = 2.6;
    const startY = minY + ((i * 0.37) % 1) * (maxY - minY);
    mesh.position.set(baseX, startY, baseZ);
    oceanDetailGroup.add(mesh);
    bubbles.push({
      mesh,
      baseX,
      baseZ,
      minY,
      maxY,
      speed: 0.42 + (i % 5) * 0.12,
      wobbleAmp: 0.12 + (i % 3) * 0.06,
      phase: i * 1.5,
    });
  }

  // Swimming sea creatures (manta ray + schooling fish, Eco mode keeps hidden)
  const seaCreatures: SeaCreatureItem[] = [];

  const manta = createMantaRayGroup(
    mantaBodyGeo,
    mantaWingGeo,
    mantaTailGeo,
    mantaBodyMat,
    mantaAccentMat,
    0.92
  );
  oceanDetailGroup.add(manta.group);
  seaCreatures.push({
    group: manta.group,
    orbitRadiusX: 5.35 * decorScaleX,
    orbitRadiusZ: 4.55 * decorScaleZ,
    baseY: 0.85,
    speed: 0.22,
    phase: 0.8,
    bobAmp: 0.22,
    leftWing: manta.leftWing,
    rightWing: manta.rightWing,
    direction: 1,
  });

  const fishConfigs = [
    { mat: fishGoldMat, accent: fishCoralMat, rx: 4.75, rz: 4.15, y: 0.45, spd: 0.48, ph: 0.2, s: 0.88, dir: 1 as const },
    { mat: fishCyanMat, accent: mantaAccentMat, rx: 5.05, rz: 4.35, y: 0.72, spd: 0.39, ph: 2.3, s: 0.78, dir: -1 as const },
    { mat: fishCoralMat, accent: fishGoldMat, rx: 4.55, rz: 3.95, y: 0.28, spd: 0.54, ph: 4.1, s: 0.72, dir: 1 as const },
    { mat: fishGoldMat, accent: fishCyanMat, rx: 5.45, rz: 4.65, y: 1.05, spd: 0.34, ph: 5.2, s: 0.82, dir: -1 as const },
  ];
  for (let i = 0; i < fishConfigs.length; i++) {
    const fc = fishConfigs[i];
    const fish = createFishGroup(
      fishBodyGeo,
      fishTailGeo,
      fishFinGeo,
      fc.mat,
      fc.accent,
      fc.s
    );
    oceanDetailGroup.add(fish.group);
    seaCreatures.push({
      group: fish.group,
      orbitRadiusX: fc.rx * decorScaleX,
      orbitRadiusZ: fc.rz * decorScaleZ,
      baseY: fc.y,
      speed: fc.spd,
      phase: fc.ph,
      bobAmp: 0.14,
      tail: fish.tail,
      direction: fc.dir,
    });
  }

  let currentTheme: ArenaThemeId = initialTheme;
  let isLowQuality = initialLow;

  const syncVisibility = () => {
    meadowGroup.visible = currentTheme === 'emerald_meadow';
    forestGroup.visible = currentTheme === 'forest_grove';
    oceanGroup.visible = currentTheme === 'deep_ocean';

    meadowDetailGroup.visible = !isLowQuality;
    forestDetailGroup.visible = !isLowQuality;
    oceanDetailGroup.visible = !isLowQuality;
  };
  syncVisibility();

  const step = (_dt: number, elapsed: number) => {
    if (currentTheme === 'forest_grove' && !isLowQuality) {
      for (let i = 0; i < leaves.length; i++) {
        const l = leaves[i];
        const cycle = ((elapsed * l.speed + l.phase) % 2.8) / 2.8;
        l.mesh.position.y = l.baseY + 1.6 - cycle * 2.4;
        l.mesh.position.x = l.baseX + Math.sin(elapsed * 1.4 + l.phase) * l.swayAmp;
        l.mesh.position.z = l.baseZ + Math.cos(elapsed * 1.1 + l.phase) * (l.swayAmp * 0.65);
        l.mesh.rotation.x = elapsed * l.spinSpeed;
        l.mesh.rotation.z = Math.sin(elapsed * 2.1 + l.phase) * 0.7;
      }
      return;
    }

    if (currentTheme === 'deep_ocean') {
      for (let i = 0; i < kelps.length; i++) {
        const k = kelps[i];
        k.group.rotation.z = k.baseRotZ + Math.sin(elapsed * k.speed + k.phase) * 0.11;
        k.group.rotation.x = k.baseRotX + Math.cos(elapsed * k.speed * 0.8 + k.phase) * 0.06;
      }
      if (!isLowQuality) {
        for (let i = 0; i < bubbles.length; i++) {
          const b = bubbles[i];
          const span = b.maxY - b.minY;
          const t = ((elapsed * b.speed + b.phase) % span) / span;
          b.mesh.position.y = b.minY + t * span;
          b.mesh.position.x = b.baseX + Math.sin(elapsed * 2.2 + b.phase) * b.wobbleAmp;
          b.mesh.position.z = b.baseZ + Math.cos(elapsed * 1.7 + b.phase) * (b.wobbleAmp * 0.7);
        }
        for (let i = 0; i < seaCreatures.length; i++) {
          const sc = seaCreatures[i];
          const ang = sc.phase + elapsed * sc.speed * sc.direction;
          const x = Math.cos(ang) * sc.orbitRadiusX;
          const z = Math.sin(ang) * sc.orbitRadiusZ - 0.55;
          const dx = -Math.sin(ang) * sc.orbitRadiusX * sc.direction;
          const dz = Math.cos(ang) * sc.orbitRadiusZ * sc.direction;
          sc.group.position.set(x, sc.baseY + Math.sin(elapsed * 1.5 + sc.phase) * sc.bobAmp, z);
          sc.group.rotation.y = Math.atan2(dx, dz);
          if (sc.tail) {
            sc.tail.rotation.z = Math.sin(elapsed * 7.5 + sc.phase) * 0.35;
          }
          if (sc.leftWing && sc.rightWing) {
            const flap = Math.sin(elapsed * 2.6 + sc.phase) * 0.24;
            sc.leftWing.rotation.z = 0.06 + flap;
            sc.rightWing.rotation.z = -0.06 - flap;
          }
        }
      }
    }
  };

  // Run one initial step so animated sea creatures start in valid orbital positions
  step(0, 0);

  return {
    group,
    setTheme(themeId: ArenaThemeId) {
      currentTheme = themeId;
      syncVisibility();
    },
    setLowQuality(low: boolean) {
      isLowQuality = low;
      syncVisibility();
    },
    step,
    dispose() {
      ownedGeos.forEach((g) => g.dispose());
      ownedMats.forEach((m) => m.dispose());
    },
  };
}
