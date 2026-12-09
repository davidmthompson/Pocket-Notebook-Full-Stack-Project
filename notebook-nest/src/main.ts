import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Validates every @Body() typed with a DTO class (400 on invalid data).
  // whitelist: drop fields the DTO doesn't declare.
  // forbidNonWhitelisted: answer 400 instead of silently dropping them, so a
  //   body with `owner` (or a typo like `tilte`) is rejected.
  // transform: the handler gets the DTO instance, so the trimmed title is used.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Allow the Next.js web app to call this API from the browser.
  // Only this exact origin (scheme + host + port) is allowed, not every site (*).
  // Set CORS_ORIGIN to the real web domain when deploying.
  app.enableCors({
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
  });

  // 3001, so the API doesn't clash with the Next.js dev server on 3000.
  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
