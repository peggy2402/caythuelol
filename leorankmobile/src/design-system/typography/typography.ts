import type { TextStyle } from 'react-native';

import { FontFamily } from './be-vietnam-pro';

export const Typography = {
  display: {
    fontFamily: FontFamily.black,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  } satisfies TextStyle,
  pageTitle: {
    fontFamily: FontFamily.black,
    fontSize: 20,
    fontWeight: '900',
  } satisfies TextStyle,
  sectionTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: 15,
    fontWeight: '800',
  } satisfies TextStyle,
  cardTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: 15,
    fontWeight: '800',
  } satisfies TextStyle,
  body: {
    fontFamily: FontFamily.medium,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  } satisfies TextStyle,
  caption: {
    fontFamily: FontFamily.semiBold,
    fontSize: 12,
    fontWeight: '600',
  } satisfies TextStyle,
  micro: {
    fontFamily: FontFamily.bold,
    fontSize: 10,
    fontWeight: '700',
  } satisfies TextStyle,
} as const;
