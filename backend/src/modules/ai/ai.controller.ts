import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../database/schemas/User';
import { AiService } from './ai.service';

@ApiTags('Admin AI Config')
@Controller('admin/ai')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth()
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('models')
  @ApiOperation({ summary: 'List / search AI models' })
  listModels(@Query('q') q?: string, @Query('provider') provider?: string) {
    return this.aiService.listModels(q, provider);
  }

  @Post('models')
  @ApiOperation({ summary: 'Create AI model (API key AES-256 encrypted)' })
  createModel(@Body() body: any) {
    return this.aiService.createModel(body);
  }

  @Post('models/ping-all')
  @ApiOperation({ summary: 'Ping all active AI models' })
  pingAll() {
    return this.aiService.pingAll();
  }

  @Patch('models/:id')
  @ApiOperation({ summary: 'Update AI model' })
  updateModel(@Param('id') id: string, @Body() body: any) {
    return this.aiService.updateModel(id, body);
  }

  @Delete('models/:id')
  @ApiOperation({ summary: 'Delete AI model' })
  deleteModel(@Param('id') id: string) {
    return this.aiService.deleteModel(id);
  }

  @Post('models/:id/ping')
  @ApiOperation({ summary: 'Ping a single AI model (latency + live reply)' })
  pingModel(@Param('id') id: string) {
    return this.aiService.pingModel(id);
  }

  @Post('models/:id/default')
  @ApiOperation({ summary: 'Set AI model as default' })
  setDefault(@Param('id') id: string) {
    return this.aiService.setDefault(id);
  }

  @Get('providers/:provider/models')
  @ApiOperation({ summary: 'Fetch available model IDs directly from provider (freeOnly=true by default)' })
  listProviderModels(
    @Param('provider') provider: string,
    @Query('baseUrl') baseUrl?: string,
    @Query('freeOnly') freeOnly?: string,
  ) {
    return this.aiService.listProviderModels(provider, baseUrl, freeOnly !== 'false');
  }

  @Get('settings')
  @ApiOperation({ summary: 'Get AI settings + system prompt + data context preview' })
  getSettings(@Query('gameId') gameId?: string) {
    return this.aiService.previewContext(gameId);
  }

  @Put('settings')
  @ApiOperation({ summary: 'Update AI settings (system prompt, data context, fallback)' })
  updateSettings(@Body() body: any) {
    return this.aiService.updateSettings(body);
  }
}
