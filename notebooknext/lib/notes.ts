import { fetchWithAuth } from "@/lib/api";

// A note as the API returns it (see notebook-nest/src/notes/schemas/note.schema.ts).
// Dates arrive as ISO strings in JSON.
export type Note = {
  id: string;
  owner: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

// What the editor sends when creating or updating a note.
export type NoteInput = { title: string; content: string };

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

// PATCH /notes/:id -> 200 with the updated note.
export async function updateNote(id: string, input: NoteInput): Promise<Note> {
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
