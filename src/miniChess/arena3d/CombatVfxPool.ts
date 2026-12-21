import * as THREE from 'three';
import { gridToWorld } from './BoardAdapter';
import type { CombatVisualEffect } from '../types';

const MAX_BASIC_HIGH = 10;
const MAX_SKILL_HIGH = 6;
const MAX_AOE_HIGH = 3;

const MAX_BASIC_LOW = 6;
const MAX_SKILL_LOW = 3;
const MAX_AOE_LOW = 2;

const DUR_BASIC = 0.28;
const DUR_SKILL = 0.46;
const DUR_AOE = 0.56;

const _vFrom = new THREE.Vector3();
const _vTo = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _vDir = new THREE.Vector3();

interface BasicSlot {
  group: THREE.Group;
  beam: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  proj: THREE.Mesh;
  projMat: THREE.MeshBasicMaterial;
  slash: THREE.Mesh;
  slashMat: THREE.MeshBasicMaterial;
  impact: THREE.Mesh;
  impactMat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  duration: number;
  fx: number;
  fz: number;
  tx: number;
  tz: number;
  dist: number;
  attackAngle: number;
  isMelee: boolean;
}

interface SkillSlot {
  group: THREE.Group;
  beam: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  proj: THREE.Mesh;
  projMat: THREE.MeshBasicMaterial;
  slash: THREE.Mesh;
  slashMat: THREE.MeshBasicMaterial;
  orb: THREE.Mesh;
  orbMat: THREE.MeshBasicMaterial;
  casterAura: THREE.Mesh;
  casterAuraMat: THREE.MeshBasicMaterial;
  targetRing: THREE.Mesh;
  targetRingMat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  duration: number;
  fx: number;
  fz: number;
  tx: number;
  tz: number;
  dist: number;
  attackAngle: number;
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
 * Fixed-size, zero-GC 3D combat VFX pool separated into two explicit render layers:
 * - Ground / aura layer (renderOrder 1-3): caster aura pulses, target rings, AoE ripples UNDER sprites (renderOrder 10).
 * - Aerial / hit layer (renderOrder 14-16): directional slash arcs, traveling projectiles, impact bursts OVER sprites
 *   so VFX never clip into or tint the PNG hero body.
 */
export class CombatVfxPool {
  readonly root: THREE.Group;

  private readonly beamGeo: THREE.BoxGeometry;
  private readonly projGeo: THREE.SphereGeometry;
  private readonly slashArcGeo: THREE.RingGeometry;
  private readonly impactGeo: THREE.OctahedronGeometry;
  private readonly skillRingGeo: THREE.RingGeometry;
  private readonly auraRingGeo: THREE.RingGeometry;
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
    this.beamGeo = new THREE.BoxGeometry(0.05, 0.05, 1);
    this.projGeo = new THREE.SphereGeometry(0.11, 8, 6);
    this.slashArcGeo = new THREE.RingGeometry(0.28, 0.48, 18, 1, -Math.PI * 0.42, Math.PI * 0.84);
    this.impactGeo = new THREE.OctahedronGeometry(0.13, 0);
    this.skillRingGeo = new THREE.RingGeometry(0.22, 0.36, 20);
    this.auraRingGeo = new THREE.RingGeometry(0.32, 0.5, 22);
    this.aoeRingGeo = new THREE.RingGeometry(0.68, 0.96, 24);
    this.aoeDiscGeo = new THREE.CircleGeometry(0.92, 24);

    // Pre-allocate basic attack slots (trail + traveling projectile + oriented slash arc + impact spark)
    for (let i = 0; i < MAX_BASIC_HIGH; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const beamMat = new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(this.beamGeo, beamMat);
      beam.renderOrder = 14;

      const projMat = new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        depthTest: false,
      });
      const proj = new THREE.Mesh(this.projGeo, projMat);
      proj.renderOrder = 15;

      const slashMat = new THREE.MeshBasicMaterial({
        color: '#fde68a',
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
      });
      const slash = new THREE.Mesh(this.slashArcGeo, slashMat);
      slash.renderOrder = 16;

