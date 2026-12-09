import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import {
  FirebaseAuthGuard,
  type AuthedRequest,
} from '../firebase/firebase-auth.guard.js';
import { CreateNoteDto, UpdateNoteDto } from './dto/note.dto.js';
import { NotesService } from './notes.service.js';

// On the class, so every route below requires a valid Firebase ID token (401
// otherwise). req.user.uid is the verified owner used for every query.
@Controller('notes')
@UseGuards(FirebaseAuthGuard)
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  // POST /notes -> 201 Created (Nest's default for POST)
  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreateNoteDto) {
    return this.notesService.create(req.user.uid, dto);
  }

  // GET /notes -> 200, the user's notes
  @Get()
  findAll(@Req() req: AuthedRequest) {
    return this.notesService.findAll(req.user.uid);
  }

  // ParseObjectIdPipe (from @nestjs/mongoose): 400 if :id isn't a valid
  // MongoDB ObjectId, otherwise turns the string into an ObjectId.
  // GET /notes/:id -> 200
  @Get(':id')
  findOne(
    @Req() req: AuthedRequest,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ) {
    return this.notesService.findOne(req.user.uid, id);
  }

  // PATCH /notes/:id -> 200 with the updated note
  @Patch(':id')
  update(
    @Req() req: AuthedRequest,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
    @Body() dto: UpdateNoteDto,
  ) {
    return this.notesService.update(req.user.uid, id, dto);
  }

  // DELETE /notes/:id -> 204 No Content (no body)
  @Delete(':id')
  @HttpCode(204)
  async remove(
    @Req() req: AuthedRequest,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<void> {
    await this.notesService.remove(req.user.uid, id);
  }
}
