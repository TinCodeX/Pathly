import { Module } from '@nestjs/common';
import { AuthQueueService } from './auth-queue.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  controllers: [AuthController],
  providers: [AuthService, AuthQueueService],
  exports: [AuthService, AuthQueueService],
})
export class AuthModule { }
