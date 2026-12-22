import { create } from 'zustand';

import { secureStorage } from '@/core/storage/secure-storage';

interface OnboardingStoreState {
  hydrated: boolean;
  hasCompletedOnboarding: boolean;

  hydrateOnboarding: () => Promise<boolean>;
  completeOnboarding: () => Promise<void>;
  resetOnboardingForTest: () => Promise<void>;
}

export const useOnboardingStore = create<OnboardingStoreState>((set) => ({
  hydrated: false,
  hasCompletedOnboarding: false,

  hydrateOnboarding: async () => {
    const done = await secureStorage.getHasCompletedOnboarding();
    set({ hydrated: true, hasCompletedOnboarding: done });
    return done;
  },

  completeOnboarding: async () => {
    set({ hydrated: true, hasCompletedOnboarding: true });
    await secureStorage.setHasCompletedOnboarding(true);
  },

  resetOnboardingForTest: async () => {
    await secureStorage.setHasCompletedOnboarding(false);
    set({ hydrated: true, hasCompletedOnboarding: false });
  },
}));
