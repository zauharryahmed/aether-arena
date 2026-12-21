import type { CommanderId } from './types';

/**
 * Resolves the canonical URL prefix for the 4 Commander PNG sprites served from
 * `public/assets/commanders/<commanderId>.png` while respecting Vite's `BASE_URL`
 * (root `/`, relative `./`, or subpath deployments).
 */
function resolveCommanderSpriteBasePath(): string {
  const rawBase =
    (typeof import.meta !== 'undefined' &&
      (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
    '/';
  const normalized = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${normalized}assets/commanders`;
}

export const COMMANDER_SPRITE_BASE_PATH = resolveCommanderSpriteBasePath();

export const COMMANDER_SPRITE_MAP: Readonly<Record<CommanderId, string>> = {
  brave: 'brave.png',
  lovely: 'lovely.png',
  genius: 'genius.png',
  hardy: 'hardy.png',
};

export const COMMANDER_SPRITE_IDS: ReadonlySet<CommanderId> = new Set<CommanderId>([
  'brave',
  'lovely',
  'genius',
  'hardy',
]);

export type CommanderSpriteLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface CommanderSpriteCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface CommanderSpriteCacheEntry {
  status: CommanderSpriteLoadStatus;
  image: HTMLImageElement | null;
  width: number;
  height: number;
  cropRect: CommanderSpriteCropRect | null;
  retryCount: number;
  nextRetryAt: number;
}

export interface CommanderSpriteDrawOptions {
  /** Extra top padding ratio (0..0.2) to keep crowns/plumes/hoods completely unclipped */
  headroomRatio?: number;
  /** Subtle horizontal flip when desired */
  flipX?: boolean;
  /** Focus region: 'full' (full body) or 'bust' (upper torso + head for tiny avatars) */
  framing?: 'full' | 'bust';
}

type CommanderSpriteListener = (commanderId: CommanderId) => void;
type CommanderCacheResetListener = () => void;

const MAX_COMMANDER_RETRIES = 2;
const RETRY_DELAYS_MS = [1200, 3000];

const commanderCache = new Map<CommanderId, CommanderSpriteCacheEntry>();
const retryTimers = new Map<CommanderId, ReturnType<typeof setTimeout>>();
const spriteListeners = new Set<CommanderSpriteListener>();
const resetListeners = new Set<CommanderCacheResetListener>();
let cacheGeneration = 0;

function clearRetryTimer(commanderId: CommanderId): void {
  const timer = retryTimers.get(commanderId);
  if (timer !== undefined) {
    clearTimeout(timer);
    retryTimers.delete(commanderId);
  }
}

function notifyCommanderListeners(commanderId: CommanderId): void {
  spriteListeners.forEach((fn) => {
    try {
      fn(commanderId);
    } catch {
      // Ignore listener errors so cache notifications never break rendering
    }
  });
}

function shouldTriggerLoad(entry: CommanderSpriteCacheEntry): boolean {
  if (entry.status === 'idle') return true;
  if (
    entry.status === 'error' &&
    entry.retryCount <= MAX_COMMANDER_RETRIES &&
    Date.now() >= entry.nextRetryAt
  ) {
    return true;
  }
  return false;
}

export function getCommanderSpriteUrl(commanderId: CommanderId): string | null {
  const file = COMMANDER_SPRITE_MAP[commanderId];
  if (!file) return null;
  return `${COMMANDER_SPRITE_BASE_PATH}/${file}`;
}

export function getCommanderSpriteEntry(commanderId: CommanderId): CommanderSpriteCacheEntry {
  if (!COMMANDER_SPRITE_IDS.has(commanderId)) {
    return {
      status: 'error',
      image: null,
      width: 0,
      height: 0,
      cropRect: null,
      retryCount: MAX_COMMANDER_RETRIES + 1,
      nextRetryAt: Infinity,
    };
  }
  return (
    commanderCache.get(commanderId) ?? {
      status: 'idle',
      image: null,
      width: 0,
      height: 0,
      cropRect: null,
      retryCount: 0,
      nextRetryAt: 0,
    }
  );
}

/**
 * Computes a tight non-transparent bounding box once on image load while keeping
 * a gentle margin so crowns, helmet plumes, swords, and hoods never clip.
 */
function computeAlphaCropRect(img: HTMLImageElement): CommanderSpriteCropRect {
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  const full: CommanderSpriteCropRect = { sx: 0, sy: 0, sw: nw, sh: nh };
  if (typeof document === 'undefined' || nw <= 0 || nh <= 0) return full;
  try {
    const sampleMax = 128;
    const scale = Math.min(1, sampleMax / Math.max(nw, nh));
    const sw = Math.max(1, Math.round(nw * scale));
    const sh = Math.max(1, Math.round(nh * scale));
    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return full;
    ctx.clearRect(0, 0, sw, sh);
    ctx.drawImage(img, 0, 0, sw, sh);
    const data = ctx.getImageData(0, 0, sw, sh).data;

    let minX = sw;
    let minY = sh;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const a = data[(y * sw + x) * 4 + 3];
        if (a > 12) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return full;

    const padX = 2;
    const padTop = 3; // generous top headroom for crowns/plumes
    const padBottom = 1;
    const bx0 = Math.max(0, minX - padX);
    const by0 = Math.max(0, minY - padTop);
    const bx1 = Math.min(sw - 1, maxX + padX);
    const by1 = Math.min(sh - 1, maxY + padBottom);

    const sx = Math.max(0, Math.floor(bx0 / scale));
    const sy = Math.max(0, Math.floor(by0 / scale));
    const cw = Math.min(nw - sx, Math.ceil((bx1 - bx0 + 1) / scale));
    const ch = Math.min(nh - sy, Math.ceil((by1 - by0 + 1) / scale));
    if (cw <= 0 || ch <= 0) return full;
    if (cw > nw * 0.95 && ch > nh * 0.95) return full;
    return { sx, sy, sw: cw, sh: ch };
  } catch {
    return full;
  }
}

export function loadCommanderSprite(commanderId: CommanderId): void {
  if (typeof Image === 'undefined') return;
  if (!COMMANDER_SPRITE_IDS.has(commanderId)) return;
  const existing = commanderCache.get(commanderId);
  if (existing && !shouldTriggerLoad(existing)) {
    return;
  }

  const url = getCommanderSpriteUrl(commanderId);
  if (!url) return;

  clearRetryTimer(commanderId);

  const gen = cacheGeneration;
  const img = new Image();
  img.decoding = 'async';

  const entry: CommanderSpriteCacheEntry = {
    status: 'loading',
    image: img,
    width: 0,
    height: 0,
    cropRect: null,
    retryCount: existing?.retryCount ?? 0,
    nextRetryAt: 0,
  };
  commanderCache.set(commanderId, entry);

  let settled = false;

  const finalizeSuccess = () => {
    if (settled) return;
    if (gen !== cacheGeneration) return;
    if (commanderCache.get(commanderId) !== entry) return;
    settled = true;
    const valid = img.naturalWidth > 0 && img.naturalHeight > 0;
    if (!valid) {
      finalizeError();
      return;
    }
    entry.status = 'ready';
    entry.width = img.naturalWidth;
    entry.height = img.naturalHeight;
    entry.cropRect = computeAlphaCropRect(img);
    entry.retryCount = 0;
    entry.nextRetryAt = 0;
    notifyCommanderListeners(commanderId);
  };

  const finalizeError = () => {
    if (settled) return;
    if (gen !== cacheGeneration) return;
    if (commanderCache.get(commanderId) !== entry) return;
    settled = true;
    const nextAttempt = entry.retryCount + 1;
    entry.status = 'error';
    entry.image = null;
    entry.width = 0;
    entry.height = 0;
    entry.cropRect = null;
    entry.retryCount = nextAttempt;
    if (nextAttempt <= MAX_COMMANDER_RETRIES) {
      const delayMs =
        RETRY_DELAYS_MS[nextAttempt - 1] ?? RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1];
      entry.nextRetryAt = Date.now() + delayMs;
      const timer = setTimeout(() => {
        retryTimers.delete(commanderId);
        if (gen !== cacheGeneration) return;
        const current = commanderCache.get(commanderId);
        if (current === entry && current.status === 'error') {
          loadCommanderSprite(commanderId);
        }
      }, delayMs);
      retryTimers.set(commanderId, timer);
    } else {
      entry.nextRetryAt = Infinity;
    }
    notifyCommanderListeners(commanderId);
  };

  img.onload = finalizeSuccess;
  img.onerror = finalizeError;

  img.src = url;

  if (img.complete && img.naturalWidth > 0) {
    finalizeSuccess();
  }
}

export function preloadAllCommanderSprites(): void {
  COMMANDER_SPRITE_IDS.forEach((commanderId) => loadCommanderSprite(commanderId));
}

export function subscribeCommanderSprite(listener: CommanderSpriteListener): () => void {
  spriteListeners.add(listener);
  return () => {
    spriteListeners.delete(listener);
  };
}

export function registerCommanderCacheResetListener(
  listener: CommanderCacheResetListener
): () => void {
  resetListeners.add(listener);
  return () => {
    resetListeners.delete(listener);
  };
}

export function getCommanderSpriteCacheGeneration(): number {
  return cacheGeneration;
}

/**
 * Clears cached Commander PNG images, cancels any pending retry timers, and
 * notifies registered cleanup listeners. Safe to call on `resetMatch()`.
 */
export function clearCommanderSpriteCache(): void {
  cacheGeneration += 1;
  retryTimers.forEach((timer) => clearTimeout(timer));
  retryTimers.clear();
  commanderCache.forEach((entry) => {
    if (entry.image) {
      entry.image.onload = null;
      entry.image.onerror = null;
    }
  });
  commanderCache.clear();
  resetListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore cleanup listener errors
    }
  });
}

export function isCommanderSpriteReady(commanderId: CommanderId): boolean {
  const entry = getCommanderSpriteEntry(commanderId);
  return (
    entry.status === 'ready' &&
    Boolean(entry.image) &&
    Boolean(entry.image?.complete) &&
    (entry.image?.naturalWidth ?? 0) > 0 &&
    entry.width > 0 &&
    entry.height > 0
  );
}

/**
 * Draws the cached Commander PNG onto a square Canvas 2D context preserving
 * aspect ratio and generous top headroom so crowns/plumes never clip.
 * Returns `true` if PNG was drawn, or `false` if unavailable/loading/errored.
 */
export function drawCommanderSprite(
  ctx: CanvasRenderingContext2D,
  commanderId: CommanderId,
  canvasSize: number,
  options: CommanderSpriteDrawOptions = {}
): boolean {
  const entry = getCommanderSpriteEntry(commanderId);
  if (COMMANDER_SPRITE_IDS.has(commanderId) && shouldTriggerLoad(entry)) {
    loadCommanderSprite(commanderId);
  }
  if (
    entry.status !== 'ready' ||
    !entry.image ||
    !entry.image.complete ||
    entry.image.naturalWidth <= 0 ||
    entry.width <= 0 ||
    entry.height <= 0
  ) {
    return false;
  }

  const baseCrop = entry.cropRect ?? { sx: 0, sy: 0, sw: entry.width, sh: entry.height };
  const framing = options.framing ?? 'full';
  // Bust framing zooms cleanly onto upper 56% of trimmed character for small circular avatars
  const crop: CommanderSpriteCropRect =
    framing === 'bust'
      ? {
          sx: baseCrop.sx + Math.round(baseCrop.sw * 0.14),
          sy: baseCrop.sy,
          sw: Math.max(1, Math.round(baseCrop.sw * 0.72)),
          sh: Math.max(1, Math.round(baseCrop.sh * 0.56)),
        }
      : baseCrop;

  const headroomRatio = options.headroomRatio ?? 0.08;
  const topPad = canvasSize * headroomRatio;
  const bottomPad = canvasSize * 0.02;
  const availW = canvasSize * 0.96;
  const availH = Math.max(1, canvasSize - topPad - bottomPad);

  const aspect = crop.sw / crop.sh;
  let drawW = availW;
  let drawH = availW / aspect;
  if (drawH > availH) {
    drawH = availH;
    drawW = availH * aspect;
  }

  const cx = canvasSize / 2;
  const bottomY = canvasSize - bottomPad;

  ctx.save();
  ctx.clearRect(0, 0, canvasSize, canvasSize);
  ctx.translate(cx, bottomY - drawH / 2);
  if (options.flipX) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(
    entry.image,
    crop.sx,
    crop.sy,
    crop.sw,
    crop.sh,
    -drawW / 2,
    -drawH / 2,
    drawW,
    drawH
  );
  ctx.restore();
  return true;
}
