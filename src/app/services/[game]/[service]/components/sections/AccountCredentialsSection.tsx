import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { ProviderLogo } from '../ProviderLogo';

export interface AccountTypeOption {
  id: string;
  name: string;
  desc?: string;
  badge?: string;
}

interface AccountCredentialsSectionProps {
  accountType: string;
  onSelectAccountType: (typeId: string) => void;
  activeAccountTypes: AccountTypeOption[];
  currentAccountTypeObj: { id: string; name: string };
  isAov: boolean;
  ingameAccount: string;
  setIngameAccount: (val: string) => void;
  ingamePassword: string;
  setIngamePassword: (val: string) => void;
  orderNote: string;
  setOrderNote: (val: string) => void;
}

export function AccountCredentialsSection({
  accountType,
  onSelectAccountType,
  activeAccountTypes,
  currentAccountTypeObj,
  isAov,
  ingameAccount,
  setIngameAccount,
  ingamePassword,
  setIngamePassword,
  orderNote,
  setOrderNote,
}: AccountCredentialsSectionProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);

  return (
    <div className="pt-2 border-t border-zinc-800/80">
      <span className="text-xs font-bold text-zinc-300 block mb-3 uppercase tracking-wider">
        Thông tin tài khoản cần cày
      </span>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        {/* Dropdown Chọn Loại Tài Khoản xổ xuống trực tiếp */}
        <div className="sm:col-span-4 relative" ref={dropdownRef}>
          <label className="text-xs font-semibold text-zinc-400 block mb-1">
            Loại Tài Khoản <span className="text-red-500">*</span>
          </label>
          <button
            type="button"
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            aria-expanded={isDropdownOpen}
            aria-haspopup="listbox"
            className={`w-full bg-zinc-950 border rounded-xl px-3 py-2.5 text-xs text-white flex items-center justify-between transition-all shadow-inner group cursor-pointer ${
              isDropdownOpen
                ? 'border-blue-500/80 ring-2 ring-blue-500/20'
                : 'border-zinc-800 hover:border-zinc-700'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              <div className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 overflow-hidden">
                <ProviderLogo provider={accountType} className="w-4 h-4 object-contain" />
              </div>
              <span className="font-bold truncate text-white">{currentAccountTypeObj.name}</span>
            </div>
            <ChevronDown
              size={14}
              className={`shrink-0 ml-1 transition-transform duration-200 ${
                isDropdownOpen
                  ? 'rotate-180 text-blue-400'
                  : 'text-zinc-500 group-hover:text-white'
              }`}
            />
          </button>

          <AnimatePresence>
            {isDropdownOpen && (
              <motion.div
                key="account-type-dropdown"
                role="listbox"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="absolute left-0 top-full mt-1.5 w-full sm:min-w-[250px] z-40 rounded-2xl bg-[#0e1017]/98 border border-white/15 shadow-[0_18px_45px_rgba(0,0,0,0.85)] backdrop-blur-xl p-1.5 space-y-1 max-h-[min(16rem,calc(100dvh-10rem))] overflow-y-auto overscroll-contain custom-dark-scrollbar"
              >
                {activeAccountTypes.map((acc) => {
                  const isSelected = accountType === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onSelectAccountType(acc.id);
                        setIsDropdownOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                        isSelected
                          ? 'bg-blue-500/15 border-blue-500/40 shadow-sm'
                          : 'bg-transparent border-transparent hover:bg-white/[0.05] hover:border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0 overflow-hidden">
                          <ProviderLogo provider={acc.id} className="w-4 h-4 object-contain" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-xs font-bold truncate ${isSelected ? 'text-white' : 'text-zinc-200'}`}>
                              {acc.name}
                            </span>
                            {acc.badge && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-400 border border-rose-500/25 whitespace-nowrap shrink-0">
                                {acc.badge}
                              </span>
                            )}
                          </div>
                          {acc.desc && (
                            <p className="text-[10px] text-zinc-400 truncate mt-0.5">
                              {acc.desc}
                            </p>
                          )}
                        </div>
                      </div>
                      {isSelected && (
                        <Check size={14} strokeWidth={2.5} className="text-blue-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="sm:col-span-4">
          <label className="text-xs font-semibold text-zinc-400 block mb-1">
            Tài khoản cần cày <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            placeholder={
              isAov
                ? accountType === 'Garena'
                  ? 'Tài khoản Garena (Tên đăng nhập / Email / SĐT)'
                  : accountType === 'Facebook'
                  ? 'Tài khoản Facebook (Email / SĐT đăng nhập)'
                  : accountType === 'Apple'
                  ? 'Apple ID / Email iCloud'
                  : accountType === 'Google'
                  ? 'Tài khoản Google (Email / Gmail)'
                  : 'Tài khoản Liên Quân cần cày'
                : 'Tên đăng nhập / Riot ID'
            }
            value={ingameAccount}
            onChange={(e) => setIngameAccount(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-blue-500 transition-colors"
          />
        </div>

        <div className="sm:col-span-4">
          <label className="text-xs font-semibold text-zinc-400 block mb-1">
            Mật khẩu tài khoản <span className="text-red-500">*</span>
          </label>
          <input
            type="password"
            placeholder="Điền mật khẩu"
            value={ingamePassword}
            onChange={(e) => setIngamePassword(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-blue-500 transition-colors"
          />
        </div>
      </div>

      <div className="mt-3">
        <label className="text-xs font-semibold text-zinc-400 block mb-1">
          Ghi chú thêm cho Booster (tuỳ chọn)
        </label>
        <textarea
          rows={2}
          placeholder="Ví dụ: Chỉ cày vào buổi tối sau 20h, không dùng IP lạ, chat với bạn bè..."
          value={orderNote}
          onChange={(e) => setOrderNote(e.target.value)}
          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-blue-500 transition-colors"
        />
      </div>
    </div>
  );
}

export default AccountCredentialsSection;
