export type UserRole = 'CUSTOMER' | 'BOOSTER' | 'STAFF' | 'ADMIN';

export type DesktopRoute =
  | 'dashboard'
  | 'orders'
  | 'spectator'
  | 'games'
  | 'settings'
  | 'account';

export type Locale = 'vi' | 'en';

export interface PublicErrorDto {
  code: string;
  message: string;
  retryable: boolean;
  requestId?: string | null;
}

export interface PlatformInfo {
  os: string;
  osVersion: string;
  arch: string;
  appVersion: string;
}

export interface AppInfoDto {
  appName: string;
  version: string;
  platform: PlatformInfo;
  connectionSecure: boolean;
  websiteUrl: string;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  avatarUrl?: string | null;
  isEmailVerified: boolean;
}

export interface DeviceInfo {
  deviceId: string;
  displayName: string;
  platform: PlatformInfo;
  registeredAt?: string | null;
  lastSeenAt?: string | null;
  revoked: boolean;
}

export interface PublicAuthState {
  authenticated: boolean;
  user?: UserProfile | null;
  expiresAt?: string | null;
  device: DeviceInfo;
}

export type DetectionSource = 'AUTO_DETECTED' | 'MANUAL_OVERRIDE' | 'NOT_FOUND';

export type SpectatorSupport =
  | 'LIVE_STATUS_WITH_EXPERIMENTAL_LAUNCH'
  | 'UNSUPPORTED';

export interface GameInstallation {
  gameId: string;
  displayName: string;
  installed: boolean;
  source: DetectionSource;
  installDir?: string | null;
  executablePath?: string | null;
  bundleVersion?: string | null;
  spectatorSupport: SpectatorSupport;
  notes?: string | null;
}

export interface GameStatus {
  gameId: string;
  isRunning: boolean;
  clientRunning: boolean;
  activeProcessNames: string[];
}

export type SpectatorLifecycleState =
  | 'IDLE'
  | 'VALIDATING'
  | 'CONSUMING'
  | 'LAUNCHING'
  | 'ACTIVE'
  | 'FALLBACK_REQUIRED'
  | 'FAILED';

export interface SpectatorStateSnapshot {
  state: SpectatorLifecycleState;
  activeSessionId?: string | null;
  orderId?: string | null;
  detail?: string | null;
  updatedAt: string;
}

export interface ParsedDeepLink {
  action: 'SPECTATE';
  sessionId: string;
}

export interface DiagnosticReport {
  generatedAt: string;
  platform: PlatformInfo;
  connectionMode: string;
  authenticated: boolean;
  detectedGames: string[];
  recentEvents: string[];
}

export interface DesktopOrderSummary {
  id: string;
  orderCode: string;
  gameCode: string;
  serviceType: string;
  status: string;
  ingameName?: string | null;
  server?: string | null;
  currentRank?: string | null;
  targetRank?: string | null;
  totalPrice?: number | null;
  spectatorEligible: boolean;
  createdAt: string;
}

export interface LiveMatchInfoDto {
  gameMode?: string | null;
  gameType?: string | null;
  mapId?: number | null;
  gameLengthSeconds?: number | null;
  participantCount?: number | null;
}

export interface SpectatorExecutionResult {
  launched: boolean;
  usedFallback: boolean;
  message: string;
  fallbackInstructions?: string | null;
  platformId: string;
  matchId: string;
  liveMatch?: LiveMatchInfoDto | null;
  snapshot: SpectatorStateSnapshot;
}

export interface RegisteredDeviceDto {
  deviceId: string;
  deviceUuid: string;
  displayName: string;
  os: string;
  arch: string;
  appVersion: string;
  lastSeenAt?: string | null;
  createdAt: string;
  revoked: boolean;
}

export interface GoogleLoginStartedDto {
  expiresAt: string;
}

export interface GoogleLoginPollDto {
  status: 'IDLE' | 'PENDING' | 'COMPLETED' | 'FAILED' | 'EXPIRED';
  authState?: PublicAuthState | null;
  message?: string | null;
}

export type UpdateLifecycleStatus = 'UP_TO_DATE' | 'AVAILABLE' | 'READY_TO_RESTART';

export interface UpdateStatusDto {
  status: UpdateLifecycleStatus;
  currentVersion: string;
  latestVersion?: string | null;
  releaseNotes?: string | null;
  publishedAt?: string | null;
}

export interface UpdateProgressPayload {
  downloadedBytes: number;
  totalBytes?: number | null;
  percent: number;
}

export interface NetworkTraceEntry {
  id: string;
  timestamp: string;
  method: string;
  path: string;
  status?: number | null;
  durationMs: number;
  requestBody?: string | null;
  responseBody?: string | null;
  error?: string | null;
  curlCommand: string;
}
