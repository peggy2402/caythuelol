'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Bot,
  Plus,
  Search,
  Activity,
  Loader2,
  Pencil,
  Trash2,
  Star,
  Power,
  KeyRound,
  X,
  Save,
  RotateCcw,
  Eye,
  EyeOff,
  Database,
  ShieldCheck,
  ListFilter,
  Download,
  CheckCircle2,
  XCircle,
  CircleDashed,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import ConfirmModal from '@/components/ui/confirm-modal';
import {
  AI_PROVIDER_META,
  SYSTEM_PROMPT_PRESETS,
  type AiModelItem,
  type AiProvider,
  type AiSettingsItem,
} from '../types';

const PROVIDERS: AiProvider[] = ['GEMINI', 'GROQ', 'OPENROUTER', 'OPENAI', 'OPENAI_COMPATIBLE'];

interface ModelFormState {
  label: string;
  provider: AiProvider;
  modelId: string;
  baseUrl: string;
  apiKey: string;
  clearApiKey: boolean;
  temperature: number;
  maxOutputTokens: number;
  priority: number;
  notes: string;
  isActive: boolean;
  isDefault: boolean;
}

const EMPTY_FORM: ModelFormState = {
  label: '',
  provider: 'GEMINI',
  modelId: '',
  baseUrl: '',
  apiKey: '',
  clearApiKey: false,
  temperature: 0.9,
  maxOutputTokens: 4096,
  priority: 10,
  notes: '',
  isActive: true,
  isDefault: false,
};

function formatTimeAgo(iso: string | null) {
  if (!iso) return 'Chưa kiểm tra';
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Vừa xong';
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  return `${Math.floor(h / 24)} ngày trước`;
}

function StatusPill({ model }: { model: AiModelItem }) {
  if (!model.isActive) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border bg-zinc-800/80 text-zinc-400 border-zinc-700 whitespace-nowrap">
        <Power className="w-3 h-3" /> Đã tắt
      </span>
    );
  }
  if (model.lastPingOk === true) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border bg-emerald-500/15 text-emerald-300 border-emerald-500/40 whitespace-nowrap">
        <CheckCircle2 className="w-3 h-3" /> Hoạt động
        {model.lastLatencyMs != null && <span className="font-mono">• {model.lastLatencyMs} ms</span>}
      </span>
    );
  }
  if (model.lastPingOk === false) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border bg-rose-500/15 text-rose-300 border-rose-500/40 whitespace-nowrap">
        <XCircle className="w-3 h-3" /> Lỗi
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border bg-zinc-800/80 text-zinc-300 border-zinc-700 whitespace-nowrap">
      <CircleDashed className="w-3 h-3" /> Chưa kiểm tra
    </span>
  );
}

