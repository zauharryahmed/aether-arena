/**
 * @file js/ui/login.js
 * Kontroler layar Login & Sign Up (Email & Password + Forgot Password + Local Hint + Guest Offline)
 * serta manajemen perpindahan state layar ('login' | 'menu' | 'hero' | 'playing' | 'gameover').
 *
 * Imports:
 * - gameState from ../state.js
 * - loginWithEmail, registerWithEmail, resetPasswordWithEmail, enterGuestMode from ../auth.js
 *
 * Named exports:
 * - showScreen
 * - initLoginUI
 * - clearLoginPasswordFields
 */

import { gameState } from '../state.js';
import {
  loginWithEmail,
  registerWithEmail,
  resetPasswordWithEmail,
  enterGuestMode
} from '../auth.js';

const SCREEN_IDS = {
  login: 'loginScreen',
  menu: 'menuScreen',
  hero: 'heroScreen',
  playing: 'hudScreen',
  gameover: 'gameoverScreen'
};

export function showScreen(screenName) {
  gameState.currentScreen = screenName;
  Object.entries(SCREEN_IDS).forEach(([key, id]) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (key === screenName) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
    }
  });

  if (screenName !== 'playing') {
    gameState.shopOpen = false;
    const profileModal = document.getElementById('profileModal');
    const shopModal = document.getElementById('shopModal');
    if (profileModal) profileModal.classList.add('hidden');
    if (shopModal) {
      shopModal.classList.add('hidden');
      shopModal.setAttribute('aria-hidden', 'true');
    }
  }
}

export function clearLoginPasswordFields() {
  const loginPassword = document.getElementById('loginPassword');
  const signupPassword = document.getElementById('signupPassword');
  if (loginPassword) loginPassword.value = '';
  if (signupPassword) signupPassword.value = '';
}

function setStatusMessage(el, message, type = 'info', hintText = null) {
  if (!el) return;
  el.textContent = '';
  if (!message && !hintText) {
    el.className = 'auth-status hidden';
    return;
  }

  el.className = `auth-status ${type}`;

  if (message) {
    const mainLine = document.createElement('div');
    mainLine.textContent = message;
    el.appendChild(mainLine);
  }

  if (hintText) {
    const hintLine = document.createElement('div');
    hintLine.className = 'auth-hint-display';
    const label = document.createElement('strong');
    label.textContent = 'Hint Password: ';
    const value = document.createElement('span');
    value.textContent = hintText;
    hintLine.appendChild(label);
    hintLine.appendChild(value);
    el.appendChild(hintLine);
  }
}

function setButtonLoading(btn, isLoading, loadingLabel, defaultLabel) {
  if (!btn) return;
  btn.disabled = isLoading;
  btn.textContent = isLoading ? loadingLabel : defaultLabel;
}

function bindPasswordToggle(toggleBtn, inputEl) {
  if (!toggleBtn || !inputEl) return;
  const eyeOpen = toggleBtn.querySelector('.icon-eye-open');
  const eyeClosed = toggleBtn.querySelector('.icon-eye-closed');

  toggleBtn.addEventListener('click', () => {
    const isHidden = inputEl.type === 'password';
    inputEl.type = isHidden ? 'text' : 'password';
    toggleBtn.setAttribute('aria-label', isHidden ? 'Sembunyikan password' : 'Tampilkan password');
    toggleBtn.setAttribute('aria-pressed', isHidden ? 'true' : 'false');
    if (eyeOpen && eyeClosed) {
      eyeOpen.classList.toggle('hidden', isHidden);
      eyeClosed.classList.toggle('hidden', !isHidden);
    }
  });
}

