import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

// timestamps: Mongoose sets createdAt on insert and updatedAt on every save.
// toJSON: how a note looks in API responses: `id` (a virtual copy of _id as a
// string) instead of `_id`, and no `__v` (Mongoose's internal version counter).
@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      delete ret._id;
      return ret;
    },
  },
})
export class Note {
  // The Firebase UID of the user who owns the note. Always set from the
  // verified token, never from the request body. Indexed because every
  // query filters on it.
  @Prop({ required: true, index: true })
  owner: string;

  // The DTOs check these too; the schema limits are a second line of defence.
  @Prop({ required: true, trim: true, maxlength: 200 })
  title: string;

  @Prop({ default: '', maxlength: 10000 })
  content: string;

  // Added by `timestamps: true`; declared here so TypeScript knows about them.
  createdAt: Date;
  updatedAt: Date;
}

export type NoteDocument = HydratedDocument<Note>;
export const NoteSchema = SchemaFactory.createForClass(Note);
