# LeoRank Mobile — Platform Guidelines (Android & iOS)

## 1. Expo CNG (Prebuild) Workflow & Git Policy

LeoRank Mobile uses **Expo Managed Workflow with Continuous Native Generation (CNG)** on **Expo SDK 58** (`react-native@0.88.1`).

- **`android/` and `ios/` are intentionally gitignored** (see `.gitignore`).
- Native configuration is declared declaratively in [`app.json`](../app.json) (`ios.bundleIdentifier: "site.leorank.mobile"`, `android.package: "site.leorank.mobile"`, `scheme: "leorank"`, Expo Config Plugins).
- **Why CNG instead of committing `android/` & `ios/`?**
  1. Our team collaborates across **Windows** and **macOS** — generated Xcode/Gradle artifacts cause noisy diffs and platform drift.
  2. Upgrading Expo SDK versions stays fast and deterministic (`npx expo prebuild --clean`).
  3. **EAS Build** runs prebuild automatically in reproducible cloud containers for both Android (`.apk` / `.aab`) and iOS (`.ipa`).
- Whenever custom native code or Pod/Gradle tweaks are needed in the future, implement them as **Expo Config Plugins** under `plugins/` instead of hand-editing generated `android/` or `ios/` files.

---

## 2. Shared vs Platform-Specific Code

1. **Default to shared React Native code** (`*.tsx` / `*.ts`).
2. **Small platform differences** belong in `src/core/platform/` (`platform.ios.ts` and `platform.android.ts`) rather than scattering `Platform.OS === 'ios'` checks across screens:
   - Keyboard avoidance behavior (`padding` on iOS vs `height`/system resize on Android).
   - Card elevation (`shadow*` properties on iOS vs `elevation` on Android).
   - Native secure storage labels (`iOS Keychain` vs `Android Keystore`).
3. **Genuine UI/interaction differences** use React Native file extensions (`.ios.tsx` / `.android.tsx`), e.g.:
   - `src/shared/components/native-button/NativeButton.ios.tsx`: opacity press feedback + subtle `expo-haptics` light impact.
   - `src/shared/components/native-button/NativeButton.android.tsx`: native Material `android_ripple` feedback.

---

## 3. Running Locally

```bash
# Install dependencies
pnpm --dir leorankmobile install

# Start Metro Bundler (works for iOS Simulator, Android Emulator, and Expo Go)
pnpm --dir leorankmobile start

# Clear Metro cache if needed
pnpm --dir leorankmobile start -- -c
```

### iOS (macOS + Xcode 27+ Device Hub / Simulator)
- Press **`i`** (or **`Shift + i`** to select a specific simulator such as iPhone 17 Pro Max).
- To generate native `ios/` and run a native Development Build locally:
  ```bash
  pnpm --dir leorankmobile prebuild:ios
  pnpm --dir leorankmobile run:ios
  ```

### Android (macOS or Windows + Android Studio)
- Start an Android Emulator or connect a USB-debugging device, then press **`a`**.
- To generate native `android/` and run a native Development Build locally:
  ```bash
  pnpm --dir leorankmobile prebuild:android
  pnpm --dir leorankmobile run:android
  ```

---

## 4. Production & Preview Builds (EAS Build)

Configured in [`eas.json`](../eas.json):

```bash
# Internal Android APK for QA testing
pnpm --dir leorankmobile build:android:preview

# Production Android AAB (Google Play)
pnpm --dir leorankmobile build:android:prod

# Production iOS IPA (App Store / TestFlight)
pnpm --dir leorankmobile build:ios:prod
```

> **Google OAuth Note:** Custom URI scheme `leorank://auth-callback` works seamlessly in **Development Builds**, **Preview APKs**, and **Production Store builds**. In **Expo Go**, custom schemes are intercepted by Expo Go; test with Email/Password in Expo Go or run a Development Build (`eas build --profile development` / `expo run:ios`) to test native Google deep-link return.
