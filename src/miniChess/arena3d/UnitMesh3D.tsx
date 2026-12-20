import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  getStarVisualScale,
  getUnitFacingYaw,
  getUnitPalette3D,
  gridToWorld,
  STAR_RIM_HEX,
} from './BoardAdapter';
import { arena3dCache, sharedUnitGeos } from './sharedResources';
import type { HeroId, SpecialUnitId, StarLevel, UnitTeam } from '../types';

export interface UnitMesh3DSpec {
  uid: string;
  heroId: HeroId;
  team: UnitTeam;
  star: StarLevel;
  row: number;
  col: number;
  specialKind?: SpecialUnitId;
  isBoss?: boolean;
  isSummonedMinion?: boolean;
}

/**
 * Extension point for Phase 3 lightweight .glb model overrides.
 * When a model slot provides a factory returning a cloned GLTF scene group,
 * createUnitMesh3D mounts it onto the same grounded team pedestal & star rig.
 */
export type UnitModelOverrideMap = Partial<
  Record<HeroId | SpecialUnitId, () => THREE.Group>
>;

function makeToonMesh(
  geo: THREE.BufferGeometry,
  hex: string,
  castShadow: boolean,
  emissive?: string,
  emissiveIntensity?: number
): THREE.Mesh {
  const mat = arena3dCache.getToonMaterial(hex, { emissive, emissiveIntensity });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

function makeStarCluster(star: StarLevel): THREE.Group {
  const starGroup = new THREE.Group();
  starGroup.name = 'star_crest';
  const mat = arena3dCache.getStandardMaterial(STAR_RIM_HEX[star], 0.28, 0.82);

  if (star === 3) {
    const crown = new THREE.Mesh(sharedUnitGeos.starCrown(), mat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.085;
    starGroup.add(crown);
  }

  const pipGeo = sharedUnitGeos.starPip();
  const count = star;
  const spread = 0.14;
  for (let i = 0; i < count; i++) {
    const pip = new THREE.Mesh(pipGeo, mat);
    pip.position.set((i - (count - 1) / 2) * spread, 0.095, 0.34);
    pip.scale.setScalar(star === 3 ? 1.15 : 0.95);
    starGroup.add(pip);
  }

  return starGroup;
}

function buildSpecialUnitBody(
  specialKind: SpecialUnitId,
  primaryHex: string,
  secondaryHex: string,
  accentHex: string,
  castShadow: boolean
): THREE.Group {
  const body = new THREE.Group();

  if (specialKind === 'archer_tower') {
    const shaft = makeToonMesh(sharedUnitGeos.towerShaft(), primaryHex, castShadow);
    shaft.position.y = 0.33;
    body.add(shaft);

    const deck = makeToonMesh(sharedUnitGeos.towerDeck(), secondaryHex, castShadow);
    deck.position.y = 0.63;
    body.add(deck);

    // 4 crenellated stone battlements around the parapet
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const merlon = makeToonMesh(sharedUnitGeos.towerMerlon(), primaryHex, castShadow);
      merlon.position.set(Math.cos(a) * 0.24, 0.72, Math.sin(a) * 0.24);
      body.add(merlon);
    }

    const roof = makeToonMesh(sharedUnitGeos.towerRoof(), '#7c2d12', castShadow);
    roof.position.y = 0.88;
    body.add(roof);

    const beacon = makeToonMesh(
      sharedUnitGeos.crystal(),
      accentHex,
      false,
      accentHex,
      0.55
    );
    beacon.scale.setScalar(0.68);
    beacon.position.y = 1.07;
    body.add(beacon);

    // Arrow slit visor on front
    const slit = makeToonMesh(sharedUnitGeos.blade(), '#1c1917', false);
    slit.scale.set(0.9, 0.42, 0.4);
    slit.position.set(0, 0.4, 0.25);
    body.add(slit);
    return body;
  }

  if (specialKind === 'creep_boss') {
    const torso = makeToonMesh(sharedUnitGeos.torsoBroad(), primaryHex, castShadow);
    torso.scale.set(1.38, 1.32, 1.25);
    torso.position.y = 0.42;
    body.add(torso);

    const core = makeToonMesh(sharedUnitGeos.crystal(), accentHex, false, accentHex, 0.65);
    core.scale.setScalar(0.95);
    core.position.set(0, 0.44, 0.2);
    body.add(core);

    const head = makeToonMesh(sharedUnitGeos.headFacet(), secondaryHex, castShadow);
    head.scale.setScalar(1.22);
    head.position.y = 0.84;
    body.add(head);

    for (const side of [-1, 1]) {
      const shoulder = makeToonMesh(sharedUnitGeos.shoulderPad(), secondaryHex, castShadow);
      shoulder.scale.setScalar(1.35);
      shoulder.position.set(side * 0.34, 0.64, 0);
      body.add(shoulder);

      const horn = makeToonMesh(sharedUnitGeos.hornCone(), accentHex, castShadow);
      horn.position.set(side * 0.16, 1.05, 0.02);
      horn.rotation.z = -side * 0.42;
      horn.scale.setScalar(1.2);
      body.add(horn);

      const eye = makeToonMesh(sharedUnitGeos.eyeDot(), '#fef08a', false, '#f59e0b', 0.9);
      eye.position.set(side * 0.075, 0.86, 0.17);
      body.add(eye);
    }
    return body;
  }

  if (specialKind === 'creep_boar') {
    const torso = makeToonMesh(sharedUnitGeos.torsoRound(), primaryHex, castShadow);
    torso.rotation.x = Math.PI / 2;
    torso.scale.set(1.12, 1.15, 0.92);
    torso.position.y = 0.32;
    body.add(torso);

    const snout = makeToonMesh(sharedUnitGeos.snout(), secondaryHex, castShadow);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.28, 0.26);
    body.add(snout);

    for (const side of [-1, 1]) {
      const tusk = makeToonMesh(sharedUnitGeos.spikeSmall(), accentHex, castShadow);
      tusk.rotation.x = Math.PI / 2.6;
      tusk.rotation.z = -side * 0.35;
      tusk.position.set(side * 0.11, 0.24, 0.3);
      body.add(tusk);

      const eye = makeToonMesh(sharedUnitGeos.eyeDot(), '#1c1917', false);
      eye.position.set(side * 0.1, 0.4, 0.16);
      body.add(eye);
    }

    for (let i = 0; i < 3; i++) {
      const ridge = makeToonMesh(sharedUnitGeos.spikeSmall(), secondaryHex, castShadow);
      ridge.position.set(0, 0.5, 0.1 - i * 0.12);
      body.add(ridge);
    }
    return body;
  }

  if (specialKind === 'creep_imp') {
    const torso = makeToonMesh(sharedUnitGeos.torsoRound(), primaryHex, castShadow);
    torso.scale.set(0.78, 0.72, 0.78);
    torso.position.y = 0.25;
    body.add(torso);

    const head = makeToonMesh(sharedUnitGeos.headSphere(), primaryHex, castShadow);
    head.scale.setScalar(0.86);
    head.position.y = 0.49;
    body.add(head);

    for (const side of [-1, 1]) {
      const horn = makeToonMesh(sharedUnitGeos.hornCone(), accentHex, castShadow);
      horn.scale.setScalar(0.72);
      horn.position.set(side * 0.1, 0.65, 0);
      horn.rotation.z = -side * 0.35;
      body.add(horn);

      const eye = makeToonMesh(sharedUnitGeos.eyeDot(), '#fde047', false, '#f97316', 0.8);
      eye.position.set(side * 0.055, 0.51, 0.13);
      body.add(eye);
    }

    const tail = makeToonMesh(sharedUnitGeos.tailCone(), secondaryHex, castShadow);
    tail.rotation.x = -Math.PI / 2.2;
    tail.position.set(0, 0.2, -0.18);
    body.add(tail);
    return body;
  }

  if (specialKind === 'summon_beetle') {
    const shell = makeToonMesh(sharedUnitGeos.beetleShell(), primaryHex, castShadow);
    shell.scale.set(0.92, 0.58, 1.08);
    shell.position.y = 0.24;
    body.add(shell);

    const crest = makeToonMesh(sharedUnitGeos.hornCone(), accentHex, castShadow);
    crest.rotation.x = Math.PI / 2.8;
    crest.scale.set(0.8, 0.8, 0.8);
    crest.position.set(0, 0.28, 0.28);
    body.add(crest);

    for (const side of [-1, 1]) {
      const wingCase = makeToonMesh(sharedUnitGeos.wing(), secondaryHex, castShadow);
      wingCase.scale.set(0.55, 0.9, 1.15);
      wingCase.position.set(side * 0.11, 0.35, -0.02);
      body.add(wingCase);
    }
    return body;
  }

  if (specialKind === 'summon_tadpole') {
    const head = makeToonMesh(sharedUnitGeos.headSphere(), primaryHex, castShadow);
    head.scale.set(1.12, 0.9, 1.12);
    head.position.set(0, 0.26, 0.05);
    body.add(head);

    const tail = makeToonMesh(sharedUnitGeos.tailCone(), secondaryHex, castShadow);
    tail.rotation.x = -Math.PI / 2;
    tail.position.set(0, 0.24, -0.2);
    body.add(tail);

    for (const side of [-1, 1]) {
      const gill = makeToonMesh(sharedUnitGeos.spikeSmall(), accentHex, castShadow);
      gill.rotation.z = side * Math.PI / 2.2;
      gill.scale.setScalar(0.75);
      gill.position.set(side * 0.19, 0.27, 0.02);
      body.add(gill);

      const eye = makeToonMesh(sharedUnitGeos.eyeDot(), '#fef9c3', false);
      eye.position.set(side * 0.08, 0.31, 0.19);
      body.add(eye);
    }
    return body;
  }

  // summon_crow
  const torso = makeToonMesh(sharedUnitGeos.torsoRound(), primaryHex, castShadow);
  torso.scale.set(0.76, 0.72, 0.85);
  torso.position.y = 0.34;
  body.add(torso);

  const head = makeToonMesh(sharedUnitGeos.headSphere(), secondaryHex, castShadow);
  head.scale.setScalar(0.78);
  head.position.set(0, 0.54, 0.06);
  body.add(head);

  const beak = makeToonMesh(sharedUnitGeos.hornCone(), '#f59e0b', castShadow);
  beak.rotation.x = Math.PI / 2;
  beak.scale.set(0.62, 0.75, 0.62);
  beak.position.set(0, 0.52, 0.2);
  body.add(beak);

  for (const side of [-1, 1]) {
    const wing = makeToonMesh(sharedUnitGeos.wing(), accentHex, castShadow);
    wing.rotation.z = side * 0.28;
    wing.position.set(side * 0.22, 0.39, -0.02);
    body.add(wing);
  }
  return body;
}

