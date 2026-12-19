import { useEffect, useState } from 'react';
import { LoginScreen } from './components/LoginScreen';
import { AetherChessFlow } from './miniChess/AetherChessFlow';
import type { Language } from './miniChess/types';
import {
  loadLocalChessStats,
  logoutAuthUser,
  recordChessMatchStats,
  subscribeAuthState,
  type AuthUserSummary,
  type PlayerChessStats,
} from './services/authService';

export default function App() {
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [language, setLanguage] = useState<Language>('id');
  const [stats, setStats] = useState<PlayerChessStats>({
    wins: 0,
    top2: 0,
    losses: 0,
    matches: 0,
    points: 0,
  });

  useEffect(() => {
    let unsub: (() => void) | null = null;
    let active = true;

    void subscribeAuthState((fbUser) => {
      if (!active) return;
      if (fbUser) {
        setUser(fbUser);
        setStats(loadLocalChessStats(fbUser));
      } else {
        setUser((prev) => (prev?.isGuest ? prev : null));
      }
      setAuthReady(true);
    }).then((fn) => {
      unsub = fn;
    });

    return () => {
      active = false;
      if (unsub) unsub();
    };
  }, []);

  const handleAuthenticated = (authUser: AuthUserSummary) => {
    setUser(authUser);
    setStats(loadLocalChessStats(authUser));
  };

  const handleLogout = async () => {
    await logoutAuthUser();
    setUser(null);
  };

  const handleMatchFinished = (rank: number, awardedPoints: number) => {
    void recordChessMatchStats(user, rank, awardedPoints).then((updated) => {
      setStats(updated);
    });
  };

  if (!authReady && !user) {
    return (
      <div className="painted-world-bg fixed inset-0 h-dvh w-screen flex items-center justify-center">
        <div className="painted-card rounded-2xl px-6 py-4 text-center">
          <p className="font-display text-lg font-black text-[#211b16]">Aether Chess Arena</p>
          <p className="text-xs font-semibold text-[#5a4e42] mt-1">Memuat arena...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <AetherChessFlow
      currentUser={user}
      stats={stats}
      language={language}
      onToggleLanguage={() => setLanguage((l) => (l === 'id' ? 'en' : 'id'))}
      onLogout={() => void handleLogout()}
      onMatchFinished={handleMatchFinished}
    />
  );
}
