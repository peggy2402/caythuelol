#!/usr/bin/env node
/**
 * Compatibility patch for @expo/cli on Xcode 27+ (where Apple replaced
 * Simulator.app with DeviceHub.app / com.apple.dt.Devices).
 *
 * Safe & idempotent on macOS (both legacy Simulator.app and Xcode 27+ DeviceHub.app)
 * as well as Windows/Linux (no-op if @expo/cli files are not present).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function findExpoCliDir() {
  const direct = path.join(rootDir, 'node_modules', '@expo', 'cli');
  if (fs.existsSync(direct)) return direct;

  const pnpmDir = path.join(rootDir, 'node_modules', '.pnpm');
  if (!fs.existsSync(pnpmDir)) return null;

  for (const entry of fs.readdirSync(pnpmDir)) {
    if (entry.startsWith('@expo+cli@')) {
      const candidate = path.join(pnpmDir, entry, 'node_modules', '@expo', 'cli');
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return null;
}

function patchFile(filePath, marker, replacer) {
  if (!fs.existsSync(filePath)) return false;
  const original = fs.readFileSync(filePath, 'utf8');
  if (original.includes(marker)) return false;
  const updated = replacer(original);
  if (updated === original) return false;
  fs.writeFileSync(filePath, updated, 'utf8');
  return true;
}

const expoCliDir = findExpoCliDir();
if (!expoCliDir) {
  process.exit(0);
}

let patchedCount = 0;

// 1. SimulatorAppPrerequisite.js: support DeviceHub (com.apple.dt.Devices) on Xcode 27+
const prereqPath = path.join(
  expoCliDir,
  'build/src/start/doctor/apple/SimulatorAppPrerequisite.js',
);
if (
  patchFile(prereqPath, 'com.apple.dt.Devices', (src) =>
    src
      .replace(
        `async function getSimulatorAppIdAsync() {
    try {
        return (await (0, _osascript().execAsync)('id of app "Simulator"')).trim();
    } catch  {
    // This error may occur in CI where the users intends to install just the simulators but no Xcode.
    }
    return null;
}`,
        `async function getSimulatorAppIdAsync() {
    for (const appName of ['Simulator', 'DeviceHub']) {
        try {
            const id = (await (0, _osascript().execAsync)(\`id of app "\${appName}"\`)).trim();
            if (id) return id;
        } catch  {
        // Try next candidate (Xcode 27+ replaced Simulator.app with DeviceHub.app).
        }
    }
    return null;
}`,
      )
      .replace(
        `if (result !== 'com.apple.iphonesimulator' && result !== 'com.apple.CoreSimulator.SimulatorTrampoline')`,
        `if (result !== 'com.apple.iphonesimulator' && result !== 'com.apple.CoreSimulator.SimulatorTrampoline' && result !== 'com.apple.dt.Devices')`,
      ),
  )
) {
  patchedCount += 1;
}

// 2. ensureSimulatorAppRunning.js: detect & open DeviceHub when Simulator.app is absent
const ensureRunningPath = path.join(
  expoCliDir,
  'build/src/start/platforms/ios/ensureSimulatorAppRunning.js',
);
if (
  patchFile(ensureRunningPath, 'com.apple.dt.Devices', (src) =>
    src
      .replace(
        `async function isSimulatorAppRunningAsync() {
    try {
        const zeroMeansNo = (await _osascript().execAsync('tell app "System Events" to count processes whose name is "Simulator"')).trim();
        if (zeroMeansNo === '0') {
            return false;
        }
    } catch (error) {
        if (error.message.includes('Application isn’t running')) {
            return false;
        }
        throw error;
    }
    return true;
}
async function openSimulatorAppAsync(device) {
    const args = [
        '-a',
        'Simulator'
    ];
    if (device.udid) {
        // This has no effect if the app is already running.
        args.push('--args', '-CurrentDeviceUDID', device.udid);
    }
    await (0, _spawnasync().default)('open', args);
}`,
        `async function resolveSimulatorAppNameAsync() {
    for (const appName of ['Simulator', 'DeviceHub']) {
        try {
            const id = (await _osascript().execAsync(\`id of app "\${appName}"\`)).trim();
            if (id) return appName;
        } catch  {}
    }
    return 'Simulator';
}
async function isSimulatorAppRunningAsync() {
    try {
        const zeroMeansNo = (await _osascript().execAsync('tell app "System Events" to count (processes whose name is "Simulator" or name is "DeviceHub" or bundle identifier is "com.apple.iphonesimulator" or bundle identifier is "com.apple.dt.Devices")')).trim();
        if (zeroMeansNo === '0') {
            return false;
        }
    } catch (error) {
        if (error.message.includes('Application isn’t running')) {
            return false;
        }
        throw error;
    }
    return true;
}
async function openSimulatorAppAsync(device) {
    const appName = await resolveSimulatorAppNameAsync();
    const args = [
        '-a',
        appName
    ];
    if (appName === 'Simulator' && device.udid) {
        // This has no effect if the app is already running.
        args.push('--args', '-CurrentDeviceUDID', device.udid);
    }
    await (0, _spawnasync().default)('open', args);
}`,
      ),
  )
) {
  patchedCount += 1;
}

// 3. AppleDeviceManager.js: activate Simulator or DeviceHub cleanly
const deviceManagerPath = path.join(
  expoCliDir,
  'build/src/start/platforms/ios/AppleDeviceManager.js',
);
if (
  patchFile(deviceManagerPath, 'DeviceHub', (src) =>
    src.replace(
      `await _osascript().execAsync(\`tell application "Simulator" to activate\`);`,
      `try {
            await _osascript().execAsync(\`tell application "Simulator" to activate\`);
        } catch  {
            try {
                await _osascript().execAsync(\`tell application "DeviceHub" to activate\`);
            } catch  {}
        }`,
    ),
  )
) {
  patchedCount += 1;
}

// 4. utils/fetch.js: always use @expo/cli's bundled undici fetch/Headers so
// undici v6 Agent/EnvHttpProxyAgent dispatchers don't clash with Node 24+/26+
// built-in undici (fixes `TypeError: fetch failed` / `invalid onError method`).
const fetchUtilPath = path.join(expoCliDir, 'build/src/utils/fetch.js');
if (
  patchFile(fetchUtilPath, 'undici-matched', (src) =>
    src
      .replace(
        `const fetch = typeof globalThis.fetch !== 'undefined' ? globalThis.fetch : require('undici').fetch;`,
        `// undici-matched: keep fetch aligned with @expo/cli's undici Agent dispatcher on Node 24+/26+\nconst fetch = require('undici').fetch;`,
      )
      .replace(
        `const Headers = typeof globalThis.Headers !== 'undefined' ? globalThis.Headers : require('undici').Headers;`,
        `const Headers = require('undici').Headers;`,
      ),
  )
) {
  patchedCount += 1;
}

if (patchedCount > 0) {
  console.log(`[leorankmobile] Patched @expo/cli for Xcode 27+ & Node 26 compatibility (${patchedCount} files).`);
}
