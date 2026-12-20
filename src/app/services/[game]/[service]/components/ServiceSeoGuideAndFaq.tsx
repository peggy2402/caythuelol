'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ShieldCheck, HelpCircle, BookOpen } from 'lucide-react';

interface FaqItem {
  q: string;
  a: string;
}

export default function ServiceSeoGuideAndFaq({
  gameId,
  gameName,
  serviceSlug,
  serviceName,
}: {
  gameId: string;
  gameName: string;
  serviceSlug?: string;
  serviceName?: string;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const isAov = gameId.toLowerCase() === 'aov';
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.leorankgg.vn').replace(/\/+$/, '');

  const breadcrumbJsonLd = serviceSlug
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'Sàn Dịch Vụ', item: `${baseUrl}/services` },
          { '@type': 'ListItem', position: 3, name: gameName, item: `${baseUrl}/services/${gameId}` },
          {
            '@type': 'ListItem',
            position: 4,
            name: serviceName || serviceSlug,
            item: `${baseUrl}/services/${gameId}/${serviceSlug}`,
          },
        ],
      }
    : null;

  const faqs: FaqItem[] = [
    {
      q: `Cách tính giá cày thuê ${gameName} trên LeoRank như thế nào?`,
      a: isAov
        ? 'Bạn chỉ cần chọn Rank hiện tại và Rank mong muốn ở bảng tính phía trên. Hệ thống tự động cộng dồn đúng đơn giá từng bậc (hoặc từng Sao), hiển thị rõ phí nền tảng trước khi bạn bấm đặt đơn.'
        : `Bạn chọn Rank hiện tại và Rank mục tiêu ở bảng tính phía trên. Hệ thống tự động tính tổng chi phí theo từng bậc (có tính hệ số điểm cộng nếu áp dụng) và minh bạch toàn bộ trước khi thanh toán.`,
    },
    {
      q: 'Tiền thanh toán có được bảo vệ nếu đơn hàng gặp sự cố không?',
      a: 'Có. Toàn bộ tiền đơn hàng được giữ an toàn trong ví ký quỹ Escrow của LeoRank. Booster chỉ nhận được tiền công sau khi hoàn thành đúng mục tiêu và hết thời hạn đối soát khiếu nại.',
    },
    {
      q: `Cày thuê ${gameName} có bảo mật tài khoản và thời gian hoàn thành bao lâu?`,
      a: 'Booster đăng nhập bảo mật, không dùng phần mềm thứ ba (Tool/Hack), không tự ý nhắn tin hay tiêu vật phẩm trong nick. Thời gian hoàn thành phụ thuộc số bậc rank và tùy chọn Cày Siêu Tốc mà bạn chọn.',
    },
    {
      q: 'Tôi có thể tự chọn Booster hoặc hoàn tiền nếu muốn hủy đơn không?',
      a: 'Bạn có thể tự chọn Booster từ danh sách hoặc để hệ thống ghép Booster phù hợp nhất. Nếu Booster chưa nhận/chưa bắt đầu cày, bạn có thể hủy đơn và nhận hoàn tiền minh bạch về ví.',
    },
  ];

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <section className="mt-6 sm:mt-8 space-y-5 border-t border-zinc-800/80 pt-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />
      )}

      {/* Hướng dẫn nhanh & Chính sách bảo vệ giao dịch */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
          <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
          <h2>Hướng dẫn đặt dịch vụ cày thuê {gameName} &amp; Bảo vệ Escrow</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-zinc-300 leading-relaxed">
          <div className="bg-zinc-950/70 border border-zinc-800/70 rounded-xl p-3.5">
            <div className="font-bold text-white mb-1">1. Chọn Rank &amp; Xem Giá</div>
            <p className="text-zinc-400">
              Chọn bậc Rank hiện tại và Rank đích để xem bảng giá từng chặng minh bạch theo thời gian thực.
            </p>
          </div>
          <div className="bg-zinc-950/70 border border-zinc-800/70 rounded-xl p-3.5">
            <div className="font-bold text-white mb-1">2. Chọn Booster Uy Tín</div>
            <p className="text-zinc-400">
              Xem đánh giá, số đơn hoàn thành và bậc rank cao nhất của từng Booster trước khi xác nhận đặt đơn.
            </p>
          </div>
          <div className="bg-zinc-950/70 border border-zinc-800/70 rounded-xl p-3.5">
            <div className="font-bold text-white mb-1 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>3. Bảo Vệ Giao Dịch Escrow</span>
            </div>
            <p className="text-zinc-400">
              Tiền được giữ tại Escrow cho đến khi hoàn thành mục tiêu. Xem thêm{' '}
              <Link href="/terms" className="text-cyan-400 hover:underline">
                Điều khoản dịch vụ
              </Link>
              .
            </p>
          </div>
        </div>
      </div>

      {/* Câu hỏi thường gặp (FAQ) */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
          <HelpCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <h2>Câu hỏi thường gặp khi cày thuê {gameName}</h2>
        </div>
        <div className="divide-y divide-zinc-800/80">
          {faqs.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q} className="py-3 first:pt-1 last:pb-1">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-bold text-zinc-200 hover:text-white cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs text-zinc-400 leading-relaxed pr-6">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
