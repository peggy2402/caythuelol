import { useState, type FormEvent } from 'react';
import {
  Cpu,
  KeyRound,
  Laptop,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCircle2,
} from 'lucide-react';

import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Input,
} from '@/components/ui/primitives';
import { TRANSLATIONS } from '@/i18n/translations';
import { useDesktopStore } from '@/stores/useDesktopStore';

export function AccountPage() {
  const {
    locale,
    authState,
    registeredDevices,
    loadingDevices,
    signingIn,
    lastError,
    signIn,
    signOut,
    refreshDevices,
    revokeRegisteredDevice,
  } = useDesktopStore();
  const t = TRANSLATIONS[locale];

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [deviceToRevoke, setDeviceToRevoke] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await signIn(identifier, password, rememberMe);
    if (ok) {
      setPassword('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-white tracking-tight">
          {t.account.title}
        </h2>
        <p className="text-xs text-zinc-400 mt-1">{t.account.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Login or Authenticated Profile Card */}
        {authState?.authenticated && authState.user ? (
          <Card className="p-5 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300 shrink-0">
                  <UserCircle2 className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-base font-bold text-white truncate">
                    {authState.user.username}
                  </div>
                  <div className="text-xs text-zinc-400 truncate">
                    {authState.user.email}
                  </div>
                </div>
              </div>
              <Badge tone="emerald">{authState.user.role}</Badge>
            </div>

            {authState.expiresAt && (
              <div className="p-3 rounded-xl bg-zinc-950/80 border border-white/8 flex items-center justify-between text-xs">
                <span className="text-zinc-400">{t.account.sessionExpires}</span>
                <span className="font-mono text-zinc-200">
                  {new Date(authState.expiresAt).toLocaleString(
                    locale === 'vi' ? 'vi-VN' : 'en-US'
                  )}
                </span>
              </div>
            )}

            <Button
              type="button"
              variant="danger"
              onClick={() => setConfirmLogoutOpen(true)}
            >
              <LogOut className="w-4 h-4" />
              {t.account.signOutButton}
            </Button>
          </Card>
        ) : (
          <Card className="p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-cyan-400" />
                {t.account.loginHeading}
              </h3>
              <p className="text-xs text-zinc-400">{t.account.loginDesc}</p>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-identifier"
                  className="text-xs font-semibold text-zinc-300 block"
                >
                  {t.account.identifierLabel}
                </label>
                <Input
                  id="login-identifier"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={t.account.identifierPlaceholder}
                  autoComplete="username"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="text-xs font-semibold text-zinc-300 block"
                >
                  {t.account.passwordLabel}
                </label>
                <Input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.account.passwordPlaceholder}
                  autoComplete="current-password"
                  required
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-cyan-500 rounded"
                />
                <span>{t.account.rememberMe}</span>
              </label>

              {lastError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
                  {lastError.message}
                </div>
              )}

              <Button type="submit" loading={signingIn} className="w-full">
                {signingIn ? t.account.signingIn : t.account.signInButton}
              </Button>
            </form>
          </Card>
        )}

        {/* Current Device Card */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Cpu className="w-4 h-4 text-blue-400" />
            {t.account.deviceTitle}
          </div>

          <div className="rounded-xl bg-zinc-950/80 border border-white/8 divide-y divide-white/8 text-xs">
            <div className="p-3 flex items-center justify-between gap-2">
              <span className="text-zinc-500">{t.account.deviceName}</span>
              <span className="font-semibold text-zinc-200">
                {authState?.device.displayName ?? '—'}
              </span>
            </div>
            <div className="p-3 flex items-center justify-between gap-2">
              <span className="text-zinc-500">{t.account.osPlatform}</span>
              <span className="font-mono text-zinc-200">
                {authState?.device.platform.os ?? '—'} /{' '}
                {authState?.device.platform.arch ?? '—'}
              </span>
            </div>
            <div className="p-3 flex items-center justify-between gap-2">
              <span className="text-zinc-500">{t.account.deviceId}</span>
              <span className="font-mono text-[11px] text-cyan-300 truncate max-w-[210px]">
                {authState?.device.deviceId ?? '—'}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/25 text-[11px] text-blue-200 flex items-start gap-2.5 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <span>{t.account.keychainNotice}</span>
          </div>
        </Card>
      </div>

      {/* Registered Devices List (Authenticated) */}
      {authState?.authenticated && (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Laptop className="w-4 h-4 text-cyan-400" />
              <span>
                {locale === 'vi'
                  ? 'Thiết bị đã liên kết với tài khoản'
                  : 'Linked Desktop Devices'}
              </span>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={loadingDevices}
              onClick={() => void refreshDevices()}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {t.common.refresh}
            </Button>
          </div>

          {registeredDevices.length === 0 ? (
            <div className="p-6 text-center rounded-xl border border-dashed border-white/10 text-xs text-zinc-400">
              {locale === 'vi'
                ? 'Chưa có thiết bị nào được đồng bộ từ máy chủ.'
                : 'No registered desktop devices synced yet.'}
            </div>
          ) : (
            <div className="divide-y divide-white/8 rounded-xl border border-white/8 bg-zinc-950/70">
              {registeredDevices.map((dev) => {
                const isCurrent = dev.deviceUuid === authState.device.deviceId;
                return (
                  <div
                    key={dev.deviceId}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-white">
                          {dev.displayName}
                        </span>
                        {isCurrent && (
                          <Badge tone="cyan">
                            {locale === 'vi' ? 'Thiết bị này' : 'This device'}
                          </Badge>
                        )}
                        <Badge tone={dev.revoked ? 'rose' : 'emerald'}>
                          {dev.revoked
                            ? locale === 'vi'
                              ? 'Đã thu hồi'
                              : 'Revoked'
                            : locale === 'vi'
                              ? 'Đang hoạt động'
                              : 'Active'}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-zinc-400 font-mono">
                        {dev.os} / {dev.arch} • v{dev.appVersion}
                      </div>
                    </div>

                    {!dev.revoked && (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() =>
                          setDeviceToRevoke({
                            id: dev.deviceUuid,
                            name: dev.displayName,
                          })
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {locale === 'vi' ? 'Thu hồi' : 'Revoke'}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Custom Confirmation Modal (No browser window.confirm) */}
      <ConfirmDialog
        open={confirmLogoutOpen}
        title={t.account.confirmSignOutTitle}
        description={t.account.confirmSignOutDesc}
        confirmLabel={t.account.signOutButton}
        cancelLabel={t.common.cancel}
        tone="danger"
        onClose={() => setConfirmLogoutOpen(false)}
        onConfirm={() => {
          setConfirmLogoutOpen(false);
          void signOut();
        }}
      />

      <ConfirmDialog
        open={Boolean(deviceToRevoke)}
        title={
          locale === 'vi'
            ? 'Thu hồi quyền thiết bị?'
            : 'Revoke device access?'
        }
        description={
          locale === 'vi'
            ? `Thiết bị "${deviceToRevoke?.name ?? ''}" sẽ bị thu hồi quyền truy cập ngay lập tức.`
            : `Device "${deviceToRevoke?.name ?? ''}" will be revoked immediately.`
        }
        confirmLabel={locale === 'vi' ? 'Thu hồi ngay' : 'Revoke'}
        cancelLabel={t.common.cancel}
        tone="danger"
        onClose={() => setDeviceToRevoke(null)}
        onConfirm={() => {
          if (!deviceToRevoke) return;
          const targetId = deviceToRevoke.id;
          setDeviceToRevoke(null);
          void revokeRegisteredDevice(targetId);
        }}
      />
    </div>
  );
}
