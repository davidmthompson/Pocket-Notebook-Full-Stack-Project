import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { NOTE_COLORS, type NoteColor } from '../schemas/note.schema.js';

// Trims spaces from the title so "   " counts as empty. Non-strings are left
// alone so @IsString can reject them with a clear message.
const trim = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

// Body for POST /notes. There is no `owner` field: with forbidNonWhitelisted
// (main.ts), sending one is a 400, and the owner always comes from the token.
export class CreateNoteDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  // Optional, but if it's sent it must be a string (null is rejected).
  // Not @IsOptional(): that skips every rule for null, so null would reach MongoDB.
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(10000)
  content?: string;

  // One of NOTE_COLORS; anything else (or null) is a 400.
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(NOTE_COLORS)
  color?: NoteColor;

  // Must be a real JSON boolean: "true" as a string is a 400.
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  pinned?: boolean;
}

// Body for PATCH /notes/:id: the same rules, but every field may be left out.
// A field that is sent must be valid, and null is rejected.
export class UpdateNoteDto {
  @ValidateIf((_, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(10000)
  content?: string;

  // One of NOTE_COLORS; anything else (or null) is a 400.
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(NOTE_COLORS)
  color?: NoteColor;

  // Must be a real JSON boolean: "true" as a string is a 400.
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  pinned?: boolean;
}
