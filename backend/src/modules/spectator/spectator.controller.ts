import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ReqUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import {
  ConsumeSpectatorSessionDto,
  CreateSpectatorSessionDto,
  ReportSpectatorStatusDto,
} from './dto/spectator.dto';
import { SpectatorService } from './spectator.service';

@ApiTags('Spectator')
@Controller('spectator')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SpectatorController {
  constructor(private readonly spectatorService: SpectatorService) {}

  @Post('sessions')
  @ApiOperation({
    summary: 'Tạo phiên Live Spectator dùng 1 lần (TTL 90s) cho đơn hàng LMHT đang thực hiện',
  })
  async createSession(@ReqUser() user: any, @Body() dto: CreateSpectatorSessionDto) {
    return this.spectatorService.createSession(user.userId, user.role, dto);
  }

  @Post('sessions/consume')
  @ApiOperation({
    summary: 'Tiêu thụ phiên Live Spectator (atomic single-use) từ LeoRank Desktop',
  })
  async consumeSession(@ReqUser() user: any, @Body() dto: ConsumeSpectatorSessionDto) {
    return this.spectatorService.consumeSession(user.userId, dto);
  }

  @Post('sessions/:sessionId/status')
  @ApiOperation({
    summary: 'Báo cáo kết quả khởi chạy hoặc fallback từ LeoRank Desktop',
  })
  async reportStatus(
    @ReqUser() user: any,
    @Param('sessionId') sessionId: string,
    @Body() dto: ReportSpectatorStatusDto,
  ) {
    return this.spectatorService.reportStatus(user.userId, sessionId, dto);
  }
}
