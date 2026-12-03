import { useState } from 'react';
import {
  ArrowDownCircle,
  Bug,
  Check,
  Copy,
  Download,
  FileJson,
  Globe,
  Lock,
  RefreshCw,
  RotateCw,
  ShieldCheck,
} from 'lucide-react';

import { Badge, Button, Card } from '@/components/ui/primitives';
import { TRANSLATIONS } from '@/i18n/translations';
import { useDesktopStore } from '@/stores/useDesktopStore';

export function SettingsPage() {
  const {
    locale,
    setLocale,
    appInfo,
    updateInfo,
    checkingUpdate,
    downloadingUpdate,
    restartingForUpdate,
    updateProgress,
    checkForUpdate,
    downloadUpdate,
    restartToUpdate,
    setDevInspectorOpen,
    diagnosticReport,
    generateDiagnostics,
  } = useDesktopStore();
  const t = TRANSLATIONS[locale];
  const [copied, setCopied] = useState(false);

  const currentVersion = appInfo?.version ?? '0.1.3';
  const isUpdateReady = updateInfo?.status === 'READY_TO_RESTART';
  const isUpdateAvailable = updateInfo?.status === 'AVAILABLE';

  const handleCopyJson = async () => {
    if (!diagnosticReport) return;
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(diagnosticReport, null, 2)
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-white tracking-tight">
          {t.settings.title}
        </h2>
        <p className="text-xs text-zinc-400 mt-1">{t.settings.subtitle}</p>
      </div>

      {/* Language */}
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Globe className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-white">
              {t.settings.languageTitle}
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              {t.settings.languageDesc}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            size="sm"
            variant={locale === 'vi' ? 'primary' : 'secondary'}
            onClick={() => setLocale('vi')}
          >
            Tiếng Việt
          </Button>
          <Button
            type="button"
            size="sm"
            variant={locale === 'en' ? 'primary' : 'secondary'}
            onClick={() => setLocale('en')}
          >
            English
          </Button>
        </div>
      </Card>

      {/* Network & Signed Updater */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Lock className="w-4 h-4 text-emerald-400" />
              {t.settings.networkTitle}
            </div>
            <Badge tone="emerald">TLS</Badge>
          </div>
          <div className="text-xs text-zinc-400">
            {t.settings.connectionStatusLabel}
          </div>
          <div className="p-2.5 rounded-xl bg-zinc-950 border border-emerald-500/20 flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            <span className="truncate">{t.settings.connectionEncrypted}</span>
          </div>
          <p className="text-[11px] text-zinc-500 leading-relaxed">
            {t.settings.connectionDesc}
          </p>
        </Card>

        <Card className="p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Download className="w-4 h-4 text-blue-400" />
              {t.settings.updaterTitle}
            </div>
            <Badge
              tone={
                isUpdateReady ? 'emerald' : isUpdateAvailable ? 'cyan' : 'emerald'
              }
            >
              v{currentVersion}
            </Badge>
          </div>

          <p className="text-xs text-zinc-400 leading-relaxed">
            {isUpdateReady && updateInfo?.latestVersion
              ? locale === 'vi'
                ? `Phiên bản v${updateInfo.latestVersion} đã được xác minh chữ ký Ed25519 và sẵn sàng cài đặt.`
                : `Version v${updateInfo.latestVersion} has passed Ed25519 verification and is ready to install.`
              : isUpdateAvailable && updateInfo?.latestVersion
                ? locale === 'vi'
                  ? `Đã phát hiện phiên bản mới v${updateInfo.latestVersion}. Nhấn nút bên dưới để tải và cập nhật ngay trong ứng dụng.`
                  : `New version v${updateInfo.latestVersion} is available. Click below to download and install in-app.`
                : t.settings.updaterDesc}
          </p>

          {downloadingUpdate && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-cyan-300">
                <span>{t.common.downloadingUpdate}</span>
                <span>{updateProgress?.percent ?? 0}%</span>
              </div>
              <div className="h-2 rounded-full bg-zinc-950 border border-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-200"
                  style={{ width: `${Math.max(5, updateProgress?.percent ?? 5)}%` }}
                />
              </div>
            </div>
          )}

          {updateInfo?.releaseNotes && (isUpdateAvailable || isUpdateReady) && (
            <div className="p-2.5 rounded-xl bg-zinc-950/90 border border-white/8 text-[11px] text-zinc-300 whitespace-pre-line max-h-24 overflow-y-auto">
              {updateInfo.releaseNotes}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{t.settings.signatureVerified}</span>
            </div>

            {isUpdateReady ? (
              <Button
                type="button"
                size="sm"
                loading={restartingForUpdate}
                onClick={() => void restartToUpdate()}
              >
                <RotateCw className="w-3.5 h-3.5" />
                {restartingForUpdate ? t.common.restarting : t.common.restartToUpdate}
              </Button>
            ) : isUpdateAvailable ? (
              <Button
                type="button"
                size="sm"
                loading={downloadingUpdate}
                onClick={() => void downloadUpdate()}
              >
                <ArrowDownCircle className="w-3.5 h-3.5" />
                {t.common.updateNow}
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                loading={checkingUpdate}
                onClick={() => void checkForUpdate(false)}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {checkingUpdate ? t.common.checkingUpdate : t.common.checkForUpdate}
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* Redacted Diagnostic Export */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <FileJson className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-white">
                {t.settings.diagnosticsTitle}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {t.settings.diagnosticsDesc}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setDevInspectorOpen(true)}
            >
              <Bug className="w-3.5 h-3.5 text-cyan-400" />
              {locale === 'vi' ? 'Network & Console (DevTools)' : 'Network & Console'}
            </Button>
            {diagnosticReport && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void handleCopyJson()}
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copied ? t.settings.copied : t.settings.copyJson}
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => void generateDiagnostics()}
            >
              {t.settings.exportButton}
            </Button>
          </div>
        </div>

        {diagnosticReport && (
          <pre className="p-4 rounded-xl bg-zinc-950 border border-white/10 text-[11px] font-mono text-zinc-300 overflow-x-auto max-h-64">
            {JSON.stringify(diagnosticReport, null, 2)}
          </pre>
        )}
      </Card>
    </div>
  );
}
