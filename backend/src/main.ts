import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { BigIntSerializerInterceptor } from './common/interceptors/bigint-serializer.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });

  // Enable CORS
  // FRONTEND_ORIGIN may list several sites, comma-separated (e.g. production and preview URLs).
  app.enableCors({
    origin: (process.env.FRONTEND_ORIGIN || 'http://localhost:3000').split(',').map((o) => o.trim()),
    credentials: true,
  });

  // Set global API version prefix
  app.setGlobalPrefix('api/v1');

  // Register global response serializer for BigInt handling
  app.useGlobalInterceptors(new BigIntSerializerInterceptor());

  // Set up validation pipes with automatic whitelist and DTO transformation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Build Swagger OpenAPI documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('The Kharagpur Wala API')
    .setDescription(
      'Creator-business collaboration platform backend. Supports CMS, Inquiry CRM, Campaigns deliverable tracking, Reports, and Official Instagram Graph API syncs.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter your Bearer Access Token',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}/api/v1`);
  console.log(`Swagger documentation is available at: http://localhost:${port}/api/docs`);
}
bootstrap();

