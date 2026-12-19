import React, { useState } from 'react';
import { Check, Eye, EyeOff } from 'lucide-react';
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
  const [showPassword, setShowPassword] = useState(false);

  const selectedOption =
    activeAccountTypes.find((acc) => acc.id === accountType) || currentAccountTypeObj;
  const gridColsClass =
    activeAccountTypes.length === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : 'grid-cols-2 sm:grid-cols-3';

  return (
    <div className="pt-3 border-t border-zinc-800/80 space-y-3.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
          Thông tin tài khoản cần cày
        </span>
        <span className="text-[11px] text-zinc-400">
          Đang chọn:{' '}
          <strong className="text-blue-400 font-semibold">{selectedOption.name}</strong>
        </span>
      </div>

      {/* Chọn Loại Tài Khoản 1 chạm — Không dùng dropdown hẹp */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-zinc-400 block">
          Loại Tài Khoản <span className="text-red-500">*</span>
        </label>
        <div role="radiogroup" aria-label="Loại Tài Khoản" className={`grid ${gridColsClass} gap-2`}>
          {activeAccountTypes.map((acc) => {
            const isSelected = accountType === acc.id;
            return (
              <button
                key={acc.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectAccountType(acc.id)}
                className={`relative text-left px-2.5 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2 min-h-[46px] active:scale-[0.98] ${
                  isSelected
                    ? 'bg-blue-500/15 border-blue-500/80 ring-1 ring-blue-500/40 shadow-[0_0_16px_rgba(59,130,246,0.16)]'
                    : 'bg-zinc-950/80 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/70'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 overflow-hidden border ${
                    isSelected
                      ? 'bg-blue-950/60 border-blue-500/40'
                      : 'bg-zinc-900 border-zinc-800'
                  }`}
                >
                  <ProviderLogo provider={acc.id} className="w-4 h-4 object-contain" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 flex-wrap">
                    <span
                      className={`text-xs font-bold leading-tight ${
                        isSelected ? 'text-white' : 'text-zinc-200'
                      }`}
                    >
                      {acc.name}
                    </span>
                  </div>
                  {acc.badge && (
                    <span className="inline-block mt-0.5 text-[9.5px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 whitespace-nowrap">
                      {acc.badge}
                    </span>
                  )}
                </div>

                {isSelected && (
                  <span className="w-4 h-4 rounded-full bg-blue-500 text-white flex items-center justify-center shrink-0">
                    <Check size={10} strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tài khoản & Mật khẩu (2 cột rộng rãi trên sm+) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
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

        <div>
          <label className="text-xs font-semibold text-zinc-400 block mb-1">
            Mật khẩu tài khoản <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Điền mật khẩu"
              value={ingamePassword}
              onChange={(e) => setIngamePassword(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-3 pr-10 py-2.5 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-blue-500 transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/70 transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>
      </div>

      <div>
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
