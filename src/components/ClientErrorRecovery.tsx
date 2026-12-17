'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

const CHUNK_RELOAD_KEY = 'leorank_chunk_reload_at';
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

function isChunkLoadFailure(error?: Error & { digest?: string }): boolean {
  const msg = String(error?.message || error?.name || '');
  return (
    msg.includes('ChunkLoadError') ||
    msg.includes('Loading chunk') ||
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed')
  );
}

export default function ClientErrorRecovery({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset?: () => void;
}) {
  const [autoReloading, setAutoReloading] = useState(false);

  useEffect(() => {
    console.error('[LeoRank Client Error Boundary]', error);

    if (isChunkLoadFailure(error)) {
      try {
        const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
        const now = Date.now();
        if (!lastReload || now - lastReload > CHUNK_RELOAD_COOLDOWN_MS) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
          setAutoReloading(true);
          window.location.reload();
        }
      } catch {
        // Bỏ qua nếu trình duyệt chặn sessionStorage
      }
    }
  }, [error]);

  const handleHardReload = () => {
    try {
      window.location.reload();
    } catch {
      reset?.();
    }
  };

  return (
    <div className="min-h-screen w-full bg-zinc-950 text-zinc-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/90 backdrop-blur-md p-6 shadow-2xl text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <AlertTriangle size={28} />
        </div>

        <div className="space-y-2">
          <h1 className="text-lg sm:text-xl font-extrabold text-white">
            {autoReloading ? 'Đang cập nhật phiên bản mới...' : 'Trang vừa gặp sự cố tải dữ liệu'}
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {autoReloading
              ? 'Hệ thống vừa phát hiện bản cập nhật mới và đang tự động tải lại trang.'
              : 'Có thể trình duyệt vừa lưu bản cache cũ sau đợt cập nhật. Vui lòng bấm Tải lại trang để tiếp tục.'}
          </p>
        </div>

        {error?.message && (
          <details className="text-left rounded-xl bg-zinc-950/80 border border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-400">
            <summary className="cursor-pointer font-semibold text-zinc-300 select-none">
              Chi tiết kỹ thuật
            </summary>
            <p className="mt-2 font-mono break-all text-rose-300/90">
              {error.message}
              {error.digest ? ` (${error.digest})` : ''}
            </p>
          </details>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleHardReload}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-sm py-2.5 px-4 transition-colors cursor-pointer"
          >
            <RefreshCw size={16} className={autoReloading ? 'animate-spin' : ''} />
            <span>Tải lại trang</span>
          </button>
          <a
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-sm py-2.5 px-4 border border-zinc-700 transition-colors"
          >
            <Home size={16} />
            <span>Về trang chủ</span>
          </a>
        </div>
      </div>
    </div>
  );
}
