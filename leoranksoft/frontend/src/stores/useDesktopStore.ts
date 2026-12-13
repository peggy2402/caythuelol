import { create } from 'zustand';

import { desktopApi, isTauriRuntime, normalizeDesktopError } from '@/services/desktopApi';
import type {
  AppInfoDto,
  DesktopOrderSummary,
  DesktopRoute,
  DiagnosticReport,
  GameInstallation,
  GameStatus,
  Locale,
  PublicAuthState,
  PublicErrorDto,
  RegisteredDeviceDto,
  SpectatorExecutionResult,
  SpectatorStateSnapshot,
  UpdateProgressPayload,
  UpdateStatusDto,
} from '@/types/desktop';

let googlePollIntervalId: number | null = null;

function stopGooglePollTimer() {
  if (googlePollIntervalId !== null) {
    window.clearInterval(googlePollIntervalId);
    googlePollIntervalId = null;
  }
}

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

interface DesktopStore {
  locale: Locale;
  activeRoute: DesktopRoute;
  isNativeRuntime: boolean;
  bootstrapping: boolean;
  appInfo: AppInfoDto | null;
  authState: PublicAuthState | null;
  games: GameInstallation[];
  gameStatuses: Record<string, GameStatus>;
  orders: DesktopOrderSummary[];
  registeredDevices: RegisteredDeviceDto[];
  spectatorState: SpectatorStateSnapshot | null;
  lastSpectatorResult: SpectatorExecutionResult | null;
  allowExperimentalSpectatorLaunch: boolean;
  launchingSpectator: boolean;
  diagnosticReport: DiagnosticReport | null;
  scanningGames: boolean;
  loadingOrders: boolean;
  loadingDevices: boolean;
  signingIn: boolean;
  googleSigningIn: boolean;
  updateInfo: UpdateStatusDto | null;
  checkingUpdate: boolean;
  downloadingUpdate: boolean;
  restartingForUpdate: boolean;
  updateProgress: UpdateProgressPayload | null;
  devInspectorOpen: boolean;
  lastError: PublicErrorDto | null;
  toasts: ToastMessage[];

  setLocale: (locale: Locale) => void;
  setRoute: (route: DesktopRoute) => void;
  pushToast: (tone: ToastMessage['tone'], text: string) => void;
  dismissToast: (id: string) => void;
  clearError: () => void;

  bootstrap: () => Promise<void>;
  refreshGames: () => Promise<void>;
  refreshOrders: () => Promise<void>;
  refreshDevices: () => Promise<void>;
  revokeRegisteredDevice: (deviceId: string) => Promise<void>;
  signIn: (identifier: string, password: string, rememberMe: boolean) => Promise<boolean>;
  startGoogleSignIn: (rememberMe: boolean) => Promise<void>;
  completeGoogleSignIn: (code: string, state: string) => Promise<void>;
  cancelGoogleSignIn: () => Promise<void>;
  signOut: () => Promise<void>;
  selectManualGamePath: (gameId: string, dialogTitle: string) => Promise<void>;
  resetManualGamePath: (gameId: string) => Promise<void>;
  generateDiagnostics: () => Promise<DiagnosticReport | null>;
  setAllowExperimentalSpectatorLaunch: (enabled: boolean) => void;
  startOrderSpectator: (orderId: string) => Promise<void>;
  consumeSpectatorSession: (sessionId: string) => Promise<void>;
  handleIncomingSpectateSession: (sessionId: string) => void;
  checkForUpdate: (silent?: boolean) => Promise<void>;
  downloadUpdate: () => Promise<void>;
  restartToUpdate: () => Promise<void>;
  setUpdateProgress: (progress: UpdateProgressPayload | null) => void;
  setDevInspectorOpen: (open: boolean) => void;
  toggleDevInspector: () => void;
}

