import { useEffect } from 'react';

export function useMiniChessLandscapeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    try {
      const orientation = window.screen?.orientation as
        | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
        | undefined;
      if (orientation && typeof orientation.lock === 'function') {
        orientation.lock('landscape').catch(() => {});
      }
    } catch {
      // Orientation lock is optional on desktop / iOS Safari
    }
  }, [active]);
}

export async function unlockMiniChessOrientation(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const orientation = window.screen?.orientation;
    if (orientation && typeof orientation.unlock === 'function') {
      orientation.unlock();
    }
  } catch {
    // Ignore unsupported browsers
  }
}
