import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateNoteDto, UpdateNoteDto } from './dto/note.dto.js';
import { Note, NoteDocument } from './schemas/note.schema.js';

@Injectable()
export class NotesService {
  constructor(
    @InjectModel(Note.name) private readonly noteModel: Model<Note>,
  ) {}

  // Only these three fields are saved; owner comes from the verified token.
  // If content wasn't sent it's undefined, and the schema default "" applies.
  create(owner: string, dto: CreateNoteDto): Promise<NoteDocument> {
    return this.noteModel.create({
      owner,
      title: dto.title,
      content: dto.content,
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
    return note.save();
  }

  async remove(owner: string, id: Types.ObjectId): Promise<void> {
    const note = await this.findOne(owner, id);
    await note.deleteOne();
  }
}
