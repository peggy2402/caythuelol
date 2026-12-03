import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bug,
  Check,
  Copy,
  Maximize2,
  Minimize2,
  Network,
  RefreshCw,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';

import { desktopApi } from '@/services/desktopApi';
import { useDesktopStore } from '@/stores/useDesktopStore';
import type { NetworkTraceEntry } from '@/types/desktop';

type InspectorTab = 'network' | 'console';

function formatPrettyJson(raw?: string | null): string {
  if (!raw) return '—';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export function DevInspectorDrawer() {
  const { devInspectorOpen, setDevInspectorOpen, lastError } = useDesktopStore();
  const [activeTab, setActiveTab] = useState<InspectorTab>('network');
  const [traces, setTraces] = useState<NetworkTraceEntry[]>([]);
  const [events, setEvents] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedLogs, setCopiedLogs] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [drawerHeight, setDrawerHeight] = useState<number>(() =>
    typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.48) : 380
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const savedHeightRef = useRef<number>(380);

  const handleResizeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
    setIsMaximized(false);

    const onPointerMove = (moveEvent: PointerEvent) => {
      const minHeight = 180;
      const maxHeight = Math.max(320, window.innerHeight - 64);
      const nextHeight = window.innerHeight - moveEvent.clientY;
      setDrawerHeight(Math.min(maxHeight, Math.max(minHeight, nextHeight)));
    };

    const onPointerUp = () => {
      setIsDragging(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const handleToggleMaximize = () => {
    if (isMaximized) {
      setDrawerHeight(savedHeightRef.current);
      setIsMaximized(false);
    } else {
      savedHeightRef.current = drawerHeight;
      setDrawerHeight(Math.max(400, window.innerHeight - 64));
      setIsMaximized(true);
    }
  };

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [nextTraces, nextEvents] = await Promise.all([
        desktopApi.getNetworkTraces(),
        desktopApi.getDebugEvents(),
      ]);
      const reversed = [...nextTraces].reverse();
      setTraces(reversed);
      setEvents([...nextEvents].reverse());
      if (!selectedId && reversed.length > 0) {
        setSelectedId(reversed[0].id);
      }
    } finally {
      setRefreshing(false);
    }
  }, [selectedId]);

  useEffect(() => {
    if (!devInspectorOpen) return;
    void refreshAll();
    const timer = window.setInterval(() => {
      void refreshAll();
    }, 2000);
    return () => window.clearInterval(timer);
  }, [devInspectorOpen, refreshAll]);

  const handleClearNetwork = async () => {
    await desktopApi.clearNetworkTraces();
    setTraces([]);
    setSelectedId(null);
  };

  const handleCopyCurl = async (trace: NetworkTraceEntry) => {
    try {
      await navigator.clipboard.writeText(trace.curlCommand);
      setCopiedId(trace.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const handleCopyLogs = async () => {
    const lines: string[] = [];
    if (lastError) {
      lines.push(`[UI Last Error] ${lastError.code}: ${lastError.message}`);
    }
    lines.push(...events);
    const payload = lines.length > 0 ? lines.join('\n') : '(No console logs)';
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedLogs(true);
      window.setTimeout(() => setCopiedLogs(false), 2000);
    } catch {
      setCopiedLogs(false);
    }
  };

  if (!devInspectorOpen) return null;

  const selectedTrace = traces.find((t) => t.id === selectedId) ?? traces[0] ?? null;

  return (
    <div
      style={{ height: `${drawerHeight}px` }}
      className={`fixed inset-x-0 bottom-0 z-50 bg-zinc-950/98 border-t shadow-2xl shadow-black backdrop-blur-xl flex flex-col ${
        isDragging ? 'border-cyan-400 select-none' : 'border-cyan-500/35'
      }`}
    >
      {/* Top Drag-to-Resize Handle (như Chrome DevTools / VS Code) */}
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Kéo lên xuống để đổi chiều cao Developer Inspector"
        onPointerDown={handleResizeStart}
        onDoubleClick={handleToggleMaximize}
        className="group h-2.5 -mt-1 w-full cursor-row-resize flex items-center justify-center shrink-0 hover:bg-cyan-500/15 transition-colors"
      >
        <div
          className={`w-12 h-1 rounded-full transition-colors ${
            isDragging
              ? 'bg-cyan-400'
              : 'bg-white/20 group-hover:bg-cyan-400/80'
          }`}
        />
      </div>

      {/* Inspector Header */}
      <div className="h-11 px-4 border-b border-white/10 flex items-center justify-between gap-3 bg-zinc-900/90 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-cyan-300">
            <Bug className="w-4 h-4" />
            <span>Developer Inspector</span>
          </div>

          <div className="flex items-center gap-1 bg-zinc-950 p-0.5 rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab('network')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'network'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              <span>Network ({traces.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('console')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'console'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Console ({events.length})</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshAll()}
            className="h-7 px-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-zinc-200 flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          {activeTab === 'console' && (events.length > 0 || lastError) && (
            <button
              type="button"
              onClick={() => void handleCopyLogs()}
              className="h-7 px-2.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-[11px] font-bold text-cyan-200 flex items-center gap-1.5 cursor-pointer"
            >
              {copiedLogs ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedLogs ? 'Đã copy logs' : 'Copy Logs'}</span>
            </button>
          )}
          {activeTab === 'network' && traces.length > 0 && (
            <button
              type="button"
              onClick={() => void handleClearNetwork()}
              className="h-7 px-2.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-[11px] font-semibold text-rose-200 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleMaximize}
            className="h-7 w-7 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
            title={isMaximized ? 'Thu nhỏ bảng DevTools' : 'Phóng to bảng DevTools'}
          >
            {isMaximized ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setDevInspectorOpen(false)}
            className="h-7 w-7 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
            title="Close DevTools (Cmd+Shift+D)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inspector Body */}
      {activeTab === 'network' ? (
        <div className="flex-1 flex min-h-0">
          {/* Left: Request List */}
          <div className="w-[42%] border-r border-white/10 overflow-y-auto divide-y divide-white/5">
            {traces.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-500">
                Chưa có API request nào được Rust Core gọi trong phiên này.
              </div>
            ) : (
              traces.map((trace) => {
                const isSelected = selectedTrace?.id === trace.id;
                const status = trace.status ?? 0;
                const statusColor =
                  status >= 200 && status < 300
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                    : status >= 400 && status < 500
                      ? 'text-amber-300 bg-amber-500/10 border-amber-500/30'
                      : 'text-rose-300 bg-rose-500/10 border-rose-500/30';

                return (
                  <button
                    key={trace.id}
                    type="button"
                    onClick={() => setSelectedId(trace.id)}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-[11px] cursor-pointer transition-colors ${
                      isSelected ? 'bg-cyan-500/12' : 'hover:bg-white/5'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-mono font-bold text-cyan-300 shrink-0 w-10">
                        {trace.method}
                      </span>
                      <span className="font-mono text-zinc-200 truncate">
                        {trace.path}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[10px] text-zinc-500">
                        {trace.durationMs}ms
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold ${statusColor}`}
                      >
                        {status || 'ERR'}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right: Request / Response / Copy cURL */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 select-text">
            {selectedTrace ? (
              <>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="font-mono text-xs text-white font-bold truncate">
                    {selectedTrace.method} {selectedTrace.path}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyCurl(selectedTrace)}
                    className="h-7 px-2.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-[11px] font-bold text-cyan-200 flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {copiedId === selectedTrace.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedId === selectedTrace.id ? 'Đã copy cURL' : 'Copy cURL'}
                    </span>
                  </button>
                </div>

                <div className="text-[11px] font-mono text-zinc-400 flex flex-wrap gap-3">
                  <span>Status: {selectedTrace.status ?? 'NETWORK_ERROR'}</span>
                  <span>Time: {selectedTrace.durationMs}ms</span>
                  <span>
                    At: {new Date(selectedTrace.timestamp).toLocaleTimeString('vi-VN')}
                  </span>
                </div>

                {selectedTrace.error && (
                  <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 font-mono text-[11px] text-rose-200">
                    Error: {selectedTrace.error}
                  </div>
                )}

                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Request Payload (Redacted)
                  </div>
                  <pre className="p-2.5 rounded-lg bg-zinc-900 border border-white/10 font-mono text-[11px] text-zinc-200 overflow-x-auto max-h-36">
                    {formatPrettyJson(selectedTrace.requestBody)}
                  </pre>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Response Payload (Redacted)
                  </div>
                  <pre className="p-2.5 rounded-lg bg-zinc-900 border border-white/10 font-mono text-[11px] text-emerald-200 overflow-x-auto max-h-44">
                    {formatPrettyJson(selectedTrace.responseBody)}
                  </pre>
                </div>
              </>
            ) : (
              <div className="text-xs text-zinc-500">
                Chọn một API request ở cột trái để xem Request, Response và Copy cURL.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4 space-y-2 font-mono text-[11px] select-text">
          {lastError && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-200">
              [UI Last Error] {lastError.code}: {lastError.message}
            </div>
          )}
          {events.length === 0 ? (
            <div className="text-zinc-500">Chưa có log sự kiện Rust Core.</div>
          ) : (
            events.map((line, i) => (
              <div
                key={i}
                className="px-2.5 py-1.5 rounded bg-zinc-900/80 border border-white/5 text-zinc-300"
              >
                {line}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
