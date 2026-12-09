import { fetchWithAuth } from "@/lib/api";

// The colours a note can have (same list as NOTE_COLORS in the API's schema).
export const NOTE_COLORS = ["yellow", "blue", "green", "pink", "gray"] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];

// A note as the API returns it (see notebook-nest/src/notes/schemas/note.schema.ts).
// Dates arrive as ISO strings in JSON. hasPhoto: load it with getPhotoUrl.
export type Note = {
  id: string;
  owner: string;
  title: string;
  content: string;
  color: NoteColor;
  pinned: boolean;
  hasPhoto: boolean;
  createdAt: string;
  updatedAt: string;
};

// What the editor sends when creating a note.
export type NoteInput = { title: string; content: string; color: NoteColor; pinned: boolean };

// Throws if the response isn't 2xx, using the API's error message when there is
// one (Nest sends { message } where message is a string or an array of strings).
async function throwIfNotOk(response: Response): Promise<void> {
  if (response.ok) return;
  let message = `Request failed (${response.status})`;
  try {
    const body = await response.json();
    if (Array.isArray(body.message)) message = body.message.join(", ");
    else if (typeof body.message === "string") message = body.message;
  } catch {
    // The body wasn't JSON; keep the status-code message.
  }
  throw new Error(message);
}

const jsonHeaders = { "Content-Type": "application/json" };

// GET /notes: the logged-in user's notes, most recently edited first.
export async function getNotes(): Promise<Note[]> {
  const response = await fetchWithAuth("/notes");
  await throwIfNotOk(response);
  return response.json();
}

// POST /notes -> 201 with the new note.
export async function createNote(input: NoteInput): Promise<Note> {
  const response = await fetchWithAuth("/notes", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify(input),
  });
  await throwIfNotOk(response);
  return response.json();
}

// PATCH /notes/:id -> 200 with the updated note. Partial: only the fields
// passed change (the card's pin button sends just { pinned }).
export async function updateNote(id: string, input: Partial<NoteInput>): Promise<Note> {
  const response = await fetchWithAuth(`/notes/${id}`, {
    method: "PATCH",
    headers: jsonHeaders,
    body: JSON.stringify(input),
  });
  await throwIfNotOk(response);
  return response.json();
}

// DELETE /notes/:id -> 204 with no body.
export async function deleteNote(id: string): Promise<void> {
  const response = await fetchWithAuth(`/notes/${id}`, { method: "DELETE" });
  await throwIfNotOk(response);
}

// PUT /notes/:id/photo -> 200 with the note. Sent as multipart/form-data with
// the file in the field "photo". No Content-Type header here: the browser sets
// it itself, including the boundary that separates the parts.
export async function uploadPhoto(id: string, file: File): Promise<Note> {
  const form = new FormData();
  form.append("photo", file);
  const response = await fetchWithAuth(`/notes/${id}/photo`, { method: "PUT", body: form });
  await throwIfNotOk(response);
  return response.json();
}

// DELETE /notes/:id/photo -> 204.
export async function deletePhoto(id: string): Promise<void> {
  const response = await fetchWithAuth(`/notes/${id}/photo`, { method: "DELETE" });
  await throwIfNotOk(response);
}

// GET /notes/:id/photo needs the token, which <img src> can't send. So the
// photo is downloaded with fetchWithAuth and turned into a local blob: URL
// that <img> can show. Call URL.revokeObjectURL when it's no longer needed.
export async function getPhotoUrl(id: string): Promise<string> {
  const response = await fetchWithAuth(`/notes/${id}/photo`);
  await throwIfNotOk(response);
  return URL.createObjectURL(await response.blob());
}
