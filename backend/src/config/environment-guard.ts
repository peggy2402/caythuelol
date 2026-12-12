import { Logger } from '@nestjs/common';

/**
 * Môi trường triển khai của Backend LEORANK.
 * - production : Render (api.leorankgg.vn) — dữ liệu thật của Khách hàng & Booster.
 * - staging    : Môi trường thử nghiệm trước khi phát hành (DB *_staging).
 * - development: Máy cá nhân của lập trình viên (DB *_staging / *_dev / *_test).
 */
export type AppEnv = 'production' | 'staging' | 'development';

const NON_PROD_DB_SUFFIX = /(_staging|_dev|_development|_test|_local)$/i;

export function getAppEnv(): AppEnv | null {
  const raw = (process.env.APP_ENV || '').trim().toLowerCase();
  if (raw === 'production' || raw === 'staging' || raw === 'development') {
    return raw;
  }
  return null;
}

/**
 * true khi đang chạy môi trường thử nghiệm được khai báo tường minh (APP_ENV=staging | development)
 * => cần cách ly các tác động ra bên ngoài (email, webhook...) khỏi Khách hàng & Booster thật.
 * Nếu chưa khai báo APP_ENV (Render cũ) => giữ nguyên hành vi Production, không chặn gì.
 */
export function isSandboxedAppEnv(): boolean {
  const appEnv = getAppEnv();
  return appEnv === 'staging' || appEnv === 'development';
}

/** Trích tên database từ chuỗi kết nối MongoDB (mongodb:// hoặc mongodb+srv://). */
export function extractMongoDbName(uri: string | undefined): string {
  if (!uri) return '';
  try {
    const withoutQuery = uri.split('?')[0];
    const afterHost = withoutQuery.replace(/^mongodb(\+srv)?:\/\/[^/]+/i, '');
    return decodeURIComponent(afterHost.replace(/^\//, '')).trim();
  } catch {
    return '';
  }
}

function maskMongoUri(uri: string | undefined): string {
  if (!uri) return '(trống)';
  return uri.replace(/\/\/([^:/@]+):([^@]+)@/, '//$1:****@').split('?')[0];
}

/**
 * Chốt chặn an toàn khi khởi động Backend — chặn tuyệt đối việc:
 * 1. Máy Development / Staging vô tình kết nối vào Database Production (ghi đè đơn hàng, ví tiền thật).
 * 2. Server Production vô tình trỏ vào Database Staging / Test.
 *
 * Chỉ cưỡng chế khi APP_ENV được khai báo tường minh => không ảnh hưởng Production đang chạy
 * nếu Render chưa bổ sung biến APP_ENV.
 */
export function assertSafeEnvironment(): void {
  const logger = new Logger('EnvironmentGuard');
  const appEnv = getAppEnv();
  const uri = process.env.MONGODB_URI;
  const dbName = extractMongoDbName(uri);
  const cronEnabled = process.env.ENABLE_CRON !== 'false';

  if (!appEnv) {
    logger.warn(
      'Chưa khai báo APP_ENV (production | staging | development). Bỏ qua kiểm tra an toàn môi trường — hãy bổ sung APP_ENV để bật chốt chặn.',
    );
    return;
  }

  if (!uri || !dbName) {
    throw new Error(
      `[EnvironmentGuard] MONGODB_URI không hợp lệ hoặc thiếu tên database (APP_ENV=${appEnv}).`,
    );
  }

  const looksNonProdDb = NON_PROD_DB_SUFFIX.test(dbName);

  if (appEnv !== 'production' && !looksNonProdDb) {
    if (process.env.ALLOW_PROD_DB_IN_NON_PROD === 'true') {
      logger.error(
        `CẢNH BÁO NGHIÊM TRỌNG: APP_ENV=${appEnv} đang kết nối database "${dbName}" (nghi là PRODUCTION) do bật ALLOW_PROD_DB_IN_NON_PROD=true.`,
      );
    } else {
      throw new Error(
        [
          `[EnvironmentGuard] ĐÃ CHẶN KHỞI ĐỘNG: APP_ENV=${appEnv} nhưng MONGODB_URI trỏ tới database "${dbName}".`,
          'Database của môi trường Development/Staging bắt buộc có hậu tố _staging, _dev, _test hoặc _local',
          'để tránh ghi đè dữ liệu thật của Khách hàng & Booster.',
          'Sửa MONGODB_URI trong backend/.env sang database thử nghiệm (VD: caythuelol_staging).',
        ].join(' '),
      );
    }
  }

  if (appEnv === 'production' && looksNonProdDb) {
    throw new Error(
      `[EnvironmentGuard] ĐÃ CHẶN KHỞI ĐỘNG: APP_ENV=production nhưng MONGODB_URI trỏ tới database thử nghiệm "${dbName}".`,
    );
  }

  logger.log(
    `Môi trường: ${appEnv.toUpperCase()} | Database: ${dbName} | Cron: ${cronEnabled ? 'BẬT' : 'TẮT'} | URI: ${maskMongoUri(uri)}`,
  );
}
