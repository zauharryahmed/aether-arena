import * as THREE from 'three';

/**
 * Lightweight shared geometry, material, and cel-shading gradient cache for the
 * 3D chess board and composite unit meshes. Uses ref-counting so GPU resources
 * are reused across all units and cleanly disposed when no 3D canvas is mounted.
 */
class Arena3DResourceCache {
  private refCount = 0;
  private toonGradient: THREE.DataTexture | null = null;
  private contactShadowTex: THREE.CanvasTexture | null = null;
  private contactShadowMat: THREE.MeshBasicMaterial | null = null;
  private geometries = new Map<string, THREE.BufferGeometry>();
  private toonMaterials = new Map<string, THREE.MeshToonMaterial>();
  private stdMaterials = new Map<string, THREE.MeshStandardMaterial>();
  private basicMaterials = new Map<string, THREE.MeshBasicMaterial>();

  acquire(): void {
    this.refCount += 1;
  }

  release(): void {
    this.refCount = Math.max(0, this.refCount - 1);
    if (this.refCount === 0) {
      this.disposeAll();
    }
  }

  getToonGradient(): THREE.DataTexture {
    if (!this.toonGradient) {
      const steps = new Uint8Array([96, 178, 255]);
      const tex = new THREE.DataTexture(steps, 3, 1, THREE.RedFormat);
      tex.minFilter = THREE.NearestFilter;
      tex.magFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      this.toonGradient = tex;
    }
    return this.toonGradient;
  }

  getContactShadowMaterial(): THREE.MeshBasicMaterial {
    if (this.contactShadowMat) return this.contactShadowMat;
    if (!this.contactShadowTex && typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
        grad.addColorStop(0, 'rgba(18, 14, 10, 0.55)');
        grad.addColorStop(0.55, 'rgba(18, 14, 10, 0.25)');
        grad.addColorStop(1, 'rgba(18, 14, 10, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.contactShadowTex = tex;
    }
    this.contactShadowMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex ?? undefined,
      color: this.contactShadowTex ? '#ffffff' : '#120e0a',
      transparent: true,
      opacity: this.contactShadowTex ? 0.9 : 0.28,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    return this.contactShadowMat;
  }

  getGeometry(key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry {
    let geo = this.geometries.get(key);
    if (!geo) {
      geo = factory();
      this.geometries.set(key, geo);
    }
    return geo;
  }

  getToonMaterial(hex: string, opts?: { emissive?: string; emissiveIntensity?: number }): THREE.MeshToonMaterial {
    const key = `${hex}|${opts?.emissive ?? ''}|${opts?.emissiveIntensity ?? 0}`;
    let mat = this.toonMaterials.get(key);
    if (!mat) {
      mat = new THREE.MeshToonMaterial({
        color: hex,
        gradientMap: this.getToonGradient(),
        ...(opts?.emissive
          ? {
              emissive: new THREE.Color(opts.emissive),
              emissiveIntensity: opts.emissiveIntensity ?? 0.35,
            }
          : {}),
      });
      this.toonMaterials.set(key, mat);
    }
    return mat;
  }

  getStandardMaterial(
    hex: string,
    roughness = 0.35,
    metalness = 0.72
  ): THREE.MeshStandardMaterial {
    const key = `${hex}|${roughness}|${metalness}`;
    let mat = this.stdMaterials.get(key);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color: hex,
        roughness,
        metalness,
      });
      this.stdMaterials.set(key, mat);
    }
    return mat;
  }

  getBasicMaterial(
    hex: string,
    opacity = 1,
    polygonOffset = false
  ): THREE.MeshBasicMaterial {
    const key = `${hex}|${opacity}|${polygonOffset ? 1 : 0}`;
    let mat = this.basicMaterials.get(key);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity >= 1,
        ...(polygonOffset
          ? {
              polygonOffset: true,
              polygonOffsetFactor: -1,
              polygonOffsetUnits: -1,
            }
          : {}),
      });
      this.basicMaterials.set(key, mat);
    }
    return mat;
  }

  disposeAll(): void {
    this.geometries.forEach((g) => g.dispose());
    this.geometries.clear();
    this.toonMaterials.forEach((m) => m.dispose());
    this.toonMaterials.clear();
    this.stdMaterials.forEach((m) => m.dispose());
    this.stdMaterials.clear();
    this.basicMaterials.forEach((m) => m.dispose());
    this.basicMaterials.clear();
    if (this.toonGradient) {
      this.toonGradient.dispose();
      this.toonGradient = null;
    }
    if (this.contactShadowMat) {
      this.contactShadowMat.dispose();
      this.contactShadowMat = null;
    }
    if (this.contactShadowTex) {
      this.contactShadowTex.dispose();
      this.contactShadowTex = null;
    }
  }
}

export const arena3dCache = new Arena3DResourceCache();

/**
 * Helper to create a lightweight unit geometry reusing cached primitives.
 */