function buildHeroRoleBody(
  heroId: HeroId,
  role: string,
  primaryHex: string,
  secondaryHex: string,
  accentHex: string,
  castShadow: boolean
): THREE.Group {
  const body = new THREE.Group();

  const isHeavy = role === 'defender' || role === 'bruiser' || heroId === 'gorilla' || heroId === 'kodiak' || heroId === 'orangutan';
  const isFlyer =
    heroId === 'phoenix' ||
    heroId === 'falcon' ||
    heroId === 'swallow' ||
    heroId === 'owl' ||
    heroId === 'sylph' ||
    heroId === 'griffin' ||
    heroId === 'drake' ||
    heroId === 'raven';
  const hasShell =
    heroId === 'turtle' || heroId === 'armadillo' || heroId === 'beetle';
  const hasEars =
    heroId === 'wolf' ||
    heroId === 'lynx' ||
    heroId === 'kitsune' ||
    heroId === 'badger' ||
    heroId === 'kodiak' ||
    heroId === 'gorilla' ||
    heroId === 'orangutan';

  // Grounded stance boots sitting flush on pedestal top (y ~ 0.1)
  for (const side of [-1, 1]) {
    const boot = makeToonMesh(sharedUnitGeos.boot(), '#27201a', castShadow);
    boot.position.set(side * 0.115, 0.145, 0.03);
    body.add(boot);
  }

  // Layered torso + armored belt sash + chest plate accent
  const torso = makeToonMesh(
    isHeavy ? sharedUnitGeos.torsoBroad() : sharedUnitGeos.torsoRound(),
    primaryHex,
    castShadow
  );
  torso.position.y = 0.35;
  if (role === 'assassin') {
    torso.scale.set(0.84, 0.96, 0.84);
  } else if (heroId === 'kodiak' || heroId === 'gorilla' || heroId === 'orangutan') {
    torso.scale.set(1.18, 1.08, 1.08);
  } else if (hasShell) {
    torso.scale.set(1.06, 0.9, 1.02);
  }
  body.add(torso);

  const belt = makeToonMesh(sharedUnitGeos.belt(), secondaryHex, castShadow);
  belt.position.y = 0.24;
  belt.scale.set(isHeavy ? 1.08 : 0.92, 1, isHeavy ? 1.02 : 0.92);
  body.add(belt);

  const chest = makeToonMesh(sharedUnitGeos.chestPlate(), accentHex, castShadow);
  chest.position.set(0, 0.38, isHeavy ? 0.13 : 0.155);
  chest.scale.set(isHeavy ? 1.0 : 0.72, isHeavy ? 0.95 : 0.75, 0.75);
  body.add(chest);

  // Expressive head + glowing eyes facing +Z
  const head = makeToonMesh(
    role === 'mage' || heroId === 'golem'
      ? sharedUnitGeos.headFacet()
      : sharedUnitGeos.headSphere(),
    secondaryHex,
    castShadow
  );
  head.position.y = isHeavy ? 0.67 : 0.66;
  head.scale.setScalar(heroId === 'kodiak' || heroId === 'gorilla' ? 1.08 : 1.0);
  body.add(head);

  const headY = head.position.y;
  for (const side of [-1, 1]) {
    const eye = makeToonMesh(
      sharedUnitGeos.eyeDot(),
      '#fef9c3',
      false,
      role === 'mage' || heroId === 'phoenix' || heroId === 'drake' ? accentHex : undefined,
      0.55
    );
    eye.position.set(side * 0.062, headY + 0.015, 0.148);
    body.add(eye);
  }

  // Hero-specific ears / horns / snout / beak / gills
  if (hasEars) {
    for (const side of [-1, 1]) {
      const ear = makeToonMesh(
        heroId === 'wolf' || heroId === 'kitsune' || heroId === 'lynx'
          ? sharedUnitGeos.earFin()
          : sharedUnitGeos.shoulderPad(),
        heroId === 'kitsune' ? '#facc15' : primaryHex,
        castShadow
      );
      ear.scale.setScalar(
        heroId === 'wolf' || heroId === 'kitsune' || heroId === 'lynx' ? 0.95 : 0.52
      );
      ear.position.set(side * 0.125, headY + 0.13, -0.01);
      ear.rotation.z = -side * 0.25;
      body.add(ear);
    }
    const snout = makeToonMesh(sharedUnitGeos.snout(), primaryHex, castShadow);
    snout.rotation.x = Math.PI / 2;
    snout.scale.set(0.75, 0.72, 0.65);
    snout.position.set(0, headY - 0.04, 0.14);
    body.add(snout);
  } else if (heroId === 'axolotl') {
    for (const side of [-1, 1]) {
      for (const tilt of [-0.25, 0.25]) {
        const gill = makeToonMesh(sharedUnitGeos.spikeSmall(), '#f472b6', false, '#f472b6', 0.35);
        gill.rotation.z = side * (Math.PI / 2.2 + tilt);
        gill.position.set(side * 0.19, headY + tilt * 0.18, 0.01);
        gill.scale.setScalar(0.88);
        body.add(gill);
      }
    }
  } else if (heroId === 'drake' || heroId === 'basilisk' || heroId === 'salamander') {
    for (const side of [-1, 1]) {
      const horn = makeToonMesh(sharedUnitGeos.hornCone(), '#fbbf24', castShadow);
      horn.position.set(side * 0.11, headY + 0.15, -0.02);
      horn.rotation.z = -side * 0.45;
      horn.rotation.x = -0.25;
      horn.scale.setScalar(heroId === 'drake' ? 1.05 : 0.78);
      body.add(horn);
    }
  } else if (heroId === 'phoenix' || heroId === 'falcon' || heroId === 'swallow' || heroId === 'owl' || heroId === 'griffin' || heroId === 'raven' || heroId === 'peacock') {
    const beak = makeToonMesh(sharedUnitGeos.hornCone(), '#f59e0b', castShadow);
    beak.rotation.x = Math.PI / 2;
    beak.scale.set(0.55, 0.72, 0.55);
    beak.position.set(0, headY - 0.02, 0.175);
    body.add(beak);
    if (heroId === 'griffin' || heroId === 'phoenix' || heroId === 'falcon' || heroId === 'peacock') {
      const crest = makeToonMesh(
        sharedUnitGeos.plume(),
        heroId === 'phoenix' ? '#fb923c' : heroId === 'peacock' ? '#facc15' : accentHex,
        false,
        heroId === 'phoenix' ? '#f97316' : heroId === 'peacock' ? '#ec4899' : undefined,
        0.55
      );
      crest.position.set(0, headY + 0.18, -0.04);
      crest.rotation.x = -0.45;
      body.add(crest);
    }
  } else if (heroId === 'chameleon' || heroId === 'toad') {
    const crest = makeToonMesh(sharedUnitGeos.earFin(), accentHex, castShadow);
    crest.position.set(0, headY + 0.15, -0.02);
    crest.scale.set(1.1, 0.85, 1.3);
    crest.rotation.x = -0.35;
    body.add(crest);
  }

  // Back silhouette: carapace shell / wings / cape / multi-tail
  if (hasShell) {
    const dome = makeToonMesh(sharedUnitGeos.shellDome(), accentHex, castShadow);
    dome.rotation.x = -Math.PI / 2.2;
    dome.scale.set(1.06, 0.8, 1.12);
    dome.position.set(0, 0.36, -0.14);
    body.add(dome);
  } else if (isFlyer) {
    for (const side of [-1, 1]) {
      const wing = makeToonMesh(
        sharedUnitGeos.wing(),
        heroId === 'phoenix' ? '#fb923c' : heroId === 'raven' ? '#475569' : accentHex,
        castShadow,
        heroId === 'phoenix' ? '#f97316' : undefined,
        heroId === 'phoenix' ? 0.45 : 0
      );
      wing.scale.set(heroId === 'phoenix' || heroId === 'drake' || heroId === 'griffin' ? 1.45 : 1.18, 0.95, 1.15);
      wing.rotation.z = side * 0.38;
      wing.rotation.y = -side * 0.25;
      wing.position.set(side * 0.29, 0.46, -0.12);
      body.add(wing);
    }
  } else {
    const cape = makeToonMesh(sharedUnitGeos.cape(), secondaryHex, castShadow);
    cape.position.set(0, 0.36, -0.16);
    cape.rotation.x = 0.18;
    cape.scale.set(isHeavy ? 1.1 : 0.92, role === 'assassin' ? 1.15 : 0.95, 1);
    body.add(cape);
  }

  if (heroId === 'kitsune') {
    for (const idx of [-1, 0, 1]) {
      const tail = makeToonMesh(sharedUnitGeos.tailCone(), '#fef08a', false, '#f59e0b', 0.45);
      tail.position.set(idx * 0.12, 0.29, -0.24);
      tail.rotation.x = -Math.PI / 2.6;
      tail.rotation.z = idx * 0.4;
      tail.scale.set(1.15, 1.25, 1.15);
      body.add(tail);
    }
  } else if (heroId === 'peacock') {
    const fanSpecs: Array<{ x: number; rotZ: number; hex: string }> = [
      { x: -0.18, rotZ: -0.55, hex: '#38bdf8' },
      { x: 0, rotZ: 0, hex: '#facc15' },
      { x: 0.18, rotZ: 0.55, hex: '#ec4899' },
    ];
    for (const spec of fanSpecs) {
      const feather = makeToonMesh(sharedUnitGeos.wing(), spec.hex, castShadow, spec.hex, 0.35);
      feather.position.set(spec.x, 0.46, -0.22);
      feather.rotation.z = spec.rotZ;
      feather.rotation.x = -0.24;
      feather.scale.set(0.95, 1.35, 0.72);
      body.add(feather);
    }
  } else if (heroId === 'salamander' || heroId === 'drake' || heroId === 'basilisk' || heroId === 'chameleon' || heroId === 'wolf') {
    const tail = makeToonMesh(sharedUnitGeos.tailCone(), accentHex, castShadow);
    tail.position.set(0, 0.23, -0.24);
    tail.rotation.x = -Math.PI / 2.3;
    tail.scale.set(1.0, 1.15, 1.0);
    body.add(tail);
  }

  // Magical halo for radiant/arcane archetypes
  if (heroId === 'phoenix' || heroId === 'sylph' || heroId === 'golem' || heroId === 'griffin') {
    const halo = new THREE.Mesh(
      sharedUnitGeos.haloRing(),
      arena3dCache.getBasicMaterial(
        heroId === 'phoenix' || heroId === 'griffin' ? '#fde047' : accentHex,
        0.78,
        false
      )
    );
    halo.position.set(0, headY + 0.04, -0.15);
    halo.scale.setScalar(heroId === 'golem' ? 1.15 : 0.88);
    body.add(halo);
  }

  // Role-defining weapons, shields, hats & shoulders
  if (role === 'defender') {
    const shield = makeToonMesh(sharedUnitGeos.shieldPlate(), accentHex, castShadow);
    shield.position.set(-0.25, 0.36, 0.16);
    shield.rotation.y = 0.36;
    body.add(shield);

    const bossEmblem = makeToonMesh(sharedUnitGeos.crystal(), '#fde047', false, '#f59e0b', 0.45);
    bossEmblem.scale.setScalar(0.55);
    bossEmblem.position.set(-0.27, 0.36, 0.2);
    body.add(bossEmblem);
  } else if (role === 'bruiser') {
    for (const side of [-1, 1]) {
      const shoulder = makeToonMesh(sharedUnitGeos.shoulderPad(), accentHex, castShadow);
      shoulder.scale.setScalar(1.18);
      shoulder.position.set(side * 0.27, 0.48, 0.01);
      body.add(shoulder);
    }
    const fist = makeToonMesh(sharedUnitGeos.blade(), '#cbd5e1', castShadow);
    fist.scale.set(1.25, 0.58, 1.3);
    fist.position.set(0.28, 0.32, 0.15);
    fist.rotation.x = 0.45;
    body.add(fist);
  } else if (role === 'swordsman') {
    const blade = makeToonMesh(sharedUnitGeos.blade(), '#f1f5f9', castShadow);
    blade.position.set(0.26, 0.5, 0.1);
    blade.rotation.z = -0.22;
    blade.rotation.x = 0.24;
    blade.scale.set(1.05, 1.18, 1.0);
    body.add(blade);

    const guard = makeToonMesh(sharedUnitGeos.bladeGuard(), '#f59e0b', castShadow);
    guard.position.set(0.22, 0.33, 0.06);
    guard.rotation.z = -0.22;
    body.add(guard);
  } else if (role === 'marksman') {
    const bow = makeToonMesh(sharedUnitGeos.wing(), accentHex, castShadow);
    bow.scale.set(1.3, 0.95, 0.45);
    bow.position.set(0.24, 0.4, 0.17);
    bow.rotation.z = Math.PI / 2;
    body.add(bow);

    const quiver = makeToonMesh(sharedUnitGeos.quiver(), '#78350f', castShadow);
    quiver.position.set(-0.14, 0.44, -0.17);
    quiver.rotation.z = 0.35;
    body.add(quiver);
  } else if (role === 'mage') {
    if (heroId !== 'phoenix' && heroId !== 'golem' && heroId !== 'drake') {
      const brim = makeToonMesh(sharedUnitGeos.hatBrim(), secondaryHex, castShadow);
      brim.position.y = headY + 0.12;
      body.add(brim);

      const hat = makeToonMesh(sharedUnitGeos.hornCone(), accentHex, castShadow);
      hat.scale.set(1.45, 1.38, 1.45);
      hat.position.y = headY + 0.25;
      hat.rotation.z = 0.12;
      body.add(hat);
    }

    const staff = makeToonMesh(sharedUnitGeos.staffShaft(), '#78350f', castShadow);
    staff.position.set(0.26, 0.44, 0.12);
    staff.rotation.z = -0.1;
    body.add(staff);

    const orb = makeToonMesh(sharedUnitGeos.crystal(), accentHex, false, accentHex, 0.72);
    orb.scale.setScalar(0.76);
    orb.position.set(0.29, 0.78, 0.12);
    body.add(orb);
  } else if (role === 'assassin') {
    for (const side of [-1, 1]) {
      const dagger = makeToonMesh(sharedUnitGeos.blade(), accentHex, castShadow);
      dagger.scale.set(0.76, heroId === 'mantis' ? 0.96 : 0.7, 0.76);
      dagger.position.set(side * 0.23, 0.33, 0.15);
      dagger.rotation.x = 0.58;
      dagger.rotation.z = side * (heroId === 'mantis' ? -0.3 : 0.12);
      body.add(dagger);
    }
  }

  return body;
}

