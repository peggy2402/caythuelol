import Link from 'next/link';
import { Compass, Home, Users } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#090A0F] text-white flex items-center justify-center px-4 py-16 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 max-w-md w-full rounded-2xl bg-[#11131A]/90 border border-[#232734] p-7 sm:p-9 text-center shadow-2xl backdrop-blur-xl">
        <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
          <Compass size={32} />
        </div>

        <p className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-400 mb-2">
          Lỗi 404 • Không tìm thấy trang
        </p>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-3">
          Trang này không tồn tại
        </h1>
        <p className="text-sm text-zinc-400 leading-relaxed mb-7">
          Đường dẫn bạn truy cập có thể đã bị thay đổi, hoặc hồ sơ Booster này không tồn tại trên hệ thống LEORANK GG.
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-sm transition shadow-lg shadow-cyan-500/20 whitespace-nowrap"
          >
            <Home size={16} />
            <span>Về Trang Chủ</span>
          </Link>
          <Link
            href="/boosters"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#181B24] hover:bg-[#232734] border border-[#232734] text-zinc-200 hover:text-white font-semibold text-sm transition whitespace-nowrap"
          >
            <Users size={16} />
            <span>Xem Đội Ngũ Booster</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
