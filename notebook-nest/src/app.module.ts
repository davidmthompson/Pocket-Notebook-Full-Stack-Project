import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { FirebaseModule } from './firebase/firebase.module.js';
import { NotesModule } from './notes/notes.module.js';

@Module({
  imports: [
    // Loads notebook-nest/.env into process.env and provides ConfigService
    // everywhere (isGlobal), so other modules don't have to import it.
    ConfigModule.forRoot({ isGlobal: true }),

    // forRootAsync + ConfigService instead of forRoot({ uri: process.env... }):
    // forRoot's options are read when this file is imported, before .env is loaded.
    // getOrThrow stops the app at startup if MONGODB_URI is missing.
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGODB_URI'),
      }),
    }),

    FirebaseModule,
    NotesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