/**
 * Builds a complete bottom-center-grounded cel-shaded 3D unit group
 * (contact shadow + team pedestal + star tier crest + composite body).
 */
export function createUnitMesh3D(
  spec: UnitMesh3DSpec,
  castShadow = true,
  overrides?: UnitModelOverrideMap
): THREE.Group {
  const root = new THREE.Group();
  root.name = `unit_${spec.uid}`;
  root.userData = {
    uid: spec.uid,
    heroId: spec.heroId,
    team: spec.team,
    star: spec.star,
    specialKind: spec.specialKind,
    isSummonedMinion: Boolean(spec.isSummonedMinion),
    bobSeed: (spec.uid.charCodeAt(spec.uid.length - 1) || 1) * 0.7,
  };

  const pal = getUnitPalette3D(spec.heroId, spec.team, spec.specialKind);

  // Soft radial contact shadow grounded just above the tile face
  const shadow = new THREE.Mesh(
    sharedUnitGeos.contactShadow(),
    arena3dCache.getContactShadowMaterial()
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  root.add(shadow);

  // Double-stepped team pedestal with crisp metallic rim for instant team readability
  const pedestal = makeToonMesh(sharedUnitGeos.pedestalBase(), pal.pedestalHex, castShadow);
  pedestal.position.y = 0.045;
  root.add(pedestal);

  const pedStep = makeToonMesh(sharedUnitGeos.pedestalStep(), pal.secondaryHex, castShadow);
  pedStep.position.y = 0.088;
  root.add(pedStep);

  const rim = new THREE.Mesh(
    sharedUnitGeos.pedestalRim(),
    arena3dCache.getStandardMaterial(pal.pedestalRimHex, 0.26, 0.72)
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.095;
  root.add(rim);

  root.add(makeStarCluster(spec.star));

  // Swappable model slot (uses override .glb factory if registered in Fase 4)
  const overrideKey = spec.specialKind ?? spec.heroId;
  const overrideFactory = overrides?.[overrideKey];
  const body = overrideFactory
    ? overrideFactory()
    : spec.specialKind
      ? buildSpecialUnitBody(
          spec.specialKind,
          pal.primaryHex,
          pal.secondaryHex,
          pal.accentHex,
          castShadow
        )
      : buildHeroRoleBody(
          spec.heroId,
          pal.role,
          pal.primaryHex,
          pal.secondaryHex,
          pal.accentHex,
          castShadow
        );

  const starScale = getStarVisualScale(spec.star) * (spec.isSummonedMinion ? 0.76 : 1);
  body.scale.setScalar(starScale);
  body.name = 'unit_body';
  root.add(body);

  const world = gridToWorld(spec.row, spec.col);
  root.position.set(world.x, world.y, world.z);
  root.rotation.y = getUnitFacingYaw(spec.team);

  return root;
}

/**
 * Updates an existing unit mesh's grid position, facing, and star tier crest
 * without recreating body geometry or materials.
 */
export function updateUnitMesh3D(group: THREE.Group, spec: UnitMesh3DSpec): void {
  const world = gridToWorld(spec.row, spec.col);
  group.position.set(world.x, world.y, world.z);
  group.rotation.y = getUnitFacingYaw(spec.team);
  group.userData.isSummonedMinion = Boolean(spec.isSummonedMinion);

  if (group.userData.star !== spec.star) {
    const oldCrest = group.getObjectByName('star_crest');
    if (oldCrest) group.remove(oldCrest);
    group.add(makeStarCluster(spec.star));
    const body = group.getObjectByName('unit_body');
    if (body) {
      const starScale = getStarVisualScale(spec.star) * (spec.isSummonedMinion ? 0.76 : 1);
      body.scale.setScalar(starScale);
    }
    group.userData.star = spec.star;
  }
}

export interface UnitMesh3DProps {
  parentGroupRef: React.RefObject<THREE.Group | null>;
  spec: UnitMesh3DSpec;
  castShadow?: boolean;
  overrides?: UnitModelOverrideMap;
}

/**
 * Declarative React wrapper that mounts/syncs a single UnitMesh3D inside a
 * shared Three.js parent group without triggering WebGL renderer rebuilds.
 */
export const UnitMesh3D: React.FC<UnitMesh3DProps> = ({
  parentGroupRef,
  spec,
  castShadow = true,
  overrides,
}) => {
  const meshRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const parent = parentGroupRef.current;
    if (!parent) return;
    arena3dCache.acquire();
    const group = createUnitMesh3D(spec, castShadow, overrides);
    meshRef.current = group;
    parent.add(group);
    return () => {
      parent.remove(group);
      meshRef.current = null;
      arena3dCache.release();
    };
  }, [parentGroupRef, spec.uid, spec.heroId, spec.specialKind, spec.team, castShadow, overrides]);

  useEffect(() => {
    if (meshRef.current) {
      updateUnitMesh3D(meshRef.current, spec);
    }
  }, [spec.row, spec.col, spec.star, spec.team, spec.isSummonedMinion]);

  return null;
};
