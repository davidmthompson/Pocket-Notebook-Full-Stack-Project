import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

// The colours a note can have. The apps map each name to their own shades.
export const NOTE_COLORS = ['yellow', 'blue', 'green', 'pink', 'gray'] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];

// timestamps: Mongoose sets createdAt on insert and updatedAt on every save.
// toJSON: how a note looks in API responses: `id` (a virtual copy of _id as a
// string) instead of `_id`, and no `__v` (Mongoose's internal version counter).
// The photo's filename stays private: responses only say `hasPhoto`, and the
// apps load the picture from GET /notes/:id/photo.
@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      delete ret._id;
      ret.hasPhoto = Boolean(ret.photo);
      delete ret.photo;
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

  // Notes saved before these fields existed get the defaults when loaded.
  @Prop({ type: String, enum: NOTE_COLORS, default: 'gray' })
  color: NoteColor;

  @Prop({ default: false })
  pinned: boolean;

  // Filename in notebook-nest/uploads/, or null when the note has no photo.
  // Only set by the photo endpoints, never from a request body.
  @Prop({ type: String, default: null })
  photo: string | null;

  // Added by `timestamps: true`; declared here so TypeScript knows about them.
  createdAt: Date;
  updatedAt: Date;
}

export type NoteDocument = HydratedDocument<Note>;
export const NoteSchema = SchemaFactory.createForClass(Note);