      const impactMat = new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        depthTest: false,
      });
      const impact = new THREE.Mesh(this.impactGeo, impactMat);
      impact.renderOrder = 15;

      group.add(beam, proj, slash, impact);
      this.root.add(group);
      this.basicSlots.push({
        group,
        beam,
        beamMat,
        proj,
        projMat,
        slash,
        slashMat,
        impact,
        impactMat,
        active: false,
        age: 0,
        duration: DUR_BASIC,
        fx: 0,
        fz: 0,
        tx: 0,
        tz: 0,
        dist: 1,
        attackAngle: 0,
        isMelee: false,
      });
    }

    // Pre-allocate skill cast slots (ground caster aura + target ring UNDER sprites; projectile/slash/orb OVER sprites)
    for (let i = 0; i < MAX_SKILL_HIGH; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const casterAuraMat = new THREE.MeshBasicMaterial({
        color: '#fde047',
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const casterAura = new THREE.Mesh(this.auraRingGeo, casterAuraMat);
      casterAura.rotation.x = -Math.PI / 2;
      casterAura.renderOrder = 2;

      const targetRingMat = new THREE.MeshBasicMaterial({
        color: '#a78bfa',
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const targetRing = new THREE.Mesh(this.skillRingGeo, targetRingMat);
      targetRing.rotation.x = -Math.PI / 2;
      targetRing.renderOrder = 3;

      const beamMat = new THREE.MeshBasicMaterial({
        color: '#a78bfa',
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(this.beamGeo, beamMat);
      beam.renderOrder = 14;

      const projMat = new THREE.MeshBasicMaterial({
        color: '#e9d5ff',
        transparent: true,
        opacity: 0.98,
        depthWrite: false,
        depthTest: false,
      });
      const proj = new THREE.Mesh(this.projGeo, projMat);
      proj.renderOrder = 15;

      const slashMat = new THREE.MeshBasicMaterial({
        color: '#f5d0fe',
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
      });
      const slash = new THREE.Mesh(this.slashArcGeo, slashMat);
      slash.renderOrder = 16;

      const orbMat = new THREE.MeshBasicMaterial({
        color: '#c4b5fd',
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        depthTest: false,
      });
      const orb = new THREE.Mesh(this.impactGeo, orbMat);
      orb.renderOrder = 15;

      group.add(casterAura, targetRing, beam, proj, slash, orb);
      this.root.add(group);
      this.skillSlots.push({
        group,
        beam,
        beamMat,
        proj,
        projMat,
        slash,
        slashMat,
        orb,
        orbMat,
        casterAura,
        casterAuraMat,
        targetRing,
        targetRingMat,
        active: false,
        age: 0,
        duration: DUR_SKILL,
        fx: 0,
        fz: 0,
        tx: 0,
        tz: 0,
        dist: 1,
        attackAngle: 0,
      });
    }

    // Pre-allocate AoE splash slots (ground layer UNDER sprites)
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
    let spawnedThisBatch = 0;
    const maxBatch = this.lowQuality ? 5 : 9;

    for (let i = effects.length - 1; i >= 0; i--) {
      if (spawnedThisBatch >= maxBatch) break;
      const fx = effects[i];
      if (this.seenIds.has(fx.id)) continue;
      this.seenIds.add(fx.id);
      this.spawn(fx);
      spawnedThisBatch += 1;
    }

    if (this.seenIds.size > 160) {
      this.seenIds.clear();
      for (let i = 0; i < effects.length; i++) {
        this.seenIds.add(effects[i].id);
      }
    }
  }

  private spawn(fx: CombatVisualEffect): void {
    const fromW = gridToWorld(fx.fromRow, fx.fromCol, 0.52);
    const toW = gridToWorld(fx.toRow, fx.toCol, 0.52);
    _vFrom.set(fromW.x, fromW.y, fromW.z);
    _vTo.set(toW.x, toW.y, toW.z);
    _vDir.subVectors(_vTo, _vFrom);
    const dist = Math.max(0.18, _vDir.length());
    _vMid.addVectors(_vFrom, _vTo).multiplyScalar(0.5);
    const attackAngle = Math.atan2(_vDir.x, _vDir.z);
    const gridDist = Math.hypot(fx.toRow - fx.fromRow, fx.toCol - fx.fromCol);
    const isMelee = gridDist <= 1.55;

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
      slot.fx = fromW.x;
      slot.fz = fromW.z;
      slot.tx = toW.x;
      slot.tz = toW.z;
      slot.dist = dist;
      slot.attackAngle = attackAngle;
      slot.group.visible = true;

      // Ground aura under caster (renderOrder 2)
      slot.casterAura.position.set(fromW.x, 0.045, fromW.z);
      slot.casterAura.scale.setScalar(0.45);
      slot.casterAuraMat.color.set(fx.accentHex);
      slot.casterAuraMat.opacity = 0.9;

      // Ground pulse ring under target (renderOrder 3)
      slot.targetRing.position.set(toW.x, 0.05, toW.z);
      slot.targetRing.scale.setScalar(0.4);
      slot.targetRingMat.color.set(fx.accentHex);
      slot.targetRingMat.opacity = 0.9;

      // Over-sprite trail beam
      slot.beam.position.copy(_vMid);
      slot.beam.lookAt(_vTo);
      slot.beam.scale.set(1.25, 1.25, dist);
      slot.beamMat.color.set(fx.accentHex);
      slot.beamMat.opacity = 0.78;

      // Over-sprite traveling projectile orb
      slot.proj.position.set(fromW.x, 0.56, fromW.z);
      slot.proj.scale.setScalar(1.35);
      slot.projMat.color.set('#ffffff');
      slot.projMat.opacity = 0.98;
      slot.proj.visible = !isMelee;

      // Over-sprite heavy oriented slash arc at target
      slot.slash.position.set(toW.x, 0.58, toW.z);
      slot.slash.rotation.set(-Math.PI * 0.24, attackAngle - Math.PI * 0.5, -0.35);
      slot.slash.scale.setScalar(1.1);
      slot.slashMat.color.set(fx.accentHex);
      slot.slashMat.opacity = 0.95;

      // Impact crystal burst
      slot.orb.position.set(toW.x, 0.54, toW.z);
      slot.orb.scale.setScalar(0.9);
      slot.orbMat.color.set(fx.accentHex);
      slot.orbMat.opacity = 0.95;
      return;
    }

    // Basic attack: melee slash arc + short trail, OR ranged traveling projectile + impact burst
    const cap = this.lowQuality ? MAX_BASIC_LOW : MAX_BASIC_HIGH;
    const slot = this.basicSlots[this.basicCursor % cap];
    this.basicCursor = (this.basicCursor + 1) % cap;

    slot.active = true;
    slot.age = 0;
    slot.duration = DUR_BASIC;
    slot.fx = fromW.x;
    slot.fz = fromW.z;
    slot.tx = toW.x;
    slot.tz = toW.z;
    slot.dist = dist;
    slot.attackAngle = attackAngle;
    slot.isMelee = isMelee;
    slot.group.visible = true;

    slot.beam.position.copy(_vMid);
    slot.beam.lookAt(_vTo);
    slot.beam.scale.set(isMelee ? 0.55 : 0.78, isMelee ? 0.55 : 0.78, dist);
    slot.beamMat.color.set(fx.accentHex);
    slot.beamMat.opacity = isMelee ? 0.42 : 0.74;

    slot.proj.visible = !isMelee;
    slot.proj.position.set(fromW.x, 0.54, fromW.z);
    slot.proj.scale.set(0.85, 0.85, 1.4);
    slot.proj.rotation.set(0, attackAngle, 0);
    slot.projMat.color.set(fx.accentHex);
    slot.projMat.opacity = 0.98;

    slot.slash.visible = isMelee;
    slot.slash.position.set(toW.x, 0.56, toW.z);
    slot.slash.rotation.set(-Math.PI * 0.28, attackAngle - Math.PI * 0.5, -0.45);
    slot.slash.scale.setScalar(0.82);
    slot.slashMat.color.set(fx.accentHex);
    slot.slashMat.opacity = 0.95;

    slot.impact.position.set(toW.x, 0.52, toW.z);
    slot.impact.scale.setScalar(0.6);
    slot.impactMat.color.set(fx.accentHex);
    slot.impactMat.opacity = 0.9;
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

      s.beamMat.opacity = fade * (s.isMelee ? 0.36 : 0.68);
      s.beam.scale.x = (s.isMelee ? 0.55 : 0.78) * (0.45 + fade * 0.55);
      s.beam.scale.y = s.beam.scale.x;

      if (!s.isMelee) {
        const travel = Math.min(1, p * 1.45);
        const arcY = Math.sin(travel * Math.PI) * Math.min(0.55, s.dist * 0.14);
        s.proj.position.set(
          s.fx + (s.tx - s.fx) * travel,
          0.54 + arcY,
          s.fz + (s.tz - s.fz) * travel
        );
        s.projMat.opacity = travel >= 1 ? fade * 0.5 : 0.98;
      } else {
        const sweep = p * 1.25 - 0.5;
        s.slash.rotation.set(-Math.PI * 0.28, s.attackAngle - Math.PI * 0.5, sweep);
        s.slash.scale.setScalar(0.82 + p * 0.58);
        s.slashMat.opacity = Math.sin(Math.min(1, p * 1.1) * Math.PI) * 0.95;
      }

      const hitP = s.isMelee ? p : Math.max(0, (p - 0.38) / 0.62);
      s.impact.visible = hitP > 0;
      s.impact.position.y = 0.52 + hitP * 0.24;
      s.impact.rotation.y += dt * 11;
      s.impact.scale.setScalar(0.55 + hitP * 0.92);
      s.impactMat.opacity = (1 - hitP) * 0.95;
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
      const easeOut = 1 - fade * fade;

      // Ground aura under caster & pulse under target (under sprites)
      s.casterAura.scale.setScalar(0.45 + easeOut * 1.25);
      s.casterAuraMat.opacity = fade * 0.85;
      s.targetRing.scale.setScalar(0.42 + p * 1.55);
      s.targetRingMat.opacity = fade * 0.88;

      // Over-sprite beam, traveling projectile, heavy slash arc & burst
      s.beamMat.opacity = fade * fade * 0.78;
      if (s.proj.visible) {
        const travel = Math.min(1, p * 1.55);
        const arcY = Math.sin(travel * Math.PI) * Math.min(0.75, s.dist * 0.18);
        s.proj.position.set(
          s.fx + (s.tx - s.fx) * travel,
          0.56 + arcY,
          s.fz + (s.tz - s.fz) * travel
        );
        s.proj.scale.setScalar(1.35 * (1 - travel * 0.25));
        s.projMat.opacity = travel >= 1 ? fade * 0.4 : 0.98;
      }

      const hitP = Math.max(0, (p - 0.14) / 0.86);
      const sweep = hitP * 1.45 - 0.55;
      s.slash.visible = hitP > 0;
      s.slash.rotation.set(-Math.PI * 0.24, s.attackAngle - Math.PI * 0.5, sweep);
      s.slash.scale.setScalar(1.0 + hitP * 0.72);
      s.slashMat.opacity = (1 - hitP) * 0.95;

      s.orb.position.y = 0.52 + Math.sin(p * Math.PI) * 0.36;
      s.orb.rotation.y += dt * 13;
      s.orb.scale.setScalar(0.85 + Math.sin(p * Math.PI) * 0.8);
      s.orbMat.opacity = fade * 0.95;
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
      this.basicSlots[i].projMat.dispose();
      this.basicSlots[i].slashMat.dispose();
      this.basicSlots[i].impactMat.dispose();
    }
    for (let i = 0; i < this.skillSlots.length; i++) {
      this.skillSlots[i].beamMat.dispose();
      this.skillSlots[i].projMat.dispose();
      this.skillSlots[i].slashMat.dispose();
      this.skillSlots[i].orbMat.dispose();
      this.skillSlots[i].casterAuraMat.dispose();
      this.skillSlots[i].targetRingMat.dispose();
    }
    for (let i = 0; i < this.aoeSlots.length; i++) {
      this.aoeSlots[i].ringMat.dispose();
      this.aoeSlots[i].discMat.dispose();
    }
    this.beamGeo.dispose();
    this.projGeo.dispose();
    this.slashArcGeo.dispose();
    this.impactGeo.dispose();
    this.skillRingGeo.dispose();
    this.auraRingGeo.dispose();
    this.aoeRingGeo.dispose();
    this.aoeDiscGeo.dispose();
    this.root.parent?.remove(this.root);
    this.basicSlots.length = 0;
    this.skillSlots.length = 0;
    this.aoeSlots.length = 0;
  }
}
