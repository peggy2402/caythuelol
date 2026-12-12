'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Shield, X, Globe, ChevronsUpDown, Loader2, Check } from 'lucide-react';
import ServerFlag from '@/components/ServerFlag';
import { getServerByCode, isAovGame, isValorantGame } from '@/lib/servers';
import { ProviderLogo } from '@/app/services/[game]/[service]/components/ProviderLogo';

const VALORANT_PLATFORM_OPTIONS = [
  { id: 'Riot', label: 'Riot Games' },
  { id: 'Facebook', label: 'Facebook' },
  { id: 'Google', label: 'Google' },
  { id: 'Apple', label: 'Apple ID' },
  { id: 'Xbox', label: 'Xbox' },
  { id: 'PlayStation', label: 'PlayStation' },
];

const RIOT_PLATFORM_OPTIONS = [
  { id: 'Riot', label: 'Riot Games' },
  { id: 'Facebook', label: 'Facebook' },
  { id: 'Google', label: 'Google' },
  { id: 'Apple', label: 'Apple ID' },
];

const AOV_PLATFORM_OPTIONS = [
  { id: 'Garena', label: 'Garena' },
  { id: 'Facebook', label: 'Facebook' },
  { id: 'Apple', label: 'Apple ID' },
  { id: 'Google', label: 'Google' },
];

const DEFAULT_PLATFORM_OPTIONS = [
  { id: 'Riot', label: 'Riot Games' },
  { id: 'Garena', label: 'Garena' },
  { id: 'Facebook', label: 'Facebook' },
  { id: 'Google', label: 'Google' },
  { id: 'Apple', label: 'Apple ID' },
];

interface EditAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  game?: string;
  form: {
    username: string;
    password: string;
    platform: string;
    server: string;
    note: string;
  };
  setForm: React.Dispatch<
    React.SetStateAction<{
      username: string;
      password: string;
      platform: string;
      server: string;
      note: string;
    }>
  >;
  onOpenServerModal: () => void;
  isSubmitting: boolean;
  onSave: () => void;
}

