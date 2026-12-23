import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { API_PREFIX } from '@pathly/shared';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/all-exceptions.filter';
import { requestIdMiddleware } from './common/request-id.middleware';
import { createGlobalValidationPipe } from './common/validation.pipe';
import { getApiEnv } from './config/env';

async function bootstrap(): Promise<void> {
  const env = getApiEnv();
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  app.use(requestIdMiddleware);
  app.setGlobalPrefix(API_PREFIX.replace(/^\//, ''));
  app.useGlobalPipes(createGlobalValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  app.enableCors({
    origin: env.webOrigin,
    credentials: true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Pathly API')
    .setDescription('Pathly R1 backend API specification')
    .setVersion('0.1.0')
    .addCookieAuth(env.sessionCookieName)
    .build();
  const openApiDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, openApiDocument, {
    useGlobalPrefix: true,
    jsonDocumentUrl: 'docs-json',
    swaggerOptions: {
      persistAuthorization: false,
    },
  });

  await app.listen(env.port);
  logger.log(`Pathly API listening on http://localhost:${env.port}${API_PREFIX}`);
  logger.log(`OpenAPI docs at http://localhost:${env.port}${API_PREFIX}/docs`);
}

bootstrap().catch((error) => {
  const logger = new Logger('Bootstrap');
  logger.error(
    `Failed to start Pathly API: ${error instanceof Error ? error.message : 'unknown error'}`,
    error instanceof Error ? error.stack : undefined,
  );
  process.exit(1);
});
