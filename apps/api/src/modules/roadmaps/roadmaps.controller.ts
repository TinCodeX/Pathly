import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../../common/auth/authenticated-request';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { RoadmapDetailQueryDto, RoadmapsQueryDto } from './dto/roadmaps.dto';
import { RoadmapsService } from './roadmaps.service';

@ApiTags('roadmaps')
@Controller('roadmaps')
export class RoadmapsController {
  constructor(private readonly roadmapsService: RoadmapsService) { }

  @Get()
  @ApiOperation({ summary: 'List roadmaps (published for public; drafts visible to editors)' })
  listRoadmaps(@Query() query: RoadmapsQueryDto, @CurrentUser() user?: AuthenticatedUser) {
    return this.roadmapsService.listRoadmaps(query, user);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get roadmap detail and stages by slug' })
  getRoadmap(
    @Param('slug') slug: string,
    @Query() query: RoadmapDetailQueryDto,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    return this.roadmapsService.getRoadmapBySlug(slug, query, user);
  }
}
