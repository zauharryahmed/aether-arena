/**
 * Preserves the exact Firebase Auth modular v11.0.1 login rules:
 * - Email & Password ONLY (signInWithEmailAndPassword, createUserWithEmailAndPassword,
 *   sendPasswordResetEmail, signOut, onAuthStateChanged)
 * - No Google login, no firebase-analytics
 * - Local password hint stored per lowercase email (never raw password)
 * - Wrapped in try-catch with clean Indonesian error messages & Guest (Offline) fallback
 * - Firestore match stats sync with per-user LocalStorage fallback
 */

export interface AuthUserSummary {
  uid: string;
  email: string;
  displayName: string;
  isGuest: boolean;
}

export interface PlayerChessStats {
  wins: number;
  top2: number;
  losses: number;
  matches: number;
  points: number;
}

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCi_abJXL5c9jJvFwTM24xFWOTWM3h_CQM',
  authDomain: 'aether-arena-419c5.firebaseapp.com',
  projectId: 'aether-arena-419c5',
  storageBucket: 'aether-arena-419c5.firebasestorage.app',
  messagingSenderId: '869539631340',
  appId: '1:869539631340:web:485122d5e152122e7655c9',
  measurementId: 'G-XPVLT5J2YH',
};

const FIREBASE_APP_CDN = 'https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js';
const FIREBASE_AUTH_CDN = 'https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js';
const FIREBASE_DB_CDN = 'https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js';

const HINT_STORAGE_KEY = 'aether_arena_password_hints';
const STATS_STORAGE_KEY = 'aether_chess_stats';
const MAX_HINT_LENGTH = 120;

/* eslint-disable @typescript-eslint/no-explicit-any */
let firebaseAuth: any = null;
let firebaseAuthMod: any = null;
let firebaseDb: any = null;
let firebaseDbMod: any = null;
let initPromise: Promise<void> | null = null;

function normalizeEmail(email: string): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function loadHintMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(HINT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function savePasswordHint(email: string, hint: string): boolean {
  const normalized = normalizeEmail(email);
  const cleanHint = typeof hint === 'string' ? hint.trim().slice(0, MAX_HINT_LENGTH) : '';
  if (!normalized || !cleanHint) return false;
  try {
    const map = loadHintMap();
    map[normalized] = cleanHint;
    localStorage.setItem(HINT_STORAGE_KEY, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

export function getPasswordHint(email: string): string | null {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  try {
    const map = loadHintMap();
    const val = map[normalized];
    return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
  } catch {
    return null;
  }
}

function formatAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
      ? (err as { code: string }).code
      : '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Format email tidak valid.';
    case 'auth/user-disabled':
      return 'Akun ini telah dinonaktifkan.';
    case 'auth/user-not-found':
      return 'Email belum terdaftar. Silakan buat akun di tab Daftar.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email atau password salah.';
    case 'auth/email-already-in-use':
      return 'Email sudah terdaftar. Silakan gunakan tab Masuk.';
    case 'auth/weak-password':
      return 'Password terlalu lemah (minimal 6 karakter).';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.';
    case 'auth/network-request-failed':
      return 'Koneksi jaringan gagal. Periksa internet Anda atau main sebagai Guest.';
    case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
    case 'auth/api-key-not-valid':
    case 'auth/configuration-not-found':
    case 'auth/operation-not-allowed':
      return 'Firebase Auth belum aktif/terkonfigurasi. Gunakan tombol Main sebagai Guest (Offline).';
    default:
      return 'Tidak dapat terhubung ke layanan autentikasi. Anda tetap bisa main sebagai Guest (Offline).';
  }
}

async function ensureFirebaseInitialized(): Promise<void> {
  if (firebaseAuth) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const appMod = await import(/* @vite-ignore */ FIREBASE_APP_CDN);
      const authMod = await import(/* @vite-ignore */ FIREBASE_AUTH_CDN);
      const app =
        appMod.getApps().length > 0
          ? appMod.getApp()
          : appMod.initializeApp(FIREBASE_CONFIG);
      firebaseAuth = authMod.getAuth(app);
      firebaseAuthMod = authMod;

      try {
        const dbMod = await import(/* @vite-ignore */ FIREBASE_DB_CDN);
        firebaseDb = dbMod.getFirestore(app);
        firebaseDbMod = dbMod;
      } catch {
        firebaseDb = null;
      }
    } catch {
      firebaseAuth = null;
      firebaseAuthMod = null;
    }
  })();

  return initPromise;
}

function toSummary(user: any): AuthUserSummary {
  const email = typeof user?.email === 'string' ? user.email : 'player@aether.local';
  const shortName = email.includes('@') ? email.split('@')[0] : email;
  return {
    uid: String(user?.uid ?? 'user'),
    email,
    displayName: user?.displayName || shortName || 'Taktikus',
    isGuest: false,
  };
}

export async function subscribeAuthState(
  onChanged: (user: AuthUserSummary | null) => void
): Promise<() => void> {
  await ensureFirebaseInitialized();
  if (!firebaseAuth || !firebaseAuthMod) {
    onChanged(null);
    return () => {};
  }
  try {
    return firebaseAuthMod.onAuthStateChanged(firebaseAuth, (fbUser: any) => {
      onChanged(fbUser ? toSummary(fbUser) : null);
    });
  } catch {
    onChanged(null);
    return () => {};
  }
}

