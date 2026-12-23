import { Module } from '@nestjs/common';
import { BookmarksController, ResourcesController } from './resources.controller';
import { ResourcesService } from './resources.service';

@Module({
  controllers: [ResourcesController, BookmarksController],
  providers: [ResourcesService],
  exports: [ResourcesService],
})
export class ResourcesModule {}
