import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BOARD_COLS, BOARD_ROWS, PLAYER_ZONE_MIN_ROW } from '../constants';
import {
  BOARD_SPAN_X,
  BOARD_SPAN_Z,
  getThemeTileColorHex,
  gridToWorld,
  isPlayerZoneRow,
  THEME_TILE_PALETTE_3D,
  TILE_GAP,
  TILE_HEIGHT,
  TILE_SIZE,
  worldToGrid,
} from './BoardAdapter';
import { createArenaDecorManager, type ArenaDecorHandle } from './ArenaDecor3D';
import { arena3dCache, sharedUnitGeos } from './sharedResources';
import type { UnitModelOverrideMap } from './UnitMesh3D';
import { Arena3DUnitAnimator, type Arena3DSyncUnit } from './useArena3DSync';
import { CombatVfxPool } from './CombatVfxPool';
import { Arena3DErrorBoundary, detectWebGLSupport } from './WebGLGuard';
import { RoleVectorIcon } from '../assets';
import type {
  ArenaRoundTheme,
  ArenaThemeId,
  CombatVisualEffect,
  FloatingCombatPopup,
  GamePhase,
} from '../types';

export type TileDropState = 'valid' | 'swap' | 'invalid' | 'none';
export type Arena3DQualityMode = 'auto' | 'high' | 'low';

export interface Board3DDragState {
  unitUid: string;
  clientX: number;
  clientY: number;
  benchIndex: number | null;
}

export interface ChessBoard3DProps {
  syncUnits: Arena3DSyncUnit[];
  popups?: FloatingCombatPopup[];
  combatEffects?: CombatVisualEffect[];
  phase?: GamePhase;
  roundKey?: string | number;
  selectedUid?: string | null;
  qualityMode?: Arena3DQualityMode;
  arenaTheme?: ArenaRoundTheme;
  className?: string;
  fallback?: React.ReactNode;
  modelOverrides?: UnitModelOverrideMap;
  getTileDropState?: (row: number, col: number, draggingUid: string | null) => TileDropState;
  getDraggableUnitAtTile?: (row: number, col: number) => string | null;
  hitTestClientPointRef?: React.MutableRefObject<
    ((clientX: number, clientY: number) => { row: number; col: number } | null) | null
  >;
  onTileClick?: (row: number, col: number) => void;
  onTileMoveOrDeploy?: (unitUid: string, row: number, col: number) => void;
  onTileDropToBench?: (unitUid: string, benchIndex: number) => void;
  onBoardDragStateChange?: (state: Board3DDragState | null) => void;
  onQualityDrop?: (reason: 'low_fps' | 'context_lost') => void;
  onContextLost?: () => void;
}

// Reusable module-scope scratch objects to avoid GC in animation/raycast loops
const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _hitPoint = new THREE.Vector3();
const _projVec = new THREE.Vector3();

function renderStarsBadge(star: 1 | 2 | 3): string {
  return `★${star}`;
}

const ROLE_SHORT_LABELS: Record<string, string> = {
  defender: 'DEF',
  bruiser: 'BRU',
  swordsman: 'SWD',
  marksman: 'MKS',
  mage: 'MAG',
  assassin: 'ASN',
};

interface BoardVisualRefs {
  boardGroup: THREE.Group;
  ownedGeos: THREE.BufferGeometry[];
  ownedMats: THREE.Material[];
  tiles: Array<{ mesh: THREE.Mesh; row: number; col: number }>;
  rimMesh: THREE.Mesh;
  bezelMesh: THREE.Mesh;
  playerEdge: THREE.Mesh;
  enemyEdge: THREE.Mesh;
  plinth: THREE.Mesh;
  skirt: THREE.Mesh;
  terraceRing: THREE.Mesh;
  divider: THREE.Mesh;
}

