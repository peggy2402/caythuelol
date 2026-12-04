import type { TextStyle } from 'react-native';

export const Typography = {
  display: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  } satisfies TextStyle,
  pageTitle: {
    fontSize: 20,
    fontWeight: '900',
  } satisfies TextStyle,
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  } satisfies TextStyle,
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
  } satisfies TextStyle,
  body: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  } satisfies TextStyle,
  caption: {
    fontSize: 12,
    fontWeight: '600',
  } satisfies TextStyle,
  micro: {
    fontSize: 10,
    fontWeight: '700',
  } satisfies TextStyle,
} as const;
