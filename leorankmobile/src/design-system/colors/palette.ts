export interface ColorPalette {
  bg: string;
  surface: string;
  surfaceElevated: string;
  surfacePressed: string;
  tabBarBg: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  cyan: string;
  cyanBg: string;
  cyanBorder: string;
  blue: string;
  blueBg: string;
  blueBorder: string;
  emerald: string;
  emeraldBg: string;
  emeraldBorder: string;
  amber: string;
  amberBg: string;
  amberBorder: string;
  rose: string;
  roseBg: string;
  roseBorder: string;
  purple: string;
  purpleBg: string;
  purpleBorder: string;
  white: string;
  black: string;
}

export const darkPalette: ColorPalette = {
  bg: '#09090B',
  surface: '#111318',
  surfaceElevated: '#161922',
  surfacePressed: '#1D212C',
  tabBarBg: '#0C0D12',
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
  white: '#FFFFFF',
  black: '#09090B',
};

export const lightPalette: ColorPalette = {
  bg: '#F4F4F5',
  surface: '#FFFFFF',
  surfaceElevated: '#FAFAFA',
  surfacePressed: '#E4E4E7',
  tabBarBg: '#FFFFFF',
  border: 'rgba(24, 24, 27, 0.08)',
  borderStrong: 'rgba(24, 24, 27, 0.18)',
  textPrimary: '#09090B',
  textSecondary: '#52525B',
  textMuted: '#71717A',
  cyan: '#0891B2',
  cyanBg: 'rgba(8, 145, 178, 0.10)',
  cyanBorder: 'rgba(8, 145, 178, 0.30)',
  blue: '#2563EB',
  blueBg: 'rgba(37, 99, 235, 0.10)',
  blueBorder: 'rgba(37, 99, 235, 0.30)',
  emerald: '#059669',
  emeraldBg: 'rgba(5, 150, 105, 0.10)',
  emeraldBorder: 'rgba(5, 150, 105, 0.30)',
  amber: '#D97706',
  amberBg: 'rgba(217, 119, 6, 0.10)',
  amberBorder: 'rgba(217, 119, 6, 0.30)',
  rose: '#E11D48',
  roseBg: 'rgba(225, 29, 72, 0.10)',
  roseBorder: 'rgba(225, 29, 72, 0.30)',
  purple: '#9333EA',
  purpleBg: 'rgba(147, 51, 234, 0.10)',
  purpleBorder: 'rgba(147, 51, 234, 0.30)',
  white: '#FFFFFF',
  black: '#09090B',
};

export const Colors = darkPalette;
