import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

import { DesktopLayout } from '@/layouts/DesktopLayout';
import { AccountPage } from '@/pages/AccountPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { GameLibraryPage } from '@/pages/GameLibraryPage';
import { LiveSpectatorPage } from '@/pages/LiveSpectatorPage';
import { OrdersPage } from '@/pages/OrdersPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { desktopApi } from '@/services/desktopApi';
import { useDesktopStore } from '@/stores/useDesktopStore';

export function App() {
  const {
    activeRoute,
    bootstrapping,
    bootstrap,
    handleIncomingSpectateSession,
    completeGoogleSignIn,
    checkForUpdate,
    setUpdateProgress,
  } = useDesktopStore();

  useEffect(() => {
    void bootstrap();

    let active = true;
    let unlistenSpectate: (() => void) | null = null;
    let unlistenAuth: (() => void) | null = null;
    let unlistenUpdateProgress: (() => void) | null = null;

    void desktopApi
      .onDeepLinkSpectate((payload) => {
        if (active) {
          handleIncomingSpectateSession(payload.sessionId);
        }
      })
      .then((fn) => {
        if (active) {
          unlistenSpectate = fn;
        } else {
          fn();
        }
      });

    void desktopApi
      .onDeepLinkAuthCallback((payload) => {
        if (active) {
          void completeGoogleSignIn(payload.code, payload.state);
        }
      })
      .then((fn) => {
        if (active) {
          unlistenAuth = fn;
        } else {
          fn();
        }
      });

    void desktopApi
      .onUpdateProgress((payload) => {
        if (active) {
          setUpdateProgress(payload);
        }
      })
      .then((fn) => {
        if (active) {
          unlistenUpdateProgress = fn;
        } else {
          fn();
        }
      });

    // Tự động kiểm tra bản cập nhật khi khởi động (2.5s), định kỳ mỗi 15 phút, và khi quay lại cửa sổ app
    let lastCheckedAt = 0;
    const runSilentCheck = () => {
      if (!active || !useDesktopStore.getState().isNativeRuntime) return;
      const now = Date.now();
      if (now - lastCheckedAt < 5 * 60 * 1000) return;
      lastCheckedAt = now;
      void checkForUpdate(true);
    };

    const updateTimer = window.setTimeout(() => {
      runSilentCheck();
    }, 2500);

    const periodicTimer = window.setInterval(() => {
      runSilentCheck();
    }, 15 * 60 * 1000);

    const onWindowFocus = () => {
      runSilentCheck();
    };
    window.addEventListener('focus', onWindowFocus);

    return () => {
      active = false;
      window.clearTimeout(updateTimer);
      window.clearInterval(periodicTimer);
      window.removeEventListener('focus', onWindowFocus);
      if (unlistenSpectate) unlistenSpectate();
      if (unlistenAuth) unlistenAuth();
      if (unlistenUpdateProgress) unlistenUpdateProgress();
    };
  }, [
    bootstrap,
    handleIncomingSpectateSession,
    completeGoogleSignIn,
    checkForUpdate,
    setUpdateProgress,
  ]);

  return (
    <DesktopLayout>
      {bootstrapping ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-zinc-400">
          <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
          <span className="text-xs font-medium">LeoRank Desktop...</span>
        </div>
      ) : (
        <>
          {activeRoute === 'dashboard' && <DashboardPage />}
          {activeRoute === 'orders' && <OrdersPage />}
          {activeRoute === 'spectator' && <LiveSpectatorPage />}
          {activeRoute === 'games' && <GameLibraryPage />}
          {activeRoute === 'settings' && <SettingsPage />}
          {activeRoute === 'account' && <AccountPage />}
        </>
      )}
    </DesktopLayout>
  );
}

export default App;
