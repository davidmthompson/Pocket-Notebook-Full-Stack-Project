import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Model, Types } from 'mongoose';
import { CreateNoteDto, UpdateNoteDto } from './dto/note.dto.js';
import { Note, NoteDocument } from './schemas/note.schema.js';

// Photos are saved here (relative to where the API is started, i.e. notebook-nest/).
// The folder is gitignored.
export const UPLOAD_DIR = join(process.cwd(), 'uploads');

// The photo types the API accepts, and the file extension used for each.
// The controller checks the type from the file's bytes before it gets here.
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// The parts of Multer's uploaded file that we use (so we don't need @types/multer).
export interface UploadedPhoto {
  buffer: Buffer;
  mimetype: string;
}

@Injectable()
export class NotesService {
  constructor(
    @InjectModel(Note.name) private readonly noteModel: Model<Note>,
  ) {}

  // Only these fields are saved; owner comes from the verified token.
  // A field that wasn't sent is undefined, and the schema default applies
  // (content "", color "gray", pinned false).
  create(owner: string, dto: CreateNoteDto): Promise<NoteDocument> {
    return this.noteModel.create({
      owner,
      title: dto.title,
      content: dto.content,
      color: dto.color,
      pinned: dto.pinned,
    });
  }

  // Only this user's notes, most recently edited first.
  findAll(owner: string): Promise<NoteDocument[]> {
    return this.noteModel.find({ owner }).sort({ updatedAt: -1 }).exec();
  }

  // 404 if no note has this id; 403 if it exists but belongs to someone else.
  // update and remove go through here, so they get the same checks.
  async findOne(owner: string, id: Types.ObjectId): Promise<NoteDocument> {
    const note = await this.noteModel.findById(id).exec();
    if (!note) {
      throw new NotFoundException('Note not found');
    }
    if (note.owner !== owner) {
      throw new ForbiddenException('You do not have access to this note');
    }
    return note;
  }

  // Only the fields that were sent change. save() runs the schema validators
  // and updates updatedAt.
  async update(
    owner: string,
    id: Types.ObjectId,
    dto: UpdateNoteDto,
  ): Promise<NoteDocument> {
    const note = await this.findOne(owner, id);
    // Only copy fields that were sent. The DTO instance has every declared
    // field (set to undefined if missing), so note.set(dto) would clear them.
    if (dto.title !== undefined) note.title = dto.title;
    if (dto.content !== undefined) note.content = dto.content;
    if (dto.color !== undefined) note.color = dto.color;
    if (dto.pinned !== undefined) note.pinned = dto.pinned;
    return note.save();
  }

  // Deleting a note also deletes its photo file.
  async remove(owner: string, id: Types.ObjectId): Promise<void> {
    const note = await this.findOne(owner, id);
    const photo = note.photo;
    await note.deleteOne();
    if (photo) await this.deleteFile(photo);
  }

  // Saves the photo under a random name (never the uploaded filename, which the
  // client controls) and replaces the note's old photo, if any.
  async setPhoto(
    owner: string,
    id: Types.ObjectId,
    file: UploadedPhoto,
  ): Promise<NoteDocument> {
    const note = await this.findOne(owner, id);
    const filename = `${randomUUID()}.${EXTENSIONS[file.mimetype]}`;
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(join(UPLOAD_DIR, filename), file.buffer);

    const oldPhoto = note.photo;
    note.photo = filename;
    await note.save();
    // Deleted only after the note points at the new file.
    if (oldPhoto) await this.deleteFile(oldPhoto);
    return note;
  }

  // Where the note's photo is on disk and its content type, for GET /notes/:id/photo.
  async getPhoto(
    owner: string,
    id: Types.ObjectId,
  ): Promise<{ path: string; type: string }> {
    const note = await this.findOne(owner, id);
    if (!note.photo) {
      throw new NotFoundException('This note has no photo');
    }
    const extension = note.photo.split('.').pop();
    const type =
      Object.keys(EXTENSIONS).find((t) => EXTENSIONS[t] === extension) ??
      'application/octet-stream';
    return { path: join(UPLOAD_DIR, note.photo), type };
  }

  // Removing a photo that isn't there is fine (nothing to do).
  async removePhoto(owner: string, id: Types.ObjectId): Promise<void> {
    const note = await this.findOne(owner, id);
    const photo = note.photo;
    if (!photo) return;
    note.photo = null;
    await note.save();
    await this.deleteFile(photo);
  }

  // force: no error if the file is already gone.
  private async deleteFile(filename: string): Promise<void> {
    await rm(join(UPLOAD_DIR, filename), { force: true });
  }
}
