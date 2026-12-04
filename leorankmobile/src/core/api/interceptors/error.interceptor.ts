import { AppError, type AppErrorCode } from '../../errors/app-error';
import { asRecord } from '../types/api.types';

export function extractApiErrorMessage(payload: unknown, status: number): string {
  const record = asRecord(payload);
  const raw = record.message ?? record.error;

  if (typeof raw === 'string' && raw.trim()) {
    return raw.trim();
  }
  if (Array.isArray(raw) && raw.length > 0) {
    return String(raw[0]);
  }
  if (status === 401) {
    return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  }
  if (status === 403) {
    return 'Bạn không có quyền thực hiện thao tác này.';
  }
  if (status === 404) {
    return 'Không tìm thấy dữ liệu yêu cầu.';
  }
  return 'Đã có lỗi xảy ra. Vui lòng thử lại sau.';
}

export function mapHttpStatusToErrorCode(status: number): AppErrorCode {
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 408) return 'TIMEOUT';
  if (status === 400 || status === 422) return 'VALIDATION_ERROR';
  return 'API_ERROR';
}

export function normalizeHttpError(payload: unknown, status: number): AppError {
  return new AppError(
    extractApiErrorMessage(payload, status),
    status,
    mapHttpStatusToErrorCode(status),
    payload
  );
}

export function normalizeTransportError(err: unknown): AppError {
  if (err instanceof AppError) {
    return err;
  }
  if (err instanceof Error && err.name === 'AbortError') {
    return new AppError(
      'Kết nối quá thời gian chờ. Vui lòng thử lại.',
      408,
      'TIMEOUT'
    );
  }
  return new AppError(
    'Không thể kết nối tới máy chủ LeoRank. Kiểm tra lại kết nối mạng.',
    0,
    'NETWORK_ERROR',
    err
  );
}
