'use client';

interface BlogPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
}

export default function BlogPagination({ page, totalPages, onPageChange }: BlogPaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex justify-center items-center mt-16 gap-2 sm:gap-3">
      <button
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page === 1}
        className="px-3.5 sm:px-5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-xs font-bold whitespace-nowrap shrink-0"
      >
        Trang Trước
      </button>
      <span className="px-3.5 sm:px-4 py-2.5 text-zinc-300 text-xs font-mono font-bold bg-zinc-950 rounded-xl border border-zinc-800 whitespace-nowrap shrink-0">
        Trang {page} / {totalPages}
      </span>
      <button
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        className="px-3.5 sm:px-5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-xs font-bold whitespace-nowrap shrink-0"
      >
        Trang Sau
      </button>
    </div>
  );
}