export const useDesktopStore = create<DesktopStore>((set, get) => ({
  locale: 'vi',
  activeRoute: 'dashboard',
  isNativeRuntime: isTauriRuntime(),
  bootstrapping: true,
  appInfo: null,
  authState: null,
  games: [],
  gameStatuses: {},
  orders: [],
  registeredDevices: [],
  spectatorState: null,
  lastSpectatorResult: null,
  allowExperimentalSpectatorLaunch: false,
  launchingSpectator: false,
  diagnosticReport: null,
  scanningGames: false,
  loadingOrders: false,
  loadingDevices: false,
  signingIn: false,
  googleSigningIn: false,
  updateInfo: null,
  checkingUpdate: false,
  downloadingUpdate: false,
  restartingForUpdate: false,
  updateProgress: null,
  devInspectorOpen: false,
  lastError: null,
  toasts: [],

  setLocale: (locale) => set({ locale }),
  setRoute: (activeRoute) => set({ activeRoute }),

  pushToast: (tone, text) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({ toasts: [...state.toasts.slice(-3), { id, tone, text }] }));
    window.setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4200);
  },

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  clearError: () => set({ lastError: null }),

  bootstrap: async () => {
    set({ bootstrapping: true, lastError: null, isNativeRuntime: isTauriRuntime() });
    try {
      const [appInfo, authState, games, spectatorState] = await Promise.all([
        desktopApi.getAppInfo(),
        desktopApi.getAuthState(),
        desktopApi.detectGames(),
        desktopApi.getSpectatorState(),
      ]);

      const statusEntries = await Promise.all(
        games.map(async (g) => [g.gameId, await desktopApi.getGameStatus(g.gameId)] as const)
      );

      set({
        appInfo,
        authState,
        games,
        gameStatuses: Object.fromEntries(statusEntries),
        spectatorState,
        bootstrapping: false,
      });

      if (authState.authenticated) {
        void get().refreshOrders();
        void get().refreshDevices();
      }
    } catch (err) {
      set({
        bootstrapping: false,
        lastError: normalizeDesktopError(err, 'Không thể khởi tạo trạng thái ứng dụng.'),
      });
    }
  },

  refreshOrders: async () => {
    if (!get().authState?.authenticated) return;
    set({ loadingOrders: true });
    try {
      const orders = await desktopApi.listOrders();
      set({ orders, loadingOrders: false });
    } catch (err) {
      const normalized = normalizeDesktopError(err, 'Không thể đồng bộ đơn hàng.');
      set({ loadingOrders: false, lastError: normalized });
      if (normalized.code === 'UNAUTHORIZED') {
        try {
          const authState = await desktopApi.logout();
          set({ authState, orders: [], registeredDevices: [], googleSigningIn: false });
        } catch {
          set((state) => ({
            authState: state.authState
              ? {
                  ...state.authState,
                  authenticated: false,
                  user: null,
                  expiresAt: null,
                }
              : null,
            orders: [],
            registeredDevices: [],
          }));
        }
        get().pushToast(
          'error',
          get().locale === 'vi'
            ? 'Phiên đăng nhập đã hết hạn. Đã tự động đăng xuất, vui lòng đăng nhập lại.'
            : 'Session expired. Signed out automatically, please sign in again.'
        );
      }
    }
  },

  refreshDevices: async () => {
    if (!get().authState?.authenticated) return;
    set({ loadingDevices: true });
    try {
      const registeredDevices = await desktopApi.listDevices();
      set({ registeredDevices, loadingDevices: false });
    } catch (err) {
      set({ loadingDevices: false });
      const normalized = normalizeDesktopError(err, 'Không thể tải danh sách thiết bị.');
      if (normalized.code === 'UNAUTHORIZED') {
        try {
          const authState = await desktopApi.logout();
          set({ authState, orders: [], registeredDevices: [], googleSigningIn: false });
        } catch {
          // ignore
        }
      }
    }
  },

  revokeRegisteredDevice: async (deviceId) => {
    try {
      await desktopApi.revokeDevice(deviceId);
      const authState = await desktopApi.getAuthState();
      set({ authState });
      if (authState.authenticated) {
        await get().refreshDevices();
      } else {
        set({ registeredDevices: [], orders: [] });
      }
      get().pushToast(
        'info',
        get().locale === 'vi' ? 'Đã thu hồi quyền thiết bị thành công.' : 'Device revoked successfully.'
      );
    } catch (err) {
      const normalized = normalizeDesktopError(err, 'Không thể thu hồi thiết bị.');
      set({ lastError: normalized });
      get().pushToast('error', normalized.message);
    }
  },

  refreshGames: async () => {
    set({ scanningGames: true, lastError: null });
    try {
      const games = await desktopApi.detectGames();
      const statusEntries = await Promise.all(
        games.map(async (g) => [g.gameId, await desktopApi.getGameStatus(g.gameId)] as const)
      );
      set({
        games,
        gameStatuses: Object.fromEntries(statusEntries),
        scanningGames: false,
      });
      get().pushToast('success', get().locale === 'vi' ? 'Đã cập nhật danh sách game.' : 'Game library refreshed.');
    } catch (err) {
      const normalized = normalizeDesktopError(err, 'Không thể quét thư viện game.');
      set({ scanningGames: false, lastError: normalized });
      get().pushToast('error', normalized.message);
    }
  },

  signIn: async (identifier, password, rememberMe) => {
    set({ signingIn: true, lastError: null });
    try {
      const authState = await desktopApi.login({ identifier, password, rememberMe });
      set({ authState, signingIn: false });
      void get().refreshOrders();
      void get().refreshDevices();
      get().pushToast(
        'success',
        get().locale === 'vi'
          ? `Chào mừng ${authState.user?.username ?? ''} quay lại!`
          : `Welcome back, ${authState.user?.username ?? ''}!`
      );
      return true;
    } catch (err) {
      const normalized = normalizeDesktopError(err, 'Đăng nhập thất bại.');
      set({ signingIn: false, lastError: normalized });
      get().pushToast('error', normalized.message);
      return false;
    }
  },

  startGoogleSignIn: async (rememberMe) => {
    stopGooglePollTimer();
    set({ googleSigningIn: true, lastError: null });
    try {
      await desktopApi.startGoogleLogin(rememberMe);
      get().pushToast(
        'info',
        get().locale === 'vi'
          ? 'Đã mở trình duyệt để xác thực Google. Hãy hoàn tất trên trình duyệt.'
          : 'System browser opened for Google sign-in. Complete authentication in your browser.'
      );

      let pollInFlight = false;
      googlePollIntervalId = window.setInterval(() => {
        if (pollInFlight) return;
        pollInFlight = true;
        void desktopApi
          .pollGoogleLogin()
          .then((res) => {
            if (res.status === 'COMPLETED' && res.authState) {
              stopGooglePollTimer();
              set({ authState: res.authState, googleSigningIn: false, lastError: null });
              void get().refreshOrders();
              void get().refreshDevices();
              get().pushToast(
                'success',
                get().locale === 'vi'
                  ? `Đăng nhập Google thành công! Chào mừng ${res.authState.user?.username ?? ''}.`
                  : `Signed in with Google! Welcome, ${res.authState.user?.username ?? ''}.`
              );
            } else if (res.status === 'FAILED' || res.status === 'EXPIRED' || res.status === 'IDLE') {
              stopGooglePollTimer();
              set({
                googleSigningIn: false,
                lastError: res.message
                  ? {
                      code: `GOOGLE_AUTH_${res.status}`,
                      message: res.message,
                      retryable: true,
                    }
                  : null,
              });
              if (res.message) {
                get().pushToast('error', res.message);
              }
            }
          })
          .catch((err) => {
            const normalized = normalizeDesktopError(err, '');
            if (normalized.code === 'AUTH_STORAGE_ERROR') {
              stopGooglePollTimer();
              set({ googleSigningIn: false, lastError: normalized });
              get().pushToast('error', normalized.message);
            }
          })
          .finally(() => {
            pollInFlight = false;
          });
      }, 2000);
    } catch (err) {
      stopGooglePollTimer();
      const normalized = normalizeDesktopError(err, 'Không thể khởi tạo đăng nhập Google.');
      set({ googleSigningIn: false, lastError: normalized });
      get().pushToast('error', normalized.message);
    }
  },

  completeGoogleSignIn: async (code, state) => {
    stopGooglePollTimer();
    set({ googleSigningIn: true, lastError: null, activeRoute: 'account' });
    try {
      const authState = await desktopApi.completeGoogleLogin(code, state);
      set({ authState, googleSigningIn: false, lastError: null });
      void get().refreshOrders();
      void get().refreshDevices();
      get().pushToast(
        'success',
        get().locale === 'vi'
          ? `Đăng nhập Google thành công! Chào mừng ${authState.user?.username ?? ''}.`
          : `Signed in with Google! Welcome, ${authState.user?.username ?? ''}.`
      );
    } catch (err) {
      const normalized = normalizeDesktopError(err, 'Không thể hoàn tất đăng nhập Google.');
      set({ googleSigningIn: false, lastError: normalized });
      get().pushToast('error', normalized.message);
    }
  },

  cancelGoogleSignIn: async () => {
    stopGooglePollTimer();
    set({ googleSigningIn: false });
    try {
      await desktopApi.cancelGoogleLogin();
    } catch {
      // Ignore cancel cleanup errors
    }
  },

  signOut: async () => {
    stopGooglePollTimer();
    try {
      const authState = await desktopApi.logout();
      set({
        authState,
        googleSigningIn: false,
        orders: [],
        registeredDevices: [],
        lastError: null,
      });
      get().pushToast(
        'info',
        get().locale === 'vi' ? 'Đã đăng xuất và xóa phiên bảo mật.' : 'Signed out and cleared local session.'
      );
    } catch (err) {
      const normalized = normalizeDesktopError(err, 'Không thể đăng xuất.');
      set({ lastError: normalized });
      get().pushToast('error', normalized.message);
    }
  },

  selectManualGamePath: async (gameId, dialogTitle) => {
    try {
      const chosen = await desktopApi.pickDirectory(dialogTitle);
      if (!chosen) return;
      const updated = await desktopApi.setManualGamePath(gameId, chosen);
      set((state) => ({
        games: state.games.map((g) => (g.gameId === gameId ? updated : g)),
      }));
      get().pushToast(
        'success',
        get().locale === 'vi' ? `Đã xác nhận đường dẫn cho ${updated.displayName}.` : `Path saved for ${updated.displayName}.`
      );
    } catch (err) {
      const normalized = normalizeDesktopError(err, 'Đường dẫn cài đặt không hợp lệ.');
      set({ lastError: normalized });
      get().pushToast('error', normalized.message);
    }
  },

  resetManualGamePath: async (gameId) => {
    try {
      const updated = await desktopApi.setManualGamePath(gameId, null);
      set((state) => ({
        games: state.games.map((g) => (g.gameId === gameId ? updated : g)),
      }));
      get().pushToast(
        'info',
        get().locale === 'vi' ? 'Đã đặt lại chế độ tự động phát hiện.' : 'Reset to automatic detection.'
      );
    } catch (err) {
      const normalized = normalizeDesktopError(err, 'Không thể đặt lại đường dẫn.');
      set({ lastError: normalized });
      get().pushToast('error', normalized.message);
    }
  },

  generateDiagnostics: async () => {
    try {
      const report = await desktopApi.exportDiagnostics();
      set({ diagnosticReport: report });
      get().pushToast(
        'success',
        get().locale === 'vi' ? 'Đã tạo báo cáo chẩn đoán an toàn.' : 'Redacted diagnostic report generated.'
      );
      return report;
    } catch (err) {
      const normalized = normalizeDesktopError(err, 'Không thể xuất báo cáo chẩn đoán.');
      set({ lastError: normalized });
      get().pushToast('error', normalized.message);
      return null;
    }
  },

  setAllowExperimentalSpectatorLaunch: (enabled) =>
    set({ allowExperimentalSpectatorLaunch: enabled }),

  startOrderSpectator: async (orderId) => {
    set({ launchingSpectator: true, lastError: null, activeRoute: 'spectator' });
    try {
      const result = await desktopApi.startOrderSpectator(
        orderId,
        get().allowExperimentalSpectatorLaunch
      );
      set({
        launchingSpectator: false,
        lastSpectatorResult: result,
        spectatorState: result.snapshot,
      });
      get().pushToast(
        result.launched ? 'success' : 'info',
        result.message
      );
    } catch (err) {
      const normalized = normalizeDesktopError(err, 'Không thể tạo phiên Live Spectator.');
      set({ launchingSpectator: false, lastError: normalized });
      get().pushToast('error', normalized.message);
    }
  },

  consumeSpectatorSession: async (sessionId) => {
    set({ launchingSpectator: true, lastError: null, activeRoute: 'spectator' });
    try {
      const result = await desktopApi.consumeSpectatorSession(
        sessionId,
        get().allowExperimentalSpectatorLaunch
      );
      set({
        launchingSpectator: false,
        lastSpectatorResult: result,
        spectatorState: result.snapshot,
      });
      get().pushToast(
        result.launched ? 'success' : 'info',
        result.message
      );
    } catch (err) {
      const normalized = normalizeDesktopError(err, 'Không thể mở phiên Live Spectator.');
      set({ launchingSpectator: false, lastError: normalized });
      get().pushToast('error', normalized.message);
    }
  },

  handleIncomingSpectateSession: (sessionId) => {
    set({
      activeRoute: 'spectator',
      spectatorState: {
        state: 'VALIDATING',
        activeSessionId: sessionId,
        orderId: null,
        detail: 'Đã nhận liên kết leorank://spectate hợp lệ.',
        updatedAt: new Date().toISOString(),
      },
    });
    get().pushToast('info', 'Đã nhận liên kết Live Spectator hợp lệ.');
  },

  setUpdateProgress: (updateProgress) => set({ updateProgress }),

  checkForUpdate: async (silent = false) => {
    if (get().checkingUpdate || get().downloadingUpdate) return;
    set({ checkingUpdate: true });
    try {
      const info = await desktopApi.checkForUpdate();
      set({ updateInfo: info, checkingUpdate: false });

      if (info.status === 'AVAILABLE' && info.latestVersion) {
        get().pushToast(
          'info',
          get().locale === 'vi'
            ? `Đã có phiên bản mới v${info.latestVersion}. Nhấn Cập nhật để nâng cấp ngay.`
            : `New version v${info.latestVersion} is available. Click Update to install.`
        );
      } else if (info.status === 'READY_TO_RESTART' && info.latestVersion) {
        get().pushToast(
          'success',
          get().locale === 'vi'
            ? `Bản v${info.latestVersion} đã sẵn sàng — nhấn Khởi động lại để cập nhật.`
            : `v${info.latestVersion} is ready — click Restart to Update.`
        );
      } else if (!silent) {
        get().pushToast(
          'success',
          get().locale === 'vi'
            ? `Bạn đang dùng phiên bản mới nhất (v${info.currentVersion}).`
            : `You are on the latest version (v${info.currentVersion}).`
        );
      }
    } catch (err) {
      set({ checkingUpdate: false });
      if (!silent) {
        const normalized = normalizeDesktopError(err, 'Không thể kiểm tra cập nhật lúc này.');
        get().pushToast('error', normalized.message);
      }
    }
  },

  downloadUpdate: async () => {
    if (get().downloadingUpdate) return;
    set({
      downloadingUpdate: true,
      updateProgress: { downloadedBytes: 0, totalBytes: null, percent: 0 },
    });
    try {
      const info = await desktopApi.downloadUpdate();
      set({
        updateInfo: info,
        downloadingUpdate: false,
        updateProgress:
          info.status === 'READY_TO_RESTART'
            ? { downloadedBytes: 0, totalBytes: null, percent: 100 }
            : null,
      });

      if (info.status === 'READY_TO_RESTART') {
        get().pushToast(
          'success',
          get().locale === 'vi'
            ? `Đã tải xong v${info.latestVersion ?? ''}. Nhấn "Khởi động lại để cập nhật" để hoàn tất!`
            : `Downloaded v${info.latestVersion ?? ''}. Click "Restart to Update" to finish!`
        );
      }
    } catch (err) {
      const normalized = normalizeDesktopError(err, 'Không thể tải bản cập nhật.');
      set({ downloadingUpdate: false, updateProgress: null });
      get().pushToast('error', normalized.message);
    }
  },

  restartToUpdate: async () => {
    if (get().restartingForUpdate) return;
    set({ restartingForUpdate: true });
    try {
      await desktopApi.restartToUpdate();
    } catch (err) {
      const normalized = normalizeDesktopError(err, 'Không thể cài đặt và khởi động lại.');
      set({ restartingForUpdate: false });
      get().pushToast('error', normalized.message);
    }
  },

  setDevInspectorOpen: (devInspectorOpen) => set({ devInspectorOpen }),
  toggleDevInspector: () =>
    set((state) => ({ devInspectorOpen: !state.devInspectorOpen })),
}));
