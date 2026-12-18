'use client';

import { Star, MessageSquare, Sparkles } from 'lucide-react';
import BoosterAvatar from '@/components/BoosterAvatar';

const RatingStars = ({ rating, size = 13 }: { rating: number; size?: number }) => (
  <div className="flex items-center gap-0.5">
    {[...Array(5)].map((_, i) => (
      <Star
        key={i}
        size={size}
        className={i < rating ? 'text-amber-400 fill-amber-400' : 'text-zinc-700'}
      />
    ))}
  </div>
);

const getReviewStars = (review: any): number => {
  if (typeof review?.rating?.stars === 'number') return review.rating.stars;
  if (typeof review?.rating?.rating === 'number') return review.rating.rating;
  if (typeof review?.rating === 'number') return review.rating;
  return 5;
};

export default function BoosterReviewList({ reviews = [] }: { reviews: any[] }) {
  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? (reviews.reduce((acc, r) => acc + getReviewStars(r), 0) / totalReviews).toFixed(1)
      : '5.0';

  return (
    <section className="bg-[#11131A] border border-zinc-800/90 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col gap-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-800/80">
        <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2 min-w-0 flex-1">
          <span className="w-7 h-7 rounded-lg bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-400 shrink-0">
            <MessageSquare size={14} />
          </span>
          <span className="truncate">Đánh giá từ khách hàng</span>
        </h3>

        {totalReviews > 0 ? (
          <div className="flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0">
            <span className="font-bold text-amber-400 flex items-center gap-1">
              <Star size={13} className="fill-amber-400 text-amber-400 shrink-0" />
              {averageRating}
            </span>
            <span className="text-zinc-500">({totalReviews} lượt)</span>
          </div>
        ) : (
          <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1.5 whitespace-nowrap shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            100% Xác thực
          </span>
        )}
      </div>

      {/* Body — gọn gàng khi chưa có đánh giá, cuộn mượt khi có nhiều đánh giá */}
      {totalReviews === 0 ? (
        <div className="py-7 px-4 rounded-xl border border-dashed border-zinc-800 bg-[#0B0D14]/70 text-center flex flex-col items-center justify-center gap-1.5">
          <div className="w-9 h-9 rounded-full bg-violet-500/10 border border-violet-500/25 flex items-center justify-center text-violet-400 mb-0.5">
            <Sparkles size={16} />
          </div>
          <p className="text-sm font-bold text-zinc-200">Chưa có đánh giá nào</p>
          <p className="text-xs text-zinc-500 max-w-sm leading-relaxed">
            Đánh giá thật sẽ tự động hiển thị sau khi khách hàng hoàn thành đơn cày với Booster này.
          </p>
        </div>
      ) : (
        <>
          <div className="max-h-[min(460px,calc(100dvh-10rem))] overflow-y-auto overscroll-contain custom-dark-scrollbar pr-1 space-y-2.5">
            {reviews.map((review) => (
              <div
                key={review._id}
                className="bg-[#0B0D14]/85 p-3 sm:p-3.5 rounded-xl border border-zinc-800/80 hover:border-zinc-700 transition-colors"
              >
                <div className="flex justify-between items-start gap-2 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="relative w-7 h-7 rounded-full overflow-hidden bg-zinc-800 shrink-0 border border-zinc-700">
                      <BoosterAvatar
                        src={review.customerId?.profile?.avatar}
                        alt={review.customerId?.username || 'Customer'}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">
                        {review.customerId?.username || 'Khách hàng'}
                      </div>
                      <div className="text-[10px] text-zinc-500 whitespace-nowrap">
                        {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <RatingStars rating={getReviewStars(review)} />
                  </div>
                </div>

                {(review.rating?.comment || review.review) && (
                  <p className="text-xs text-zinc-300 italic bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-800/60 break-words leading-relaxed">
                    &ldquo;{review.rating?.comment || review.review}&rdquo;
                  </p>
                )}

                <div className="text-right text-[10px] text-zinc-500 mt-1.5 font-mono whitespace-nowrap">
                  Đơn #{review._id.toString().slice(-6).toUpperCase()}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2.5 border-t border-zinc-800/70 text-[11px] text-zinc-500 flex justify-between items-center gap-2 flex-wrap">
            <span>Đánh giá thật từ các đơn hàng hoàn thành</span>
            <span className="text-emerald-400 font-semibold flex items-center gap-1 whitespace-nowrap shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              100% Xác thực
            </span>
          </div>
        </>
      )}
    </section>
  );
}
