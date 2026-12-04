'use client';

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ShieldCheck,
  Trash2,
  X,
  Loader2,
  Database,
  Wallet,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';

interface PreviewCollection {
  name: string;
  label: string;
  count: number;
}

interface FinancialResetPreview {
  confirmPhrase: string;
  totalPurgeDocs: number;
  purgeCollections: PreviewCollection[];
  protectedCollections: PreviewCollection[];
  wallets: {
    totalUsers: number;
    usersWithNonZeroBalance: number;
    totalAvailableWallet: number;
    totalPendingBalance: number;
    totalBoosterDebt: number;
  };
}

interface FinancialResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetSuccess: () => void;
}

export default function FinancialResetModal({
  isOpen,
  onClose,
  onResetSuccess,
}: FinancialResetModalProps) {
  const [mounted, setMounted] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [preview, setPreview] = useState<FinancialResetPreview | null>(null);
  const [confirmInput, setConfirmInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchPreview = useCallback(async () => {
    setLoadingPreview(true);
    try {
      const res = await fetch('/api/admin/financial-reset/preview');
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Không thể tải dữ liệu xem trước');
      }
      setPreview(data.preview);
    } catch (err: any) {
      toast.error(err.message || 'Lỗi khi kiểm tra dữ liệu trước khi reset');
      onClose();
    } finally {
      setLoadingPreview(false);
    }
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      setConfirmInput('');
      fetchPreview();
    }
  }, [isOpen, fetchPreview]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  const handleExecuteReset = async () => {
    const requiredPhrase = preview?.confirmPhrase || 'RESET LEORANK';
    if (confirmInput.trim().toUpperCase() !== requiredPhrase) {
      toast.error(`Vui lòng nhập chính xác cụm từ: ${requiredPhrase}`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/financial-reset/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmPhrase: confirmInput.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Không thể thực hiện reset tài chính');
      }

      toast.success(data.message || 'Đã reset toàn bộ số liệu tài chính về 0 đ!');
      onResetSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Lỗi kết nối khi reset tài chính');
    } finally {
      setSubmitting(false);
    }
  };

  if (!mounted || !isOpen) return null;

  const requiredPhrase = preview?.confirmPhrase || 'RESET LEORANK';
  const isPhraseMatched = confirmInput.trim().toUpperCase() === requiredPhrase;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="relative w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top danger accent line */}
        <div className="h-1 w-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-500" />

        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-zinc-800/80 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 shrink-0">
              <AlertTriangle size={22} />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white">
                Reset Toàn Bộ Số Liệu Tài Chính Về 0 đ
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                Xóa sạch đơn hàng &amp; giao dịch test, đặt toàn bộ số dư ví về 0 đ để tính toán lại từ đầu.
                Thao tác này không thể hoàn tác.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors disabled:opacity-40 cursor-pointer"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {loadingPreview || !preview ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-zinc-400">
              <Loader2 className="w-7 h-7 animate-spin text-rose-400" />
              <span className="text-sm font-medium">Đang quét Dry-Run toàn bộ dữ liệu tài chính...</span>
            </div>
          ) : (
            <>
              {/* Wallet impact summary */}
              <div className="p-4 rounded-xl bg-rose-950/25 border border-rose-500/30 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
                  <Wallet size={15} />
                  <span>Số dư ví sẽ được đặt lại về 0 đ ({preview.wallets.totalUsers} tài khoản)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-zinc-950/80 border border-zinc-800">
                    <div className="text-zinc-500">Ví khả dụng hiện có</div>
                    <div className="font-mono font-bold text-white text-sm mt-0.5">
                      {preview.wallets.totalAvailableWallet.toLocaleString('vi-VN')} đ
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-zinc-950/80 border border-zinc-800">
                    <div className="text-zinc-500">Tạm giữ 24h Booster</div>
                    <div className="font-mono font-bold text-amber-400 text-sm mt-0.5">
                      {preview.wallets.totalPendingBalance.toLocaleString('vi-VN')} đ
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-zinc-950/80 border border-zinc-800">
                    <div className="text-zinc-500">Công nợ Booster âm ví</div>
                    <div className="font-mono font-bold text-rose-400 text-sm mt-0.5">
                      {preview.wallets.totalBoosterDebt.toLocaleString('vi-VN')} đ
                    </div>
                  </div>
                </div>
              </div>

              {/* Two-column Dry-Run Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Collections to Purge */}
                <div className="p-4 rounded-xl bg-zinc-900/70 border border-rose-500/25 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                      <Trash2 size={14} />
                      Dữ liệu sẽ bị xóa sạch
                    </span>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-rose-500/15 text-rose-300">
                      {preview.totalPurgeDocs.toLocaleString('vi-VN')} bản ghi
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {preview.purgeCollections.map((col) => (
                      <div
                        key={col.name}
                        className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-zinc-950/70"
                      >
                        <span className="text-zinc-300 truncate pr-2">{col.label}</span>
                        <span className="font-mono font-bold text-rose-300 shrink-0">
                          {col.count.toLocaleString('vi-VN')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Protected Collections */}
                <div className="p-4 rounded-xl bg-zinc-900/70 border border-emerald-500/25 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <ShieldCheck size={14} />
                      Bảo toàn 100% nguyên vẹn
                    </span>
                    <Database size={14} className="text-emerald-400" />
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {preview.protectedCollections.map((col) => (
                      <div
                        key={col.name}
                        className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-zinc-950/70"
                      >
                        <span className="text-zinc-300 truncate pr-2">{col.label}</span>
                        <span className="font-mono font-bold text-emerald-400 shrink-0">
                          {col.count.toLocaleString('vi-VN')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Confirmation phrase input */}
              <div className="p-4 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2">
                <label className="block text-xs font-semibold text-zinc-300">
                  Nhập chính xác cụm từ{' '}
                  <span className="font-mono font-bold text-rose-400 px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/25">
                    {requiredPhrase}
                  </span>{' '}
                  để xác nhận thực thi:
                </label>
                <input
                  type="text"
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value)}
                  placeholder={requiredPhrase}
                  disabled={submitting}
                  autoComplete="off"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-rose-500 focus:outline-none text-sm font-mono text-white placeholder:text-zinc-600"
                />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-zinc-800/80 bg-zinc-900/50 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition-colors disabled:opacity-50 cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={handleExecuteReset}
            disabled={loadingPreview || submitting || !isPhraseMatched}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-rose-900/25 cursor-pointer disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Đang reset toàn bộ dữ liệu...</span>
              </>
            ) : (
              <>
                <RotateCcw size={16} />
                <span>Xác nhận Reset về 0 đ</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
