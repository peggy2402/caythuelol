import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateSpectatorSessionDto {
  @ApiProperty({ example: '67a9f07a2ac55c3986c6c8fe' })
  @IsString()
  @MinLength(4)
  @MaxLength(64)
  orderId: string;
}

export class ConsumeSpectatorSessionDto {
  @ApiProperty({ example: 'sess_0123456789abcdef' })
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{16,128}$/, {
    message: 'Mã phiên spectator không hợp lệ.',
  })
  sessionId: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsUUID()
  deviceUuid: string;
}

export class ReportSpectatorStatusDto {
  @ApiProperty({
    enum: ['LAUNCHED', 'FALLBACK_REQUIRED', 'FAILED_VANGUARD', 'GAME_NOT_FOUND', 'FAILED'],
  })
  @IsIn(['LAUNCHED', 'FALLBACK_REQUIRED', 'FAILED_VANGUARD', 'GAME_NOT_FOUND', 'FAILED'])
  status: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  detail?: string;
}
