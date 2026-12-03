import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileJson,
  Globe,
  Lock,
  ShieldCheck,
} from 'lucide-react';

import { Badge, Button, Card } from '@/components/ui/primitives';
import { TRANSLATIONS } from '@/i18n/translations';
import { useDesktopStore } from '@/stores/useDesktopStore';

export function SettingsPage() {
  const { locale, setLocale, appInfo, diagnosticReport, generateDiagnostics } =
    useDesktopStore();
  const t = TRANSLATIONS[locale];
  const [copied, setCopied] = useState(false);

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

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Download className="w-4 h-4 text-blue-400" />
              {t.settings.updaterTitle}
            </div>
            <Badge tone="emerald">v{appInfo?.version ?? '0.1.0'}</Badge>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {t.settings.updaterDesc}
          </p>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            {t.settings.signatureVerified}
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

          <div className="flex items-center gap-2 shrink-0">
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
