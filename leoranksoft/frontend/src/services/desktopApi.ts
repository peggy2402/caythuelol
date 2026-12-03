import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { open as openDialog } from '@tauri-apps/plugin-dialog';

import type {
  AppInfoDto,
  DesktopOrderSummary,
  DiagnosticReport,
  GameInstallation,
  GameStatus,
  GoogleLoginPollDto,
  GoogleLoginStartedDto,
  NetworkTraceEntry,
  ParsedDeepLink,
  PublicAuthState,
  PublicErrorDto,
  RegisteredDeviceDto,
  SpectatorExecutionResult,
  SpectatorStateSnapshot,
  UpdateProgressPayload,
  UpdateStatusDto,
} from '@/types/desktop';

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
  }
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);
}

export function normalizeDesktopError(err: unknown, fallback: string): PublicErrorDto {
  if (err && typeof err === 'object' && 'code' in err && 'message' in err) {
    const dto = err as PublicErrorDto;
    return {
      code: String(dto.code),
      message: String(dto.message),
      retryable: Boolean(dto.retryable),
      requestId: dto.requestId ?? null,
    };
  }
  if (err instanceof Error && err.message) {
    return {
      code: 'CLIENT_ERROR',
      message: err.message,
      retryable: false,
      requestId: null,
    };
  }
  return {
    code: 'UNKNOWN_ERROR',
    message: fallback,
    retryable: false,
    requestId: null,
  };
}

const PREVIEW_PLATFORM = {
  os: 'macos',
  osVersion: 'Browser Preview',
  arch: 'aarch64',
  appVersion: '0.1.7',
};

const PREVIEW_APP_INFO: AppInfoDto = {
  appName: 'LeoRank Desktop',
  version: '0.1.7',
  platform: PREVIEW_PLATFORM,
  connectionSecure: true,
  websiteUrl: 'https://www.leorank.site/',
};

const PREVIEW_AUTH_STATE: PublicAuthState = {
  authenticated: false,
  user: null,
  expiresAt: null,
  device: {
    deviceId: '00000000-0000-4000-8000-000000000000',
    displayName: 'Preview Workstation',
    platform: PREVIEW_PLATFORM,
    registeredAt: null,
    lastSeenAt: new Date().toISOString(),
    revoked: false,
  },
};

const PREVIEW_GAMES: GameInstallation[] = [
  {
    gameId: 'league-of-legends',
    displayName: 'League of Legends',
    installed: false,
    source: 'NOT_FOUND',
    installDir: null,
    executablePath: null,
    bundleVersion: null,
    spectatorSupport: 'LIVE_STATUS_WITH_EXPERIMENTAL_LAUNCH',
    notes: 'Chạy ứng dụng trong Tauri Desktop để quét bản cài đặt thực tế trên máy.',
  },
  {
    gameId: 'valorant',
    displayName: 'VALORANT',
    installed: false,
    source: 'NOT_FOUND',
    installDir: null,
    executablePath: null,
    bundleVersion: null,
    spectatorSupport: 'UNSUPPORTED',
    notes: 'Riot chưa cung cấp Spectator API công khai cho VALORANT.',
  },
];

