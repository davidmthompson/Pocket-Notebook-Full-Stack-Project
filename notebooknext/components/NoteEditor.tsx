"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createNote, deleteNote, updateNote, type Note } from "@/lib/notes";

type NoteEditorProps = {
  // The note being edited, or null when creating a new one.
  note: Note | null;
  // Close without changes (Cancel, ✕, Escape, clicking outside).
  onClose: () => void;
  // Called after a successful save or delete; the notes screen reloads the list.
  onChanged: () => void;
};

// Which question the footer is asking instead of showing the normal buttons.
type Confirming = null | "delete" | "discard";

// Same limits as the API's DTOs.
const MAX_TITLE = 200;
const MAX_CONTENT = 10000;

// The create/edit modal shown over the notes grid.
export default function NoteEditor({ note, onClose, onChanged }: NoteEditorProps) {
  const initialTitle = note?.title ?? "";
  const initialContent = note?.content ?? "";

  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState<Confirming>(null);

  // Unsaved changes = the fields differ from what the editor opened with.
  const isDirty = title !== initialTitle || content !== initialContent;
  const canSave = title.trim() !== "" && !saving;

  // Every way of closing goes through here, so unsaved changes are never lost silently.
  function requestClose() {
    if (saving) return;
    if (isDirty) {
      setConfirming("discard");
    } else {
      onClose();
    }
  }

  // Escape: first backs out of a confirmation question, otherwise tries to close.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (confirming) setConfirming(null);
      else requestClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError("");
    try {
      const input = { title: title.trim(), content };
      if (note) {
        await updateNote(note.id, input);
      } else {
        await createNote(input);
      }
      onChanged();
    } catch (err) {
      // Stay open so nothing the user typed is lost.
      setError(err instanceof Error ? err.message : "Couldn't save the note.");
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!note) return;
    setSaving(true);
    setError("");
    try {
      await deleteNote(note.id);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete the note.");
      setConfirming(null);
      setSaving(false);
    }
  }

  return (
    // The dark backdrop. Clicking it (but not the modal itself) tries to close.
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="note-editor-heading"
        className="relative w-full max-w-2xl rounded-3xl bg-white p-6 shadow-xl sm:p-8"
      >
        <button
          type="button"
          onClick={requestClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-2xl text-gray-700 hover:bg-gray-100"
        >
          ×
        </button>

        <h2 id="note-editor-heading" className="sr-only">
          {note ? "Edit note" : "New note"}
        </h2>

        <form onSubmit={handleSave} className="flex flex-col">
          <label htmlFor="note-title" className="text-sm font-semibold text-gray-700">
            Title
          </label>
          <input
            id="note-title"
            autoFocus
            required
            maxLength={MAX_TITLE}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="mt-2 rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 font-display text-2xl font-bold text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
          />

          <label htmlFor="note-content" className="mt-6 text-sm font-semibold text-gray-700">
            Note
          </label>
          <textarea
            id="note-content"
            rows={6}
            maxLength={MAX_CONTENT}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your note…"
            className="mt-2 resize-y rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 text-lg text-gray-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
          />

          {error && (
            <p role="alert" className="mt-4 text-red-700">
              {error}
            </p>
          )}

          {/* Footer: normal buttons, or a confirmation question in their place. */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            {confirming === "delete" && (
              <>
                <p className="font-semibold text-gray-900">
                  Delete this note? This can&apos;t be undone.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirming(null)}
                    disabled={saving}
                    className="rounded-xl border border-gray-300 px-5 py-2.5 font-semibold text-gray-900 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={saving}
                    className="rounded-xl bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800 disabled:opacity-60"
                  >
                    {saving ? "Deleting…" : "Delete"}
                  </button>
                </div>
              </>
            )}

            {confirming === "discard" && (
              <>
                <p className="font-semibold text-gray-900">Discard your changes?</p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirming(null)}
                    className="rounded-xl border border-gray-300 px-5 py-2.5 font-semibold text-gray-900 hover:bg-gray-50"
                  >
                    Keep editing
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800"
                  >
                    Discard
                  </button>
                </div>
              </>
            )}

            {confirming === null && (
              <>
                {/* Only existing notes can be deleted; an empty div keeps Save on the right. */}
                {note ? (
                  <button
                    type="button"
                    onClick={() => setConfirming("delete")}
                    disabled={saving}
                    className="px-2 py-2.5 font-semibold text-red-700 hover:text-red-800"
                  >
                    Delete note
                  </button>
                ) : (
                  <div />
                )}
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={requestClose}
                    disabled={saving}
                    className="rounded-xl border border-gray-300 px-5 py-2.5 font-semibold text-gray-900 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!canSave}
                    className="rounded-xl bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? "Saving…" : "Save"}
                  </button>
                </div>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
