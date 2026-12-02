import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class RegisterDesktopDeviceDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  deviceUuid: string;

  @ApiProperty({ example: 'MacBook Pro of Chien' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  displayName: string;

  @ApiProperty({ example: 'macos' })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  os: string;

  @ApiProperty({ example: 'macOS 15.2', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  osVersion?: string;

  @ApiProperty({ example: 'aarch64' })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  arch: string;

  @ApiProperty({ example: '0.1.0' })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  appVersion: string;
}
