import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateNoteDto, UpdateNoteDto } from './note.dto.js';

// Tests the DTO rules the same way the global ValidationPipe in main.ts uses them:
// plainToInstance runs the @Transform (trim), then validate checks the decorators
// with the same whitelist options.
async function errorsFor(dto: typeof CreateNoteDto | typeof UpdateNoteDto, body: object) {
  const instance = plainToInstance(dto, body);
  const errors = await validate(instance, { whitelist: true, forbidNonWhitelisted: true });
  // The names of the fields that failed, e.g. ['title'].
  return errors.map((e) => e.property);
}

describe('CreateNoteDto', () => {
  it('accepts a title and content', async () => {
    expect(await errorsFor(CreateNoteDto, { title: 'Hi', content: 'Body' })).toEqual([]);
  });

  it('accepts a title without content (content is optional)', async () => {
    expect(await errorsFor(CreateNoteDto, { title: 'Hi' })).toEqual([]);
  });

  it('trims the title', () => {
    expect(plainToInstance(CreateNoteDto, { title: '  Hi  ' }).title).toBe('Hi');
  });

  it.each([
    ['missing', {}],
    ['empty', { title: '' }],
    ['only spaces', { title: '   ' }],
    ['null', { title: null }],
    ['a number', { title: 42 }],
    ['longer than 200 characters', { title: 'a'.repeat(201) }],
  ])('rejects a title that is %s', async (_case, body) => {
    expect(await errorsFor(CreateNoteDto, body)).toContain('title');
  });

  it('accepts a title of exactly 200 characters', async () => {
    expect(await errorsFor(CreateNoteDto, { title: 'a'.repeat(200) })).toEqual([]);
  });

  it.each([
    ['null', { title: 'Hi', content: null }],
    ['a number', { title: 'Hi', content: 5 }],
    ['longer than 10000 characters', { title: 'Hi', content: 'a'.repeat(10001) }],
  ])('rejects content that is %s', async (_case, body) => {
    expect(await errorsFor(CreateNoteDto, body)).toContain('content');
  });

  it('rejects an owner in the body (the owner comes from the token)', async () => {
    expect(await errorsFor(CreateNoteDto, { title: 'Hi', owner: 'someone-else' })).toContain('owner');
  });
});

describe('UpdateNoteDto', () => {
  it('accepts an empty body (nothing to change)', async () => {
    expect(await errorsFor(UpdateNoteDto, {})).toEqual([]);
  });

  it('accepts only a title, or only content', async () => {
    expect(await errorsFor(UpdateNoteDto, { title: 'New' })).toEqual([]);
    expect(await errorsFor(UpdateNoteDto, { content: 'New' })).toEqual([]);
  });

  it.each([
    ['only spaces', { title: '   ' }],
    ['null', { title: null }],
    ['longer than 200 characters', { title: 'a'.repeat(201) }],
  ])('rejects a title that is %s', async (_case, body) => {
    expect(await errorsFor(UpdateNoteDto, body)).toContain('title');
  });

  it('rejects null content', async () => {
    expect(await errorsFor(UpdateNoteDto, { content: null })).toContain('content');
  });

  it('rejects an owner in the body', async () => {
    expect(await errorsFor(UpdateNoteDto, { owner: 'someone-else' })).toContain('owner');
  });
});
