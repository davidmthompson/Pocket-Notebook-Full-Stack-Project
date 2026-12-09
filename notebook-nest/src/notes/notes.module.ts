import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotesController } from './notes.controller.js';
import { NotesService } from './notes.service.js';
import { Note, NoteSchema } from './schemas/note.schema.js';

@Module({
  // Registers the Note model so NotesService can inject it with @InjectModel.
  // MongoDB stores the documents in a "notes" collection.
  imports: [MongooseModule.forFeature([{ name: Note.name, schema: NoteSchema }])],
  controllers: [NotesController],
  providers: [NotesService],
})
export class NotesModule {}
