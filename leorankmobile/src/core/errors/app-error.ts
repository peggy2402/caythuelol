export type AppErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'VALIDATION_ERROR'
  | 'EMAIL_UNVERIFIED'
  | 'DEVICE_OTP_INVALID'
  | 'DEVICE_OTP_FAILED'
  | 'EMAIL_OTP_FAILED'
  | 'LOGIN_FAILED'
  | 'API_ERROR'
  | 'UNKNOWN_ERROR';

export class AppError extends Error {
  readonly status: number;
  readonly code: AppErrorCode;
  readonly details?: unknown;

  constructor(message: string, status = 500, code: AppErrorCode = 'API_ERROR', details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isAuthError(): boolean {
    return this.status === 401 || this.code === 'UNAUTHORIZED';
  }

  get isNetworkError(): boolean {
    return this.code === 'NETWORK_ERROR' || this.code === 'TIMEOUT';
  }
}

export function toErrorMessage(
  err: unknown,
  fallback = 'Đã có lỗi xảy ra. Vui lòng thử lại.'
): string {
  if (err instanceof AppError && err.message.trim()) {
    return err.message;
  }
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  return fallback;
}
