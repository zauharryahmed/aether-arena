import React, { useCallback, useMemo } from 'react';
import { isPlayerZoneRow } from './BoardAdapter';
import {
  ChessBoard3D,
  type Arena3DQualityMode,
  type Board3DDragState,
  type TileDropState,
} from './ChessBoard3D';
import { useMiniChessGlbOverrides } from './glbLoader';
import { useArena3DSync, type UseArena3DSyncParams } from './useArena3DSync';
import type {
  ArenaRoundTheme,
  CombatVisualEffect,
  FloatingCombatPopup,
} from '../types';
import type { UnitModelOverrideMap } from './UnitMesh3D';

export type { Board3DDragState };

export interface Arena3DStageProps extends UseArena3DSyncParams {
  popups?: FloatingCombatPopup[];
  combatEffects?: CombatVisualEffect[];
  roundKey?: string | number;
  selectedUid?: string | null;
  deployCap: number;
  isSelectedFromBench?: boolean;
  qualityMode?: Arena3DQualityMode;
  arenaTheme?: ArenaRoundTheme;
  className?: string;
  fallback?: React.ReactNode;
  modelOverrides?: UnitModelOverrideMap;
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

/**
 * Lazy-loadable wrapper combining useArena3DSync + ChessBoard3D + CombatVfxPool
 * so Three.js splits into its own async chunk instead of inflating the initial bundle.
 */
const Arena3DStage: React.FC<Arena3DStageProps> = ({
  phase,
  boardUnits,
  placedTowers,
  previewCreepUnits,
  previewBotUnits,
  placedBotTowers,
  battleUnits,
  popups = [],
  combatEffects = [],
  roundKey,
  selectedUid,
  deployCap,
  isSelectedFromBench = false,
  qualityMode = 'auto',
  arenaTheme,
  className,
  fallback,
  modelOverrides,
  hitTestClientPointRef,
  onTileClick,
  onTileMoveOrDeploy,
  onTileDropToBench,
  onBoardDragStateChange,
  onQualityDrop,
  onContextLost,
}) => {
  const syncUnits = useArena3DSync({
    phase,
    boardUnits,
    placedTowers,
    previewCreepUnits,
    previewBotUnits,
    placedBotTowers,
    battleUnits,
  });

  const { overrides: mergedOverrides } = useMiniChessGlbOverrides({
    enabled: qualityMode !== 'low',
    externalOverrides: modelOverrides,
  });

  const boardCount = boardUnits.length;

  const boardUnitByCell = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of boardUnits) {
      map.set(`${u.row},${u.col}`, u.uid);
    }
    return map;
  }, [boardUnits]);

  const towerCellSet = useMemo(() => {
    const set = new Set<string>();
    for (const pt of placedTowers) {
      set.add(`${pt.row},${pt.col}`);
    }
    return set;
  }, [placedTowers]);

  const getDraggableUnitAtTile = useCallback(
    (row: number, col: number) => {
      const hero = boardUnitByCell.get(`${row},${col}`);
      if (hero) return hero;
      const twr = placedTowers.find((pt) => pt.row === row && pt.col === col);
      if (twr) return twr.tower.id;
      return null;
    },
    [boardUnitByCell, placedTowers]
  );

  const getTileDropState = useCallback(
    (row: number, col: number, draggingUid: string | null): TileDropState => {
      if (phase !== 'PREP') return 'none';
      if (!isPlayerZoneRow(row)) return 'invalid';

      const key = `${row},${col}`;
      const activeUid = draggingUid ?? selectedUid;
      if (!activeUid) return 'none';

      const isTower = placedTowers.some((pt) => pt.tower.id === activeUid);
      if (isTower) {
        if (boardUnitByCell.has(key)) return 'invalid';
        const otherTower = placedTowers.find(
          (pt) => pt.tower.id !== activeUid && pt.row === row && pt.col === col
        );
        if (otherTower) return 'invalid';
        const currentTower = placedTowers.find(
          (pt) => pt.tower.id === activeUid && pt.row === row && pt.col === col
        );
        if (currentTower) return 'none';
        return 'valid';
      }

      const occUid = boardUnitByCell.get(key);
      if (occUid) {
        return occUid === activeUid ? 'none' : 'swap';
      }
      if (towerCellSet.has(key)) {
        return 'invalid';
      }

      const draggingFromBench = !draggingUid && isSelectedFromBench;
      if (draggingFromBench && boardCount >= deployCap) {
        return 'invalid';
      }
      return 'valid';
    },
    [
      phase,
      selectedUid,
      boardUnitByCell,
      towerCellSet,
      placedTowers,
      isSelectedFromBench,
      boardCount,
      deployCap,
    ]
  );

  return (
    <ChessBoard3D
      syncUnits={syncUnits}
      popups={popups}
      combatEffects={combatEffects}
      phase={phase}
      roundKey={roundKey}
      selectedUid={selectedUid}
      qualityMode={qualityMode}
      arenaTheme={arenaTheme}
      className={className}
      fallback={fallback}
      modelOverrides={mergedOverrides}
      getTileDropState={getTileDropState}
      getDraggableUnitAtTile={getDraggableUnitAtTile}
      hitTestClientPointRef={hitTestClientPointRef}
      onTileClick={onTileClick}
      onTileMoveOrDeploy={onTileMoveOrDeploy}
      onTileDropToBench={onTileDropToBench}
      onBoardDragStateChange={onBoardDragStateChange}
      onQualityDrop={onQualityDrop}
      onContextLost={onContextLost}
    />
  );
};

export default Arena3DStage;
