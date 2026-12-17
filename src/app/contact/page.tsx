'use client';

import { useState } from 'react';
import Navbar from '@/components/Navbar';
import Banner from '@/components/home/Banner';
import { Mail, Phone, MapPin, Send, Loader2, MessageSquare, ShieldCheck, Clock, MessageSquarePlus, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { FaDiscord, FaFacebook, FaInstagram, FaTiktok } from 'react-icons/fa';
import { FaXTwitter, FaThreads } from 'react-icons/fa6';
import ZaloIcon from '@/components/icons/ZaloIcon';
import BackButton from '@/components/BackButton';
import { openFeedbackModal } from '@/components/home/FeedbackModal';

export default function ContactPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      return toast.error("Vui lòng điền đủ họ tên, email và nội dung tin nhắn!");
    }

    setIsSubmitting(true);

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/contact', {
        method: 'POST',
        headers,
        body: JSON.stringify(formData)
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message || data.error || "Gửi tin nhắn thất bại");

      toast.success("Đã gửi tin nhắn thành công!", { 
        description: "Hệ thống đã chuyển thông tin đến Ban Quản Trị qua kênh trực ban 24/7." 
      });
      setFormData({ name: '', email: '', message: '' });

    } catch (error: any) {
      toast.error(error.message || "Có lỗi xảy ra, vui lòng thử lại sau.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans selection:bg-blue-500/30 pb-20 relative">
      <Navbar />

      <div className="fixed inset-0 bg-[url('/noise.png')] opacity-[0.03] pointer-events-none" />
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-cyan-600/10 blur-[140px] rounded-full pointer-events-none" />

      <div className="max-w-6xl mx-auto px-6 pt-32 relative z-10">
        <Banner className="mb-6 sm:mb-8" />

        <div className="mb-8">
          <BackButton />
        </div>

        <div className="grid lg:grid-cols-2 gap-16 items-start">

          {/* Left: Contact Info */}
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-bold uppercase tracking-wider mb-6">
              <MessageSquare className="w-4 h-4" /> 24/7 Support Center
            </div>

            <h1 className="text-4xl md:text-5xl font-black mb-6 tracking-tight">Liên hệ với chúng tôi</h1>
            <p className="text-zinc-400 text-base md:text-lg mb-8 leading-relaxed">
              Bạn có thắc mắc về dịch vụ, khiếu nại cày thuê hoặc cần hỗ trợ giao dịch? Hãy để lại tin nhắn hoặc kết nối trực tiếp qua các kênh chính thức của LEORANK.
            </p>

            <div className="space-y-4 mb-8">
              <div className="flex items-center gap-4 p-5 bg-zinc-900/60 rounded-2xl border border-zinc-800/80 shadow-sm">
                <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 shrink-0 border border-cyan-500/20">
                  <Mail size={22} />
                </div>
                <div>
                  <div className="text-xs text-zinc-500 mb-0.5">Email hỗ trợ khách hàng</div>
                  <a href="mailto:support@leorankgg.vn" className="font-bold text-white hover:text-cyan-400 transition-colors">support@leorankgg.vn</a>
                </div>
              </div>

              <div className="flex items-center gap-4 p-5 bg-zinc-900/60 rounded-2xl border border-zinc-800/80 shadow-sm">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 shrink-0 border border-emerald-500/20">
                  <Phone size={22} />
                </div>
                <div>
                  <div className="text-xs text-zinc-500 mb-0.5">Hotline & Zalo trực tuyến</div>
                  <a href="https://zalo.me/0862587229" target="_blank" rel="noopener noreferrer" className="font-bold text-white hover:text-emerald-400 transition-colors font-mono">0862.587.229</a>
                </div>
              </div>

              <div className="flex items-center gap-4 p-5 bg-zinc-900/60 rounded-2xl border border-zinc-800/80 shadow-sm">
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400 shrink-0 border border-amber-500/20">
                  <Clock size={22} />
                </div>
                <div>
                  <div className="text-xs text-zinc-500 mb-0.5">Thời gian làm việc</div>
                  <div className="font-bold text-white">24/7 (Phục vụ xuyên lễ tết)</div>
                </div>
              </div>

              {/* Góp ý & Báo lỗi hệ thống Link Card */}
              <div 
                onClick={() => openFeedbackModal()}
                className="flex items-center justify-between p-4 bg-zinc-900/40 hover:bg-zinc-900/80 rounded-2xl border border-zinc-800/80 hover:border-cyan-500/40 transition-all cursor-pointer group shadow-sm"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 border border-cyan-500/20 group-hover:scale-105 transition-transform shrink-0">
                    <MessageSquarePlus size={19} />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors flex items-center gap-2">
                      <span>Góp ý & Báo lỗi hệ thống</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 font-semibold border border-cyan-500/30">Nhanh</span>
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">Gửi ý kiến đóng góp hoặc báo lỗi web kèm ảnh chụp màn hình</div>
                  </div>
                </div>
                <ArrowRight size={16} className="text-zinc-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all shrink-0 ml-2" />
              </div>
            </div>

            {/* Social Channels List */}
            <div className="space-y-3">
              <div className="text-xs uppercase tracking-wider text-zinc-500 font-bold">Mạng xã hội & Kênh cộng đồng</div>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href="https://facebook.com/leorankgg.vn"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Facebook Fanpage"
                  className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2] transition-all shadow-md"
                >
                  <FaFacebook size={18} />
                </a>
                <a
                  href="https://zalo.me/0862587229"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Zalo Hotline: 0862.587.229"
                  className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-[#0068FF] hover:text-white hover:border-[#0068FF] transition-all shadow-md group"
                >
                  <ZaloIcon size={19} />
                </a>
                <a
                  href="https://discord.com/users/733077895190413383"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Discord Admin (@_haruharuki)"
                  className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-[#5865F2] hover:text-white hover:border-[#5865F2] transition-all shadow-md"
                >
                  <FaDiscord size={18} />
                </a>
                <a
                  href="https://tiktok.com/@leorankgg.vn"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="TikTok @leorankgg.vn"
                  className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-black hover:text-white hover:border-zinc-700 transition-all shadow-md"
                >
                  <FaTiktok size={16} />
                </a>
                <a
                  href="https://instagram.com/leorankgg.vn"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Instagram @leorankgg.vn"
                  className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-rose-500 hover:to-purple-600 hover:text-white hover:border-transparent transition-all shadow-md"
                >
                  <FaInstagram size={18} />
                </a>
                <a
                  href="https://threads.net/@leorank.site"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Threads @leorank.site"
                  className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-black hover:text-white hover:border-zinc-700 transition-all shadow-md"
                >
                  <FaThreads size={16} />
                </a>
                <a
                  href="https://x.com/haruki24022"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="X (Twitter) @leorankgg.vn"
                  className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-black hover:text-white hover:border-zinc-700 transition-all shadow-md"
                >
                  <FaXTwitter size={16} />
                </a>
              </div>
            </div>
          </div>

          {/* Right: Contact Form */}
          <div className="bg-zinc-900/85 backdrop-blur-xl p-8 rounded-3xl border border-zinc-800/80 shadow-2xl">
            <h2 className="text-2xl font-bold mb-2">Gửi tin nhắn trực tiếp</h2>
            <p className="text-xs text-zinc-400 mb-6">Tin nhắn sẽ được chuyển tự động tới hệ thống hỗ trợ khẩn cấp của ban điều hành.</p>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-zinc-300">Họ và tên *</label>
                  <input
                    required
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-base sm:text-sm text-white focus:border-cyan-500 outline-none transition-colors"
                    placeholder="VD: Lê Quang Duy"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-zinc-300">Email liên hệ *</label>
                  <input
                    required
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-base sm:text-sm text-white focus:border-cyan-500 outline-none transition-colors"
                    placeholder="email@example.com"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-zinc-300">Nội dung cần hỗ trợ *</label>
                <textarea
                  required
                  rows={5}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-base sm:text-sm text-white focus:border-cyan-500 outline-none resize-none transition-colors placeholder:text-zinc-600"
                  placeholder="Mô tả chi tiết vấn đề bạn đang gặp phải hoặc thông tin cần khiếu nại/hỗ trợ..."
                ></textarea>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-cyan-600/20 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Đang gửi tin nhắn...</span>
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    <span>Gửi tin nhắn</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* SLA Response Matrix */}
        <section className="mt-14 bg-zinc-900/70 border border-zinc-800/80 rounded-3xl p-6 sm:p-8 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>Cam Kết Thời Hạn Tiếp Nhận &amp; Xử Lý Sự Cố (SLA)</span>
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                Áp dụng thống nhất cho toàn bộ yêu cầu hỗ trợ, khiếu nại đơn hàng và bảo mật dữ liệu cá nhân.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 space-y-1.5">
              <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Nạp / Rút tiền</div>
              <div className="text-sm font-bold text-white">Phản hồi: 15 – 30 phút</div>
              <p className="text-xs text-zinc-400 leading-relaxed">Đối soát giao dịch VietQR / SePay hoặc lệnh rút ngân hàng tối đa trong 2 giờ.</p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 space-y-1.5">
              <div className="text-xs font-bold text-amber-400 uppercase tracking-wider">Tranh chấp đơn hàng</div>
              <div className="text-sm font-bold text-white">Phản hồi: Trong 2 giờ</div>
              <p className="text-xs text-zinc-400 leading-relaxed">Tạm dừng giải ngân tức thì; kiểm tra chứng cứ &amp; giải quyết trong 2 – 24 giờ.</p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 space-y-1.5">
              <div className="text-xs font-bold text-purple-400 uppercase tracking-wider">Dữ liệu cá nhân</div>
              <div className="text-sm font-bold text-white">Xác minh: Trong 24 giờ</div>
              <p className="text-xs text-zinc-400 leading-relaxed">Hạn chế xử lý, xóa hoặc hủy dữ liệu theo quy trình 4 bước tối đa 72 giờ làm việc.</p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 space-y-1.5">
              <div className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Hỗ trợ chung</div>
              <div className="text-sm font-bold text-white">Phản hồi: 4 – 12 giờ</div>
              <p className="text-xs text-zinc-400 leading-relaxed">Tư vấn dịch vụ, góp ý tính năng và hỗ trợ tài khoản qua Email, Zalo hoặc Discord.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
