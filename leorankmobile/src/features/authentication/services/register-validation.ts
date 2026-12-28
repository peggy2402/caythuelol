export interface PasswordStrengthInfo {
  level: 0 | 1 | 2 | 3;
  label: string;
  color: string;
}

export interface RegisterFormFields {
  username: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
}

const USERNAME_REGEX = /^[a-zA-Z0-9]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VN_PHONE_REGEX = /^(84|0[35789])[0-9]{8}$/;

export function evaluatePasswordStrength(password: string): PasswordStrengthInfo {
  if (!password) {
    return { level: 0, label: '', color: 'transparent' };
  }
  const hasNumber = /\d/.test(password);
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>_\-+=[\]\\/;'`~]/.test(password);

  if (password.length >= 8 && hasNumber && hasLetter && hasSpecial) {
    return { level: 3, label: 'Mạnh', color: '#10B981' };
  }
  if (password.length >= 6 && hasNumber && hasLetter) {
    return { level: 2, label: 'Trung bình', color: '#F59E0B' };
  }
  return { level: 1, label: 'Yếu', color: '#F43F5E' };
}

/**
 * Kiểm tra hợp lệ toàn bộ form đăng ký khớp 100% quy tắc Backend `AuthService.register()` & Web `register/page.tsx`.
 * Trả về chuỗi lỗi Tiếng Việt hoặc `null` nếu hợp lệ.
 */
export function validateRegisterForm(fields: RegisterFormFields): string | null {
  const username = fields.username.trim();
  const email = fields.email.trim().toLowerCase();
  const phone = fields.phoneNumber.replace(/\s+/g, '');

  if (username.length < 3) {
    return 'Tên đăng nhập phải có ít nhất 3 ký tự.';
  }
  if (!USERNAME_REGEX.test(username)) {
    return 'Tên đăng nhập chỉ được chứa chữ cái và số (không dấu, không khoảng trắng, không ký tự đặc biệt).';
  }
  if (!EMAIL_REGEX.test(email)) {
    return 'Địa chỉ email không hợp lệ.';
  }
  if (!VN_PHONE_REGEX.test(phone)) {
    return 'Số điện thoại Việt Nam không hợp lệ (VD: 0987654321).';
  }
  if (fields.password.length < 6) {
    return 'Mật khẩu phải có ít nhất 6 ký tự.';
  }
  if (fields.password !== fields.confirmPassword) {
    return 'Mật khẩu xác nhận không khớp.';
  }
  return null;
}