export default function EditAccountModal({
  isOpen,
  onClose,
  game,
  form,
  setForm,
  onOpenServerModal,
  isSubmitting,
  onSave,
}: EditAccountModalProps) {
  const [isPlatformDropdownOpen, setIsPlatformDropdownOpen] = useState(false);
  const platformDropdownRef = useRef<HTMLDivElement>(null);

  const isValorant = isValorantGame(game);
  const isAov = isAovGame(game);

  const platformOptions = useMemo(() => {
    if (isValorant) return VALORANT_PLATFORM_OPTIONS;
    if (isAov) return AOV_PLATFORM_OPTIONS;
    const upper = (game || '').trim().toUpperCase();
    if (['LOL', 'TFT', 'WILDRIFT', 'LMHT'].includes(upper)) return RIOT_PLATFORM_OPTIONS;
    return DEFAULT_PLATFORM_OPTIONS;
  }, [game, isValorant, isAov]);

  const selectedPlatformOption = useMemo(() => {
    const raw = (form.platform || '').trim().toLowerCase();
    return (
      platformOptions.find(
        (opt) => opt.id.toLowerCase() === raw || opt.label.toLowerCase() === raw
      ) || platformOptions[0]
    );
  }, [form.platform, platformOptions]);

  const selectedServerObj = useMemo(
    () => getServerByCode(form.server, game),
    [form.server, game]
  );

  useEffect(() => {
    if (!isOpen) {
      setIsPlatformDropdownOpen(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isPlatformDropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        platformDropdownRef.current &&
        !platformDropdownRef.current.contains(event.target as Node)
      ) {
        setIsPlatformDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsPlatformDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPlatformDropdownOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[min(680px,calc(100dvh-2rem))] overflow-hidden">
        <div className="flex justify-between items-center p-4 sm:p-6 pb-3 sm:pb-4 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2.5 bg-blue-500/10 rounded-xl border border-blue-500/20 text-blue-400 shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-white truncate">Chỉnh sửa tài khoản Game</h3>
              <p className="text-xs text-zinc-400">Cập nhật ID, mật khẩu hoặc ghi chú cho Booster</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-500 hover:text-white p-1 rounded-lg cursor-pointer shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-zinc-400 block mb-1.5">Tên đăng nhập / ID:</label>
              <input
                type="text"
                autoComplete="off"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-mono focus:border-blue-500 outline-none"
                value={form.username}
                onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
                placeholder="Username..."
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-400 block mb-1.5">Mật khẩu game:</label>
              <input
                type="text"
                autoComplete="off"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-mono focus:border-blue-500 outline-none"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="Mật khẩu..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div ref={platformDropdownRef} className="relative">
              <label className="text-xs font-semibold text-zinc-400 block mb-1.5">
                Nền tảng:
              </label>
              <button
                type="button"
                onClick={() => setIsPlatformDropdownOpen((v) => !v)}
                className="w-full bg-zinc-950 border border-zinc-700 hover:border-zinc-500 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-blue-500 outline-none flex items-center justify-between transition-all text-left group cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-5 h-5 rounded-md bg-zinc-900 border border-white/10 flex items-center justify-center shrink-0 p-0.5">
                    <ProviderLogo provider={selectedPlatformOption.id} className="w-4 h-4 object-contain" />
                  </div>
                  <span className="font-semibold text-white truncate">
                    {selectedPlatformOption.label}
                  </span>
                </div>
                <ChevronsUpDown className="w-4 h-4 text-zinc-400 group-hover:text-white shrink-0 ml-2 transition-colors" />
              </button>

              {isPlatformDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-zinc-950 border border-zinc-700/90 rounded-xl shadow-[0_18px_45px_rgba(0,0,0,0.85)] py-1.5 max-h-56 overflow-y-auto custom-dark-scrollbar">
                  {platformOptions.map((opt) => {
                    const isSelected = selectedPlatformOption.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({ ...prev, platform: opt.id }));
                          setIsPlatformDropdownOpen(false);
                        }}
                        className={`w-full px-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-500/15 text-blue-300 font-semibold'
                            : 'text-zinc-200 hover:bg-zinc-800/80 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-5 h-5 rounded-md bg-zinc-900 border border-white/10 flex items-center justify-center shrink-0 p-0.5">
                            <ProviderLogo provider={opt.id} className="w-4 h-4 object-contain" />
                          </div>
                          <span className="truncate">{opt.label}</span>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-blue-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-400 block mb-1.5 flex items-center justify-between">
                <span>Máy chủ (Server):</span>
                <span
                  onClick={onOpenServerModal}
                  className="text-[11px] text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                >
                  Chọn từ danh sách
                </span>
              </label>
              <button
                type="button"
                onClick={onOpenServerModal}
                className="w-full bg-zinc-950 border border-zinc-700 hover:border-zinc-500 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-blue-500 outline-none flex items-center justify-between transition-all text-left group cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {selectedServerObj ? (
                    <>
                      <ServerFlag code={selectedServerObj.code} size="sm" />
                      <span className="font-semibold text-white truncate">
                        {selectedServerObj.name}
                      </span>
                      <span className="text-[11px] text-zinc-400 bg-zinc-800 px-1.5 py-0.5 rounded border border-white/5 font-mono shrink-0">
                        {selectedServerObj.code}
                      </span>
                    </>
                  ) : form.server ? (
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-zinc-400" />
                      <span className="font-mono text-white font-bold">{form.server}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-zinc-500">
                      <Globe className="w-4 h-4 text-zinc-500" />
                      <span>
                        {isValorant ? 'Chọn cụm máy chủ (VN, AP, KR...)' : 'Chọn máy chủ (VN, SEA, KR...)...'}
                      </span>
                    </div>
                  )}
                </div>
                <ChevronsUpDown className="w-4 h-4 text-zinc-400 group-hover:text-white shrink-0 ml-2 transition-colors" />
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-400 block mb-1.5">Ghi chú thêm cho Booster:</label>
            <textarea
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-base sm:text-sm text-white focus:border-blue-500 outline-none h-20"
              value={form.note}
              onChange={(e) => setForm((prev) => ({ ...prev, note: e.target.value }))}
              placeholder={
                isValorant
                  ? 'Ví dụ: Chỉ cày sau 23h đêm, bật chế độ ẩn danh, không tiêu VP...'
                  : 'Ví dụ: Chỉ cày sau 23h đêm, không tiêu Tinh Hoa Lam...'
              }
            />
          </div>
        </div>

        <div className="flex gap-3 justify-end p-4 sm:p-6 pt-3 sm:pt-4 border-t border-zinc-800 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer"
            disabled={isSubmitting}
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={isSubmitting}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition-colors shadow-lg shadow-blue-500/25 cursor-pointer"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Lưu thay đổi'}
          </button>
        </div>
      </div>
    </div>
  );
}