export async function loginWithEmail(
  email: string,
  password: string
): Promise<{ ok: boolean; user?: AuthUserSummary; message: string; hint?: string | null }> {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail) {
    return { ok: false, message: 'Masukkan alamat email terlebih dahulu.' };
  }
  if (!password) {
    return { ok: false, message: 'Masukkan password terlebih dahulu.' };
  }

  await ensureFirebaseInitialized();
  if (!firebaseAuth || !firebaseAuthMod) {
    return {
      ok: false,
      message: 'Firebase Auth tidak tersedia saat offline. Klik "Main sebagai Guest (Offline)".',
    };
  }

  try {
    const credential = await firebaseAuthMod.signInWithEmailAndPassword(
      firebaseAuth,
      cleanEmail,
      password
    );
    return {
      ok: true,
      user: toSummary(credential.user),
      message: 'Berhasil masuk!',
    };
  } catch (err) {
    return {
      ok: false,
      message: formatAuthError(err),
      hint: getPasswordHint(cleanEmail),
    };
  }
}

export async function registerWithEmail(
  email: string,
  password: string,
  hint = ''
): Promise<{ ok: boolean; user?: AuthUserSummary; message: string }> {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail) {
    return { ok: false, message: 'Masukkan alamat email terlebih dahulu.' };
  }
  if (!password || password.length < 6) {
    return { ok: false, message: 'Password minimal 6 karakter.' };
  }

  await ensureFirebaseInitialized();
  if (!firebaseAuth || !firebaseAuthMod) {
    return {
      ok: false,
      message: 'Firebase Auth tidak tersedia saat offline. Klik "Main sebagai Guest (Offline)".',
    };
  }

  try {
    const credential = await firebaseAuthMod.createUserWithEmailAndPassword(
      firebaseAuth,
      cleanEmail,
      password
    );
    if (hint && hint.trim()) {
      savePasswordHint(cleanEmail, hint);
    }
    return {
      ok: true,
      user: toSummary(credential.user),
      message: 'Pendaftaran berhasil! Mengarahkan ke menu...',
    };
  } catch (err) {
    return { ok: false, message: formatAuthError(err) };
  }
}

export async function resetPasswordWithEmail(
  email: string
): Promise<{ ok: boolean; message: string; hint?: string | null }> {
  const cleanEmail = normalizeEmail(email);
  const localHint = getPasswordHint(cleanEmail);

  if (!cleanEmail) {
    return {
      ok: false,
      message: 'Isi kolom Email terlebih dahulu untuk reset password atau melihat hint lokal.',
    };
  }

  await ensureFirebaseInitialized();
  if (!firebaseAuth || !firebaseAuthMod) {
    if (localHint) {
      return {
        ok: true,
        hint: localHint,
        message: 'Sedang offline. Hint password lokal ditemukan.',
      };
    }
    return {
      ok: false,
      message: 'Layanan reset email tidak tersedia saat offline dan belum ada hint lokal untuk email ini.',
    };
  }

  try {
    await firebaseAuthMod.sendPasswordResetEmail(firebaseAuth, cleanEmail);
    return {
      ok: true,
      hint: localHint,
      message: `Link reset password telah dikirim ke ${cleanEmail}. Periksa kotak masuk atau folder spam.`,
    };
  } catch (err) {
    if (localHint) {
      return {
        ok: true,
        hint: localHint,
        message: `Gagal mengirim email reset (${formatAuthError(err)}) Namun hint lokal Anda ditemukan.`,
      };
    }
    return { ok: false, message: formatAuthError(err) };
  }
}

export async function logoutAuthUser(): Promise<void> {
  try {
    if (firebaseAuth && firebaseAuthMod && firebaseAuth.currentUser) {
      await firebaseAuthMod.signOut(firebaseAuth);
    }
  } catch {
    // Ignore offline sign-out error
  }
}

function statsKeyFor(user: AuthUserSummary | null): string {
  return user && !user.isGuest ? `${STATS_STORAGE_KEY}_${user.uid}` : STATS_STORAGE_KEY;
}

function safeNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
}

export function loadLocalChessStats(user: AuthUserSummary | null): PlayerChessStats {
  try {
    const raw = localStorage.getItem(statsKeyFor(user));
    if (!raw) return { wins: 0, top2: 0, losses: 0, matches: 0, points: 0 };
    const p = JSON.parse(raw);
    return {
      wins: safeNum(p?.wins),
      top2: safeNum(p?.top2),
      losses: safeNum(p?.losses),
      matches: safeNum(p?.matches),
      points: safeNum(p?.points),
    };
  } catch {
    return { wins: 0, top2: 0, losses: 0, matches: 0, points: 0 };
  }
}

export async function recordChessMatchStats(
  user: AuthUserSummary | null,
  rank: number,
  awardedPoints: number
): Promise<PlayerChessStats> {
  const current = loadLocalChessStats(user);
  const next: PlayerChessStats = {
    wins: current.wins + (rank === 1 ? 1 : 0),
    top2: current.top2 + (rank <= 2 ? 1 : 0),
    losses: current.losses + (rank > 2 ? 1 : 0),
    matches: current.matches + 1,
    points: current.points + Math.max(0, Math.round(awardedPoints)),
  };

  try {
    localStorage.setItem(statsKeyFor(user), JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }

  if (user && !user.isGuest && firebaseDb && firebaseDbMod) {
    try {
      const ref = firebaseDbMod.doc(firebaseDb, 'users', user.uid);
      await firebaseDbMod.setDoc(
        ref,
        {
          chessWins: firebaseDbMod.increment(rank === 1 ? 1 : 0),
          chessTop2: firebaseDbMod.increment(rank <= 2 ? 1 : 0),
          chessLosses: firebaseDbMod.increment(rank > 2 ? 1 : 0),
          chessMatches: firebaseDbMod.increment(1),
          chessPoints: firebaseDbMod.increment(Math.max(0, Math.round(awardedPoints))),
          updatedAt: Date.now(),
        },
        { merge: true }
      );
    } catch {
      // Firestore optional fallback
    }
  }

  return next;
}
