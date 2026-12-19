import * as THREE from 'three';
import { gridToWorld } from './BoardAdapter';
import type { CombatVisualEffect } from '../types';

const MAX_BASIC_HIGH = 10;
const MAX_SKILL_HIGH = 6;
const MAX_AOE_HIGH = 3;

const MAX_BASIC_LOW = 6;
const MAX_SKILL_LOW = 3;
const MAX_AOE_LOW = 2;

const DUR_BASIC = 0.24;
const DUR_SKILL = 0.42;
const DUR_AOE = 0.56;

const _vFrom = new THREE.Vector3();
const _vTo = new THREE.Vector3();
const _vMid = new THREE.Vector3();

interface BasicSlot {
  group: THREE.Group;
  beam: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  impact: THREE.Mesh;
  impactMat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  duration: number;
  tx: number;
  tz: number;
}

interface SkillSlot {
  group: THREE.Group;
  beam: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  orb: THREE.Mesh;
  orbMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  duration: number;
  tx: number;
  tz: number;
}

interface AoeSlot {
  group: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  disc: THREE.Mesh;
  discMat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  duration: number;
}

/**
 * Fixed-size, zero-GC 3D combat VFX pool for `basic`, `skill`, and `aoe_splash`.
 * All geometries and materials are allocated once and reused across ticks.
 */
export class CombatVfxPool {
  readonly root: THREE.Group;

  private readonly beamGeo: THREE.BoxGeometry;
  private readonly impactGeo: THREE.OctahedronGeometry;
  private readonly skillRingGeo: THREE.RingGeometry;
  private readonly aoeRingGeo: THREE.RingGeometry;
  private readonly aoeDiscGeo: THREE.CircleGeometry;

  private readonly basicSlots: BasicSlot[] = [];
  private readonly skillSlots: SkillSlot[] = [];
  private readonly aoeSlots: AoeSlot[] = [];

  private readonly seenIds = new Set<string>();
  private lowQuality = false;
  private basicCursor = 0;
  private skillCursor = 0;
  private aoeCursor = 0;

