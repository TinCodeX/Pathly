import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { SessionMiddleware } from './common/auth/session.middleware';
import { DatabaseModule } from './common/database/database.module';
import { RedisModule } from './common/redis/redis.module';
import { HealthModule } from './modules/health/health.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ProfilesModule } from './modules/profiles/profiles.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { RoadmapsModule } from './modules/roadmaps/roadmaps.module';
import { ResourcesModule } from './modules/resources/resources.module';
import { ProgressModule } from './modules/progress/progress.module';
import { AdminAuditModule } from './modules/admin-audit/admin-audit.module';

@Module({
  imports: [
    DatabaseModule,
    RedisModule,
    HealthModule,
    AuthModule,
    UsersModule,
    ProfilesModule,
    CatalogModule,
    RoadmapsModule,
    ResourcesModule,
    ProgressModule,
    AdminAuditModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(SessionMiddleware).forRoutes('*');
  }
}
