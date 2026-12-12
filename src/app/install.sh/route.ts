import { NextRequest, NextResponse } from 'next/server';

import { getDesktopReleasesPayload } from '@/lib/desktop-releases';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const payload = await getDesktopReleasesPayload();
  const latest = payload.latest;

  const origin = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    new URL(request.url).origin ||
    'https://www.leorankgg.vn'
  ).replace(/\/+$/, '');

  const version = latest?.version || '0.1.5';
  const tag = latest?.tag || `desktop-v${version}`;

  const script = `#!/bin/sh
set -eu

APP_NAME="LeoRank GG.app"
LEGACY_APP_NAME="LeoRank Desktop.app"
INSTALL_DIR="/Applications"
TARGET_APP="\${INSTALL_DIR}/\${APP_NAME}"
LEGACY_APP="\${INSTALL_DIR}/\${LEGACY_APP_NAME}"
SITE_ORIGIN="${origin}"
RELEASE_TAG="${tag}"
RELEASE_VERSION="${version}"

printf -- "\\n==> LeoRank GG Installer (v%s)\\n" "\$RELEASE_VERSION"

OS_NAME="\$(uname -s)"
if [ "\$OS_NAME" != "Darwin" ]; then
  printf -- "[Loi] Trinh cai dat nhanh nay chi ho tro macOS. Vui long tai ban Windows tai: %s/download\\n" "\$SITE_ORIGIN" >&2
  exit 1
fi

ARCH_RAW="\$(uname -m)"
if [ "\$ARCH_RAW" = "x86_64" ]; then
  # Kiem tra xem terminal co dang chay qua Rosetta 2 tren chip Apple Silicon khong
  if [ "\$(sysctl -n sysctl.proc_translated 2>/dev/null || echo 0)" = "1" ]; then
    ARCH_RAW="arm64"
  fi
fi

if [ "\$ARCH_RAW" = "arm64" ]; then
  PLATFORM="macos-arm64"
  ARCH_LABEL="Apple Silicon (M1/M2/M3/M4)"
else
  PLATFORM="macos-x64"
  ARCH_LABEL="Intel (x64)"
fi

DOWNLOAD_URL="\${SITE_ORIGIN}/download/file?tag=\${RELEASE_TAG}&platform=\${PLATFORM}"

TMP_DIR="\$(mktemp -d /tmp/leorank-install.XXXXXX)"
DMG_PATH="\${TMP_DIR}/LeoRankGG.dmg"
MOUNT_DIR="\${TMP_DIR}/mnt"

cleanup() {
  if [ -d "\$MOUNT_DIR" ]; then
    hdiutil detach "\$MOUNT_DIR" -quiet 2>/dev/null || true
  fi
  rm -rf "\$TMP_DIR" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

printf -- "--> Phat hien macOS %s\\n" "\$ARCH_LABEL"
printf -- "--> Dang tai LeoRank GG v%s tu may chu chinh thuc...\\n" "\$RELEASE_VERSION"
curl -fL --progress-bar "\$DOWNLOAD_URL" -o "\$DMG_PATH"

printf -- "--> Dang giai nen goi cai dat...\\n"
mkdir -p "\$MOUNT_DIR"
hdiutil attach "\$DMG_PATH" -nobrowse -quiet -mountpoint "\$MOUNT_DIR"

SRC_APP="\${MOUNT_DIR}/\${APP_NAME}"
if [ ! -d "\$SRC_APP" ]; then
  SRC_APP="\$(find "\$MOUNT_DIR" -maxdepth 1 -name "*.app" -type d | head -n 1 || true)"
fi
if [ -z "\$SRC_APP" ] || [ ! -d "\$SRC_APP" ]; then
  printf -- "[Loi] Khong tim thay %s trong goi cai dat.\\n" "\$APP_NAME" >&2
  exit 1
fi

# Dong ung dung cu neu dang chay truoc khi thay the
pkill -x "leorank-desktop" 2>/dev/null || true
sleep 1

printf -- "--> Dang cai dat vao %s...\\n" "\$TARGET_APP"
if [ -w "\$INSTALL_DIR" ]; then
  rm -rf "\$TARGET_APP" "\$LEGACY_APP"
  ditto "\$SRC_APP" "\$TARGET_APP"
  xattr -cr "\$TARGET_APP" 2>/dev/null || true
else
  printf -- "--> Can quyen quan tri de ghi vao /Applications...\\n"
  sudo rm -rf "\$TARGET_APP" "\$LEGACY_APP"
  sudo ditto "\$SRC_APP" "\$TARGET_APP"
  sudo xattr -cr "\$TARGET_APP" 2>/dev/null || true
fi

printf -- "\\n[OK] Cai dat thanh cong LeoRank GG v%s!\\n" "\$RELEASE_VERSION"
printf -- "--> Dang mo LeoRank GG...\\n\\n"
open "\$TARGET_APP"
`;

  return new NextResponse(script, {
    status: 200,
    headers: {
      'Content-Type': 'text/x-shellscript; charset=utf-8',
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
    },
  });
}
