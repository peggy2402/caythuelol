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
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ReqUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../database/schemas/User';
import { MarketingService } from './marketing.service';

@ApiTags('Admin Marketing')
@Controller('admin/marketing')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth()
export class MarketingController {
  constructor(private readonly marketingService: MarketingService) {}

  @Get('channels')
  @ApiOperation({ summary: 'Get social channel connection status (masked)' })
  async getChannels() {
    return {
      success: true,
      channels: await this.marketingService.getChannelsStatus(),
    };
  }

  @Put('channels')
  @ApiOperation({ summary: 'Update encrypted social channel credentials' })
  async updateChannels(@Body() body: any) {
    return this.marketingService.updateChannels(body);
  }

  @Post('channels/:platform/test')
  @ApiOperation({ summary: 'Test live API connectivity for a social platform' })
  async testChannel(@Param('platform') platform: string) {
    return this.marketingService.testChannelConnection(platform);
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 80 * 1024 * 1024 },
    }),
  )
  @ApiOperation({ summary: 'Upload marketing video (.mp4) or image to Cloudinary' })
  async uploadMedia(
    @UploadedFile() file: { buffer: Buffer; mimetype: string; size: number; originalname?: string },
  ) {
    return this.marketingService.uploadMedia(file);
  }

  @Get('posts')
  @ApiOperation({ summary: 'List scheduled and published social marketing posts' })
  async listPosts(@Query('status') status?: string) {
    return this.marketingService.listPosts(status);
  }

  @Post('posts')
  @ApiOperation({ summary: 'Create, schedule, or immediately publish a social post' })
  async createPost(@Body() body: any, @ReqUser() admin?: any) {
    return this.marketingService.createPost(body, admin?.userId);
  }

  @Patch('posts/:id')
  @ApiOperation({ summary: 'Update a draft or scheduled social post' })
  async updatePost(@Param('id') id: string, @Body() body: any) {
    return this.marketingService.updatePost(id, body);
  }

  @Delete('posts/:id')
  @ApiOperation({ summary: 'Delete a social post' })
  async deletePost(@Param('id') id: string) {
    return this.marketingService.deletePost(id);
  }

  @Post('posts/:id/publish')
  @ApiOperation({ summary: 'Publish or retry failed platforms immediately' })
  async publishNow(@Param('id') id: string) {
    return this.marketingService.publishPostNow(id);
  }
}
