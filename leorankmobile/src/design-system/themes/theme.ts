import { darkPalette, lightPalette, type ColorPalette } from '../colors/palette';
import { Radius, Spacing } from '../spacing/spacing';
import { Typography } from '../typography/typography';

export interface AppTheme {
  mode: 'dark' | 'light';
  colors: ColorPalette;
  spacing: typeof Spacing;
  radius: typeof Radius;
  typography: typeof Typography;
}

export const darkTheme: AppTheme = {
  mode: 'dark',
  colors: darkPalette,
  spacing: Spacing,
  radius: Radius,
  typography: Typography,
};

export const lightTheme: AppTheme = {
  mode: 'light',
  colors: lightPalette,
  spacing: Spacing,
  radius: Radius,
  typography: Typography,
};

export const defaultTheme: AppTheme = darkTheme;