export const desktopApi = {
  async getAppInfo(): Promise<AppInfoDto> {
    if (!isTauriRuntime()) return PREVIEW_APP_INFO;
    return invoke<AppInfoDto>('get_app_info');
  },

  async getAuthState(): Promise<PublicAuthState> {
    if (!isTauriRuntime()) return PREVIEW_AUTH_STATE;
    return invoke<PublicAuthState>('get_auth_state');
  },

  async login(input: {
    identifier: string;
    password: string;
    rememberMe: boolean;
  }): Promise<PublicAuthState> {
    if (!isTauriRuntime()) {
      throw {
        code: 'PREVIEW_MODE',
        message: 'Đăng nhập bảo mật yêu cầu chạy trong LeoRank Desktop (Tauri OS Keychain).',
        retryable: false,
      } satisfies PublicErrorDto;
    }
    return invoke<PublicAuthState>('login', { input });
  },

  async startGoogleLogin(rememberMe: boolean): Promise<GoogleLoginStartedDto> {
    if (!isTauriRuntime()) {
      throw {
        code: 'PREVIEW_MODE',
        message: 'Đăng nhập Google bảo mật yêu cầu chạy trong ứng dụng LeoRank Desktop.',
        retryable: false,
      } satisfies PublicErrorDto;
    }
    return invoke<GoogleLoginStartedDto>('start_google_login', {
      input: { rememberMe },
    });
  },

  async pollGoogleLogin(): Promise<GoogleLoginPollDto> {
    if (!isTauriRuntime()) {
      return { status: 'IDLE', authState: null, message: null };
    }
    return invoke<GoogleLoginPollDto>('poll_google_login');
  },

  async completeGoogleLogin(code: string, state: string): Promise<PublicAuthState> {
    if (!isTauriRuntime()) {
      throw {
        code: 'PREVIEW_MODE',
        message: 'Đăng nhập Google bảo mật yêu cầu chạy trong ứng dụng LeoRank Desktop.',
        retryable: false,
      } satisfies PublicErrorDto;
    }
    return invoke<PublicAuthState>('complete_google_login', {
      input: { code, state },
    });
  },

  async cancelGoogleLogin(): Promise<void> {
    if (!isTauriRuntime()) return;
    await invoke<void>('cancel_google_login');
  },

  async logout(): Promise<PublicAuthState> {
    if (!isTauriRuntime()) return PREVIEW_AUTH_STATE;
    return invoke<PublicAuthState>('logout');
  },

  async listDevices(): Promise<RegisteredDeviceDto[]> {
    if (!isTauriRuntime()) return [];
    return invoke<RegisteredDeviceDto[]>('list_devices');
  },

  async revokeDevice(deviceId: string): Promise<void> {
    if (!isTauriRuntime()) return;
    await invoke<void>('revoke_device', { deviceId });
  },

  async listOrders(): Promise<DesktopOrderSummary[]> {
    if (!isTauriRuntime()) return [];
    return invoke<DesktopOrderSummary[]>('list_orders');
  },

  async detectGames(): Promise<GameInstallation[]> {
    if (!isTauriRuntime()) return PREVIEW_GAMES;
    return invoke<GameInstallation[]>('detect_games');
  },

  async getGameStatus(gameId: string): Promise<GameStatus> {
    if (!isTauriRuntime()) {
      return {
        gameId,
        isRunning: false,
        clientRunning: false,
        activeProcessNames: [],
      };
    }
    return invoke<GameStatus>('get_game_status', { gameId });
  },

  async pickDirectory(title: string): Promise<string | null> {
    if (!isTauriRuntime()) return null;
    const selected = await openDialog({
      directory: true,
      multiple: false,
      title,
    });
    return typeof selected === 'string' ? selected : null;
  },

  async setManualGamePath(gameId: string, path: string | null): Promise<GameInstallation> {
    if (!isTauriRuntime()) {
      throw {
        code: 'PREVIEW_MODE',
        message: 'Chọn thư mục cài game khả dụng khi chạy trong Tauri Desktop.',
        retryable: false,
      } satisfies PublicErrorDto;
    }
    return invoke<GameInstallation>('set_manual_game_path', {
      input: { gameId, path },
    });
  },

  async getSpectatorState(): Promise<SpectatorStateSnapshot> {
    if (!isTauriRuntime()) {
      return {
        state: 'IDLE',
        activeSessionId: null,
        orderId: null,
        detail: null,
        updatedAt: new Date().toISOString(),
      };
    }
    return invoke<SpectatorStateSnapshot>('get_spectator_state');
  },

  async consumeSpectatorSession(
    sessionId: string,
    allowExperimentalLaunch: boolean
  ): Promise<SpectatorExecutionResult> {
    if (!isTauriRuntime()) {
      throw {
        code: 'PREVIEW_MODE',
        message: 'Khởi chạy Live Spectator yêu cầu chạy trong ứng dụng LeoRank Desktop.',
        retryable: false,
      } satisfies PublicErrorDto;
    }
    return invoke<SpectatorExecutionResult>('consume_spectator_session', {
      input: { sessionId, allowExperimentalLaunch },
    });
  },

  async startOrderSpectator(
    orderId: string,
    allowExperimentalLaunch: boolean
  ): Promise<SpectatorExecutionResult> {
    if (!isTauriRuntime()) {
      throw {
        code: 'PREVIEW_MODE',
        message: 'Khởi chạy Live Spectator yêu cầu chạy trong ứng dụng LeoRank Desktop.',
        retryable: false,
      } satisfies PublicErrorDto;
    }
    return invoke<SpectatorExecutionResult>('start_order_spectator', {
      input: { orderId, allowExperimentalLaunch },
    });
  },

  async validateDeepLink(rawUrl: string): Promise<ParsedDeepLink> {
    if (!isTauriRuntime()) {
      const trimmed = rawUrl.trim();
      const match = /^leorank:\/\/spectate\?session=([A-Za-z0-9_-]{16,128})$/.exec(trimmed);
      if (!match) {
        throw {
          code: 'INVALID_DEEP_LINK',
          message: 'Liên kết không đúng định dạng leorank://spectate?session=<id>.',
          retryable: false,
        } satisfies PublicErrorDto;
      }
      return { action: 'SPECTATE', sessionId: match[1] };
    }
    return invoke<ParsedDeepLink>('validate_deep_link', { rawUrl });
  },

  async exportDiagnostics(): Promise<DiagnosticReport> {
    if (!isTauriRuntime()) {
      return {
        generatedAt: new Date().toISOString(),
        platform: PREVIEW_PLATFORM,
        connectionMode: 'HTTPS (TLS Verified)',
        authenticated: false,
        detectedGames: PREVIEW_GAMES.map((g) => `${g.gameId}: installed=${g.installed}`),
        recentEvents: ['[preview] Diagnostic snapshot generated with zero sensitive credentials'],
      };
    }
    return invoke<DiagnosticReport>('export_diagnostics');
  },

  async openExternalUrl(url: string): Promise<void> {
    if (!isTauriRuntime()) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    await invoke<void>('open_external_url', { url });
  },

  async onDeepLinkSpectate(
    handler: (payload: { sessionId: string }) => void
  ): Promise<UnlistenFn> {
    if (!isTauriRuntime()) {
      return () => {};
    }
    return listen<{ sessionId: string }>('leorank://deep-link-spectate', (event) => {
      handler(event.payload);
    });
  },

  async onDeepLinkAuthCallback(
    handler: (payload: { code: string; state: string }) => void
  ): Promise<UnlistenFn> {
    if (!isTauriRuntime()) {
      return () => {};
    }
    return listen<{ code: string; state: string }>(
      'leorank://deep-link-auth-callback',
      (event) => {
        handler(event.payload);
      }
    );
  },

  async checkForUpdate(): Promise<UpdateStatusDto> {
    if (!isTauriRuntime()) {
      return {
        status: 'UP_TO_DATE',
        currentVersion: PREVIEW_APP_INFO.version,
        latestVersion: PREVIEW_APP_INFO.version,
        releaseNotes: null,
        publishedAt: null,
      };
    }
    return invoke<UpdateStatusDto>('check_for_update');
  },

  async downloadUpdate(): Promise<UpdateStatusDto> {
    if (!isTauriRuntime()) {
      return {
        status: 'UP_TO_DATE',
        currentVersion: PREVIEW_APP_INFO.version,
        latestVersion: PREVIEW_APP_INFO.version,
        releaseNotes: null,
        publishedAt: null,
      };
    }
    return invoke<UpdateStatusDto>('download_update');
  },

  async restartToUpdate(): Promise<void> {
    if (!isTauriRuntime()) return;
    await invoke<void>('restart_to_update');
  },

  async onUpdateProgress(
    handler: (payload: UpdateProgressPayload) => void
  ): Promise<UnlistenFn> {
    if (!isTauriRuntime()) {
      return () => {};
    }
    return listen<UpdateProgressPayload>('leorank://update-progress', (event) => {
      handler(event.payload);
    });
  },

  async getNetworkTraces(): Promise<NetworkTraceEntry[]> {
    if (!isTauriRuntime()) return [];
    return invoke<NetworkTraceEntry[]>('get_network_traces');
  },

  async clearNetworkTraces(): Promise<void> {
    if (!isTauriRuntime()) return;
    await invoke<void>('clear_network_traces');
  },

  async getDebugEvents(): Promise<string[]> {
    if (!isTauriRuntime()) {
      return ['[preview] Running in browser preview mode'];
    }
    return invoke<string[]>('get_debug_events');
  },
};
