import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { MiniChessLogoIcon } from '../miniChess/assets';
import {
  loginWithEmail,
  registerWithEmail,
  resetPasswordWithEmail,
  type AuthUserSummary,
} from '../services/authService';

interface LoginScreenProps {
  onAuthenticated: (user: AuthUserSummary) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onAuthenticated }) => {
  const [tab, setTab] = useState<'login' | 'signup'>('login');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);

  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupHint, setSignupHint] = useState('');
  const [showSignupPw, setShowSignupPw] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [status, setStatus] = useState<{
    type: 'info' | 'success' | 'error';
    message: string;
    hint?: string | null;
  } | null>(null);

  const handleSwitchTab = (next: 'login' | 'signup') => {
    setTab(next);
    setStatus(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setSubmitting(true);
    try {
      const result = await loginWithEmail(loginEmail.trim(), loginPassword);
      if (result.ok && result.user) {
        setLoginPassword('');
        setStatus({ type: 'success', message: result.message });
        onAuthenticated(result.user);
      } else {
        setStatus({
          type: 'error',
          message: result.message,
          hint: result.hint ?? null,
        });
      }
    } catch {
      setStatus({
        type: 'error',
        message: 'Terjadi kesalahan saat masuk. Coba lagi atau main sebagai Guest.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setStatus({ type: 'info', message: 'Memeriksa email & hint lokal...' });
    setResetting(true);
    try {
      const result = await resetPasswordWithEmail(loginEmail.trim());
      setStatus({
        type: result.ok ? 'success' : 'error',
        message: result.message,
        hint: result.hint ?? null,
      });
    } catch {
      setStatus({
        type: 'error',
        message: 'Tidak dapat memproses reset password saat ini.',
      });
    } finally {
      setResetting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signupPassword.length < 6) {
      setStatus({ type: 'error', message: 'Password minimal 6 karakter.' });
      return;
    }
    setStatus(null);
    setSubmitting(true);
    try {
      const result = await registerWithEmail(
        signupEmail.trim(),
        signupPassword,
        signupHint.trim()
      );
      if (result.ok && result.user) {
        setSignupPassword('');
        setSignupHint('');
        setStatus({ type: 'success', message: result.message });
        onAuthenticated(result.user);
      } else {
        setStatus({ type: 'error', message: result.message });
      }
    } catch {
      setStatus({
        type: 'error',
        message: 'Terjadi kesalahan saat mendaftar. Coba lagi atau main sebagai Guest.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuestPlay = () => {
    setLoginPassword('');
    setSignupPassword('');
    setStatus(null);
    onAuthenticated({
      uid: 'guest_offline',
      email: 'guest@offline.local',
      displayName: 'Guest (Offline)',
      isGuest: true,
    });
  };

  return (
    <div className="painted-world-bg fixed inset-0 h-dvh w-screen flex items-center justify-center overflow-hidden px-3 sm:px-5 pt-[max(8px,env(safe-area-inset-top))] pb-[max(8px,env(safe-area-inset-bottom))] pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))]">
      <div className="relative z-10 painted-card max-w-sm [@media(max-height:480px)]:max-w-2xl w-full mx-auto rounded-2xl p-3.5 sm:p-6 [@media(max-height:480px)]:p-3 flex flex-col [@media(max-height:480px)]:flex-row [@media(max-height:480px)]:items-center gap-2 sm:gap-3 [@media(max-height:480px)]:gap-4">
        {/* Brand Header (1-line title on small screens) */}
        <div className="text-center space-y-0.5 [@media(max-height:480px)]:w-[38%] [@media(max-height:480px)]:shrink-0">
          <div className="w-9 h-9 sm:w-12 sm:h-12 [@media(max-height:480px)]:w-11 [@media(max-height:480px)]:h-11 mx-auto rounded-xl bg-teal-700/12 border-2 border-[#2b221a] text-[#0f766e] flex items-center justify-center shadow-xs mb-0.5 sm:mb-1">
            <MiniChessLogoIcon className="w-5 h-5 sm:w-7 sm:h-7" />
          </div>
          <h1 className="font-display text-lg sm:text-3xl [@media(max-height:480px)]:text-lg font-black leading-tight tracking-tight text-[#211b16] whitespace-nowrap [@media(max-height:480px)]:whitespace-normal">
            AETHER CHESS ARENA
          </h1>
          <p className="text-[10.5px] sm:text-[11px] font-semibold text-[#5a4e42] tracking-wide">
            Hand-Painted 2.5D Auto-Battler
          </p>
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-2 sm:gap-2.5 [@media(max-height:480px)]:gap-1.5">
        {/* Auth Tabs (Masuk / Daftar) */}
        <div
          className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#e6d7be] border border-[#b9a282]"
          role="tablist"
          aria-label="Pilih mode autentikasi"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            onClick={() => handleSwitchTab('login')}
            className={`h-8 sm:h-9 [@media(max-height:480px)]:h-7 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              tab === 'login'
                ? 'bg-[#0f766e] text-[#fffdf8] shadow-xs'
                : 'text-[#4e4236] hover:text-[#211b16]'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'signup'}
            onClick={() => handleSwitchTab('signup')}
            className={`h-8 sm:h-9 [@media(max-height:480px)]:h-7 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              tab === 'signup'
                ? 'bg-[#0f766e] text-[#fffdf8] shadow-xs'
                : 'text-[#4e4236] hover:text-[#211b16]'
            }`}
          >
            Daftar
          </button>
        </div>

        {/* Login Form */}
        {tab === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="flex flex-col gap-2" noValidate>
            <div className="flex flex-col gap-1">
              <label htmlFor="loginEmail" className="text-xs font-bold text-[#3b3026]">
                Email
              </label>
              <input
                id="loginEmail"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="nama@email.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="auth-input"
                required
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="loginPassword" className="text-xs font-bold text-[#3b3026]">
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  id="loginPassword"
                  type={showLoginPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="auth-input pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPw((v) => !v)}
                  aria-label={showLoginPw ? 'Sembunyikan password' : 'Tampilkan password'}
                  aria-pressed={showLoginPw}
                  className="absolute right-1.5 w-8 h-8 rounded-lg flex items-center justify-center text-[#6b5d4d] hover:text-[#211b16] hover:bg-black/5 cursor-pointer"
                >
                  {showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end -my-0.5">
              <button
                type="button"
                disabled={resetting}
                onClick={() => void handleForgotPassword()}
                className="text-xs font-bold text-[#0f766e] hover:text-[#0b4f4a] underline underline-offset-2 cursor-pointer disabled:opacity-60"
              >
                Lupa password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="painted-btn-primary w-full h-9 sm:h-10 [@media(max-height:480px)]:h-8 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Memproses...' : 'Masuk'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignupSubmit} className="flex flex-col gap-2" noValidate>
            <div className="flex flex-col gap-1">
              <label htmlFor="signupEmail" className="text-xs font-bold text-[#3b3026]">
                Email
              </label>
              <input
                id="signupEmail"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="nama@email.com"
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                className="auth-input"
                required
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="signupPassword" className="text-xs font-bold text-[#3b3026]">
                Password (min. 6 karakter)
              </label>
              <div className="relative flex items-center">
                <input
                  id="signupPassword"
                  type={showSignupPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={6}
                  placeholder="Minimal 6 karakter"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  className="auth-input pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPw((v) => !v)}
                  aria-label={showSignupPw ? 'Sembunyikan password' : 'Tampilkan password'}
                  aria-pressed={showSignupPw}
                  className="absolute right-1.5 w-8 h-8 rounded-lg flex items-center justify-center text-[#6b5d4d] hover:text-[#211b16] hover:bg-black/5 cursor-pointer"
                >
                  {showSignupPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-0.5">
              <label htmlFor="signupHint" className="text-xs font-bold text-[#3b3026]">
                Hint Password (opsional)
              </label>
              <input
                id="signupHint"
                type="text"
                maxLength={120}
                autoComplete="off"
                placeholder="Contoh: Nama hewan peliharaan pertama"
                value={signupHint}
                onChange={(e) => setSignupHint(e.target.value)}
                className="auth-input"
              />
              <span className="text-[10px] sm:text-[10.5px] [@media(max-height:480px)]:hidden text-[#6b5d4d] leading-tight">
                Disimpan lokal di browser ini (jangan tulis password asli).
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="painted-btn-primary w-full h-9 sm:h-10 [@media(max-height:480px)]:h-8 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Mendaftarkan...' : 'Daftar'}
            </button>
          </form>
        )}

        {/* Status Message & Local Hint */}
        {status && (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-xl px-3 py-2 text-xs leading-snug border ${
              status.type === 'error'
                ? 'bg-red-50 border-red-300 text-red-900'
                : status.type === 'success'
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                  : 'bg-sky-50 border-sky-300 text-sky-900'
            }`}
          >
            <div>{status.message}</div>
            {status.hint && (
              <div className="mt-1 pt-1 border-t border-current/20 font-semibold text-amber-900">
                Hint Password: <span>{status.hint}</span>
              </div>
            )}
          </div>
        )}

        {/* Divider */}
        <div className="flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-widest text-[#7a6b59] -my-0.5">
          <span className="h-px flex-1 bg-[#cbb797]" />
          <span>atau</span>
          <span className="h-px flex-1 bg-[#cbb797]" />
        </div>

        {/* Guest Offline Button */}
        <button
          type="button"
          onClick={handleGuestPlay}
          className="painted-btn-secondary w-full h-9 sm:h-10 [@media(max-height:480px)]:h-8 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
        >
          Main sebagai Guest (Offline)
        </button>
        </div>
      </div>
    </div>
  );
};
