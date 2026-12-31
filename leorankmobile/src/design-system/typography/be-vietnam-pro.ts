import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  type StyleProp,
  type TextStyle,
} from 'react-native';

/**
 * Toàn bộ 7 mức độ đậm của font Be Vietnam Pro (khớp 100% Web `src/app/layout.tsx`: 300..900),
 * đóng gói trực tiếp từ Google Fonts chính thức cho iOS, Android và Web.
 */
export const BE_VIETNAM_PRO_FONTS = {
  BeVietnamPro_300Light: require('../../../assets/fonts/BeVietnamPro-Light.ttf'),
  BeVietnamPro_400Regular: require('../../../assets/fonts/BeVietnamPro-Regular.ttf'),
  BeVietnamPro_500Medium: require('../../../assets/fonts/BeVietnamPro-Medium.ttf'),
  BeVietnamPro_600SemiBold: require('../../../assets/fonts/BeVietnamPro-SemiBold.ttf'),
  BeVietnamPro_700Bold: require('../../../assets/fonts/BeVietnamPro-Bold.ttf'),
  BeVietnamPro_800ExtraBold: require('../../../assets/fonts/BeVietnamPro-ExtraBold.ttf'),
  BeVietnamPro_900Black: require('../../../assets/fonts/BeVietnamPro-Black.ttf'),
} as const;

export const BE_VIETNAM_PRO_WEB_STACK =
  '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export const FontFamily = {
  light: Platform.OS === 'web' ? BE_VIETNAM_PRO_WEB_STACK : 'BeVietnamPro_300Light',
  regular: Platform.OS === 'web' ? BE_VIETNAM_PRO_WEB_STACK : 'BeVietnamPro_400Regular',
  medium: Platform.OS === 'web' ? BE_VIETNAM_PRO_WEB_STACK : 'BeVietnamPro_500Medium',
  semiBold: Platform.OS === 'web' ? BE_VIETNAM_PRO_WEB_STACK : 'BeVietnamPro_600SemiBold',
  bold: Platform.OS === 'web' ? BE_VIETNAM_PRO_WEB_STACK : 'BeVietnamPro_700Bold',
  extraBold: Platform.OS === 'web' ? BE_VIETNAM_PRO_WEB_STACK : 'BeVietnamPro_800ExtraBold',
  black: Platform.OS === 'web' ? BE_VIETNAM_PRO_WEB_STACK : 'BeVietnamPro_900Black',
} as const;

export function resolveBeVietnamProFontFamily(
  fontWeight?: TextStyle['fontWeight']
): string {
  if (Platform.OS === 'web') {
    return BE_VIETNAM_PRO_WEB_STACK;
  }

  const normalized = String(fontWeight ?? '400').toLowerCase();
  if (normalized === '900') return FontFamily.black;
  if (normalized === '800') return FontFamily.extraBold;
  if (normalized === '700' || normalized === 'bold') return FontFamily.bold;
  if (normalized === '600') return FontFamily.semiBold;
  if (normalized === '500') return FontFamily.medium;
  if (normalized === '300' || normalized === '200' || normalized === '100') {
    return FontFamily.light;
  }
  return FontFamily.regular;
}

function withBeVietnamProStyle(
  incomingStyle: StyleProp<TextStyle>
): StyleProp<TextStyle> {
  const flat = StyleSheet.flatten(incomingStyle) as TextStyle | undefined;
  const fontFamily = resolveBeVietnamProFontFamily(flat?.fontWeight);

  if (Platform.OS === 'web') {
    return [incomingStyle, { fontFamily }];
  }

  // Trên iOS / Android, khi đã chọn đúng static TTF theo độ đậm (BeVietnamPro_700Bold...),
  // bỏ `fontWeight` đi kèm để tránh hệ điều hành bôi đậm giả (faux bold) hoặc rơi về font hệ thống.
  return [
    incomingStyle,
    {
      fontFamily,
      fontWeight: undefined,
    },
  ];
}

let typographyInstalled = false;

/**
 * Áp dụng đồng bộ font `Be Vietnam Pro` cho 100% `<Text>` và `<TextInput>` trên toàn bộ ứng dụng Mobile
 * (mọi màn hình, modal, tab bar, sidebar, nút bấm, ô nhập liệu) mà không bỏ sót bất kỳ chữ nào.
 */
export function installGlobalBeVietnamProTypography(): void {
  if (typographyInstalled) return;
  typographyInstalled = true;

  type RenderableProps = { style?: StyleProp<TextStyle> } & Record<string, unknown>;
  type PatchableComponent = {
    render?: (props: RenderableProps, ref: unknown) => React.ReactElement;
  };

  const patchComponent = (Component: PatchableComponent) => {
    const originalRender = Component.render;
    if (typeof originalRender !== 'function') return;

    Component.render = function patchedRender(props: RenderableProps, ref: unknown) {
      const nextProps: RenderableProps = {
        ...props,
        style: withBeVietnamProStyle(props?.style),
      };
      return originalRender.call(this, nextProps, ref);
    };
  };

  patchComponent(Text as unknown as PatchableComponent);
  patchComponent(TextInput as unknown as PatchableComponent);
}
