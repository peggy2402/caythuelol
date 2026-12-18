// src/app/(dashboard)/booster/services/components/FloatingSaveButton.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Save, Loader2 } from 'lucide-react';

interface FloatingSaveButtonProps {
  saving: boolean;
  onSave: () => void;
}

export const FloatingSaveButton: React.FC<FloatingSaveButtonProps> = ({ saving, onSave }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  // Compact pill trên mobile (chỉ ~88px để không che nút + Thêm Dịch Vụ hay ô nhập liệu), đầy đủ nhãn trên sm+
  return createPortal(
    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-3 sm:bottom-6 sm:right-6 lg:bottom-8 lg:right-8 z-30 animate-in fade-in slide-in-from-bottom-4 duration-200 transform-gpu">
      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        aria-label="Lưu toàn bộ thay đổi"
        className="min-h-[42px] sm:min-h-[46px] flex items-center gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-full sm:rounded-2xl bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-600 hover:from-blue-500 hover:to-cyan-400 text-white font-extrabold text-xs sm:text-sm shadow-2xl shadow-cyan-500/35 border border-white/20 transition-all active:scale-95 cursor-pointer disabled:opacity-50 whitespace-nowrap"
        title="Lưu toàn bộ cấu hình dịch vụ & bảng giá"
      >
        {saving ? (
          <Loader2 size={16} className="animate-spin text-white shrink-0" />
        ) : (
          <Save size={16} className="text-white shrink-0" />
        )}
        <span className="sm:hidden font-black">
          {saving ? 'Đang lưu' : 'Lưu'}
        </span>
        <span className="hidden sm:inline font-black tracking-wide">
          {saving ? 'Đang lưu...' : 'Lưu toàn bộ thay đổi'}
        </span>
      </button>
    </div>,
    document.body,
  );
};