export function initLoginUI(onAuthenticated) {
  const tabLogin = document.getElementById('tabLoginBtn');
  const tabSignup = document.getElementById('tabSignupBtn');
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const statusEl = document.getElementById('authStatusMessage');

  const loginEmail = document.getElementById('loginEmail');
  const loginPassword = document.getElementById('loginPassword');
  const loginSubmitBtn = document.getElementById('loginSubmitBtn');
  const forgotPasswordBtn = document.getElementById('forgotPasswordBtn');

  const signupEmail = document.getElementById('signupEmail');
  const signupPassword = document.getElementById('signupPassword');
  const signupHint = document.getElementById('signupHint');
  const signupSubmitBtn = document.getElementById('signupSubmitBtn');

  const guestPlayBtn = document.getElementById('guestPlayBtn');

  bindPasswordToggle(document.getElementById('toggleLoginPassword'), loginPassword);
  bindPasswordToggle(document.getElementById('toggleSignupPassword'), signupPassword);

  const switchTab = (mode) => {
    const isLogin = mode === 'login';
    if (tabLogin) {
      tabLogin.classList.toggle('active', isLogin);
      tabLogin.setAttribute('aria-selected', isLogin ? 'true' : 'false');
    }
    if (tabSignup) {
      tabSignup.classList.toggle('active', !isLogin);
      tabSignup.setAttribute('aria-selected', !isLogin ? 'true' : 'false');
    }
    if (loginForm) loginForm.classList.toggle('hidden', !isLogin);
    if (signupForm) signupForm.classList.toggle('hidden', isLogin);
    setStatusMessage(statusEl, '', 'info');
  };

  if (tabLogin) tabLogin.addEventListener('click', () => switchTab('login'));
  if (tabSignup) tabSignup.addEventListener('click', () => switchTab('signup'));

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = loginEmail ? loginEmail.value.trim() : '';
      const password = loginPassword ? loginPassword.value : '';

      setStatusMessage(statusEl, '', 'info');
      setButtonLoading(loginSubmitBtn, true, 'Memproses...', 'Masuk');

      try {
        const result = await loginWithEmail(email, password);
        if (result.ok) {
          clearLoginPasswordFields();
          setStatusMessage(statusEl, result.message, 'success');
          if (typeof onAuthenticated === 'function') onAuthenticated();
          showScreen('menu');
        } else {
          setStatusMessage(statusEl, result.message, 'error', result.hint || null);
        }
      } catch {
        setStatusMessage(statusEl, 'Terjadi kesalahan saat masuk. Coba lagi atau main sebagai Guest.', 'error');
      } finally {
        setButtonLoading(loginSubmitBtn, false, 'Memproses...', 'Masuk');
      }
    });
  }

  if (forgotPasswordBtn) {
    forgotPasswordBtn.addEventListener('click', async () => {
      const email = loginEmail ? loginEmail.value.trim() : '';
      setStatusMessage(statusEl, 'Memeriksa email & hint lokal...', 'info');
      forgotPasswordBtn.disabled = true;

      try {
        const result = await resetPasswordWithEmail(email);
        setStatusMessage(
          statusEl,
          result.message,
          result.ok ? 'success' : 'error',
          result.hint || null
        );
      } catch {
        setStatusMessage(statusEl, 'Tidak dapat memproses reset password saat ini.', 'error');
      } finally {
        forgotPasswordBtn.disabled = false;
      }
    });
  }

  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = signupEmail ? signupEmail.value.trim() : '';
      const password = signupPassword ? signupPassword.value : '';
      const hint = signupHint ? signupHint.value.trim() : '';

      if (password.length < 6) {
        setStatusMessage(statusEl, 'Password minimal 6 karakter.', 'error');
        return;
      }

      setStatusMessage(statusEl, '', 'info');
      setButtonLoading(signupSubmitBtn, true, 'Mendaftarkan...', 'Daftar');

      try {
        const result = await registerWithEmail(email, password, hint);
        if (result.ok) {
          clearLoginPasswordFields();
          if (signupHint) signupHint.value = '';
          setStatusMessage(statusEl, result.message, 'success');
          if (typeof onAuthenticated === 'function') onAuthenticated();
          showScreen('menu');
        } else {
          setStatusMessage(statusEl, result.message, 'error');
        }
      } catch {
        setStatusMessage(statusEl, 'Terjadi kesalahan saat mendaftar. Coba lagi atau main sebagai Guest.', 'error');
      } finally {
        setButtonLoading(signupSubmitBtn, false, 'Mendaftarkan...', 'Daftar');
      }
    });
  }

  if (guestPlayBtn) {
    guestPlayBtn.addEventListener('click', () => {
      clearLoginPasswordFields();
      enterGuestMode();
      setStatusMessage(statusEl, '', 'info');
      if (typeof onAuthenticated === 'function') onAuthenticated();
      showScreen('menu');
    });
  }
}
