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
  ListFilter,
  Download,
  CheckCircle2,
  XCircle,
  CircleDashed,
  Zap,
  AlertTriangle,
  ChevronDown,
  Globe,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import ConfirmModal from '@/components/ui/confirm-modal';
import {
  AI_PROVIDER_META,
  SYSTEM_PROMPT_PRESETS,
  type AiModelItem,
  type AiProvider,
  type AiProviderConfigItem,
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

/** Custom sleek slider (thay cho <input type="range"> cổ điển). */
function SleekSlider({
  id,
  min,
  max,
  step,
  value,
  onChange,
}: {
  id: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <div className="relative h-[42px] sm:h-[38px] flex items-center px-3 rounded-xl bg-zinc-950 border border-zinc-800">
      <div className="relative w-full h-2 rounded-full bg-zinc-800/90">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400"
          style={{ width: `${pct}%` }}
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.6)] pointer-events-none"
          style={{ left: `${pct}%` }}
        />
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
    </div>
  );
}

export default function AiConfigTab() {
  const [providers, setProviders] = useState<AiProviderConfigItem[]>([]);
  const [models, setModels] = useState<AiModelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState<'ALL' | AiProvider>('ALL');
  const [pingingId, setPingingId] = useState<string | null>(null);
  const [pingingAll, setPingingAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Step 1 Modal: Configure Provider Key & Base URL
  const [providerModal, setProviderModal] = useState<AiProvider | null>(null);
  const [provApiKey, setProvApiKey] = useState('');
  const [provClearKey, setProvClearKey] = useState(false);
  const [provBaseUrl, setProvBaseUrl] = useState('');
  const [provShowKey, setProvShowKey] = useState(false);
  const [savingProvider, setSavingProvider] = useState(false);

  // Step 2 Modal: Add / Edit Model
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AiModelItem | null>(null);
  const [form, setForm] = useState<ModelFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [showOverrideKeyBox, setShowOverrideKeyBox] = useState(false);
  const [providerModels, setProviderModels] = useState<{ id: string; name: string; isFree?: boolean }[]>([]);
  const [freeOnlyModels, setFreeOnlyModels] = useState(true);
  const [loadingProviderModels, setLoadingProviderModels] = useState(false);
  const [providerModelsError, setProviderModelsError] = useState('');
  const [providerModelQuery, setProviderModelQuery] = useState('');

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState<AiModelItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // System Prompt & Data Context
  const [settings, setSettings] = useState<AiSettingsItem | null>(null);
  const [defaultPrompt, setDefaultPrompt] = useState('');
  const [dataContext, setDataContext] = useState('');
  const [approxTokens, setApproxTokens] = useState(0);
  const [savingSettings, setSavingSettings] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const loadProviders = useCallback(async () => {
    try {
      const res = await apiFetch('/admin/ai/providers');
      if (Array.isArray(res?.providers)) setProviders(res.providers);
    } catch {
      // Handled gracefully
    }
  }, []);

  const loadModels = useCallback(async () => {
    try {
      const res = await apiFetch('/admin/ai/models');
      if (Array.isArray(res?.models)) setModels(res.models);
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
      await Promise.all([loadProviders(), loadModels(), loadSettings()]);
      setLoading(false);
    })();
  }, [loadProviders, loadModels, loadSettings]);

  // ESC closes open modals
  useEffect(() => {
    if (!formOpen && !providerModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (providerModal && !savingProvider) setProviderModal(null);
        else if (formOpen && !saving) setFormOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [formOpen, saving, providerModal, savingProvider]);

  const providerMap = useMemo(() => {
    const map: Partial<Record<AiProvider, AiProviderConfigItem>> = {};
    for (const p of providers) map[p.provider] = p;
    return map;
  }, [providers]);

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

  // ==================== STEP 1 HANDLERS ====================

  const openProviderModal = (p: AiProvider) => {
    const cfg = providerMap[p];
    setProviderModal(p);
    setProvApiKey('');
    setProvClearKey(false);
    setProvBaseUrl(cfg?.baseUrl || '');
    setProvShowKey(false);
  };

  const handleSaveProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!providerModal) return;
    if (providerModal === 'OPENAI_COMPATIBLE' && !provBaseUrl.trim()) {
      toast.error('Vui lòng nhập Base URL HTTPS (VD: https://api.deepseek.com/v1).');
      return;
    }
    setSavingProvider(true);
    try {
      const res = await apiFetch(`/admin/ai/providers/${providerModal}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...(provApiKey.trim() ? { apiKey: provApiKey.trim() } : {}),
          ...(provClearKey ? { clearApiKey: true } : {}),
          ...(providerModal === 'OPENAI_COMPATIBLE' ? { baseUrl: provBaseUrl.trim() } : {}),
          verify: true,
        }),
      });
      await Promise.all([loadProviders(), loadModels()]);
      if (res?.success) {
        toast.success(res.message || 'Đã lưu & kiểm tra API Key thành công!');
        setProviderModal(null);
      } else {
        toast.error(res?.message || 'Đã lưu nhưng kiểm tra Key thất bại.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu cấu hình nhà cung cấp.');
    } finally {
      setSavingProvider(false);
    }
  };

  // ==================== STEP 2 HANDLERS ====================

  const fetchModelsForForm = useCallback(
    async (
      targetProvider: AiProvider,
      opts?: { apiKey?: string; baseUrl?: string; modelDocId?: string; freeOnly?: boolean },
    ) => {
      const useFreeOnly = opts?.freeOnly !== undefined ? opts.freeOnly : freeOnlyModels;
      setLoadingProviderModels(true);
      setProviderModelsError('');
      try {
        const res = await apiFetch(`/admin/ai/providers/${targetProvider}/models`, {
          method: 'POST',
          body: JSON.stringify({
            freeOnly: useFreeOnly,
            ...(opts?.apiKey?.trim() ? { apiKey: opts.apiKey.trim() } : {}),
            ...(opts?.baseUrl?.trim() ? { baseUrl: opts.baseUrl.trim() } : {}),
            ...(opts?.modelDocId ? { modelDocId: opts.modelDocId } : {}),
          }),
        });
        const list = Array.isArray(res?.models) ? res.models : [];
        setProviderModels(list);
        if (res?.notice) setProviderModelsError(res.notice);
      } catch (err: any) {
        setProviderModels([]);
        setProviderModelsError(err?.message || 'Không tải được danh sách model.');
      } finally {
        setLoadingProviderModels(false);
      }
    },
    [freeOnlyModels],
  );

  const openCreate = (preselectProvider?: AiProvider) => {
    const firstReady =
      preselectProvider ||
      providers.find((p) => p.hasKey && p.provider !== 'OPENAI')?.provider ||
      'GEMINI';
    const nextForm: ModelFormState = { ...EMPTY_FORM, provider: firstReady };
    setEditing(null);
    setForm(nextForm);
    setProviderModels([]);
    setProviderModelsError('');
    setProviderModelQuery('');
    setShowKey(false);
    setShowOverrideKeyBox(false);
    setFormOpen(true);

    if (providerMap[firstReady]?.hasKey) {
      fetchModelsForForm(firstReady, { freeOnly: freeOnlyModels });
    }
  };

  const openEdit = (m: AiModelItem) => {
    const nextForm: ModelFormState = {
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
    };
    setEditing(m);
    setForm(nextForm);
    setProviderModels([]);
    setProviderModelsError('');
    setProviderModelQuery('');
    setShowKey(false);
    setShowOverrideKeyBox(m.keySource === 'CUSTOM');
    setFormOpen(true);

    if (m.keySource !== 'MISSING' || providerMap[m.provider]?.hasKey) {
      fetchModelsForForm(m.provider, {
        modelDocId: m._id,
        baseUrl: m.baseUrl,
        freeOnly: freeOnlyModels,
      });
    }
  };

  const handleSelectProviderInModal = (p: AiProvider) => {
    setForm((prev) => ({ ...prev, provider: p }));
    setProviderModels([]);
    setProviderModelsError('');
    setProviderModelQuery('');
    if (providerMap[p]?.hasKey) {
      fetchModelsForForm(p, {
        modelDocId: editing?._id,
        freeOnly: freeOnlyModels,
      });
    }
  };

  const filteredProviderModels = useMemo(() => {
    const q = providerModelQuery.trim().toLowerCase();
    const list = q
      ? providerModels.filter(
          (pm) => pm.id.toLowerCase().includes(q) || pm.name.toLowerCase().includes(q),
        )
      : providerModels;
    return list.slice(0, 80);
  }, [providerModels, providerModelQuery]);

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.label.trim() || !form.modelId.trim()) {
      toast.error('Vui lòng chọn Model từ danh sách hoặc nhập Tên hiển thị & Model ID.');
      return;
    }
    if (/^~/.test(form.modelId.trim()) || /\s/.test(form.modelId.trim())) {
      toast.error('Model ID không hợp lệ (không được chứa "~" hoặc khoảng trắng).');
      return;
    }
    const provHasBase = Boolean(providerMap[form.provider]?.effectiveBaseUrl);
    if (form.provider === 'OPENAI_COMPATIBLE' && !form.baseUrl.trim() && !provHasBase) {
      toast.error('Custom API cần Base URL (cấu hình ở Bước 1 hoặc nhập trong form).');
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
  const selectedProviderCfg = providerMap[form.provider];
  const canFetchModelsInModal = Boolean(
    form.apiKey.trim() ||
      (editing && editing.keySource !== 'MISSING') ||
      selectedProviderCfg?.hasKey,
  );

  return (
    <div className="space-y-5 min-w-0">
      {/* ==================== STEP 1: PROVIDERS & API KEYS ==================== */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 whitespace-nowrap">
                Bước 1
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                Kết Nối Nhà Cung Cấp &amp; API Key
              </h3>
            </div>
            <p className="text-xs text-zinc-400">
              Cấu hình API Key một lần cho từng nhà cung cấp (mã hóa AES-256) — hệ thống dùng Key này để tải danh sách model miễn phí ở Bước 2.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-cyan-300 whitespace-nowrap">
              Tổng: {models.length}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-amber-300 whitespace-nowrap">
              Bật: {activeCount}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-emerald-300 whitespace-nowrap">
              Hoạt động: {healthyCount}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {PROVIDERS.map((p) => {
            const meta = AI_PROVIDER_META[p];
            const cfg = providerMap[p];
            const hasKey = Boolean(cfg?.hasKey);
            return (
              <div
                key={p}
                className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3 transition min-w-0 ${
                  hasKey
                    ? 'bg-zinc-950/90 border-emerald-500/25 hover:border-emerald-500/45'
                    : 'bg-zinc-950/50 border-zinc-800/90 hover:border-zinc-700'
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap ${meta.badgeCls}`}>
                      {meta.label}
                    </span>
                    {hasKey ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <CircleDashed className="w-4 h-4 text-zinc-600 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] text-zinc-300 font-mono truncate">
                    {cfg?.keySource === 'CUSTOM'
                      ? `Key riêng: ${cfg.keyMasked}`
                      : cfg?.keySource === 'ENV'
                        ? `ENV: ${cfg.keyMasked}`
                        : 'Chưa gắn API Key'}
                  </div>
                  {cfg?.lastVerifyMessage && (
                    <p
                      title={cfg.lastVerifyMessage}
                      className={`text-[10px] leading-snug line-clamp-2 ${
                        cfg.lastVerifyOk ? 'text-emerald-300/80' : 'text-rose-300/80'
                      }`}
                    >
                      {cfg.lastVerifyMessage}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => openProviderModal(p)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-[11px] font-bold border transition cursor-pointer whitespace-nowrap ${
                    hasKey
                      ? 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
                      : 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-500/40 text-cyan-200'
                  }`}
                >
                  <KeyRound className="w-3 h-3" />
                  <span>{hasKey ? 'Cập nhật Key' : 'Gắn API Key'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* ==================== STEP 2: AI MODELS LIST ==================== */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-blue-500/15 text-blue-300 border border-blue-500/35 whitespace-nowrap">
                Bước 2
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                Danh Sách Model AI &amp; Thứ Tự Dự Phòng (Fallback)
              </h3>
            </div>
            <p className="text-xs text-zinc-400">
              Hệ thống ưu tiên gọi <span className="text-white font-semibold">model mặc định</span>; nếu lỗi hoặc chạm giới hạn miễn phí sẽ tự chuyển sang các model đang bật tiếp theo.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePingAll}
              disabled={pingingAll || activeCount === 0}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {pingingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4 text-emerald-400" />}
              <span>Ping tất cả</span>
            </button>
            <button
              type="button"
              onClick={() => openCreate()}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm model</span>
            </button>
          </div>
        </div>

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
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 md:flex-wrap md:overflow-visible">
            <ListFilter className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            {(['ALL', ...PROVIDERS] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setProviderFilter(p)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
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

        {filteredModels.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/40 p-10 flex flex-col items-center text-center gap-2">
            <Bot className="w-9 h-9 text-zinc-600" />
            <p className="text-sm font-bold text-zinc-300">Không có model phù hợp</p>
            <p className="text-xs text-zinc-500">Thử đổi từ khóa / bộ lọc hoặc bấm &ldquo;Thêm model&rdquo;.</p>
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
                      ? 'border-cyan-500/50 bg-gradient-to-br from-cyan-950/30 to-zinc-950/80 shadow-lg shadow-cyan-500/10'
                      : m.isActive
                        ? 'border-zinc-800 bg-zinc-950/70'
                        : 'border-zinc-800/70 bg-zinc-950/40 opacity-75'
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
                        : m.keySource === 'PROVIDER'
                          ? `Key Bước 1 (${m.keyMasked})`
                          : m.keySource === 'ENV'
                            ? `ENV ${m.envKeyName}`
                            : 'Chưa có API Key'}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border bg-zinc-900 text-zinc-400 border-zinc-800 whitespace-nowrap">
                      Ưu tiên #{m.priority}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border bg-zinc-900 text-zinc-400 border-zinc-800 whitespace-nowrap">
                      <Zap className="w-3 h-3" /> {m.usageCount} lần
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
      </div>

      {/* ==================== STEP 3: SYSTEM PROMPT & DATA CONTEXT ==================== */}
      {settings && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 whitespace-nowrap">
                Bước 3
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                System Prompt &amp; Dữ Liệu Hệ Thống Cho AI
              </h3>
            </div>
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
              rows={9}
              value={settings.systemPrompt}
              onChange={(e) => setSettings({ ...settings, systemPrompt: e.target.value })}
              className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm sm:text-xs text-zinc-200 font-mono leading-relaxed outline-none focus:border-cyan-500 resize-y"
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
                      className={`w-8 h-[18px] rounded-full relative transition shrink-0 ${checked ? 'bg-cyan-500' : 'bg-zinc-700'}`}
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
                  Chỉ gửi dữ liệu công khai (tựa game, dịch vụ, giá khởi điểm). Không bao giờ gửi thông tin cá nhân, ví tiền hay đơn hàng của Khách hàng &amp; Booster.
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

      {/* ==================== MODAL STEP 1: PROVIDER API KEY ==================== */}
      {providerModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !savingProvider) setProviderModal(null);
            }}
          >
            <form
              onSubmit={handleSaveProvider}
              autoComplete="off"
              className="w-full sm:max-w-lg max-h-[min(560px,calc(100dvh-1.5rem))] flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl"
            >
              <div className="shrink-0 flex items-start justify-between gap-3 px-4 sm:px-6 py-4 border-b border-zinc-800/80">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shrink-0">
                    <KeyRound className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-white">
                      Cấu hình Key — {AI_PROVIDER_META[providerModal].label}
                    </h3>
                    <p className="text-xs text-zinc-400 leading-snug">
                      {AI_PROVIDER_META[providerModal].hint}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !savingProvider && setProviderModal(null)}
                  aria-label="Đóng"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-4">
                {(() => {
                  const cfg = providerMap[providerModal];
                  return (
                    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-zinc-400">Trạng thái hiện tại:</span>
                        <span
                          className={`font-bold ${cfg?.hasKey ? 'text-emerald-300' : 'text-amber-300'}`}
                        >
                          {cfg?.keySource === 'CUSTOM'
                            ? `Đã lưu Key riêng (${cfg.keyMasked})`
                            : cfg?.keySource === 'ENV'
                              ? `Đang dùng Key ENV (${cfg.keyMasked})`
                              : 'Chưa có API Key'}
                        </span>
                      </div>
                      {cfg?.defaultBaseUrl && (
                        <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
                          <span>Endpoint mặc định:</span>
                          <span className="font-mono text-zinc-300 truncate">{cfg.defaultBaseUrl}</span>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {providerModal === 'OPENAI_COMPATIBLE' && (
                  <div>
                    <label htmlFor="prov-base-url" className="block text-xs font-semibold text-zinc-400 mb-1">
                      Base URL * (HTTPS — không gắn /models ở cuối)
                    </label>
                    <input
                      id="prov-base-url"
                      name="provBaseUrl"
                      type="text"
                      value={provBaseUrl}
                      onChange={(e) => setProvBaseUrl(e.target.value)}
                      placeholder="VD: https://api.deepseek.com/v1"
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="prov-api-key" className="block text-xs font-semibold text-zinc-400 mb-1">
                    API Key {providerMap[providerModal]?.keySource === 'CUSTOM' ? '(nhập để thay Key mới)' : ''}
                  </label>
                  <div className="relative">
                    <input
                      id="prov-api-key"
                      name="provApiKey"
                      type={provShowKey ? 'text' : 'password'}
                      autoComplete="new-password"
                      data-lpignore="true"
                      value={provApiKey}
                      onChange={(e) => setProvApiKey(e.target.value)}
                      placeholder={
                        providerMap[providerModal]?.hasKey
                          ? `Giữ nguyên (${providerMap[providerModal]?.keyMasked}) hoặc dán Key mới...`
                          : 'Dán API Key của nhà cung cấp...'
                      }
                      className={`${inputCls} pr-10 font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() => setProvShowKey((v) => !v)}
                      aria-label={provShowKey ? 'Ẩn key' : 'Hiện key'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-zinc-500 hover:text-white cursor-pointer"
                    >
                      {provShowKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {providerMap[providerModal]?.keySource === 'CUSTOM' && (
                    <label className="mt-2 inline-flex items-center gap-2 text-[11px] text-zinc-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={provClearKey}
                        onChange={(e) => setProvClearKey(e.target.checked)}
                        className="accent-rose-500"
                      />
                      Xóa Key riêng đã lưu (quay về dùng Key ENV nếu có)
                    </label>
                  )}
                </div>
              </div>

              <div className="shrink-0 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 px-4 sm:px-6 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-3.5 border-t border-zinc-800/80 bg-zinc-950/95">
                <button
                  type="button"
                  onClick={() => setProviderModal(null)}
                  disabled={savingProvider}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold text-zinc-400 hover:text-white hover:bg-zinc-900 cursor-pointer disabled:opacity-50"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={savingProvider}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-sm font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {savingProvider ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Kiểm tra &amp; Lưu Key
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}

      {/* ==================== MODAL STEP 2: ADD / EDIT MODEL ==================== */}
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
              className="w-full sm:max-w-2xl max-h-[min(740px,calc(100dvh-1.5rem))] sm:max-h-[min(760px,calc(100dvh-2rem))] flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl"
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
                      Chọn nhà cung cấp ở mục 1 → chọn model từ danh sách miễn phí → lưu lại.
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
                {/* 1. Pick Provider */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-400">1. Chọn nhà cung cấp</span>
                    {selectedProviderCfg?.hasKey ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Đã có Key ({selectedProviderCfg.keyMasked})
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setFormOpen(false);
                          openProviderModal(form.provider);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" /> Chưa có Key — Bấm gắn ở Bước 1
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                    {PROVIDERS.map((p) => {
                      const ready = Boolean(providerMap[p]?.hasKey);
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => handleSelectProviderInModal(p)}
                          className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                            form.provider === p
                              ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                              : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${ready ? 'bg-emerald-400' : 'bg-zinc-600'}`} />
                          <span>{AI_PROVIDER_META[p].label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Auto-loaded Model Browser */}
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-200">
                      2. Chọn Model từ {AI_PROVIDER_META[form.provider].label}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const next = !freeOnlyModels;
                          setFreeOnlyModels(next);
                          if (canFetchModelsInModal) {
                            fetchModelsForForm(form.provider, {
                              apiKey: form.apiKey,
                              baseUrl: form.baseUrl,
                              modelDocId: editing?._id,
                              freeOnly: next,
                            });
                          }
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
                        onClick={() =>
                          fetchModelsForForm(form.provider, {
                            apiKey: form.apiKey,
                            baseUrl: form.baseUrl,
                            modelDocId: editing?._id,
                            freeOnly: freeOnlyModels,
                          })
                        }
                        disabled={loadingProviderModels}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-bold text-white cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        {loadingProviderModels ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                        Tải lại
                      </button>
                    </div>
                  </div>

                  {!canFetchModelsInModal && !loadingProviderModels && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 px-3 py-2 text-xs text-amber-200">
                      Nhà cung cấp này chưa có API Key. Hãy{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setFormOpen(false);
                          openProviderModal(form.provider);
                        }}
                        className="underline font-bold cursor-pointer"
                      >
                        cấu hình Key ở Bước 1
                      </button>{' '}
                      hoặc mở mục &ldquo;Ghi đè API Key riêng&rdquo; bên dưới.
                    </div>
                  )}

                  {providerModelsError && (
                    <p className="text-[11px] text-amber-300 bg-amber-950/25 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                      {providerModelsError}
                    </p>
                  )}

                  {providerModels.length > 0 && (
                    <>
                      <input
                        id="ai-provider-model-search"
                        name="aiProviderModelSearch"
                        type="text"
                        value={providerModelQuery}
                        onChange={(e) => setProviderModelQuery(e.target.value)}
                        placeholder={`Tìm nhanh trong ${providerModels.length} model khả dụng...`}
                        className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-base sm:text-xs text-white placeholder-zinc-600 outline-none focus:border-cyan-500"
                      />
                      <div className="max-h-36 overflow-y-auto overscroll-contain flex flex-wrap gap-1.5">
                        {filteredProviderModels.map((pm) => (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                modelId: pm.id,
                                label:
                                  !prev.label ||
                                  providerModels.some((x) => x.name === prev.label || x.id === prev.label)
                                    ? pm.name
                                    : prev.label,
                              }))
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

                {/* 3. Label & Model ID */}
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
                      placeholder="Chọn ở mục 2 hoặc nhập chính xác Model ID"
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                {/* Optional Override Key & Base URL */}
                <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/40">
                  <button
                    type="button"
                    onClick={() => setShowOverrideKeyBox((v) => !v)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-300 min-w-0">
                      <Globe className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span className="truncate">
                        {editing && editing.keySource === 'CUSTOM'
                          ? `Key riêng đã lưu: ${editing.keyMasked}`
                          : selectedProviderCfg?.hasKey
                            ? `Đang dùng Key chung Bước 1 (${selectedProviderCfg.keyMasked})`
                            : 'Ghi đè API Key / Base URL riêng (tùy chọn)'}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform ${showOverrideKeyBox ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {showOverrideKeyBox && (
                    <div className="px-3 pb-3 pt-1 space-y-3 border-t border-zinc-800/70">
                      {form.provider === 'OPENAI_COMPATIBLE' && (
                        <div>
                          <label htmlFor="ai-form-base-url" className="block text-xs font-semibold text-zinc-400 mb-1">
                            Base URL riêng (HTTPS — không gắn /models)
                          </label>
                          <input
                            id="ai-form-base-url"
                            name="aiFormBaseUrl"
                            type="text"
                            value={form.baseUrl}
                            onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
                            placeholder={selectedProviderCfg?.effectiveBaseUrl || 'https://api.deepseek.com/v1'}
                            className={`${inputCls} font-mono`}
                          />
                        </div>
                      )}

                      <div>
                        <label htmlFor="ai-form-api-key" className="block text-xs font-semibold text-zinc-400 mb-1">
                          API Key riêng cho model này (bỏ trống để dùng Key Bước 1)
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
                                ? `Đã lưu Key riêng (${editing.keyMasked}) — chỉ nhập nếu muốn đổi`
                                : 'Chỉ nhập nếu muốn dùng Key khác với Bước 1...'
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
                          <label className="mt-2 inline-flex items-center gap-2 text-[11px] text-zinc-400 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={form.clearApiKey}
                              onChange={(e) => setForm({ ...form, clearApiKey: e.target.checked })}
                              className="accent-rose-500"
                            />
                            Xóa key riêng của model này, chuyển về dùng Key Bước 1 / ENV
                          </label>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label htmlFor="ai-form-temp" className="flex items-center justify-between text-xs font-semibold text-zinc-400 mb-1">
                      <span>Độ sáng tạo</span>
                      <span className="font-mono text-cyan-300">{form.temperature.toFixed(1)}</span>
                    </label>
                    <SleekSlider
                      id="ai-form-temp"
                      min={0}
                      max={2}
                      step={0.1}
                      value={form.temperature}
                      onChange={(val) => setForm({ ...form, temperature: val })}
                    />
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
