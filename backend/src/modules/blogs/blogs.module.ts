import { Module } from '@nestjs/common';
import { BlogsService } from './blogs.service';
import { BlogsController } from './blogs.controller';
import { CommentsController } from './comments.controller';
import { AiBlogResearchService } from './ai-blog-research.service';

@Module({
  controllers: [BlogsController, CommentsController],
  providers: [BlogsService, AiBlogResearchService],
  exports: [BlogsService, AiBlogResearchService],
})
export class BlogsModule {}