function buildBoardStructure(
  castShadow: boolean,
  themeId: ArenaThemeId = 'emerald_meadow'
): BoardVisualRefs {
  const boardGroup = new THREE.Group();
  boardGroup.name = 'chess_board_6x7';
  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const tiles: Array<{ mesh: THREE.Mesh; row: number; col: number }> = [];

  // Shared single tile geometry across all 42 cells
  const tileGeo = new THREE.BoxGeometry(
    TILE_SIZE - TILE_GAP,
    TILE_HEIGHT,
    TILE_SIZE - TILE_GAP
  );
  ownedGeos.push(tileGeo);

  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const hex = getThemeTileColorHex(r, c, themeId);
      const mat = arena3dCache.getToonMaterial(hex);
      const tile = new THREE.Mesh(tileGeo, mat);
      const pos = gridToWorld(r, c, -TILE_HEIGHT / 2);
      tile.position.set(pos.x, pos.y, pos.z);
      tile.receiveShadow = true;
      boardGroup.add(tile);
      tiles.push({ mesh: tile, row: r, col: c });
    }
  }

  // Carved stone rim framing the 6x7 board
  const rimOuterSpanX = BOARD_SPAN_X + 0.68;
  const rimOuterSpanZ = BOARD_SPAN_Z + 0.68;
  const rimGeo = new THREE.BoxGeometry(rimOuterSpanX, 0.36, rimOuterSpanZ);
  const rimMat = arena3dCache.getToonMaterial('#6b513b');
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = -TILE_HEIGHT - 0.17;
  rimMesh.receiveShadow = true;
  boardGroup.add(rimMesh);
  ownedGeos.push(rimGeo);

  // Inner brass bezel trim separating tiles from stone rim
  const bezelSpanX = BOARD_SPAN_X + 0.16;
  const bezelSpanZ = BOARD_SPAN_Z + 0.16;
  const bezelGeo = new THREE.BoxGeometry(bezelSpanX, 0.06, bezelSpanZ);
  const bezelMat = arena3dCache.getToonMaterial('#b58d52');
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  bezelMesh.position.y = -TILE_HEIGHT + 0.01;
  bezelMesh.receiveShadow = true;
  boardGroup.add(bezelMesh);
  ownedGeos.push(bezelGeo);

  // Zone edge accent strips (player edge vs enemy edge)
  const pal = THEME_TILE_PALETTE_3D[themeId] ?? THEME_TILE_PALETTE_3D.emerald_meadow;
  const edgeStripGeo = new THREE.BoxGeometry(BOARD_SPAN_X + 0.24, 0.05, 0.12);
  const playerEdgeMat = arena3dCache.getToonMaterial(pal.playerEdge, {
    emissive: pal.playerEdgeEmissive,
    emissiveIntensity: 0.35,
  });
  const enemyEdgeMat = arena3dCache.getToonMaterial(pal.botEdge, {
    emissive: pal.botEdgeEmissive,
    emissiveIntensity: 0.32,
  });
  const playerEdge = new THREE.Mesh(edgeStripGeo, playerEdgeMat);
  playerEdge.position.set(0, 0.005, BOARD_SPAN_Z / 2 + 0.14);
  boardGroup.add(playerEdge);
  const enemyEdge = new THREE.Mesh(edgeStripGeo, enemyEdgeMat);
  enemyEdge.position.set(0, 0.005, -BOARD_SPAN_Z / 2 - 0.14);
  boardGroup.add(enemyEdge);
  ownedGeos.push(edgeStripGeo);

  // Stepped sanctuary terrace plinth conformed to the 6x7 aspect ratio
  const zFootprintScale = (BOARD_SPAN_Z + 0.8) / (BOARD_SPAN_X + 0.8);
  const plinthGeo = new THREE.CylinderGeometry(
    BOARD_SPAN_X * 0.82,
    BOARD_SPAN_X * 0.96,
    0.44,
    8
  );
  plinthGeo.rotateY(Math.PI / 8);
  const plinthMat = arena3dCache.getToonMaterial('#41382d');
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = -TILE_HEIGHT - 0.56;
  plinth.scale.z = zFootprintScale;
  plinth.receiveShadow = true;
  boardGroup.add(plinth);
  ownedGeos.push(plinthGeo);

  // Broad lower sanctuary skirt with mossy stone ring for grounded horizon depth
  const skirtGeo = new THREE.CylinderGeometry(
    BOARD_SPAN_X * 1.12,
    BOARD_SPAN_X * 1.48,
    0.58,
    12
  );
  skirtGeo.rotateY(Math.PI / 12);
  const skirtMat = arena3dCache.getToonMaterial('#293630');
  const skirt = new THREE.Mesh(skirtGeo, skirtMat);
  skirt.position.y = -TILE_HEIGHT - 1.04;
  skirt.scale.z = zFootprintScale;
  skirt.receiveShadow = true;
  boardGroup.add(skirt);
  ownedGeos.push(skirtGeo);

  // Outer carved glowing runic halo ring around the terrace
  const terraceRingGeo = new THREE.RingGeometry(
    BOARD_SPAN_X * 0.84,
    BOARD_SPAN_X * 0.885,
    32
  );
  const terraceRingMat = arena3dCache.getBasicMaterial('#5eead4', 0.28, true);
  const terraceRing = new THREE.Mesh(terraceRingGeo, terraceRingMat);
  terraceRing.rotation.x = -Math.PI / 2;
  terraceRing.position.y = -TILE_HEIGHT - 0.33;
  terraceRing.scale.y = zFootprintScale;
  boardGroup.add(terraceRing);
  ownedGeos.push(terraceRingGeo);

  // Crisp gold center battle divider line (exact midline between row 2 & row 3)
  const dividerGeo = new THREE.PlaneGeometry(BOARD_SPAN_X - 0.06, 0.075);
  const dividerMat = arena3dCache.getBasicMaterial('#fbbf24', 0.94, true);
  const divider = new THREE.Mesh(dividerGeo, dividerMat);
  divider.rotation.x = -Math.PI / 2;
  divider.position.y = 0.006;
  boardGroup.add(divider);
  ownedGeos.push(dividerGeo);

  // Subtle center duel emblem ring on the midline
  const centerMedallionGeo = new THREE.RingGeometry(0.42, 0.5, 24);
  const centerMedallionMat = arena3dCache.getBasicMaterial('#fde68a', 0.45, true);
  const centerMedallion = new THREE.Mesh(centerMedallionGeo, centerMedallionMat);
  centerMedallion.rotation.x = -Math.PI / 2;
  centerMedallion.position.y = 0.005;
  boardGroup.add(centerMedallion);
  ownedGeos.push(centerMedallionGeo);

  // 4 corner stone pillars with stepped caps & glowing crystal lanterns
  const pillarGeo = new THREE.BoxGeometry(0.46, 0.72, 0.46);
  const pillarCapGeo = new THREE.BoxGeometry(0.56, 0.1, 0.56);
  const capGeo = new THREE.OctahedronGeometry(0.16, 0);
  const capMat = arena3dCache.getToonMaterial('#fde68a', {
    emissive: '#f59e0b',
    emissiveIntensity: 0.85,
  });
  const lanternRingGeo = new THREE.TorusGeometry(0.21, 0.022, 6, 16);
  const lanternRingMat = arena3dCache.getBasicMaterial('#fbbf24', 0.55, true);
  const halfCornerX = BOARD_SPAN_X / 2 + 0.22;
  const halfCornerZ = BOARD_SPAN_Z / 2 + 0.22;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, plinthMat);
      pillar.position.set(sx * halfCornerX, 0.04, sz * halfCornerZ);
      pillar.castShadow = castShadow;
      pillar.receiveShadow = true;
      boardGroup.add(pillar);

      const pCap = new THREE.Mesh(pillarCapGeo, bezelMat);
      pCap.position.set(sx * halfCornerX, 0.42, sz * halfCornerZ);
      pCap.castShadow = castShadow;
      boardGroup.add(pCap);

      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(sx * halfCornerX, 0.64, sz * halfCornerZ);
      boardGroup.add(cap);

      const lRing = new THREE.Mesh(lanternRingGeo, lanternRingMat);
      lRing.rotation.x = Math.PI / 2;
      lRing.position.set(sx * halfCornerX, 0.64, sz * halfCornerZ);
      boardGroup.add(lRing);
    }
  }
  ownedGeos.push(pillarGeo, pillarCapGeo, capGeo, lanternRingGeo);

  return {
    boardGroup,
    ownedGeos,
    ownedMats,
    tiles,
    rimMesh,
    bezelMesh,
    playerEdge,
    enemyEdge,
    plinth,
    skirt,
    terraceRing,
    divider,
  };
}

const ChessBoard3DInner: React.FC<
  ChessBoard3DProps & { isSoftwareGl: boolean }