export default function AiConfigTab() {
  const [models, setModels] = useState<AiModelItem[]>([]);
  const [envKeys, setEnvKeys] = useState<Record<AiProvider, boolean>>({
    GEMINI: false,
    GROQ: false,
    OPENROUTER: false,
    OPENAI: false,
    OPENAI_COMPATIBLE: false,
  });
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState<'ALL' | AiProvider>('ALL');
  const [pingingId, setPingingId] = useState<string | null>(null);
  const [pingingAll, setPingingAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Modal thêm / sửa
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AiModelItem | null>(null);
  const [form, setForm] = useState<ModelFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [providerModels, setProviderModels] = useState<{ id: string; name: string; isFree?: boolean }[]>([]);
  const [freeOnlyModels, setFreeOnlyModels] = useState(true);
  const [loadingProviderModels, setLoadingProviderModels] = useState(false);
  const [providerModelQuery, setProviderModelQuery] = useState('');

  // Xóa
  const [deleteTarget, setDeleteTarget] = useState<AiModelItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Cấu hình System Prompt
  const [settings, setSettings] = useState<AiSettingsItem | null>(null);
  const [defaultPrompt, setDefaultPrompt] = useState('');
  const [dataContext, setDataContext] = useState('');
  const [approxTokens, setApproxTokens] = useState(0);
  const [savingSettings, setSavingSettings] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const loadModels = useCallback(async () => {
    try {
      const res = await apiFetch('/admin/ai/models');
      if (Array.isArray(res?.models)) setModels(res.models);
      if (res?.envKeys) setEnvKeys(res.envKeys);
    } catch (err: any) {
      toast.error(err?.message || 'Không tải được danh sách AI Model.');
    }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const res = await apiFetch('/admin/ai/settings');
      if (res?.settings) setSettings(res.settings);
      setDefaultPrompt(res?.defaultSystemPrompt || '');
      setDataContext(res?.dataContext || '');
      setApproxTokens(res?.approxTokens || 0);
    } catch (err: any) {
      toast.error(err?.message || 'Không tải được cấu hình AI.');
    }
  }, []);

  useEffect(() => {
    (async () => {
      await Promise.all([loadModels(), loadSettings()]);
      setLoading(false);
    })();
  }, [loadModels, loadSettings]);

  // ESC đóng modal form
  useEffect(() => {
    if (!formOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setFormOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [formOpen, saving]);

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return models.filter((m) => {
      if (providerFilter !== 'ALL' && m.provider !== providerFilter) return false;
      if (!q) return true;
      return (
        m.label.toLowerCase().includes(q) ||
        m.modelId.toLowerCase().includes(q) ||
        m.notes.toLowerCase().includes(q) ||
        AI_PROVIDER_META[m.provider].label.toLowerCase().includes(q)
      );
    });
  }, [models, query, providerFilter]);

  const activeCount = models.filter((m) => m.isActive).length;
  const healthyCount = models.filter((m) => m.isActive && m.lastPingOk === true).length;
  const defaultModel = models.find((m) => m.isDefault);

  const replaceModel = (updated: AiModelItem) => {
    setModels((prev) => prev.map((m) => (m._id === updated._id ? updated : m)));
  };

  const handlePing = async (m: AiModelItem) => {
    setPingingId(m._id);
    try {
      const res = await apiFetch(`/admin/ai/models/${m._id}/ping`, { method: 'POST' });
      if (res?.model) replaceModel(res.model);
      if (res?.success) toast.success(res.message);
      else toast.error(res?.message || 'Model không phản hồi.');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể kiểm tra model.');
    } finally {
      setPingingId(null);
    }
  };

  const handlePingAll = async () => {
    setPingingAll(true);
    try {
      const res = await apiFetch('/admin/ai/models/ping-all', { method: 'POST' });
      await loadModels();
      toast.info(res?.message || 'Đã kiểm tra toàn bộ model.');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể kiểm tra hàng loạt.');
    } finally {
      setPingingAll(false);
    }
  };

  const handleToggleActive = async (m: AiModelItem) => {
    setBusyId(m._id);
    try {
      const res = await apiFetch(`/admin/ai/models/${m._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !m.isActive }),
      });
      await loadModels();
      toast.success(res?.message || 'Đã cập nhật.');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể cập nhật trạng thái.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSetDefault = async (m: AiModelItem) => {
    setBusyId(m._id);
    try {
      await apiFetch(`/admin/ai/models/${m._id}/default`, { method: 'POST' });
      await loadModels();
      toast.success(`Đã đặt "${m.label}" làm model mặc định.`);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể đặt mặc định.');
    } finally {
      setBusyId(null);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setProviderModels([]);
    setProviderModelQuery('');
    setShowKey(false);
    setFormOpen(true);
  };

  const openEdit = (m: AiModelItem) => {
    setEditing(m);
    setForm({
      label: m.label,
      provider: m.provider,
      modelId: m.modelId,
      baseUrl: m.baseUrl,
      apiKey: '',
      clearApiKey: false,
      temperature: m.temperature,
      maxOutputTokens: m.maxOutputTokens,
      priority: m.priority,
      notes: m.notes,
      isActive: m.isActive,
      isDefault: m.isDefault,
    });
    setProviderModels([]);
    setProviderModelQuery('');
    setShowKey(false);
    setFormOpen(true);
  };

  const handleLoadProviderModels = async (overrideFreeOnly?: boolean) => {
    const useFreeOnly = overrideFreeOnly !== undefined ? overrideFreeOnly : freeOnlyModels;
    setLoadingProviderModels(true);
    try {
      const params = new URLSearchParams();
      params.set('freeOnly', String(useFreeOnly));
      if (form.provider === 'OPENAI_COMPATIBLE' && form.baseUrl) {
        params.set('baseUrl', form.baseUrl);
      }
      const res = await apiFetch(`/admin/ai/providers/${form.provider}/models?${params.toString()}`);
      const list = Array.isArray(res?.models) ? res.models : [];
      setProviderModels(list);
      if (res?.notice) {
        toast.info(res.notice);
      } else {
        toast.success(
          `Đã tải ${list.length} model${useFreeOnly ? ' miễn phí' : ''} từ ${AI_PROVIDER_META[form.provider].label}.`,
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không tải được danh sách model.');
    } finally {
      setLoadingProviderModels(false);
    }
  };

  const filteredProviderModels = useMemo(() => {
    const q = providerModelQuery.trim().toLowerCase();
    const list = q
      ? providerModels.filter(
          (pm) => pm.id.toLowerCase().includes(q) || pm.name.toLowerCase().includes(q),
        )
      : providerModels;
    return list.slice(0, 60);
  }, [providerModels, providerModelQuery]);

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.label.trim() || !form.modelId.trim()) {
      toast.error('Vui lòng nhập Tên hiển thị và Model ID.');
      return;
    }
    if (form.provider === 'OPENAI_COMPATIBLE' && !form.baseUrl.trim()) {
      toast.error('Provider OpenAI-Compatible bắt buộc nhập Base URL.');
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        label: form.label.trim(),
        provider: form.provider,
        modelId: form.modelId.trim(),
        baseUrl: form.baseUrl.trim(),
        temperature: form.temperature,
        maxOutputTokens: form.maxOutputTokens,
        priority: form.priority,
        notes: form.notes.trim(),
        isActive: form.isActive,
        isDefault: form.isDefault,
      };
      if (form.apiKey.trim()) payload.apiKey = form.apiKey.trim();
      if (editing && form.clearApiKey) payload.clearApiKey = true;

      const res = editing
        ? await apiFetch(`/admin/ai/models/${editing._id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiFetch('/admin/ai/models', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      toast.success(res?.message || 'Đã lưu model.');
      setFormOpen(false);
      await loadModels();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu model.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch(`/admin/ai/models/${deleteTarget._id}`, { method: 'DELETE' });
      toast.success(res?.message || 'Đã xóa model.');
      setDeleteTarget(null);
      await loadModels();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa model.');
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    setSavingSettings(true);
    try {
      const res = await apiFetch('/admin/ai/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      toast.success(res?.message || 'Đã lưu cấu hình AI.');
      await loadSettings();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu cấu hình AI.');
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-16 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
        <p className="text-xs text-zinc-400">Đang tải Cấu hình AI...</p>
      </div>
    );
  }

  const inputCls =
    'w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 outline-none focus:border-cyan-500';

  return (
    <div className="space-y-5 min-w-0">
      {/* Overview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 min-w-0">
        <div className="xl:col-span-8 min-w-0 rounded-2xl border border-cyan-500/25 bg-cyan-950/20 p-3.5 sm:p-4 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-zinc-300 leading-relaxed min-w-0">
            <p className="font-bold text-white mb-0.5">Quản lý AI Model — Tự động dự phòng (Fallback)</p>
            <p className="text-zinc-400">
              Khi tự sinh nội dung, hệ thống gọi <span className="text-white font-semibold">model mặc định</span> trước; nếu lỗi hoặc hết quota sẽ tự chuyển sang các model đang bật theo thứ tự ưu tiên, cuối cùng là Smart Generator. API Key riêng được mã hóa AES-256, bỏ trống sẽ dùng biến môi trường trên server.
            </p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {PROVIDERS.filter((p) => p !== 'OPENAI_COMPATIBLE').map((p) => (
                <span
                  key={p}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap ${
                    envKeys[p]
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                      : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                  }`}
                >
                  <KeyRound className="w-3 h-3" />
                  {AI_PROVIDER_META[p].label}: {envKeys[p] ? 'Có key ENV' : 'Chưa có key ENV'}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="xl:col-span-4 grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 px-2 py-3 flex flex-col items-center justify-center text-center">
            <div className="text-lg font-black text-cyan-400">{models.length}</div>
            <div className="text-[10px] text-zinc-400">Tổng model</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 px-2 py-3 flex flex-col items-center justify-center text-center">
            <div className="text-lg font-black text-amber-400">{activeCount}</div>
            <div className="text-[10px] text-zinc-400">Đang bật</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 px-2 py-3 flex flex-col items-center justify-center text-center">
            <div className="text-lg font-black text-emerald-400">{healthyCount}</div>
            <div className="text-[10px] text-zinc-400">Hoạt động</div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3 sm:p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5 md:items-center">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="ai-model-search"
              name="aiModelSearch"
              type="text"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên, Model ID, ghi chú..."
              className={`${inputCls} pl-9`}
            />
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePingAll}
              disabled={pingingAll || activeCount === 0}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {pingingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4 text-emerald-400" />}
              <span>Ping tất cả</span>
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm model</span>
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <ListFilter className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          {(['ALL', ...PROVIDERS] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setProviderFilter(p)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer whitespace-nowrap ${
                providerFilter === p
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                  : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
              }`}
            >
              {p === 'ALL' ? `Tất cả (${models.length})` : AI_PROVIDER_META[p].label}
            </button>
          ))}
        </div>
      </div>

      {/* Model list */}
      {filteredModels.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-10 flex flex-col items-center text-center gap-2">
          <Bot className="w-9 h-9 text-zinc-600" />
          <p className="text-sm font-bold text-zinc-300">Không có model phù hợp</p>
          <p className="text-xs text-zinc-500">Thử đổi từ khóa / bộ lọc hoặc thêm model mới.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 min-w-0">
          {filteredModels.map((m) => {
            const meta = AI_PROVIDER_META[m.provider];
            const isBusy = busyId === m._id;
            return (
              <div
                key={m._id}
                className={`min-w-0 rounded-2xl border p-3.5 sm:p-4 space-y-3 transition ${
                  m.isDefault
                    ? 'border-cyan-500/50 bg-gradient-to-br from-cyan-950/30 to-zinc-900/80 shadow-lg shadow-cyan-500/10'
                    : m.isActive
                      ? 'border-zinc-800 bg-zinc-900/70'
                      : 'border-zinc-800/70 bg-zinc-950/60 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="text-sm font-extrabold text-white truncate max-w-full">{m.label}</h4>
                      {m.isDefault && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-black bg-amber-500/15 text-amber-300 border border-amber-500/40 whitespace-nowrap">
                          <Star className="w-3 h-3 fill-amber-300" /> Mặc định
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-zinc-400 break-all">{m.modelId}</p>
                  </div>
                  <span className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap ${meta.badgeCls}`}>
                    {meta.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusPill model={m} />
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap ${
                      m.keySource === 'MISSING'
                        ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                        : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                    }`}
                  >
                    <KeyRound className="w-3 h-3" />
                    {m.keySource === 'CUSTOM'
                      ? `Key riêng ${m.keyMasked}`
                      : m.keySource === 'ENV'
                        ? `ENV ${m.envKeyName}`
                        : 'Thiếu API Key'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border bg-zinc-900 text-zinc-400 border-zinc-800 whitespace-nowrap">
                    Ưu tiên #{m.priority}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border bg-zinc-900 text-zinc-400 border-zinc-800 whitespace-nowrap">
                    <Zap className="w-3 h-3" /> {m.usageCount} lần dùng
                  </span>
                </div>

                {(m.lastPingMessage || m.notes) && (
                  <div className="space-y-1">
                    {m.notes && <p className="text-xs text-zinc-400 leading-relaxed">{m.notes}</p>}
                    {m.lastPingMessage && (
                      <p
                        title={m.lastPingMessage}
                        className={`text-[11px] leading-relaxed rounded-lg px-2.5 py-1.5 border break-words line-clamp-2 ${
                          m.lastPingOk
                            ? 'bg-emerald-950/30 border-emerald-500/20 text-emerald-200/90'
                            : 'bg-rose-950/30 border-rose-500/20 text-rose-200/90'
                        }`}
                      >
                        {m.lastPingMessage}
                        <span className="text-zinc-500 whitespace-nowrap"> • {formatTimeAgo(m.lastPingAt)}</span>
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-zinc-800/80">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => handlePing(m)}
                      disabled={pingingId === m._id}
                      className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      {pingingId === m._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
                      Ping
                    </button>
                    {!m.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(m)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[11px] font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span className="sm:hidden">Mặc định</span>
                        <span className="hidden sm:inline">Đặt mặc định</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleActive(m)}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-[11px] font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Power className="w-3.5 h-3.5" />}
                      {m.isActive ? 'Tắt' : 'Bật'}
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(m)}
                      aria-label={`Sửa ${m.label}`}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(m)}
                      aria-label={`Xóa ${m.label}`}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* System Prompt & Data Context */}
      {settings && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <Bot className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>System Prompt &amp; Dữ Liệu Hệ Thống Cho AI</span>
            </h3>
            {defaultModel && (
              <span className="text-[11px] text-zinc-400">
                Model mặc định: <span className="text-cyan-300 font-bold">{defaultModel.label}</span>
              </span>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ai-system-prompt" className="text-xs font-semibold text-zinc-400">
                System Prompt — Chuyên viết kịch bản &amp; sáng tạo nội dung
              </label>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, systemPrompt: defaultPrompt })}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400 hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Khôi phục mặc định
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-zinc-500">Mẫu nhanh:</span>
              {SYSTEM_PROMPT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSettings({ ...settings, systemPrompt: preset.prompt });
                    toast.info(`Đã nạp mẫu System Prompt: ${preset.label}`);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-500/40 text-[11px] font-semibold text-zinc-300 hover:text-cyan-200 transition cursor-pointer whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <textarea
              id="ai-system-prompt"
              name="aiSystemPrompt"
              rows={10}
              value={settings.systemPrompt}
              onChange={(e) => setSettings({ ...settings, systemPrompt: e.target.value })}
              className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-base sm:text-xs text-zinc-200 font-mono leading-relaxed outline-none focus:border-cyan-500 resize-y"
            />
            <p className="text-[11px] text-zinc-500 text-right">{settings.systemPrompt.length}/8000 ký tự</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                {
                  key: 'includeGameCatalog',
                  title: 'Đọc danh sách tựa game',
                  desc: 'Gửi các game đang mở dịch vụ từ Database',
                },
                {
                  key: 'includeServiceTemplates',
                  title: 'Đọc dịch vụ & giá khởi điểm',
                  desc: 'Gửi dịch vụ đang bật, giá từ, % ký quỹ',
                },
                {
                  key: 'fallbackEnabled',
                  title: 'Tự động dự phòng',
                  desc: 'Model lỗi thì tự chuyển sang model kế tiếp',
                },
              ] as const
            ).map((opt) => {
              const checked = settings[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSettings({ ...settings, [opt.key]: !checked })}
                  className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                    checked
                      ? 'bg-cyan-500/10 border-cyan-500/40'
                      : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{opt.title}</span>
                    <span
                      className={`w-8 h-4.5 h-[18px] rounded-full relative transition shrink-0 ${checked ? 'bg-cyan-500' : 'bg-zinc-700'}`}
                    >
                      <span
                        className={`absolute top-[2px] w-[14px] h-[14px] rounded-full bg-white transition-all ${checked ? 'left-[16px]' : 'left-[2px]'}`}
                      />
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-1">{opt.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-xs font-bold text-zinc-200">
                <Database className="w-3.5 h-3.5 text-cyan-400" />
                Xem trước dữ liệu thật gửi kèm cho AI
              </span>
              <span className="text-[11px] text-zinc-500 whitespace-nowrap">≈ {approxTokens} token</span>
            </button>
            {showPreview && (
              <div className="px-3 pb-3">
                <pre className="max-h-64 overflow-auto overscroll-contain whitespace-pre-wrap break-words text-[11px] leading-relaxed text-zinc-400 font-mono bg-zinc-900/80 border border-zinc-800 rounded-lg p-2.5">
                  {dataContext || 'Chưa có dữ liệu (bật tùy chọn đọc dữ liệu hoặc Database chưa có game/dịch vụ đang hoạt động).'}
                </pre>
                <p className="text-[11px] text-zinc-500 mt-1.5">
                  Chỉ gửi dữ liệu công khai (tựa game, dịch vụ, giá khởi điểm). Không bao giờ gửi thông tin cá nhân, ví tiền hay đơn hàng của Khách hàng & Booster.
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-zinc-950 text-xs sm:text-sm font-extrabold cursor-pointer disabled:opacity-50"
            >
              {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Lưu cấu hình AI
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Modal — Fixed header, scrollable middle body, sticky footer (100dvh clamped) */}
      {formOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !saving) setFormOpen(false);
            }}
          >
            <form
              onSubmit={handleSubmitForm}
              autoComplete="off"
              className="w-full sm:max-w-2xl max-h-[min(700px,calc(100dvh-1.5rem))] sm:max-h-[min(720px,calc(100dvh-2rem))] flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl"
            >
              {/* Fixed Header */}
              <div className="shrink-0 flex items-start justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-zinc-800/80">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shrink-0">
                    <Bot className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-extrabold text-white">
                      {editing ? 'Sửa AI Model' : 'Thêm AI Model mới'}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-zinc-400 leading-snug">
                      {AI_PROVIDER_META[form.provider].hint}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !saving && setFormOpen(false)}
                  aria-label="Đóng"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-4">
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-zinc-400">Nhà cung cấp</span>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                    {PROVIDERS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setForm({ ...form, provider: p });
                          setProviderModels([]);
                        }}
                        className={`px-2 py-2 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                          form.provider === p
                            ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                            : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                        }`}
                      >
                        {AI_PROVIDER_META[p].label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label htmlFor="ai-form-label" className="block text-xs font-semibold text-zinc-400 mb-1">
                      Tên hiển thị *
                    </label>
                    <input
                      id="ai-form-label"
                      name="aiFormLabel"
                      type="text"
                      value={form.label}
                      onChange={(e) => setForm({ ...form, label: e.target.value })}
                      placeholder="VD: DeepSeek V3 (OpenRouter)"
                      className={inputCls}
                    />
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="ai-form-model-id" className="block text-xs font-semibold text-zinc-400 mb-1">
                      Model ID *
                    </label>
                    <input
                      id="ai-form-model-id"
                      name="aiFormModelId"
                      type="text"
                      value={form.modelId}
                      onChange={(e) => setForm({ ...form, modelId: e.target.value })}
                      placeholder="VD: gemini-2.5-flash / deepseek/...:free"
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                {form.provider === 'OPENAI_COMPATIBLE' && (
                  <div>
                    <label htmlFor="ai-form-base-url" className="block text-xs font-semibold text-zinc-400 mb-1">
                      Base URL * (HTTPS)
                    </label>
                    <input
                      id="ai-form-base-url"
                      name="aiFormBaseUrl"
                      type="text"
                      value={form.baseUrl}
                      onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
                      placeholder="VD: https://api.deepseek.com/v1"
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                )}

                {/* Provider model browser (Free-only by default) */}
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-zinc-300">
                      Tải danh sách model từ {AI_PROVIDER_META[form.provider].label}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const next = !freeOnlyModels;
                          setFreeOnlyModels(next);
                          if (providerModels.length > 0) handleLoadProviderModels(next);
                        }}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer whitespace-nowrap ${
                          freeOnlyModels
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                            : 'bg-zinc-950 text-zinc-400 border-zinc-700'
                        }`}
                      >
                        {freeOnlyModels ? 'Chỉ model miễn phí' : 'Hiện cả trả phí'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLoadProviderModels()}
                        disabled={loadingProviderModels}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-bold text-white cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        {loadingProviderModels ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                        Tải danh sách
                      </button>
                    </div>
                  </div>
                  {providerModels.length > 0 && (
                    <>
                      <input
                        type="text"
                        value={providerModelQuery}
                        onChange={(e) => setProviderModelQuery(e.target.value)}
                        placeholder={`Tìm trong ${providerModels.length} model...`}
                        className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-base sm:text-xs text-white placeholder-zinc-600 outline-none focus:border-cyan-500"
                      />
                      <div className="max-h-36 overflow-y-auto overscroll-contain flex flex-wrap gap-1.5">
                        {filteredProviderModels.map((pm) => (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() =>
                              setForm({
                                ...form,
                                modelId: pm.id,
                                label: form.label || pm.name,
                              })
                            }
                            className={`px-2 py-1 rounded-md text-[11px] font-mono border cursor-pointer ${
                              form.modelId === pm.id
                                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                                : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                            }`}
                          >
                            {pm.id}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <div>
                  <label htmlFor="ai-form-api-key" className="block text-xs font-semibold text-zinc-400 mb-1">
                    API Key riêng (tùy chọn — bỏ trống để dùng biến môi trường server)
                  </label>
                  <div className="relative">
                    <input
                      id="ai-form-api-key"
                      name="aiFormApiKey"
                      type={showKey ? 'text' : 'password'}
                      autoComplete="new-password"
                      data-lpignore="true"
                      value={form.apiKey}
                      onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                      placeholder={
                        editing && editing.keySource === 'CUSTOM'
                          ? `Đang dùng key riêng ${editing.keyMasked} — nhập để thay`
                          : 'Dán API Key...'
                      }
                      className={`${inputCls} pr-10 font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((v) => !v)}
                      aria-label={showKey ? 'Ẩn key' : 'Hiện key'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-zinc-500 hover:text-white cursor-pointer"
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {editing && editing.keySource === 'CUSTOM' && (
                    <label className="mt-1.5 inline-flex items-center gap-2 text-[11px] text-zinc-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.clearApiKey}
                        onChange={(e) => setForm({ ...form, clearApiKey: e.target.checked })}
                        className="accent-rose-500"
                      />
                      Xóa key riêng, chuyển về dùng biến môi trường
                    </label>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label htmlFor="ai-form-temp" className="flex items-center justify-between text-xs font-semibold text-zinc-400 mb-1">
                      <span>Độ sáng tạo</span>
                      <span className="font-mono text-cyan-300">{form.temperature.toFixed(1)}</span>
                    </label>
                    <div className="h-[42px] sm:h-[38px] flex items-center px-2.5 rounded-xl bg-zinc-950 border border-zinc-800">
                      <input
                        id="ai-form-temp"
                        type="range"
                        min={0}
                        max={2}
                        step={0.1}
                        value={form.temperature}
                        onChange={(e) => setForm({ ...form, temperature: parseFloat(e.target.value) })}
                        className="w-full accent-cyan-400"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="ai-form-tokens" className="block text-xs font-semibold text-zinc-400 mb-1">
                      Token đầu ra tối đa
                    </label>
                    <input
                      id="ai-form-tokens"
                      type="number"
                      min={128}
                      max={32768}
                      value={form.maxOutputTokens}
                      onChange={(e) => setForm({ ...form, maxOutputTokens: Number(e.target.value) })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="ai-form-priority" className="block text-xs font-semibold text-zinc-400 mb-1">
                      Thứ tự ưu tiên (nhỏ = trước)
                    </label>
                    <input
                      id="ai-form-priority"
                      type="number"
                      min={0}
                      max={999}
                      value={form.priority}
                      onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="ai-form-notes" className="block text-xs font-semibold text-zinc-400 mb-1">
                    Ghi chú
                  </label>
                  <input
                    id="ai-form-notes"
                    name="aiFormNotes"
                    type="text"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="VD: Miễn phí, nhanh — dùng làm dự phòng"
                    className={inputCls}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, isActive: !form.isActive, isDefault: form.isActive ? false : form.isDefault })}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      form.isActive
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" /> {form.isActive ? 'Đang bật' : 'Đang tắt'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, isDefault: !form.isDefault, isActive: true })}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      form.isDefault
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" /> {form.isDefault ? 'Model mặc định' : 'Đặt làm mặc định'}
                  </button>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="shrink-0 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 px-4 sm:px-6 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-3.5 border-t border-zinc-800/80 bg-zinc-950/95">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  disabled={saving}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold text-zinc-400 hover:text-white hover:bg-zinc-900 cursor-pointer disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-sm font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {editing ? 'Lưu thay đổi' : 'Thêm model'}
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleDelete}
        isLoading={deleting}
        variant="danger"
        title="Xóa AI Model?"
        description={
          deleteTarget
            ? `Model "${deleteTarget.label}" (${deleteTarget.modelId}) sẽ bị xóa vĩnh viễn${deleteTarget.isDefault ? ' — đây đang là model MẶC ĐỊNH, hệ thống sẽ dùng model đang bật kế tiếp theo thứ tự ưu tiên' : ''}.`
            : ''
        }
        confirmText="Xóa model"
        cancelText="Hủy"
      />
    </div>
  );
}
