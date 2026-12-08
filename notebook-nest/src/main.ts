import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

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
