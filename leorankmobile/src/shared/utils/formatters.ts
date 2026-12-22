// Hoisted Intl formatters (js-hoist-intl best practice)
const vndFormatter = new Intl.NumberFormat('vi-VN');
const shortDateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const timeFormatter = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
});

export function formatVnd(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${vndFormatter.format(safe)} đ`;
}

export function formatDateVi(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return shortDateFormatter.format(d);
}

export function formatTimeVi(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return timeFormatter.format(d);
}

/**
 * Chuẩn hóa hiển thị bậc rank từ Backend (loại bỏ ký tự sao Unicode thô như `0★` -> `0 Sao`).
 */
export function formatRankDisplay(rank?: string | null): string {
  if (!rank) return '';
  return rank
    .replace(/\s*[★⭐]\s*/g, ' Sao ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
