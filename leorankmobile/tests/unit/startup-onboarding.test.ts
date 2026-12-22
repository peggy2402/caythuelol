import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { secureStorage } from '@/core/storage/secure-storage';
import {
  resolveRouteGuardRedirect,
  resolveStartupRoute,
} from '@/features/onboarding/services/startup-routing';
import { useOnboardingStore } from '@/features/onboarding/stores/onboarding.store';

describe('App Startup Flow: Splash -> Onboarding -> Login -> Home', () => {
  it('routes first-time install (never seen onboarding, not logged in) to Onboarding -> Login -> Home', () => {
    assert.equal(
      resolveStartupRoute({ authenticated: false, hasCompletedOnboarding: false }),
      '/(auth)/onboarding'
    );

    // Cold start on default tabs segment redirects to onboarding
    assert.equal(
      resolveRouteGuardRedirect({
        authenticated: false,
        hasCompletedOnboarding: false,
        firstSegment: '(tabs)',
        secondSegment: undefined,
      }),
      '/(auth)/onboarding'
    );

    // Even if deep-linked to login before completing onboarding, still shows onboarding first
    assert.equal(
      resolveRouteGuardRedirect({
        authenticated: false,
        hasCompletedOnboarding: false,
        firstSegment: '(auth)',
        secondSegment: 'login',
      }),
      '/(auth)/onboarding'
    );

    // Once already on onboarding screen -> no redirect loop
    assert.equal(
      resolveRouteGuardRedirect({
        authenticated: false,
        hasCompletedOnboarding: false,
        firstSegment: '(auth)',
        secondSegment: 'onboarding',
      }),
      null
    );
  });

  it('routes returning user (already completed onboarding, not logged in) directly Splash -> Login', () => {
    assert.equal(
      resolveStartupRoute({ authenticated: false, hasCompletedOnboarding: true }),
      '/(auth)/login'
    );

    // Cold start redirects straight to login
    assert.equal(
      resolveRouteGuardRedirect({
        authenticated: false,
        hasCompletedOnboarding: true,
        firstSegment: '(tabs)',
        secondSegment: undefined,
      }),
      '/(auth)/login'
    );

    // Does not stay on onboarding once completed
    assert.equal(
      resolveRouteGuardRedirect({
        authenticated: false,
        hasCompletedOnboarding: true,
        firstSegment: '(auth)',
        secondSegment: 'onboarding',
      }),
      '/(auth)/login'
    );

    // Already on login -> stay on login
    assert.equal(
      resolveRouteGuardRedirect({
        authenticated: false,
        hasCompletedOnboarding: true,
        firstSegment: '(auth)',
        secondSegment: 'login',
      }),
      null
    );
  });

  it('routes authenticated user directly Splash -> Home regardless of onboarding flag', () => {
    assert.equal(
      resolveStartupRoute({ authenticated: true, hasCompletedOnboarding: false }),
      '/(tabs)'
    );
    assert.equal(
      resolveStartupRoute({ authenticated: true, hasCompletedOnboarding: true }),
      '/(tabs)'
    );

    // Logged-in user on auth group immediately goes to Home
    assert.equal(
      resolveRouteGuardRedirect({
        authenticated: true,
        hasCompletedOnboarding: true,
        firstSegment: '(auth)',
        secondSegment: 'login',
      }),
      '/(tabs)'
    );

    // Logged-in user on Home or inner screens (order detail, book, admin) stays put
    assert.equal(
      resolveRouteGuardRedirect({
        authenticated: true,
        hasCompletedOnboarding: true,
        firstSegment: '(tabs)',
        secondSegment: undefined,
      }),
      null
    );
    assert.equal(
      resolveRouteGuardRedirect({
        authenticated: true,
        hasCompletedOnboarding: true,
        firstSegment: 'order',
        secondSegment: '[id]',
      }),
      null
    );
  });

  it('persists onboarding completion in SecureStore and keeps it intact after clearSession() logout', async () => {
    await useOnboardingStore.getState().resetOnboardingForTest();
    assert.equal(await useOnboardingStore.getState().hydrateOnboarding(), false);
    assert.equal(useOnboardingStore.getState().hasCompletedOnboarding, false);

    // User finishes onboarding
    await useOnboardingStore.getState().completeOnboarding();
    assert.equal(useOnboardingStore.getState().hasCompletedOnboarding, true);
    assert.equal(await secureStorage.getHasCompletedOnboarding(), true);

    // User logs in then logs out -> session cleared, but onboarding flag MUST remain true!
    await secureStorage.saveToken('demo-jwt');
    await secureStorage.clearSession();

    assert.equal(await secureStorage.getToken(), null);
    assert.equal(await secureStorage.getHasCompletedOnboarding(), true);
    assert.equal(await useOnboardingStore.getState().hydrateOnboarding(), true);
  });

  it('uses window.localStorage cleanly when running in Expo Web preview', async () => {
    const store = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    };
    const g = globalThis as unknown as { window?: { localStorage?: unknown } };
    const prevWindow = g.window;
    g.window = { localStorage: fakeStorage };
    try {
      await secureStorage.setHasCompletedOnboarding(true);
      await secureStorage.saveToken('web-jwt-123');
      assert.equal(await secureStorage.getHasCompletedOnboarding(), true);
      assert.equal(await secureStorage.getToken(), 'web-jwt-123');

      await secureStorage.clearSession();
      assert.equal(await secureStorage.getToken(), null);
      assert.equal(await secureStorage.getHasCompletedOnboarding(), true);
    } finally {
      if (prevWindow === undefined) {
        delete g.window;
      } else {
        g.window = prevWindow;
      }
    }
  });
});