> = ({
  syncUnits,
  popups = [],
  combatEffects = [],
  phase = 'PREP',
  roundKey = 1,
  selectedUid = null,
  qualityMode = 'auto',
  arenaTheme,
  className = '',
  modelOverrides,
  getTileDropState,
  getDraggableUnitAtTile,
  hitTestClientPointRef,
  onTileClick,
  onTileMoveOrDeploy,
  onTileDropToBench,
  onBoardDragStateChange,
  onQualityDrop,
  onContextLost,
  isSoftwareGl,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const animatorRef = useRef<Arena3DUnitAnimator | null>(null);
  const vfxPoolRef = useRef<CombatVfxPool | null>(null);
  const selectRingRef = useRef<THREE.Mesh | null>(null);
  const hoverRingRef = useRef<THREE.Mesh | null>(null);
  const zonePlateRef = useRef<THREE.Mesh | null>(null);
  const applyQualityRef = useRef<((low: boolean) => void) | null>(null);
  const applyThemeRef = useRef<((theme: ArenaRoundTheme | undefined) => void) | null>(null);
  const arenaThemeRef = useRef<ArenaRoundTheme | undefined>(arenaTheme);
  arenaThemeRef.current = arenaTheme;

  const unitHudRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const popupHudRefs = useRef<Map<string, HTMLSpanElement>>(new Map());
  const popupsRef = useRef<FloatingCombatPopup[]>(popups);
  popupsRef.current = popups;
  const combatEffectsRef = useRef<CombatVisualEffect[]>(combatEffects);
  combatEffectsRef.current = combatEffects;
  const phaseRef = useRef<GamePhase>(phase);
  phaseRef.current = phase;
  const selectedUidRef = useRef<string | null>(selectedUid);
  selectedUidRef.current = selectedUid;
  const qualityModeRef = useRef<Arena3DQualityMode>(qualityMode);
  qualityModeRef.current = qualityMode;
  const syncUnitsRef = useRef<Arena3DSyncUnit[]>(syncUnits);
  syncUnitsRef.current = syncUnits;
  const getTileDropStateRef = useRef(getTileDropState);
  getTileDropStateRef.current = getTileDropState;
  const getDraggableUnitAtTileRef = useRef(getDraggableUnitAtTile);
  getDraggableUnitAtTileRef.current = getDraggableUnitAtTile;
  const hitTestRefHolder = useRef(hitTestClientPointRef);
  hitTestRefHolder.current = hitTestClientPointRef;
  const onTileClickRef = useRef(onTileClick);
  onTileClickRef.current = onTileClick;
  const onTileMoveOrDeployRef = useRef(onTileMoveOrDeploy);
  onTileMoveOrDeployRef.current = onTileMoveOrDeploy;
  const onTileDropToBenchRef = useRef(onTileDropToBench);
  onTileDropToBenchRef.current = onTileDropToBench;
  const onBoardDragStateChangeRef = useRef(onBoardDragStateChange);
  onBoardDragStateChangeRef.current = onBoardDragStateChange;
  const onQualityDropRef = useRef(onQualityDrop);
  onQualityDropRef.current = onQualityDrop;
  const onContextLostRef = useRef(onContextLost);
  onContextLostRef.current = onContextLost;
  const modelOverridesRef = useRef(modelOverrides);
  modelOverridesRef.current = modelOverrides;
  const castShadowRef = useRef(!isSoftwareGl && qualityMode !== 'low');

  // Initialize Three.js scene, lighting, renderer, and animation loop ONCE
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    arena3dCache.acquire();

    let width = Math.max(1, mount.clientWidth || 320);
    let height = Math.max(1, mount.clientHeight || 240);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      arena3dCache.release();
      onQualityDropRef.current?.('context_lost');
      onContextLostRef.current?.();
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    const initialLow = isSoftwareGl || qualityModeRef.current === 'low';
    renderer.setPixelRatio(
      initialLow ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !initialLow;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#1b2a26', 0.024);

    // Lightweight procedural studio environment for metallic pedestal rims & crowns
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = initialLow && !isSoftwareGl ? null : envTarget.texture;
    pmremGenerator.dispose();

    // Safe-area aware tactical perspective camera (~61° pitch) so crowded battles remain clearly separated per tile
    const camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 70);
    const fitCamera = (w: number, h: number) => {
      const safeW = Math.max(1, w);
      const safeH = Math.max(1, h);
      const aspect = Math.max(0.5, safeW / safeH);
      const isShortLandscape = safeH < 500 && aspect >= 1.35;
      // Frame the 6x7 3D board so all 7 columns fit comfortably in portrait & short landscape without overlapping the bench
      const boardScale = BOARD_SPAN_X / 6;
      const portraitZoom = aspect < 1 ? Math.min(2.15, 1.08 / aspect) : 1.0;
      const shortLandZoom = isShortLandscape ? 1.02 : 1.0;
      const wideFit = aspect > 1.9 ? 1.02 : 1.0;
      const zoom = portraitZoom * shortLandZoom * wideFit;
      camera.aspect = safeW / safeH;
      camera.position.set(0, 8.2 * boardScale * zoom, 4.9 * boardScale * zoom);
      // Shift look target slightly toward player side so back-row units & badges clear the board-attached bench below
      camera.lookAt(0, -0.08, aspect < 1 ? 0.48 : isShortLandscape ? 0.36 : 0.28);
      camera.updateProjectionMatrix();
    };
    fitCamera(width, height);

    // Brightened 3-point + warm rim sanctuary lighting rig
    const hemi = new THREE.HemisphereLight('#b7e4dc', '#5a3f29', 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#ffe8c2', 1.75);
    keyLight.position.set(5.8, 10.2, 6.6);
    if (!isSoftwareGl) {
      keyLight.castShadow = !initialLow;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 28;
      const d = Math.max(BOARD_SPAN_X, BOARD_SPAN_Z) * 0.92;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#4fd1c5', 0.78);
    rimLight.position.set(-6.4, 5.0, -6.2);
    scene.add(rimLight);

    // Soft warm front-fill so hero faces stay readable from the tactical angle
    const fillLight = new THREE.DirectionalLight('#ffd7a6', 0.34);
    fillLight.position.set(-2.5, 3.8, 7.5);
    scene.add(fillLight);

    const initialTheme = arenaThemeRef.current;
    const initialThemeId: ArenaThemeId = initialTheme?.themeId ?? 'emerald_meadow';
    const boardRefs = buildBoardStructure(!initialLow, initialThemeId);
    const { boardGroup, ownedGeos, ownedMats } = boardRefs;
    scene.add(boardGroup);

    const decorManager: ArenaDecorHandle = createArenaDecorManager(
      initialThemeId,
      initialLow || isSoftwareGl
    );
    scene.add(decorManager.group);

    // Subtle player-zone placement sheet aligned to player rows (PLAYER_ZONE_MIN_ROW..BOARD_ROWS-1)
    const playerZoneRowCount = Math.max(1, BOARD_ROWS - PLAYER_ZONE_MIN_ROW);
    const playerZoneCenterZ =
      ((PLAYER_ZONE_MIN_ROW + (BOARD_ROWS - 1)) / 2 - (BOARD_ROWS - 1) / 2) * TILE_SIZE;
    const zonePlateGeo = new THREE.PlaneGeometry(
      BOARD_SPAN_X - 0.08,
      playerZoneRowCount * TILE_SIZE - 0.06
    );
    ownedGeos.push(zonePlateGeo);
    const initPal =
      THEME_TILE_PALETTE_3D[initialThemeId] ?? THEME_TILE_PALETTE_3D.emerald_meadow;
    const zonePlate = new THREE.Mesh(
      zonePlateGeo,
      arena3dCache.getBasicMaterial(initPal.zonePlate, 0.14, true)
    );
    zonePlate.rotation.x = -Math.PI / 2;
    zonePlate.position.set(0, 0.008, playerZoneCenterZ);
    zonePlate.visible = false;
    scene.add(zonePlate);
    zonePlateRef.current = zonePlate;

    const applyTheme = (theme: ArenaRoundTheme | undefined) => {
      const themeId: ArenaThemeId = theme?.themeId ?? 'emerald_meadow';
      const fogColor = theme?.fogColor ?? '#1b2a26';
      const fogDensity = theme?.fogDensity ?? 0.024;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.set(fogColor);
        scene.fog.density = fogDensity;
      } else {
        scene.fog = new THREE.FogExp2(fogColor, fogDensity);
      }
      hemi.color.set(theme?.hemiSkyColor ?? '#b7e4dc');
      hemi.groundColor.set(theme?.hemiGroundColor ?? '#5a3f29');
      keyLight.color.set(theme?.keyLightColor ?? '#ffe8c2');
      keyLight.intensity = theme?.keyLightIntensity ?? 1.75;
      rimLight.color.set(theme?.rimLightColor ?? '#4fd1c5');
      fillLight.color.set(theme?.fillLightColor ?? '#ffd7a6');

      for (let i = 0; i < boardRefs.tiles.length; i++) {
        const t = boardRefs.tiles[i];
        t.mesh.material = arena3dCache.getToonMaterial(
          getThemeTileColorHex(t.row, t.col, themeId)
        );
      }
      boardRefs.rimMesh.material = arena3dCache.getToonMaterial(theme?.rimHex ?? '#6b513b');
      boardRefs.bezelMesh.material = arena3dCache.getToonMaterial(theme?.bezelHex ?? '#b58d52');
      boardRefs.plinth.material = arena3dCache.getToonMaterial(theme?.plinthHex ?? '#41382d');
      boardRefs.skirt.material = arena3dCache.getToonMaterial(theme?.skirtHex ?? '#293630');
      boardRefs.terraceRing.material = arena3dCache.getBasicMaterial(
        theme?.terraceRingHex ?? '#5eead4',
        0.28,
        true
      );
      boardRefs.divider.material = arena3dCache.getBasicMaterial(
        theme?.dividerHex ?? '#fbbf24',
        0.94,
        true
      );
      const pal = THEME_TILE_PALETTE_3D[themeId] ?? THEME_TILE_PALETTE_3D.emerald_meadow;
      boardRefs.playerEdge.material = arena3dCache.getToonMaterial(pal.playerEdge, {
        emissive: pal.playerEdgeEmissive,
        emissiveIntensity: 0.35,
      });
      boardRefs.enemyEdge.material = arena3dCache.getToonMaterial(pal.botEdge, {
        emissive: pal.botEdgeEmissive,
        emissiveIntensity: 0.32,
      });
      zonePlate.material = arena3dCache.getBasicMaterial(pal.zonePlate, 0.14, true);
      decorManager.setTheme(themeId);
    };
    applyThemeRef.current = applyTheme;
    applyTheme(initialTheme);

    // Selection & hover highlight rings beneath tiles (reuse cached materials)
    const matHoverDefault = arena3dCache.getBasicMaterial('#5eead4', 0.72, true);
    const matHoverValid = arena3dCache.getBasicMaterial('#10b981', 0.9, true);
    const matHoverSwap = arena3dCache.getBasicMaterial('#f59e0b', 0.9, true);
    const matHoverInvalid = arena3dCache.getBasicMaterial('#ef4444', 0.85, true);

    const selRing = new THREE.Mesh(
      sharedUnitGeos.selectRing(),
      arena3dCache.getBasicMaterial('#fbbf24', 0.92, true)
    );
    selRing.rotation.x = -Math.PI / 2;
    selRing.position.y = 0.015;
    selRing.visible = false;
    scene.add(selRing);
    selectRingRef.current = selRing;

    const hoverRing = new THREE.Mesh(sharedUnitGeos.selectRing(), matHoverDefault);
    hoverRing.rotation.x = -Math.PI / 2;
    hoverRing.position.y = 0.014;
    hoverRing.scale.setScalar(0.97);
    hoverRing.visible = false;
    scene.add(hoverRing);
    hoverRingRef.current = hoverRing;

    const unitsGroup = new THREE.Group();
    unitsGroup.name = 'board_units_layer';
    scene.add(unitsGroup);

    const vfxGroup = new THREE.Group();
    vfxGroup.name = 'board_vfx_layer';
    scene.add(vfxGroup);
    const vfxPool = new CombatVfxPool(vfxGroup);
    vfxPool.setLowQuality(initialLow);
    vfxPoolRef.current = vfxPool;

    const animator = new Arena3DUnitAnimator(unitsGroup);
    animatorRef.current = animator;
    animator.sync(
      syncUnitsRef.current,
      phaseRef.current === 'BATTLE' || phaseRef.current === 'ROUND_RESULT',
      !initialLow,
      modelOverridesRef.current
    );

    const applyQuality = (low: boolean) => {
      castShadowRef.current = !low && !isSoftwareGl;
      if (!isSoftwareGl) {
        const curW = Math.max(1, mount.clientWidth || width);
        const curH = Math.max(1, mount.clientHeight || height);
        width = curW;
        height = curH;
        fitCamera(curW, curH);
        renderer.setPixelRatio(low ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(curW, curH);
        renderer.shadowMap.enabled = !low;
        keyLight.castShadow = !low;
        scene.environment = low ? null : envTarget.texture;
      }
      vfxPool.setLowQuality(low || isSoftwareGl);
      decorManager.setLowQuality(low || isSoftwareGl);
    };
    applyQualityRef.current = applyQuality;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      onQualityDropRef.current?.('context_lost');
      onContextLostRef.current?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    // Pointer tap/drag raycasting to grid coords
    const getCellAtClientPoint = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }
      _ndc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      _raycaster.setFromCamera(_ndc, camera);
      if (_raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
        return worldToGrid(_hitPoint.x, _hitPoint.z);
      }
      return null;
    };

    const getPlayerUnitHitAtClientPoint = (
      clientX: number,
      clientY: number
    ): { uid: string; cell: { row: number; col: number } } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }
      _ndc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      _raycaster.setFromCamera(_ndc, camera);
      const hits = _raycaster.intersectObjects(unitsGroup.children, true);
      for (let i = 0; i < hits.length; i++) {
        let obj: THREE.Object3D | null = hits[i].object;
        while (obj && obj !== unitsGroup) {
          const ud = obj.userData as {
            uid?: string;
            team?: string;
            specialKind?: string;
            isSummonedMinion?: boolean;
          };
          if (
            ud?.uid &&
            ud.team === 'player' &&
            (!ud.specialKind || ud.specialKind === 'archer_tower') &&
            !ud.isSummonedMinion
          ) {
            const spec = syncUnitsRef.current.find((u) => u.uid === ud.uid);
            if (spec?.isSummonedMinion) {
              obj = obj.parent;
              continue;
            }
            const cell = animator.getUnitCell(ud.uid);
            if (cell && isPlayerZoneRow(cell.row)) {
              return { uid: ud.uid, cell };
            }
          }
          obj = obj.parent;
        }
      }
      return null;
    };

    const getBenchTargetAtClientPoint = (
      clientX: number,
      clientY: number
    ): number | null => {
      if (typeof document === 'undefined') return null;
      const el = document.elementFromPoint(clientX, clientY);
      if (!el) return null;
      const benchSlot = el.closest<HTMLElement>('[data-mc-drop-bench]');
      if (benchSlot) {
        const idx = Number(benchSlot.dataset.benchIndex);
        if (Number.isInteger(idx) && idx >= 0) return idx;
      }
      const benchBar = el.closest<HTMLElement>('[data-mc-drop-bench-bar]');
      if (benchBar) {
        return -1;
      }
      return null;
    };

    const isHudBlockingClientPoint = (
      clientX: number,
      clientY: number
    ): boolean => {
      if (typeof document === 'undefined') return false;
      const el = document.elementFromPoint(clientX, clientY);
      return Boolean(el?.closest('[data-mc-hud-block="1"]'));
    };

    const getCellAtEvent = (e: PointerEvent) => {
      if (isHudBlockingClientPoint(e.clientX, e.clientY)) return null;
      return getCellAtClientPoint(e.clientX, e.clientY);
    };

    if (hitTestRefHolder.current) {
      hitTestRefHolder.current.current = getCellAtClientPoint;
    }

    const updateHoverIndicator = (cell: { row: number; col: number } | null, dragUid: string | null) => {
      if (!cell || phaseRef.current !== 'PREP') {
        hoverRing.visible = false;
        return;
      }
      const w = gridToWorld(cell.row, cell.col);
      hoverRing.position.set(w.x, 0.014, w.z);
      const dropFn = getTileDropStateRef.current;
      if (dropFn && (dragUid || selectedUidRef.current)) {
        const state = dropFn(cell.row, cell.col, dragUid);
        if (state === 'valid') hoverRing.material = matHoverValid;
        else if (state === 'swap') hoverRing.material = matHoverSwap;
        else if (state === 'invalid') hoverRing.material = matHoverInvalid;
        else hoverRing.material = matHoverDefault;
        hoverRing.visible = true;
      } else if (isPlayerZoneRow(cell.row)) {
        hoverRing.material = matHoverDefault;
        hoverRing.visible = true;
      } else {
        hoverRing.visible = false;
      }
    };

    let activeDrag: {
      pointerId: number;
      startX: number;
      startY: number;
      startCell: { row: number; col: number };
      dragUnitUid: string | null;
      moved: boolean;
      lastHoverCell: { row: number; col: number } | null;
    } | null = null;

    const clearPointerDrag = (pointerId?: number) => {
      if (activeDrag && (pointerId === undefined || activeDrag.pointerId === pointerId)) {
        try {
          if (renderer.domElement.hasPointerCapture(activeDrag.pointerId)) {
            renderer.domElement.releasePointerCapture(activeDrag.pointerId);
          }
        } catch {
          // Ignore unsupported pointer capture errors
        }
        if (activeDrag.moved) {
          onBoardDragStateChangeRef.current?.(null);
        }
        activeDrag = null;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.isPrimary === false) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (phaseRef.current !== 'PREP') return;

      // Prefer exact 3D player hero mesh raycast so tall heads don't hit tiles behind them
      const heroHit = getPlayerUnitHitAtClientPoint(e.clientX, e.clientY);
      const cell = heroHit ? heroHit.cell : getCellAtEvent(e);
      if (!cell) return;

      const draggableUid = heroHit
        ? heroHit.uid
        : isPlayerZoneRow(cell.row)
          ? getDraggableUnitAtTileRef.current?.(cell.row, cell.col) ?? null
          : null;

      activeDrag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startCell: cell,
        dragUnitUid: draggableUid,
        moved: false,
        lastHoverCell: cell,
      };
      updateHoverIndicator(cell, draggableUid);
    };

    let lastHoverTs = 0;
    const handlePointerMove = (e: PointerEvent) => {
      if (phaseRef.current !== 'PREP') {
        hoverRing.visible = false;
        clearPointerDrag();
        return;
      }

      if (activeDrag && activeDrag.pointerId === e.pointerId) {
        const dx = e.clientX - activeDrag.startX;
        const dy = e.clientY - activeDrag.startY;
        if (!activeDrag.moved && activeDrag.dragUnitUid && Math.hypot(dx, dy) > 10) {
          activeDrag.moved = true;
          try {
            renderer.domElement.setPointerCapture(e.pointerId);
          } catch {
            // Safe fallback if browser declines capture
          }
        }
        if (activeDrag.moved && activeDrag.dragUnitUid) {
          const benchIdx = getBenchTargetAtClientPoint(e.clientX, e.clientY);
          onBoardDragStateChangeRef.current?.({
            unitUid: activeDrag.dragUnitUid,
            clientX: e.clientX,
            clientY: e.clientY,
            benchIndex: benchIdx,
          });
          if (benchIdx !== null) {
            hoverRing.visible = false;
            return;
          }
        }
        const cell = getCellAtEvent(e);
        if (cell && isPlayerZoneRow(cell.row)) {
          activeDrag.lastHoverCell = cell;
        }
        updateHoverIndicator(cell, activeDrag.moved ? activeDrag.dragUnitUid : null);
        return;
      }

      const now = performance.now();
      if (now - lastHoverTs < 32) return;
      lastHoverTs = now;
      const cell = getCellAtEvent(e);
      updateHoverIndicator(cell, null);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!activeDrag || activeDrag.pointerId !== e.pointerId) return;
      const drag = activeDrag;
      clearPointerDrag(e.pointerId);

      if (drag.moved && drag.dragUnitUid) {
        const benchIdx = getBenchTargetAtClientPoint(e.clientX, e.clientY);
        if (benchIdx !== null) {
          onTileDropToBenchRef.current?.(drag.dragUnitUid, benchIdx);
          hoverRing.visible = false;
          return;
        }
        const cell =
          getCellAtEvent(e) ??
          (drag.lastHoverCell && isPlayerZoneRow(drag.lastHoverCell.row)
            ? drag.lastHoverCell
            : null);
        if (cell) {
          const changedTile =
            cell.row !== drag.startCell.row || cell.col !== drag.startCell.col;
          if (changedTile) {
            // Route through parent so validation & user notices share one source of truth
            onTileMoveOrDeployRef.current?.(drag.dragUnitUid, cell.row, cell.col);
          }
        }
        hoverRing.visible = false;
        return;
      }

      // Safe fallback to tap-to-select / tap-to-deploy (preferring 3D player unit hit)
      const heroHit = getPlayerUnitHitAtClientPoint(e.clientX, e.clientY);
      const cell = heroHit ? heroHit.cell : getCellAtEvent(e);
      const tapCell = cell ?? drag.startCell;
      if (tapCell && onTileClickRef.current) {
        onTileClickRef.current(tapCell.row, tapCell.col);
      }
      if (e.pointerType === 'touch') {
        hoverRing.visible = false;
      }
    };

    const handlePointerCancel = (e: PointerEvent) => {
      clearPointerDrag(e.pointerId);
      hoverRing.visible = false;
    };

    const handlePointerLeave = () => {
      if (!activeDrag?.moved) {
        hoverRing.visible = false;
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointercancel', handlePointerCancel);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    let disposed = false;

    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      for (const entry of entries) {
        width = Math.max(1, Math.round(entry.contentRect.width));
        height = Math.max(1, Math.round(entry.contentRect.height));
        fitCamera(width, height);
        renderer.setSize(width, height);
      }
    });
    resizeObserver.observe(mount);

    const clock = new THREE.Clock();
    let rafId = 0;
    let timeoutId = 0;

    const projectHudOverlays = () => {
      const isNarrowPortrait = width < 640 && height >= 500;
      const bottomDockGuard = isNarrowPortrait
        ? 98
        : height < 500
          ? 54
          : width >= 1024
            ? 74
            : 64;
      const safeMaxY = Math.max(44, height - bottomDockGuard);
      const popupMinX = 28;
      const popupMaxX = Math.max(popupMinX, width - 28);
      const popupMinY = Math.min(safeMaxY, 56);

      // Project active unit HP/Shield/Mana & Star HUD tags directly via DOM refs
      animator.forEachActive((entry) => {
        const el = unitHudRefs.current.get(entry.spec.uid);
        if (!el) return;
        const isExtraTallHero =
          !entry.spec.specialKind &&
          (entry.spec.heroId === 'peacock' || entry.spec.heroId === 'beetle');
        const isWingedHero =
          !entry.spec.specialKind &&
          (entry.spec.heroId === 'phoenix' ||
            entry.spec.heroId === 'griffin' ||
            entry.spec.heroId === 'drake' ||
            entry.spec.heroId === 'falcon' ||
            entry.spec.heroId === 'sylph' ||
            entry.spec.heroId === 'swallow' ||
            entry.spec.heroId === 'raven' ||
            entry.spec.heroId === 'kitsune');
        const starMult =
          entry.spec.star === 3 ? 1.14 : entry.spec.star === 2 ? 1.06 : entry.spec.isSummonedMinion ? 0.84 : 1;
        const headHeight = entry.spec.specialKind === 'creep_boss'
          ? 1.56
          : entry.spec.specialKind === 'archer_tower'
            ? 1.44
            : entry.spec.isSummonedMinion
              ? 0.92
              : (isExtraTallHero ? 1.38 : isWingedHero ? 1.32 : 1.24) * starMult;
        _projVec.set(entry.curX, headHeight, entry.curZ);
        _projVec.project(camera);
        if (_projVec.z < -1 || _projVec.z > 1) {
          el.style.opacity = '0';
          return;
        }
        const rawPx = (_projVec.x * 0.5 + 0.5) * width;
        const rawPy = (-_projVec.y * 0.5 + 0.5) * height;
        const halfW = Math.min(48, Math.max(34, Math.ceil((el.offsetWidth || 64) / 2) + 4));
        const unitMinX = Math.min(width / 2, halfW);
        const unitMaxX = Math.max(unitMinX, width - halfW);
        const badgeH = Math.min(42, Math.max(18, el.offsetHeight || 26));
        const unitMinY = Math.min(safeMaxY, 44 + badgeH);
        const px = Math.min(unitMaxX, Math.max(unitMinX, rawPx));
        const py = Math.min(safeMaxY, Math.max(unitMinY, rawPy));
        el.style.opacity = '1';
        el.style.zIndex = String(Math.max(1, Math.min(999, Math.round(py))));
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
      });

      // Project floating damage/heal/dodge popups
      const curPopups = popupsRef.current;
      for (let i = 0; i < curPopups.length; i++) {
        const pop = curPopups[i];
        const el = popupHudRefs.current.get(pop.id);
        if (!el) continue;
        const w = gridToWorld(pop.row, pop.col, 1.18);
        _projVec.set(w.x, w.y, w.z);
        _projVec.project(camera);
        if (_projVec.z < -1 || _projVec.z > 1) {
          el.style.opacity = '0';
          continue;
        }
        const rawPx = (_projVec.x * 0.5 + 0.5) * width;
        const rawPy = (-_projVec.y * 0.5 + 0.5) * height;
        const px = Math.min(popupMaxX, Math.max(popupMinX, rawPx));
        const py = Math.min(safeMaxY, Math.max(popupMinY, rawPy));
        el.style.opacity = '1';
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        timeoutId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          timeoutId = window.setTimeout(cb, 80);
        }
      };
      timeoutId = window.setTimeout(poll, 5);
    };

    // Adaptive FPS sampler (skips software WebGL & hidden tabs)
    let fpsFrames = 0;
    let fpsAccum = 0;
    let lowFpsWindows = 0;
    let autoLowApplied = qualityModeRef.current === 'low';

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0, clock.getDelta()));
      const elapsed = clock.elapsedTime;
      animator.step(dt, elapsed);
      vfxPool.step(dt);
      decorManager.step(dt, elapsed);

      // Show gentle player-zone highlight when selecting/dragging during PREP
      const isPrep = phaseRef.current === 'PREP';
      zonePlate.visible =
        isPrep && (Boolean(selectedUidRef.current) || Boolean(activeDrag?.moved));

      // Keep selection ring glued to selected unit (never highlight summoned minions)
      const selId = selectedUidRef.current;
      const selGroup = selId ? animator.getUnitGroup(selId) : undefined;
      if (selGroup && !selGroup.userData.isSummonedMinion) {
        selRing.position.set(selGroup.position.x, 0.015, selGroup.position.z);
        selRing.visible = true;
      } else {
        selRing.visible = false;
      }

      // Auto-degrade rendering budget on sustained low FPS (< 28 FPS for 4s)
      if (
        !isSoftwareGl &&
        !autoLowApplied &&
        qualityModeRef.current === 'auto' &&
        !document.hidden &&
        dt > 0 &&
        dt < 0.25
      ) {
        fpsFrames += 1;
        fpsAccum += dt;
        if (fpsAccum >= 2.0) {
          const avgFps = fpsFrames / fpsAccum;
          fpsFrames = 0;
          fpsAccum = 0;
          if (avgFps < 28) {
            lowFpsWindows += 1;
            if (lowFpsWindows >= 2) {
              autoLowApplied = true;
              applyQuality(true);
              onQualityDropRef.current?.('low_fps');
            }
          } else {
            lowFpsWindows = 0;
          }
        }
      }

      renderer.render(scene, camera);
      projectHudOverlays();

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      if (hitTestRefHolder.current) {
        hitTestRefHolder.current.current = null;
      }
      clearPointerDrag();
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointercancel', handlePointerCancel);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      vfxPool.dispose();
      vfxPoolRef.current = null;
      decorManager.dispose();
      animator.dispose();
      animatorRef.current = null;
      applyQualityRef.current = null;
      applyThemeRef.current = null;
      selectRingRef.current = null;
      hoverRingRef.current = null;
      zonePlateRef.current = null;
      unitHudRefs.current.clear();
      popupHudRefs.current.clear();

      ownedGeos.forEach((g) => g.dispose());
      ownedMats.forEach((m) => m.dispose());
      envTarget.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      arena3dCache.release();
    };
  }, [isSoftwareGl]);

  // Apply explicit qualityMode toggles dynamically without recreating renderer
  useEffect(() => {
    if (isSoftwareGl) return;
    applyQualityRef.current?.(qualityMode === 'low');
  }, [qualityMode, isSoftwareGl]);

  // Apply arenaTheme changes dynamically without recreating renderer
  useEffect(() => {
    applyThemeRef.current?.(arenaTheme);
  }, [arenaTheme]);

  // Clear stale animations/KO entries/VFX pool when round resets or new match starts
  useEffect(() => {
    vfxPoolRef.current?.reset();
    animatorRef.current?.reset();
    animatorRef.current?.sync(
      syncUnitsRef.current,
      phaseRef.current === 'BATTLE' || phaseRef.current === 'ROUND_RESULT',
      castShadowRef.current,
      modelOverridesRef.current
    );
  }, [roundKey]);

  // Ingest new combat visual effects into the pooled 3D VFX system & unit motion animator
  useEffect(() => {
    if (phase === 'BATTLE' || phase === 'ROUND_RESULT') {
      vfxPoolRef.current?.ingestEffects(combatEffects);
      animatorRef.current?.ingestEffects(combatEffects);
    } else if (combatEffects.length === 0) {
      vfxPoolRef.current?.reset();
    }
  }, [combatEffects, phase]);

  // Synchronize live engine unit snapshots to the 3D animator
  useEffect(() => {
    animatorRef.current?.sync(
      syncUnits,
      phase === 'BATTLE' || phase === 'ROUND_RESULT',
      castShadowRef.current,
      modelOverrides
    );
  }, [syncUnits, phase, modelOverrides]);

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      {/* Isolated WebGL canvas mount container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Crisp DOM Overlay for Unit Identity Badges, Star/Role/Faction, HP/Shield/Mana & Popups */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {syncUnits.map((u) => {
          const isPlayerUnit = u.team === 'player';
          const badgeTone = u.isBoss
            ? 'border-red-400/80 bg-[#2a1212]/90'
            : u.specialKind === 'archer_tower'
              ? 'border-amber-400/80 bg-[#261c10]/88'
              : isPlayerUnit
                ? 'border-emerald-400/65 bg-[#10221e]/86'
                : 'border-rose-400/65 bg-[#291416]/86';
          const starColor = u.isBoss
            ? 'text-red-300'
            : u.specialKind === 'archer_tower'
              ? 'text-amber-300'
              : u.star === 3
                ? 'text-amber-300'
                : u.star === 2
                  ? 'text-sky-200'
                  : 'text-[#f6efe2]';
          const starTag = u.isBoss
            ? 'BOSS'
            : u.specialKind === 'archer_tower'
              ? 'TWR'
              : renderStarsBadge(u.star);

          const subRoleLabel = u.roles[0] ? ROLE_SHORT_LABELS[u.roles[0]] ?? u.roles[0].slice(0, 3).toUpperCase() : '';

          if (u.isSummonedMinion) {
            return (
              <div
                key={u.uid}
                ref={(el) => {
                  if (el) unitHudRefs.current.set(u.uid, el);
                  else unitHudRefs.current.delete(u.uid);
                }}
                className="absolute top-0 left-0 flex flex-col items-center will-change-transform pb-0.5"
                style={{ opacity: 0 }}
              >
                <div className="w-7 sm:w-8 flex flex-col gap-[1px]">
                  {u.shieldRatio > 0 && (
                    <div className="h-[1.5px] w-full bg-[#0b1016]/85 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-300"
                        style={{ width: `${Math.round(u.shieldRatio * 100)}%` }}
                      />
                    </div>
                  )}
                  <div className="h-[3px] w-full bg-[#0b1016]/90 border border-[#4c1d95]/85 rounded-[2px] overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.55)]">
                    <div
                      className={`h-full transition-[width] duration-100 ${
                        isPlayerUnit ? 'bg-purple-400' : 'bg-rose-400'
                      }`}
                      style={{ width: `${Math.round(u.hpRatio * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div
              key={u.uid}
              ref={(el) => {
                if (el) unitHudRefs.current.set(u.uid, el);
                else unitHudRefs.current.delete(u.uid);
              }}
              className="absolute top-0 left-0 flex flex-col items-center will-change-transform pb-0.5"
              style={{ opacity: 0 }}
            >
              {/* Star + Sub-role line cleanly above hero head */}
              <div className="mb-[1px] inline-flex items-center gap-[3px] rounded-sm bg-[#0f1722]/85 border border-[#1b222c] px-1 py-[0.5px] leading-none shadow-sm whitespace-nowrap">
                <span className={`text-[6.5px] lg:text-[7.5px] font-black leading-none shrink-0 ${starColor}`}>
                  {starTag}
                </span>
                {subRoleLabel && (
                  <span className="text-[6px] lg:text-[6.5px] font-bold text-[#cbd5e1] tracking-wide uppercase">
                    {subRoleLabel}
                  </span>
                )}
              </div>

              <div
                className={`flex flex-col items-center rounded border px-1 py-[1.5px] shadow-[0_2px_5px_rgba(0,0,0,0.6)] ${badgeTone}`}
              >
                <div className="flex items-center gap-[2px] leading-none whitespace-nowrap">
                  {u.roles[0] && (
                    <RoleVectorIcon roleId={u.roles[0]} size={7} />
                  )}
                  <span className="text-[6.5px] lg:text-[7.5px] font-extrabold text-[#f8f1e4] tracking-tight max-w-[44px] truncate">
                    {u.shortName}
                  </span>
                </div>

                {u.showBars && (
                  <div className="w-9 sm:w-10 lg:w-12 mt-[2px] flex flex-col gap-[1px]">
                    {u.shieldRatio > 0 && (
                      <div className="h-[2px] w-full bg-[#0b1016]/80 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-sky-300"
                          style={{ width: `${Math.round(u.shieldRatio * 100)}%` }}
                        />
                      </div>
                    )}
                    {/* Segmented HP Bar */}
                    <div className="relative h-[4px] w-full bg-[#0b1016]/85 border border-[#1b222c] rounded-[2px] overflow-hidden">
                      <div
                        className={`h-full transition-[width] duration-100 ${
                          isPlayerUnit ? 'bg-emerald-400' : 'bg-rose-400'
                        }`}
                        style={{ width: `${Math.round(u.hpRatio * 100)}%` }}
                      />
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(to right, transparent 0, transparent calc(20% - 1px), rgba(15,23,34,0.8) calc(20% - 1px), rgba(15,23,34,0.8) 20%)',
                        }}
                      />
                    </div>
                    {u.manaRatio > 0 && (
                      <div className="h-[2px] w-full bg-[#0b1016]/80 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-violet-400"
                          style={{ width: `${Math.round(u.manaRatio * 100)}%` }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {popups.map((pop) => (
          <span
            key={pop.id}
            ref={(el) => {
              if (el) popupHudRefs.current.set(pop.id, el);
              else popupHudRefs.current.delete(pop.id);
            }}
            className="absolute top-0 left-0 will-change-transform"
            style={{ opacity: 0 }}
          >
            <span
              className={`ssm-mc-float-up inline-block text-[10px] lg:text-xs font-black whitespace-nowrap ${
                pop.tone === 'heal'
                  ? 'text-emerald-300'
                  : pop.tone === 'crit'
                    ? 'text-amber-300'
                    : pop.tone === 'arcane'
                      ? 'text-violet-300'
                      : pop.tone === 'shield'
                        ? 'text-sky-300'
                        : pop.tone === 'dodge'
                          ? 'text-stone-200'
                          : 'text-rose-300'
              }`}
            >
              {pop.text}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
};

/**
 * Safe 3D chessboard wrapper with automatic WebGL capability probe,
 * webglcontextlost recovery, and React ErrorBoundary fallback to 2.5D/SVG.
 */
export const ChessBoard3D: React.FC<ChessBoard3DProps> = ({
  fallback = null,
  onContextLost,
  ...rest
}) => {
  const support = useMemo(() => detectWebGLSupport(), []);
  const [contextLost, setContextLost] = useState(false);

  if (!support.supported || contextLost) {
    return <>{fallback}</>;
  }

  return (
    <Arena3DErrorBoundary fallback={fallback}>
      <ChessBoard3DInner
        {...rest}
        isSoftwareGl={support.isSoftwareGl}
        onContextLost={() => {
          setContextLost(true);
          onContextLost?.();
        }}
      />
    </Arena3DErrorBoundary>
  );
};