  constructor(parent: THREE.Group) {
    this.root = new THREE.Group();
    this.root.name = 'combat_vfx_pool';
    parent.add(this.root);

    // Shared geometries (allocated once, disposed on unmount)
    this.beamGeo = new THREE.BoxGeometry(0.055, 0.055, 1);
    this.impactGeo = new THREE.OctahedronGeometry(0.14, 0);
    this.skillRingGeo = new THREE.RingGeometry(0.2, 0.34, 16);
    this.aoeRingGeo = new THREE.RingGeometry(0.68, 0.96, 24);
    this.aoeDiscGeo = new THREE.CircleGeometry(0.92, 24);

    // Pre-allocate basic attack slots
    for (let i = 0; i < MAX_BASIC_HIGH; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const beamMat = new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(this.beamGeo, beamMat);
      beam.renderOrder = 3;

      const impactMat = new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const impact = new THREE.Mesh(this.impactGeo, impactMat);
      impact.renderOrder = 4;

      group.add(beam, impact);
      this.root.add(group);
      this.basicSlots.push({
        group,
        beam,
        beamMat,
        impact,
        impactMat,
        active: false,
        age: 0,
        duration: DUR_BASIC,
        tx: 0,
        tz: 0,
      });
    }

    // Pre-allocate skill cast slots
    for (let i = 0; i < MAX_SKILL_HIGH; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const beamMat = new THREE.MeshBasicMaterial({
        color: '#a78bfa',
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(this.beamGeo, beamMat);
      beam.renderOrder = 3;

      const orbMat = new THREE.MeshBasicMaterial({
        color: '#c4b5fd',
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const orb = new THREE.Mesh(this.impactGeo, orbMat);
      orb.renderOrder = 4;

      const ringMat = new THREE.MeshBasicMaterial({
        color: '#a78bfa',
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(this.skillRingGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.renderOrder = 3;

      group.add(beam, orb, ring);
      this.root.add(group);
      this.skillSlots.push({
        group,
        beam,
        beamMat,
        orb,
        orbMat,
        ring,
        ringMat,
        active: false,
        age: 0,
        duration: DUR_SKILL,
        tx: 0,
        tz: 0,
      });
    }

    // Pre-allocate AoE splash slots
    for (let i = 0; i < MAX_AOE_HIGH; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const ringMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(this.aoeRingGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.renderOrder = 2;

      const discMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const disc = new THREE.Mesh(this.aoeDiscGeo, discMat);
      disc.rotation.x = -Math.PI / 2;
      disc.renderOrder = 1;

      group.add(disc, ring);
      this.root.add(group);
      this.aoeSlots.push({
        group,
        ring,
        ringMat,
        disc,
        discMat,
        active: false,
        age: 0,
        duration: DUR_AOE,
      });
    }
  }

  setLowQuality(low: boolean): void {
    this.lowQuality = low;
    if (low) {
      // Immediately retire overflow slots beyond the low-quality budget
      for (let i = MAX_BASIC_LOW; i < this.basicSlots.length; i++) {
        this.basicSlots[i].active = false;
        this.basicSlots[i].group.visible = false;
      }
      for (let i = MAX_SKILL_LOW; i < this.skillSlots.length; i++) {
        this.skillSlots[i].active = false;
        this.skillSlots[i].group.visible = false;
      }
      for (let i = MAX_AOE_LOW; i < this.aoeSlots.length; i++) {
        this.aoeSlots[i].active = false;
        this.aoeSlots[i].group.visible = false;
      }
    }
  }

  ingestEffects(effects: CombatVisualEffect[]): void {
    if (!effects.length) return;
    // Cap how many new effects we spawn from a single tick snapshot
    let spawnedThisBatch = 0;
    const maxBatch = this.lowQuality ? 5 : 9;

    // Iterate from newest effects back so critical hits/skills remain visible under load
    for (let i = effects.length - 1; i >= 0; i--) {
      if (spawnedThisBatch >= maxBatch) break;
      const fx = effects[i];
      if (this.seenIds.has(fx.id)) continue;
      this.seenIds.add(fx.id);
      this.spawn(fx);
      spawnedThisBatch += 1;
    }

    // Prevent unbounded Set growth during long fights
    if (this.seenIds.size > 160) {
      this.seenIds.clear();
      for (let i = 0; i < effects.length; i++) {
        this.seenIds.add(effects[i].id);
      }
    }
  }

  private spawn(fx: CombatVisualEffect): void {
    const fromW = gridToWorld(fx.fromRow, fx.fromCol, 0.45);
    const toW = gridToWorld(fx.toRow, fx.toCol, 0.45);
    _vFrom.set(fromW.x, fromW.y, fromW.z);
    _vTo.set(toW.x, toW.y, toW.z);
    const dist = Math.max(0.18, _vFrom.distanceTo(_vTo));
    _vMid.addVectors(_vFrom, _vTo).multiplyScalar(0.5);

    if (fx.kind === 'aoe_splash') {
      const cap = this.lowQuality ? MAX_AOE_LOW : MAX_AOE_HIGH;
      const slot = this.aoeSlots[this.aoeCursor % cap];
      this.aoeCursor = (this.aoeCursor + 1) % cap;

      slot.active = true;
      slot.age = 0;
      slot.duration = DUR_AOE;
      slot.group.position.set(toW.x, 0.04, toW.z);
      slot.group.visible = true;
      slot.ringMat.color.set(fx.accentHex);
      slot.discMat.color.set(fx.accentHex);
      slot.ring.scale.setScalar(0.28);
      slot.disc.scale.setScalar(0.28);
      slot.ringMat.opacity = 0.9;
      slot.discMat.opacity = 0.24;
      return;
    }

    if (fx.kind === 'skill') {
      const cap = this.lowQuality ? MAX_SKILL_LOW : MAX_SKILL_HIGH;
      const slot = this.skillSlots[this.skillCursor % cap];
      this.skillCursor = (this.skillCursor + 1) % cap;

      slot.active = true;
      slot.age = 0;
      slot.duration = DUR_SKILL;
      slot.tx = toW.x;
      slot.tz = toW.z;
      slot.group.visible = true;

      slot.beam.position.copy(_vMid);
      slot.beam.lookAt(_vTo);
      slot.beam.scale.set(1.35, 1.35, dist);
      slot.beamMat.color.set(fx.accentHex);
      slot.beamMat.opacity = 0.88;

      slot.orb.position.set(toW.x, 0.52, toW.z);
      slot.orb.scale.setScalar(0.9);
      slot.orbMat.color.set(fx.accentHex);
      slot.orbMat.opacity = 0.95;

      slot.ring.position.set(toW.x, 0.05, toW.z);
      slot.ring.scale.setScalar(0.5);
      slot.ringMat.color.set(fx.accentHex);
      slot.ringMat.opacity = 0.88;
      return;
    }

    // Basic hit streak + spark
    const cap = this.lowQuality ? MAX_BASIC_LOW : MAX_BASIC_HIGH;
    const slot = this.basicSlots[this.basicCursor % cap];
    this.basicCursor = (this.basicCursor + 1) % cap;

    slot.active = true;
    slot.age = 0;
    slot.duration = DUR_BASIC;
    slot.tx = toW.x;
    slot.tz = toW.z;
    slot.group.visible = true;

    slot.beam.position.copy(_vMid);
    slot.beam.lookAt(_vTo);
    slot.beam.scale.set(0.85, 0.85, dist);
    slot.beamMat.color.set(fx.accentHex);
    slot.beamMat.opacity = 0.88;

    slot.impact.position.set(toW.x, 0.48, toW.z);
    slot.impact.scale.setScalar(0.75);
    slot.impactMat.color.set(fx.accentHex);
    slot.impactMat.opacity = 0.92;
  }

  step(rawDt: number): void {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    for (let i = 0; i < this.basicSlots.length; i++) {
      const s = this.basicSlots[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.duration) {
        s.active = false;
        s.group.visible = false;
        continue;
      }
      const p = s.age / s.duration;
      const fade = 1 - p;
      s.beamMat.opacity = fade * 0.82;
      s.beam.scale.x = 0.85 * (0.45 + fade * 0.55);
      s.beam.scale.y = s.beam.scale.x;

      s.impact.position.y = 0.48 + p * 0.22;
      s.impact.rotation.y += dt * 10;
      s.impact.scale.setScalar(0.75 + p * 0.85);
      s.impactMat.opacity = fade * 0.95;
    }

    for (let i = 0; i < this.skillSlots.length; i++) {
      const s = this.skillSlots[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.duration) {
        s.active = false;
        s.group.visible = false;
        continue;
      }
      const p = s.age / s.duration;
      const fade = 1 - p;
      s.beamMat.opacity = fade * fade * 0.85;
      s.orb.position.y = 0.5 + Math.sin(p * Math.PI) * 0.34;
      s.orb.rotation.y += dt * 12;
      s.orb.scale.setScalar(0.85 + Math.sin(p * Math.PI) * 0.75);
      s.orbMat.opacity = fade * 0.95;

      s.ring.scale.setScalar(0.45 + p * 1.45);
      s.ringMat.opacity = fade * 0.85;
    }

    for (let i = 0; i < this.aoeSlots.length; i++) {
      const s = this.aoeSlots[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.duration) {
        s.active = false;
        s.group.visible = false;
        continue;
      }
      const p = s.age / s.duration;
      const easeOut = 1 - (1 - p) * (1 - p);
      const fade = 1 - p;
      const scale = 0.28 + easeOut * 1.12;
      s.ring.scale.setScalar(scale);
      s.disc.scale.setScalar(scale);
      s.ringMat.opacity = fade * 0.88;
      s.discMat.opacity = fade * 0.22;
    }
  }

  reset(): void {
    this.seenIds.clear();
    this.basicCursor = 0;
    this.skillCursor = 0;
    this.aoeCursor = 0;

    for (let i = 0; i < this.basicSlots.length; i++) {
      this.basicSlots[i].active = false;
      this.basicSlots[i].group.visible = false;
    }
    for (let i = 0; i < this.skillSlots.length; i++) {
      this.skillSlots[i].active = false;
      this.skillSlots[i].group.visible = false;
    }
    for (let i = 0; i < this.aoeSlots.length; i++) {
      this.aoeSlots[i].active = false;
      this.aoeSlots[i].group.visible = false;
    }
  }

  dispose(): void {
    this.reset();
    for (let i = 0; i < this.basicSlots.length; i++) {
      this.basicSlots[i].beamMat.dispose();
      this.basicSlots[i].impactMat.dispose();
    }
    for (let i = 0; i < this.skillSlots.length; i++) {
      this.skillSlots[i].beamMat.dispose();
      this.skillSlots[i].orbMat.dispose();
      this.skillSlots[i].ringMat.dispose();
    }
    for (let i = 0; i < this.aoeSlots.length; i++) {
      this.aoeSlots[i].ringMat.dispose();
      this.aoeSlots[i].discMat.dispose();
    }
    this.beamGeo.dispose();
    this.impactGeo.dispose();
    this.skillRingGeo.dispose();
    this.aoeRingGeo.dispose();
    this.aoeDiscGeo.dispose();
    this.root.parent?.remove(this.root);
    this.basicSlots.length = 0;
    this.skillSlots.length = 0;
    this.aoeSlots.length = 0;
  }
}
