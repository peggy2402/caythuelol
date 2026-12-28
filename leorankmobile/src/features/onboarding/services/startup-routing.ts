export type StartupRouteTarget = '/(auth)/onboarding' | '/(auth)/login' | '/(tabs)';

export interface StartupRoutingInput {
  authenticated: boolean;
  hasCompletedOnboarding: boolean;
}

/**
 * Xác định luồng khởi động chuẩn cho 3 nhóm người dùng:
 * 1. Đã đăng nhập -> Splash -> Home (`/(tabs)`)
 * 2. Lần đầu tải app (chưa hoàn thành onboarding) -> Splash -> Onboarding (`/(auth)/onboarding`) -> Login -> Home
 * 3. Đã từng tải app / đã qua onboarding nhưng chưa đăng nhập -> Splash -> Login (`/(auth)/login`) -> Home
 */
export function resolveStartupRoute(input: StartupRoutingInput): StartupRouteTarget {
  if (input.authenticated) {
    return '/(tabs)';
  }
  if (!input.hasCompletedOnboarding) {
    return '/(auth)/onboarding';
  }
  return '/(auth)/login';
}

export interface RouteGuardInput extends StartupRoutingInput {
  firstSegment: string | undefined;
  secondSegment: string | undefined;
}

/**
 * Trả về route cần điều hướng thay thế (`router.replace`), hoặc `null` nếu đang ở đúng màn hình.
 */
export function resolveRouteGuardRedirect(input: RouteGuardInput): StartupRouteTarget | null {
  const inAuthGroup = input.firstSegment === '(auth)';
  const onOnboardingScreen = inAuthGroup && input.secondSegment === 'onboarding';
  const onPublicAuthForm =
    inAuthGroup && (input.secondSegment === 'login' || input.secondSegment === 'register');

  if (input.authenticated) {
    return inAuthGroup ? '/(tabs)' : null;
  }

  if (!input.hasCompletedOnboarding) {
    return onOnboardingScreen ? null : '/(auth)/onboarding';
  }

  return onPublicAuthForm ? null : '/(auth)/login';
}
