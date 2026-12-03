export const Colors = {
  bg: '#09090B',
  surface: '#111318',
  surfaceElevated: '#161922',
  surfacePressed: '#1D212C',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  textPrimary: '#FAFAFA',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  cyan: '#22D3EE',
  cyanBg: 'rgba(34, 211, 238, 0.12)',
  cyanBorder: 'rgba(34, 211, 238, 0.32)',
  blue: '#3B82F6',
  blueBg: 'rgba(59, 130, 246, 0.14)',
  blueBorder: 'rgba(59, 130, 246, 0.35)',
  emerald: '#10B981',
  emeraldBg: 'rgba(16, 185, 129, 0.14)',
  emeraldBorder: 'rgba(16, 185, 129, 0.35)',
  amber: '#F59E0B',
  amberBg: 'rgba(245, 158, 11, 0.14)',
  amberBorder: 'rgba(245, 158, 11, 0.35)',
  rose: '#F43F5E',
  roseBg: 'rgba(244, 63, 94, 0.14)',
  roseBorder: 'rgba(244, 63, 94, 0.35)',
  purple: '#A855F7',
  purpleBg: 'rgba(168, 85, 247, 0.14)',
  purpleBorder: 'rgba(168, 85, 247, 0.35)',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

// Hoisted formatters (js-hoist-intl best practice)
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
