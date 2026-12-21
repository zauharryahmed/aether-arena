import {
  drawHeroVector,
  drawSpecialUnitVector,
  type HeroVectorState,
} from './heroVectorCanvas';
import type { FactionId, HeroId, SpecialUnitId, UnitTeam } from './types';

/**
 * Resolves the canonical URL prefix for all 26 PNG hero sprites served from
 * `public/assets/heroes/<heroId>.png` while respecting Vite's `BASE_URL`
 * (root `/`, relative `./`, or subpath deployments).
 */
function resolveHeroSpriteBasePath(): string {
  const rawBase =
    (typeof import.meta !== 'undefined' &&
      (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
    '/';
  const normalized = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${normalized}assets/heroes`;
}

export const HERO_SPRITE_BASE_PATH = resolveHeroSpriteBasePath();

export const HERO_SPRITE_IDS: ReadonlySet<HeroId> = new Set<HeroId>([
  'armadillo',
  'axolotl',
  'badger',
  'basilisk',
  'beetle',
  'chameleon',
  'drake',
  'falcon',
  'golem',
  'gorilla',
  'griffin',
  'kitsune',
  'kodiak',
  'lynx',
  'mantis',
  'orangutan',
  'owl',
  'peacock',
  'phoenix',
  'raven',
  'salamander',
  'swallow',
  'sylph',
  'toad',
  'turtle',
  'wolf',
]);

/**
 * Maps Summoner summoned minions to existing parent hero PNG sprites so zero
 * extra image files are needed and the shared cache is reused directly.
 */
export const SUMMON_SPRITE_HERO_MAP: Partial<Record<SpecialUnitId, HeroId>> = {
  summon_beetle: 'beetle',
  summon_tadpole: 'toad',
  summon_crow: 'raven',
};

/**
 * Maps all special units (Summoner minions and creep-round enemies) to existing
 * parent hero PNG sprites without adding extra image files.
 */
export const SPECIAL_UNIT_SPRITE_HERO_MAP: Partial<Record<SpecialUnitId, HeroId>> = {
  ...SUMMON_SPRITE_HERO_MAP,
  creep_imp: 'badger',
  creep_boar: 'armadillo',
  creep_boss: 'drake',
};

export function resolveSpriteHeroId(id: HeroId | SpecialUnitId): HeroId | null {
  if (id in SPECIAL_UNIT_SPRITE_HERO_MAP) {
    return SPECIAL_UNIT_SPRITE_HERO_MAP[id as SpecialUnitId] ?? null;
  }
  return HERO_SPRITE_IDS.has(id as HeroId) ? (id as HeroId) : null;
}

/**
 * Heroes without a PNG file in `public/assets/heroes/`. Empty when all 26
 * sprites are present; loading/404 states still fall back safely to
 * `drawHeroVector`.
 */
export const VECTOR_FALLBACK_HERO_IDS: readonly HeroId[] = [];

/**
 * Natural horizontal facing direction baked into each PNG art file so that
 * `facing: 'right' | 'left'` always flips opposing units correctly.
 */
const SPRITE_NATURAL_FACING: Partial<Record<HeroId, 'left' | 'right'>> = {
  basilisk: 'left',
  griffin: 'left',
  mantis: 'left',
  phoenix: 'left',
};

export type HeroSpriteLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface HeroSpriteCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface HeroSpriteCacheEntry {
  status: HeroSpriteLoadStatus;
  image: HTMLImageElement | null;
  width: number;
  height: number;
  cropRect: HeroSpriteCropRect | null;
  retryCount: number;
  nextRetryAt: number;
}

type SpriteListener = (heroId: HeroId) => void;
type CacheResetListener = () => void;

const MAX_SPRITE_RETRIES = 2;
const RETRY_DELAYS_MS = [1200, 3000];

const spriteCache = new Map<HeroId, HeroSpriteCacheEntry>();
const retryTimers = new Map<HeroId, ReturnType<typeof setTimeout>>();
const spriteListeners = new Set<SpriteListener>();
const resetListeners = new Set<CacheResetListener>();
let cacheGeneration = 0;

function clearRetryTimer(heroId: HeroId): void {
  const timer = retryTimers.get(heroId);
  if (timer !== undefined) {
    clearTimeout(timer);
    retryTimers.delete(heroId);
  }
}

function notifyHeroListeners(heroId: HeroId): void {
  spriteListeners.forEach((fn) => {
    try {
      fn(heroId);
    } catch {
      // Ignore listener errors so cache notifications never break rendering
    }
  });
}

export function hasHeroSprite(heroId: HeroId): boolean {
  return HERO_SPRITE_IDS.has(heroId);
}

export function getHeroSpriteUrl(heroId: HeroId): string | null {
  if (!HERO_SPRITE_IDS.has(heroId)) return null;
  return `${HERO_SPRITE_BASE_PATH}/${heroId}.png`;
}

export function getHeroSpriteEntry(heroId: HeroId): HeroSpriteCacheEntry {
  if (!HERO_SPRITE_IDS.has(heroId)) {
    return {
      status: 'error',
      image: null,
      width: 0,
      height: 0,
      cropRect: null,
      retryCount: MAX_SPRITE_RETRIES,
      nextRetryAt: Infinity,
    };
  }
  return (
    spriteCache.get(heroId) ?? {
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
 * Computes a tight non-transparent bounding box once on image load so sprites
 * exported with outer transparent padding (e.g. 512×512 PNGs) render at the
 * same visual scale and foot alignment as tightly cropped sprites.
 */
function computeAlphaCropRect(img: HTMLImageElement): HeroSpriteCropRect {
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  const full: HeroSpriteCropRect = { sx: 0, sy: 0, sw: nw, sh: nh };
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

    // Tiny 2px breathing pad in sample space so outer ink/glow strokes never clip
    const pad = 1;
    const bx0 = Math.max(0, minX - pad);
    const by0 = Math.max(0, minY - pad);
    const bx1 = Math.min(sw - 1, maxX + pad);
    const by1 = Math.min(sh - 1, maxY + pad);

    const sx = Math.max(0, Math.floor(bx0 / scale));
    const sy = Math.max(0, Math.floor(by0 / scale));
    const cw = Math.min(nw - sx, Math.ceil((bx1 - bx0 + 1) / scale));
    const ch = Math.min(nh - sy, Math.ceil((by1 - by0 + 1) / scale));
    if (cw <= 0 || ch <= 0) return full;
    // Skip tiny trim differences so tightly-cropped sprites stay untouched
    if (cw > nw * 0.94 && ch > nh * 0.94) return full;
    return { sx, sy, sw: cw, sh: ch };
  } catch {
    return full;
  }
}

function shouldTriggerLoad(entry: HeroSpriteCacheEntry): boolean {
  if (entry.status === 'idle') return true;
  if (
    entry.status === 'error' &&
    entry.retryCount <= MAX_SPRITE_RETRIES &&
    Date.now() >= entry.nextRetryAt
  ) {
    return true;
  }
  return false;
}

export function loadHeroSprite(heroId: HeroId): void {
  if (typeof Image === 'undefined') return;
  if (!HERO_SPRITE_IDS.has(heroId)) return;
  const existing = spriteCache.get(heroId);
  if (existing && !shouldTriggerLoad(existing)) {
    return;
  }

  clearRetryTimer(heroId);

  const gen = cacheGeneration;
  const img = new Image();
  img.decoding = 'async';

  const entry: HeroSpriteCacheEntry = {
    status: 'loading',
    image: img,
    width: 0,
    height: 0,
    cropRect: null,
    retryCount: existing?.retryCount ?? 0,
    nextRetryAt: 0,
  };
  spriteCache.set(heroId, entry);

  let settled = false;

  const finalizeSuccess = () => {
    if (settled) return;
    if (gen !== cacheGeneration) return;
    if (spriteCache.get(heroId) !== entry) return;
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
    notifyHeroListeners(heroId);
  };

  const finalizeError = () => {
    if (settled) return;
    if (gen !== cacheGeneration) return;
    if (spriteCache.get(heroId) !== entry) return;
    settled = true;
    const nextAttempt = entry.retryCount + 1;
    entry.status = 'error';
    entry.image = null;
    entry.width = 0;
    entry.height = 0;
    entry.cropRect = null;
    entry.retryCount = nextAttempt;
    if (nextAttempt <= MAX_SPRITE_RETRIES) {
      const delayMs = RETRY_DELAYS_MS[nextAttempt - 1] ?? RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1];
      entry.nextRetryAt = Date.now() + delayMs;
      const timer = setTimeout(() => {
        retryTimers.delete(heroId);
        if (gen !== cacheGeneration) return;
        const current = spriteCache.get(heroId);
        if (current === entry && current.status === 'error') {
          loadHeroSprite(heroId);
        }
      }, delayMs);
      retryTimers.set(heroId, timer);
    } else {
      entry.nextRetryAt = Infinity;
    }
    notifyHeroListeners(heroId);
  };

  img.onload = finalizeSuccess;
  img.onerror = finalizeError;

  img.src = `${HERO_SPRITE_BASE_PATH}/${heroId}.png`;

  if (img.complete && img.naturalWidth > 0) {
    finalizeSuccess();
  }
}

export function preloadAllHeroSprites(): void {
  HERO_SPRITE_IDS.forEach((heroId) => loadHeroSprite(heroId));
}

export function subscribeHeroSprite(listener: SpriteListener): () => void {
  spriteListeners.add(listener);
  return () => {
    spriteListeners.delete(listener);
  };
}

export function registerHeroCacheResetListener(listener: CacheResetListener): () => void {
  resetListeners.add(listener);
  return () => {
    resetListeners.delete(listener);
  };
}

export function getHeroSpriteCacheGeneration(): number {
  return cacheGeneration;
}

/**
 * Clears the cached hero PNG images and invokes any registered GPU/texture
 * cleanup listeners (e.g. Three.js CanvasTexture cache). Safe to call on
 * match reset (`handlePlayAgain`).
 */
export function clearHeroSpriteCache(): void {
  cacheGeneration += 1;
  retryTimers.forEach((timer) => clearTimeout(timer));
  retryTimers.clear();
  spriteCache.forEach((entry) => {
    if (entry.image) {
      entry.image.onload = null;
      entry.image.onerror = null;
    }
  });
  spriteCache.clear();
  resetListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore cleanup listener errors
    }
  });
}

function drawTeamBaseRing(
  ctx: CanvasRenderingContext2D,
  team: UnitTeam | 'neutral'
): void {
  if (team === 'neutral') return;
  ctx.save();
  ctx.strokeStyle =
    team === 'player' ? 'rgba(20, 184, 166, 0.42)' : 'rgba(239, 68, 68, 0.44)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(64, 111, 34, 8.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawStarAura(
  ctx: CanvasRenderingContext2D,
  star: number
): void {
  if (star < 2) return;
  ctx.save();
  const grad = ctx.createRadialGradient(64, 68, 8, 64, 68, star === 3 ? 52 : 44);
  if (star === 3) {
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.38)');
    grad.addColorStop(0.55, 'rgba(245, 158, 11, 0.16)');
    grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  } else {
    grad.addColorStop(0, 'rgba(125, 211, 252, 0.30)');
    grad.addColorStop(0.6, 'rgba(56, 189, 248, 0.12)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 68, star === 3 ? 52 : 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws the cached PNG hero sprite onto a 128×128 logical artboard with
 * aspect-ratio preservation, horizontal flip, idle bob, subtle team ring,
 * star aura, and hit-flash overlay. Automatically falls back to
 * `drawHeroVector` when the hero has no PNG, is still loading, or errored.
 *
 * Returns `true` when the PNG sprite was drawn, or `false` when fallback ran.
 */
export function drawHeroSpriteOrFallback(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  state: HeroVectorState = {}
): boolean {
  const entry = getHeroSpriteEntry(heroId);

  if (HERO_SPRITE_IDS.has(heroId) && shouldTriggerLoad(entry)) {
    loadHeroSprite(heroId);
  }

  if (entry.status !== 'ready' || !entry.image || entry.width <= 0 || entry.height <= 0) {
    drawHeroVector(ctx, heroId, state);
    return false;
  }

  const team = state.team ?? 'neutral';
  const star = state.star ?? 1;
  const desiredFacing = state.facing ?? (team === 'bot' ? 'left' : 'right');
  const naturalFacing = SPRITE_NATURAL_FACING[heroId] ?? 'right';
  const flipX = desiredFacing !== naturalFacing;
  const bobY = state.time !== undefined ? Math.sin(state.time * 3.2) * 2.2 : 0;

  ctx.save();

  if (state.shadow !== false) {
    // PNG sprites already carry a subtle baked shadow; add only a light team ring tint
    drawTeamBaseRing(ctx, team);
  }

  if (star >= 2) {
    drawStarAura(ctx, star);
  }

  // Fit trimmed sprite naturally inside 110×104 box anchored bottom-center at y=115
  const crop = entry.cropRect ?? { sx: 0, sy: 0, sw: entry.width, sh: entry.height };
  const maxW = 110;
  const maxH = 104;
  const aspect = crop.sw / crop.sh;
  let drawW = maxW;
  let drawH = maxW / aspect;
  if (drawH > maxH) {
    drawH = maxH;
    drawW = maxH * aspect;
  }

  const bottomY = 115 + bobY;

  ctx.save();
  ctx.translate(64, bottomY - drawH / 2);
  if (flipX) {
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

  if (state.isHitFlash) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
    ctx.fillRect(0, 0, 128, 128);
    ctx.restore();
  }

  ctx.restore();
  return true;
}

/**
 * Draws a special unit onto a 128×128 logical artboard by reusing its parent
 * hero PNG from the shared cache:
 * - Summoner minions (`summon_beetle`, `summon_tadpole`, `summon_crow`): ~90×84, subtle violet aura/tint.
 * - Creep minions (`creep_imp`, `creep_boar`): ~102×96, subtle red-orange aura/tint.
 * - Creep boss (`creep_boss`): ~116×110, subtle crimson-gold aura/tint.
 * Safely falls back to `drawSpecialUnitVector` when unavailable or errored.
 */
export function drawSpecialUnitSpriteOrFallback(
  ctx: CanvasRenderingContext2D,
  kind: SpecialUnitId,
  state: HeroVectorState & { factionId?: FactionId } = {}
): boolean {
  const parentHeroId = SPECIAL_UNIT_SPRITE_HERO_MAP[kind];
  if (!parentHeroId) {
    drawSpecialUnitVector(ctx, kind, state);
    return false;
  }

  const entry = getHeroSpriteEntry(parentHeroId);
  if (HERO_SPRITE_IDS.has(parentHeroId) && shouldTriggerLoad(entry)) {
    loadHeroSprite(parentHeroId);
  }

  if (entry.status !== 'ready' || !entry.image || entry.width <= 0 || entry.height <= 0) {
    drawSpecialUnitVector(ctx, kind, state);
    return false;
  }

  const team = state.team ?? 'neutral';
  const isBoss = kind === 'creep_boss';
  const isCreep = kind === 'creep_imp' || kind === 'creep_boar';
  const desiredFacing = state.facing ?? (team === 'bot' ? 'left' : 'right');
  const naturalFacing = SPRITE_NATURAL_FACING[parentHeroId] ?? 'right';
  const flipX = desiredFacing !== naturalFacing;

  const bobFreq = isBoss ? 2.4 : isCreep ? 3.6 : 4.2;
  const bobAmp = isBoss ? 2.0 : isCreep ? 2.2 : 2.4;
  const bobY = state.time !== undefined ? Math.sin(state.time * bobFreq) * bobAmp : 0;

  ctx.save();

  // Distinct translucent aura behind special unit (crimson-gold boss, red-orange creep, violet summon)
  const auraRadius = isBoss ? 54 : isCreep ? 50 : 46;
  const auraCenterY = isBoss ? 70 : isCreep ? 72 : 74;
  const auraGrad = ctx.createRadialGradient(64, auraCenterY, 6, 64, auraCenterY, auraRadius);
  if (isBoss) {
    auraGrad.addColorStop(0, 'rgba(251, 191, 36, 0.36)');
    auraGrad.addColorStop(0.42, 'rgba(185, 28, 28, 0.34)');
    auraGrad.addColorStop(1, 'rgba(127, 29, 29, 0)');
  } else if (isCreep) {
    auraGrad.addColorStop(0, 'rgba(251, 146, 60, 0.38)');
    auraGrad.addColorStop(0.58, 'rgba(220, 38, 38, 0.2)');
    auraGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
  } else {
    auraGrad.addColorStop(0, 'rgba(192, 132, 252, 0.42)');
    auraGrad.addColorStop(0.6, 'rgba(147, 51, 234, 0.18)');
    auraGrad.addColorStop(1, 'rgba(147, 51, 234, 0)');
  }
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(64, auraCenterY, auraRadius, 0, Math.PI * 2);
  ctx.fill();

  if (state.shadow !== false) {
    // Whisper-thin base ring tinted by unit role
    ctx.save();
    if (isBoss) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.68)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(64, 112, 36, 9.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isCreep) {
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.56)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(64, 111, 30, 7.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle =
        team === 'bot' ? 'rgba(244, 63, 94, 0.48)' : 'rgba(168, 85, 247, 0.56)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(64, 111, 26, 6.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Fit trimmed sprite inside role-appropriate bounding box, bottom-anchored cleanly
  const crop = entry.cropRect ?? { sx: 0, sy: 0, sw: entry.width, sh: entry.height };
  const maxW = isBoss ? 116 : isCreep ? 102 : 90;
  const maxH = isBoss ? 110 : isCreep ? 96 : 84;
  const aspect = crop.sw / crop.sh;
  let drawW = maxW;
  let drawH = maxW / aspect;
  if (drawH > maxH) {
    drawH = maxH;
    drawW = maxH * aspect;
  }

  const bottomY = (isBoss ? 116 : isCreep ? 114 : 113) + bobY;

  ctx.save();
  ctx.translate(64, bottomY - drawH / 2);
  if (flipX) {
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

  // Thin translucent tint distinguishing boss/creep/summon from main heroes, plus hit flash
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  if (state.isHitFlash) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  } else if (isBoss) {
    ctx.fillStyle = 'rgba(153, 27, 27, 0.18)';
  } else if (isCreep) {
    ctx.fillStyle = 'rgba(234, 88, 12, 0.16)';
  } else {
    ctx.fillStyle =
      team === 'bot' ? 'rgba(244, 63, 94, 0.16)' : 'rgba(168, 85, 247, 0.22)';
  }
  ctx.fillRect(0, 0, 128, 128);
  ctx.restore();

  ctx.restore();
  return true;
}
