import { IsNotEmpty, IsString, IsOptional, IsBoolean, IsIn, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'player@example.com or proplayer' })
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @ApiProperty({ example: 'SecurePassword123' })
  @IsString()
  @IsNotEmpty()
  password: string;

  @ApiPropertyOptional({ example: true, description: 'Ghi nhớ đăng nhập (kéo dài phiên lên 30 ngày)' })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;

  @ApiPropertyOptional({
    enum: ['desktop', 'mobile'],
    description: 'Ứng dụng native gửi kèm để nhận Access Token ngắn hạn + Refresh Token xoay vòng',
  })
  @IsOptional()
  @IsIn(['desktop', 'mobile'])
  clientType?: 'desktop' | 'mobile';

  @ApiPropertyOptional({ description: 'UUID thiết bị (Desktop) để thu hồi phiên theo thiết bị' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  deviceUuid?: string;
}

export class RefreshTokenDto {
  @ApiProperty({ description: 'Refresh token nhận được lúc đăng nhập / lần refresh trước' })
  @IsString()
  @MinLength(20)
  @MaxLength(300)
  refreshToken: string;
}

export class VerifyOtpDto {
  @ApiProperty({ example: 'player@example.com' })
  @IsString()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @IsNotEmpty()
  otp: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'player@example.com' })
  @IsString()
  @IsNotEmpty()
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty({ example: 'player@example.com' })
  @IsString()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @IsNotEmpty()
  otp: string;

  @ApiProperty({ example: 'NewSecurePassword123' })
  @IsString()
  @IsNotEmpty()
  newPassword: string;
}

export class ChangePasswordDto {
  @ApiPropertyOptional({ example: 'OldPassword123' })
  @IsOptional()
  @IsString()
  oldPassword?: string;

  @ApiPropertyOptional({ example: 'OldPassword123' })
  @IsOptional()
  @IsString()
  currentPassword?: string;

  @ApiProperty({ example: 'NewPassword123' })
  @IsString()
  @IsNotEmpty()
  newPassword: string;
}

export class VerifyDeviceOtpDto {
  @ApiProperty({ description: 'Mã phiên thử thách nhận được từ bước /auth/login' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  challengeToken: string;

  @ApiProperty({ example: '482915', description: 'Mã OTP 6 số hiển thị ở thiết bị cũ hoặc gửi qua email' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(6)
  otp: string;

  @ApiPropertyOptional({ description: 'UUID thiết bị mới' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  deviceUuid?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;

  @ApiPropertyOptional({ enum: ['desktop', 'mobile'] })
  @IsOptional()
  @IsIn(['desktop', 'mobile'])
  clientType?: 'desktop' | 'mobile';
}

export class ResendDeviceOtpDto {
  @ApiProperty({ description: 'Mã phiên thử thách nhận được từ bước /auth/login' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  challengeToken: string;

  @ApiPropertyOptional({ description: 'UUID thiết bị mới' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  deviceUuid?: string;

  @ApiPropertyOptional({ description: 'Chuyển sang gửi OTP qua Email khi thiết bị cũ không có mạng' })
  @IsOptional()
  @IsBoolean()
  preferEmail?: boolean;
}

export class DenyDeviceOtpDto {
  @ApiProperty({ description: 'Mã phiên thử thách cần từ chối' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  challengeToken: string;
}

