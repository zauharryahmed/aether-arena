export {
  BOARD_HALF_SPAN,
  BOARD_HALF_SPAN_X,
  BOARD_HALF_SPAN_Z,
  BOARD_SPAN,
  BOARD_SPAN_X,
  BOARD_SPAN_Z,
  getStarVisualScale,
  getTileColorHex,
  getUnitFacingYaw,
  getUnitPalette3D,
  gridToWorld,
  isPlayerZoneRow,
  SPECIAL_UNIT_PALETTE_3D,
  STAR_RIM_HEX,
  TEAM_PALETTE_3D,
  TILE_GAP,
  TILE_HEIGHT,
  TILE_SIZE,
  TILE_TOP_Y,
  worldToGrid,
  type GridCoord,
  type UnitPalette3D,
  type WorldPoint3D,
} from './BoardAdapter';
export {
  ChessBoard3D,
  type Arena3DQualityMode,
  type ChessBoard3DProps,
  type TileDropState,
} from './ChessBoard3D';
export { CombatVfxPool } from './CombatVfxPool';
export {
  DEFAULT_GLB_BASE_URL,
  glbModelCache,
  PRIORITY_GLB_MODEL_SLOTS,
  useMiniChessGlbOverrides,
  type GlbSlotConfig,
  type UnitModelSlotKey,
  type UseMiniChessGlbOverridesOptions,
  type UseMiniChessGlbOverridesResult,
} from './glbLoader';
export { arena3dCache, sharedUnitGeos } from './sharedResources';
export {
  createUnitMesh3D,
  UnitMesh3D,
  updateUnitMesh3D,
  type UnitMesh3DProps,
  type UnitMesh3DSpec,
  type UnitModelOverrideMap,
} from './UnitMesh3D';
export {
  Arena3DUnitAnimator,
  useArena3DSync,
  type Arena3DProjectedUnit,
  type Arena3DSyncUnit,
  type UseArena3DSyncParams,
} from './useArena3DSync';
export {
  Arena3DErrorBoundary,
  detectWebGLSupport,
  type WebGLSupportInfo,
} from './WebGLGuard';