export const sharedUnitGeos = {
  contactShadow: () => arena3dCache.getGeometry('u_shadow', () => new THREE.PlaneGeometry(0.86, 0.86)),
  pedestalBase: () => arena3dCache.getGeometry('u_ped_base', () => new THREE.CylinderGeometry(0.36, 0.4, 0.1, 14)),
  pedestalRim: () => arena3dCache.getGeometry('u_ped_rim', () => new THREE.TorusGeometry(0.355, 0.028, 6, 18)),
  starPip: () => arena3dCache.getGeometry('u_star_pip', () => new THREE.OctahedronGeometry(0.055, 0)),
  starCrown: () => arena3dCache.getGeometry('u_star_crown', () => new THREE.TorusGeometry(0.37, 0.022, 6, 18)),
  torsoRound: () => arena3dCache.getGeometry('u_torso_round', () => new THREE.CylinderGeometry(0.18, 0.23, 0.38, 10)),
  torsoBroad: () => arena3dCache.getGeometry('u_torso_broad', () => new THREE.BoxGeometry(0.42, 0.38, 0.28)),
  headSphere: () => arena3dCache.getGeometry('u_head_sphere', () => new THREE.SphereGeometry(0.165, 10, 8)),
  headFacet: () => arena3dCache.getGeometry('u_head_facet', () => new THREE.DodecahedronGeometry(0.17, 0)),
  eyeDot: () => arena3dCache.getGeometry('u_eye', () => new THREE.SphereGeometry(0.032, 6, 6)),
  shoulderPad: () => arena3dCache.getGeometry('u_shoulder', () => new THREE.SphereGeometry(0.11, 8, 6)),
  hornCone: () => arena3dCache.getGeometry('u_horn', () => new THREE.ConeGeometry(0.055, 0.19, 6)),
  blade: () => arena3dCache.getGeometry('u_blade', () => new THREE.BoxGeometry(0.055, 0.42, 0.085)),
  shieldPlate: () => arena3dCache.getGeometry('u_shield', () => new THREE.BoxGeometry(0.3, 0.34, 0.065)),
  crystal: () => arena3dCache.getGeometry('u_crystal', () => new THREE.OctahedronGeometry(0.11, 0)),
  wing: () => arena3dCache.getGeometry('u_wing', () => new THREE.BoxGeometry(0.28, 0.05, 0.16)),
  snout: () => arena3dCache.getGeometry('u_snout', () => new THREE.CylinderGeometry(0.08, 0.11, 0.16, 8)),
  tailCone: () => arena3dCache.getGeometry('u_tail', () => new THREE.ConeGeometry(0.065, 0.28, 6)),
  towerShaft: () => arena3dCache.getGeometry('u_twr_shaft', () => new THREE.CylinderGeometry(0.24, 0.31, 0.56, 8)),
  towerDeck: () => arena3dCache.getGeometry('u_twr_deck', () => new THREE.CylinderGeometry(0.3, 0.28, 0.1, 8)),
  towerMerlon: () => arena3dCache.getGeometry('u_twr_merlon', () => new THREE.BoxGeometry(0.09, 0.09, 0.09)),
  towerRoof: () => arena3dCache.getGeometry('u_twr_roof', () => new THREE.ConeGeometry(0.31, 0.28, 8)),
  beetleShell: () => arena3dCache.getGeometry('u_beetle_shell', () => new THREE.SphereGeometry(0.24, 10, 8)),
  spikeSmall: () => arena3dCache.getGeometry('u_spike_sm', () => new THREE.ConeGeometry(0.045, 0.14, 5)),
  selectRing: () => arena3dCache.getGeometry('b_sel_ring', () => new THREE.RingGeometry(0.39, 0.48, 24)),
  // Layered silhouette & prop primitives
  pedestalStep: () => arena3dCache.getGeometry('u_ped_step', () => new THREE.CylinderGeometry(0.31, 0.35, 0.055, 14)),
  boot: () => arena3dCache.getGeometry('u_boot', () => new THREE.BoxGeometry(0.11, 0.1, 0.16)),
  belt: () => arena3dCache.getGeometry('u_belt', () => new THREE.CylinderGeometry(0.215, 0.225, 0.075, 10)),
  cape: () => arena3dCache.getGeometry('u_cape', () => new THREE.BoxGeometry(0.34, 0.4, 0.045)),
  hatBrim: () => arena3dCache.getGeometry('u_hat_brim', () => new THREE.CylinderGeometry(0.27, 0.29, 0.035, 12)),
  staffShaft: () => arena3dCache.getGeometry('u_staff_shaft', () => new THREE.CylinderGeometry(0.022, 0.026, 0.68, 6)),
  haloRing: () => arena3dCache.getGeometry('u_halo', () => new THREE.TorusGeometry(0.24, 0.024, 6, 16)),
  shellDome: () => arena3dCache.getGeometry('u_shell_dome', () => new THREE.SphereGeometry(0.24, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62)),
  earFin: () => arena3dCache.getGeometry('u_ear_fin', () => new THREE.ConeGeometry(0.065, 0.17, 4)),
  quiver: () => arena3dCache.getGeometry('u_quiver', () => new THREE.CylinderGeometry(0.055, 0.045, 0.28, 6)),
  bladeGuard: () => arena3dCache.getGeometry('u_blade_guard', () => new THREE.BoxGeometry(0.18, 0.045, 0.06)),
  plume: () => arena3dCache.getGeometry('u_plume', () => new THREE.ConeGeometry(0.055, 0.22, 6)),
  chestPlate: () => arena3dCache.getGeometry('u_chest', () => new THREE.BoxGeometry(0.28, 0.18, 0.1)),
};
