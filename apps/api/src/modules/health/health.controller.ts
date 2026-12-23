import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { PrismaService } from '../../common/database/prisma.service';
import { RedisService } from '../../common/redis/redis.service';

interface DependencyCheck {
  status: 'up' | 'down';
  latencyMs: number;
}

interface HealthPayload {
  status: 'ok' | 'degraded';
  checks: {
    database: DependencyCheck;
    redis: DependencyCheck;
  };
  timestamp: string;
}

async function runCheck(fn: () => Promise<unknown>, timeoutMs = 2000): Promise<DependencyCheck> {
  const startedAt = Date.now();
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      fn(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);
      }),
    ]);
    return { status: 'up', latencyMs: Date.now() - startedAt };
  } catch {
    return { status: 'down', latencyMs: Date.now() - startedAt };
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Check API, PostgreSQL, and Redis health' })
  @ApiOkResponse({ description: 'All required dependencies are healthy.' })
  @ApiServiceUnavailableResponse({ description: 'One or more required dependencies are down.' })
  async check(@Res() res: Response): Promise<void> {
    const [database, redis] = await Promise.all([
      runCheck(() => this.prisma.ping()),
      runCheck(async () => {
        const reply = await this.redis.ping();
        if (reply !== 'PONG') {
          throw new Error('Unexpected Redis ping response');
        }
      }),
    ]);

    const healthy = database.status === 'up' && redis.status === 'up';
    const payload: HealthPayload = {
      status: healthy ? 'ok' : 'degraded',
      checks: { database, redis },
      timestamp: new Date().toISOString(),
    };

    res.status(healthy ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE).json(payload);
  }
}
