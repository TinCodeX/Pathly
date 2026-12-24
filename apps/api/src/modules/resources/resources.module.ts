import { Module } from '@nestjs/common';
import {
  AdminReportsController,
  BookmarksController,
  ResourcesController,
} from './resources.controller';
import { ResourcesService } from './resources.service';

@Module({
  controllers: [ResourcesController, BookmarksController, AdminReportsController],
  providers: [ResourcesService],
  exports: [ResourcesService],
})
export class ResourcesModule {}
