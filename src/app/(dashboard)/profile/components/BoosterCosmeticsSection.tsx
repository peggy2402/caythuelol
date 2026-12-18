'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Check, Loader2, Save, Sparkles, Tag, UserCheck } from 'lucide-react';
import BoosterAvatarFrame from '@/components/BoosterAvatarFrame';
import BoosterTitleBadges from '@/components/BoosterTitleBadges';
import {
  AVATAR_FRAMES,
  BOOSTER_TAGS,
  BOOSTER_TITLES,
  type BoosterCosmeticsState,
} from '@/lib/booster-cosmetics';

interface BoosterCosmeticsSectionProps {
  username: string;
  avatarUrl?: string;
  initialCosmetics?: BoosterCosmeticsState;
  mainGames?: string[];
  selectedGames?: string[];
  onSaved?: (next: BoosterCosmeticsState) => void;
}

export default function BoosterCosmeticsSection({
  username,
  avatarUrl,
  initialCosmetics,
  mainGames,
  selectedGames,
  onSaved,
}: BoosterCosmeticsSectionProps) {
  const [avatarFrame, setAvatarFrame] = useState(initialCosmetics?.avatarFrame || 'cyber_cyan');
  const [equippedTitle, setEquippedTitle] = useState(initialCosmetics?.equippedTitle || 'auto');
  const [equippedTags, setEquippedTags] = useState<string[]>(
    Array.isArray(initialCosmetics?.equippedTags) ? initialCosmetics!.equippedTags.slice(0, 2) : [],
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialCosmetics) {
      if (initialCosmetics.avatarFrame) setAvatarFrame(initialCosmetics.avatarFrame);
      if (initialCosmetics.equippedTitle) setEquippedTitle(initialCosmetics.equippedTitle);
      if (Array.isArray(initialCosmetics.equippedTags)) {
        setEquippedTags(initialCosmetics.equippedTags.slice(0, 2));
      }
    }
  }, [initialCosmetics]);

  const toggleTag = (tagId: string) => {
    setEquippedTags((prev) => {
      if (prev.includes(tagId)) {
        return prev.filter((id) => id !== tagId);
      }
      if (prev.length >= 2) {
        toast.info('Bạn chỉ được trang bị tối đa 2 tag trang trí cùng lúc.');
        return prev;
      }
      return [...prev, tagId];
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch('/api/boosters/cosmetics', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ avatarFrame, equippedTitle, equippedTags }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Không thể lưu trang trí hồ sơ');
      }

      try {
        const rawUser = localStorage.getItem('user');
        if (rawUser) {
          const parsed = JSON.parse(rawUser);
          parsed.booster_info = {
            ...(parsed.booster_info || {}),
            cosmetics: data.cosmetics,
          };
          localStorage.setItem('user', JSON.stringify(parsed));
          window.dispatchEvent(new Event('user-updated'));
        }
      } catch {
        // Bỏ qua nếu localStorage bị chặn
      }

      onSaved?.(data.cosmetics);
      toast.success(data.message || 'Đã lưu Khung Avatar & Danh hiệu Booster!');
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi kết nối máy chủ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-zinc-900/60 p-4 sm:p-6 space-y-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
            <span>Trang Trí Hồ Sơ: Khung Avatar, Danh Hiệu &amp; Tag</span>
          </h3>
          <p className="text-xs text-zinc-400">
            Đồng bộ hiển thị trên trang cá nhân <span className="text-cyan-400 font-mono">/b/{username}</span> và{' '}
            <span className="text-cyan-400 font-mono">/booster/dashboard</span>.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-blue-600/25 transition-all cursor-pointer disabled:opacity-60 shrink-0"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Lưu trang trí</span>
        </button>
      </div>

      {/* Live Preview */}
      <div className="rounded-2xl bg-gradient-to-r from-zinc-950 via-zinc-900/90 to-zinc-950 border border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <BoosterAvatarFrame
          src={avatarUrl}
          alt={username}
          fallbackInitial={username?.charAt(0)?.toUpperCase() || 'B'}
          frameId={avatarFrame}
          shape="circle"
          sizeClass="w-16 h-16 sm:w-20 sm:h-20"
        />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="text-[11px] uppercase tracking-wider font-bold text-zinc-400">
            Xem trước hiển thị trực tiếp
          </div>
          <div className="text-lg sm:text-xl font-black text-white truncate">{username}</div>
          <BoosterTitleBadges
            cosmetics={{ avatarFrame, equippedTitle, equippedTags }}
            mainGames={mainGames}
            selectedGames={selectedGames}
          />
        </div>
      </div>

      {/* 1. Khung Avatar */}
      <div className="space-y-3">
        <div className="text-xs sm:text-sm font-bold text-zinc-200 flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>1. Chọn Khung Avatar ({AVATAR_FRAMES.length} mẫu)</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {AVATAR_FRAMES.map((frame) => {
            const active = avatarFrame === frame.id;
            return (
              <button
                key={frame.id}
                type="button"
                onClick={() => setAvatarFrame(frame.id)}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col items-center gap-2 cursor-pointer relative ${
                  active
                    ? 'bg-zinc-900 border-cyan-400/70 ring-1 ring-cyan-400/40'
                    : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                {active && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-cyan-500 text-zinc-950 flex items-center justify-center">
                    <Check size={11} strokeWidth={3} />
                  </span>
                )}
                <BoosterAvatarFrame
                  src={avatarUrl}
                  alt={frame.name}
                  fallbackInitial={username?.charAt(0)?.toUpperCase() || 'B'}
                  frameId={frame.id}
                  shape="circle"
                  sizeClass="w-11 h-11"
                />
                <div className="text-[11px] font-bold text-white text-center leading-tight line-clamp-2">
                  {frame.name}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Danh hiệu chính */}
      <div className="space-y-3">
        <div className="text-xs sm:text-sm font-bold text-zinc-200 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>2. Chọn Danh Hiệu Chính</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {BOOSTER_TITLES.map((title) => {
            const active = equippedTitle === title.id;
            return (
              <button
                key={title.id}
                type="button"
                onClick={() => setEquippedTitle(title.id)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                  active
                    ? 'bg-amber-500/10 border-amber-400/60 ring-1 ring-amber-400/30'
                    : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${title.badgeClass}`}>
                    {title.label}
                  </span>
                  {active && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                </div>
                <p className="text-[11px] text-zinc-400 leading-snug">{title.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Tag trang trí (tối đa 2) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs sm:text-sm font-bold text-zinc-200 flex items-center gap-2">
            <Tag className="w-4 h-4 text-purple-400 shrink-0" />
            <span>3. Chọn Tag Trang Trí (Tối đa 2 tag)</span>
          </div>
          <span className="text-[11px] font-mono text-zinc-400">{equippedTags.length}/2 đã chọn</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {BOOSTER_TAGS.map((tag) => {
            const selected = equippedTags.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleTag(tag.id)}
                className={`px-3 py-1.5 rounded-full border text-xs font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                  selected
                    ? `${tag.badgeClass} ring-1 ring-white/30 scale-[1.02]`
                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                <span>{tag.label}</span>
                {selected && <Check size={12} />}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
