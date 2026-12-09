import {
  Body,
  Controller,
  Delete,
  FileTypeValidator,
  Get,
  HttpCode,
  Param,
  ParseFilePipe,
  Patch,
  Post,
  Put,
  Req,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { FileInterceptor } from '@nestjs/platform-express';
import { createReadStream } from 'node:fs';
import { Types } from 'mongoose';
import {
  FirebaseAuthGuard,
  type AuthedRequest,
} from '../firebase/firebase-auth.guard.js';
import { CreateNoteDto, UpdateNoteDto } from './dto/note.dto.js';
import { NotesService, type UploadedPhoto } from './notes.service.js';

// 5 MB. Multer stops reading a bigger file and Nest answers 413 Payload Too Large.
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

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

  // PUT /notes/:id/photo -> 200 with the note (hasPhoto: true).
  // multipart/form-data with the file in the field "photo"; replaces any old photo.
  // FileInterceptor (Multer) keeps the file in memory (file.buffer) up to 5 MB.
  // FileTypeValidator reads the file's first bytes ("magic numbers"), so a PDF
  // renamed to .jpg is still rejected (400). overrideMimeType replaces the
  // type the client claimed with the detected one. No file at all is also 400.
  @Put(':id/photo')
  @UseInterceptors(
    FileInterceptor('photo', {
      limits: { fileSize: MAX_PHOTO_BYTES, files: 1 },
    }),
  )
  setPhoto(
    @Req() req: AuthedRequest,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new FileTypeValidator({
            fileType: /^image\/(jpeg|png|webp)$/,
            overrideMimeType: true,
            // Shown by the apps, so plain words instead of the regex.
            errorMessage: 'Photo must be a JPEG, PNG or WebP image',
          }),
        ],
      }),
    )
    file: UploadedPhoto,
  ) {
    return this.notesService.setPhoto(req.user.uid, id, file);
  }

  // GET /notes/:id/photo -> 200 with the image bytes (404 if the note has none).
  // Same guard and owner check as every other route, so photos stay private.
  @Get(':id/photo')
  async getPhoto(
    @Req() req: AuthedRequest,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<StreamableFile> {
    const { path, type } = await this.notesService.getPhoto(req.user.uid, id);
    return new StreamableFile(createReadStream(path), { type });
  }

  // DELETE /notes/:id/photo -> 204
  @Delete(':id/photo')
  @HttpCode(204)
  async removePhoto(
    @Req() req: AuthedRequest,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<void> {
    await this.notesService.removePhoto(req.user.uid, id);
  }
}
