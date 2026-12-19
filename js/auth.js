/**
 * @file auth.js
 * Firebase Auth modular v11.0.1 wrapper using Email & Password ONLY.
 * Supports login, sign up, password reset email, local password hint backup, and logout.
 * Wrapped in try-catch so offline/unconfigured environments never cause blank screens.
 *
 * Named exports:
 * - isFirebaseAuthReady
 * - initAuth
 * - loginWithEmail
 * - registerWithEmail
 * - resetPasswordWithEmail
 * - logoutUser
 * - enterGuestMode
 * - savePasswordHint
 * - getPasswordHint
 */

import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js';
import { FIREBASE_CONFIG } from './config.js';
import { gameState } from './state.js';

const HINT_STORAGE_KEY = 'aether_arena_password_hints';
const MAX_HINT_LENGTH = 120;

let app = null;
let auth = null;

try {
  const hasConfig =
    FIREBASE_CONFIG &&
    typeof FIREBASE_CONFIG.apiKey === 'string' &&
    FIREBASE_CONFIG.apiKey.trim().length > 0 &&
    !FIREBASE_CONFIG.apiKey.includes('DummyKey');

  if (FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey) {
    app = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_CONFIG);
    auth = getAuth(app);
  }

  if (!hasConfig) {
    console.warn('Firebase masih menggunakan konfigurasi placeholder. Anda dapat masuk sebagai Guest (Offline).');
  }
} catch (err) {
  console.warn('Inisialisasi Firebase gagal (mode offline/guest tetap aktif):', err);
  auth = null;
}

export function isFirebaseAuthReady() {
  return Boolean(auth);
}

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function loadHintMap() {
  try {
    const raw = localStorage.getItem(HINT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Menyimpan hint password opsional per email di localStorage.
 * Tidak pernah menyimpan password asli.
 */
export function savePasswordHint(email, hint) {
  const normalized = normalizeEmail(email);
  const cleanHint = typeof hint === 'string' ? hint.trim().slice(0, MAX_HINT_LENGTH) : '';
  if (!normalized || !cleanHint) return false;
  try {
    const hints = loadHintMap();
    hints[normalized] = cleanHint;
    localStorage.setItem(HINT_STORAGE_KEY, JSON.stringify(hints));
    return true;
  } catch (err) {
    console.warn('Gagal menyimpan hint password lokal:', err);
    return false;
  }
}

export function getPasswordHint(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  try {
    const hints = loadHintMap();
    const hint = hints[normalized];
    return typeof hint === 'string' && hint.trim().length > 0 ? hint.trim() : null;
  } catch {
    return null;
  }
}

function formatAuthError(err) {
  const code = err && typeof err.code === 'string' ? err.code : '';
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

export function initAuth(onUserChanged) {
  if (!auth) {
    gameState.auth.user = null;
    if (!gameState.auth.entered) {
      gameState.auth.isGuest = false;
    }
    if (typeof onUserChanged === 'function') onUserChanged(null);
    return () => {};
  }

  try {
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        gameState.auth.user = user;
        gameState.auth.isGuest = false;
        gameState.auth.entered = true;
      } else {
        gameState.auth.user = null;
        if (!gameState.auth.isGuest) {
          gameState.auth.entered = false;
        }
      }
      if (typeof onUserChanged === 'function') onUserChanged(user);
    });
  } catch (err) {
    console.warn('onAuthStateChanged error:', err);
    if (typeof onUserChanged === 'function') onUserChanged(null);
    return () => {};
  }
}

export async function loginWithEmail(email, password) {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail) {
    return { ok: false, message: 'Masukkan alamat email terlebih dahulu.' };
  }
  if (!password) {
    return { ok: false, message: 'Masukkan password terlebih dahulu.' };
  }
  if (!auth) {
    return {
      ok: false,
      message: 'Firebase Auth tidak tersedia saat offline. Klik "Main sebagai Guest (Offline)".'
    };
  }

  try {
    const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
    gameState.auth.user = credential.user;
    gameState.auth.isGuest = false;
    gameState.auth.entered = true;
    return { ok: true, user: credential.user, message: 'Berhasil masuk!' };
  } catch (err) {
    const hint = getPasswordHint(cleanEmail);
    const baseMsg = formatAuthError(err);
    return {
      ok: false,
      message: baseMsg,
      hint: hint || null
    };
  }
}

export async function registerWithEmail(email, password, hint = '') {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail) {
    return { ok: false, message: 'Masukkan alamat email terlebih dahulu.' };
  }
  if (!password || password.length < 6) {
    return { ok: false, message: 'Password minimal 6 karakter.' };
  }
  if (!auth) {
    return {
      ok: false,
      message: 'Firebase Auth tidak tersedia saat offline. Klik "Main sebagai Guest (Offline)".'
    };
  }

  try {
    const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    if (hint && hint.trim()) {
      savePasswordHint(cleanEmail, hint);
    }
    gameState.auth.user = credential.user;
    gameState.auth.isGuest = false;
    gameState.auth.entered = true;
    return { ok: true, user: credential.user, message: 'Pendaftaran berhasil! Mengarahkan ke menu...' };
  } catch (err) {
    return { ok: false, message: formatAuthError(err) };
  }
}

export async function resetPasswordWithEmail(email) {
  const cleanEmail = normalizeEmail(email);
  const localHint = getPasswordHint(cleanEmail);

  if (!cleanEmail) {
    return {
      ok: false,
      message: 'Isi kolom Email terlebih dahulu untuk reset password atau melihat hint lokal.'
    };
  }

  if (!auth) {
    if (localHint) {
      return {
        ok: true,
        isHintOnly: true,
        hint: localHint,
        message: 'Sedang offline. Hint password lokal ditemukan.'
      };
    }
    return {
      ok: false,
      message: 'Layanan reset email tidak tersedia saat offline dan belum ada hint lokal untuk email ini.'
    };
  }

  try {
    await sendPasswordResetEmail(auth, cleanEmail);
    return {
      ok: true,
      hint: localHint || null,
      message: `Link reset password telah dikirim ke ${cleanEmail}. Periksa kotak masuk atau folder spam.`
    };
  } catch (err) {
    if (localHint) {
      return {
        ok: true,
        isHintOnly: true,
        hint: localHint,
        message: `Gagal mengirim email reset (${formatAuthError(err)}) Namun hint lokal Anda ditemukan.`
      };
    }
    return {
      ok: false,
      message: formatAuthError(err)
    };
  }
}

export function enterGuestMode() {
  gameState.auth.user = null;
  gameState.auth.isGuest = true;
  gameState.auth.entered = true;
}

export async function logoutUser() {
  const hadFirebaseUser = Boolean(auth && gameState.auth.user);
  try {
    if (hadFirebaseUser) {
      await signOut(auth);
    }
  } catch (err) {
    console.warn('Logout warning:', err);
  } finally {
    gameState.auth.user = null;
    gameState.auth.isGuest = false;
    gameState.auth.entered = false;
  }
  return { ok: true };
}
