import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types, type Model } from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotesService } from './notes.service.js';
import type { Note } from './schemas/note.schema.js';

// Unit tests for the notes rules: ownership, partial updates, deletes.
// No database: the Mongoose model is replaced by a fake with vi.fn() methods,
// and the service is created directly with `new` (it only needs the model).

const OWNER = 'user-a';
const OTHER_USER = 'user-b';
const ID = new Types.ObjectId();

// A fake note document: the fields plus the two document methods the service calls.
function fakeNote(fields: Partial<Note> = {}) {
  const note = {
    owner: OWNER,
    title: 'Old title',
    content: 'Old content',
    ...fields,
    save: vi.fn(),
    deleteOne: vi.fn(),
  };
  // save() resolves to the document itself, like Mongoose.
  note.save.mockResolvedValue(note);
  return note;
}

describe('NotesService', () => {
  // Mongoose's query methods are chained: findById(id).exec(), find(f).sort(s).exec().
  const exec = vi.fn();
  const sort = vi.fn(() => ({ exec }));
  const model = {
    create: vi.fn(),
    find: vi.fn(() => ({ sort })),
    findById: vi.fn(() => ({ exec })),
  };
  let service: NotesService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new NotesService(model as unknown as Model<Note>);
  });

  describe('create', () => {
    it('saves the owner from the token with the title and content', async () => {
      await service.create(OWNER, { title: 'Hi', content: 'Body' });

      expect(model.create).toHaveBeenCalledWith({ owner: OWNER, title: 'Hi', content: 'Body' });
    });

    it('leaves content undefined when it was not sent, so the schema default applies', async () => {
      await service.create(OWNER, { title: 'Hi' });

      expect(model.create).toHaveBeenCalledWith({ owner: OWNER, title: 'Hi', content: undefined });
    });
  });

  describe('findAll', () => {
    it("only asks for this user's notes, most recently edited first", async () => {
      exec.mockResolvedValue([]);

      await service.findAll(OWNER);

      expect(model.find).toHaveBeenCalledWith({ owner: OWNER });
      expect(sort).toHaveBeenCalledWith({ updatedAt: -1 });
    });
  });

  describe('findOne', () => {
    it('returns the note when it belongs to the user', async () => {
      const note = fakeNote();
      exec.mockResolvedValue(note);

      await expect(service.findOne(OWNER, ID)).resolves.toBe(note);
      expect(model.findById).toHaveBeenCalledWith(ID);
    });

    it('throws 404 when the note does not exist', async () => {
      exec.mockResolvedValue(null);

      await expect(service.findOne(OWNER, ID)).rejects.toThrow(NotFoundException);
    });

    it("throws 403 for another user's note", async () => {
      exec.mockResolvedValue(fakeNote({ owner: OTHER_USER }));

      await expect(service.findOne(OWNER, ID)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('update', () => {
    it('changes only the title when only the title is sent', async () => {
      const note = fakeNote();
      exec.mockResolvedValue(note);

      await service.update(OWNER, ID, { title: 'New title', content: undefined });

      expect(note.title).toBe('New title');
      expect(note.content).toBe('Old content');
      expect(note.save).toHaveBeenCalledOnce();
    });

    it('changes only the content when only the content is sent', async () => {
      const note = fakeNote();
      exec.mockResolvedValue(note);

      await service.update(OWNER, ID, { title: undefined, content: 'New content' });

      expect(note.title).toBe('Old title');
      expect(note.content).toBe('New content');
    });

    it("does not save another user's note", async () => {
      const note = fakeNote({ owner: OTHER_USER });
      exec.mockResolvedValue(note);

      await expect(service.update(OWNER, ID, { title: 'Hacked' })).rejects.toThrow(ForbiddenException);
      expect(note.title).toBe('Old title');
      expect(note.save).not.toHaveBeenCalled();
    });

    it('throws 404 when the note does not exist', async () => {
      exec.mockResolvedValue(null);

      await expect(service.update(OWNER, ID, { title: 'x' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it("deletes the user's own note", async () => {
      const note = fakeNote();
      exec.mockResolvedValue(note);

      await service.remove(OWNER, ID);

      expect(note.deleteOne).toHaveBeenCalledOnce();
    });

    it("does not delete another user's note", async () => {
      const note = fakeNote({ owner: OTHER_USER });
      exec.mockResolvedValue(note);

      await expect(service.remove(OWNER, ID)).rejects.toThrow(ForbiddenException);
      expect(note.deleteOne).not.toHaveBeenCalled();
    });

    it('throws 404 when the note does not exist', async () => {
      exec.mockResolvedValue(null);

      await expect(service.remove(OWNER, ID)).rejects.toThrow(NotFoundException);
    });
  });
});
