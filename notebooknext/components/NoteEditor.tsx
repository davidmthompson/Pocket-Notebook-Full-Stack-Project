"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  NOTE_COLORS,
  createNote,
  deleteNote,
  deletePhoto,
  updateNote,
  uploadPhoto,
  type Note,
  type NoteColor,
} from "@/lib/notes";
import { COLOR_CLASSES, colorLabel } from "@/lib/noteColors";
import { useNotePhoto } from "@/lib/useNotePhoto";
import { CloseIcon, ImageIcon } from "@/components/icons";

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
// Same types the API accepts (the API checks them again from the file's bytes).
const PHOTO_TYPES = "image/jpeg,image/png,image/webp";

// The create/edit modal shown over the notes grid, on the note's colour.
export default function NoteEditor({ note, onClose, onChanged }: NoteEditorProps) {
  const initialTitle = note?.title ?? "";
  const initialContent = note?.content ?? "";
  // New notes start gray, like the API's default.
  const initialColor: NoteColor = note?.color ?? "gray";
  const initialPinned = note?.pinned ?? false;

  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [color, setColor] = useState<NoteColor>(initialColor);
  const [pinned, setPinned] = useState(initialPinned);
  // A photo picked but not uploaded yet, with a local preview URL.
  const [newPhoto, setNewPhoto] = useState<{ file: File; url: string } | null>(null);
  // True after "Remove": the note's current photo is deleted on Save.
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState<Confirming>(null);
  // Set if a new note was created but its photo upload failed: Save again
  // then updates this note instead of creating a second one.
  const [createdNote, setCreatedNote] = useState<Note | null>(null);

  const fileInput = useRef<HTMLInputElement>(null);
  const existingPhotoUrl = useNotePhoto(note);
  const colors = COLOR_CLASSES[color];

  // What the photo area shows: the picked photo, else the saved one (unless removed).
  const hasPhoto = newPhoto !== null || (Boolean(note?.hasPhoto) && !removePhoto);
  const photoUrl = newPhoto?.url ?? (removePhoto ? null : existingPhotoUrl);

  // Frees the preview's memory when it's replaced or the editor closes.
  useEffect(() => {
    return () => {
      if (newPhoto) URL.revokeObjectURL(newPhoto.url);
    };
  }, [newPhoto]);

  // Unsaved changes = anything differs from what the editor opened with.
  const isDirty =
    title !== initialTitle ||
    content !== initialContent ||
    color !== initialColor ||
    pinned !== initialPinned ||
    newPhoto !== null ||
    removePhoto;
  const canSave = title.trim() !== "" && !saving;

  // Closing after a half-finished save (note created, photo failed) still
  // reloads the list, because the note now exists.
  function close() {
    if (createdNote) onChanged();
    else onClose();
  }

  // Every way of closing goes through here, so unsaved changes are never lost silently.
  function requestClose() {
    if (saving) return;
    if (isDirty) {
      setConfirming("discard");
    } else {
      close();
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

  // A photo was picked: show it now, upload it on Save.
  function handlePhotoPicked(file: File | undefined) {
    if (!file) return;
    setNewPhoto({ file, url: URL.createObjectURL(file) });
    setRemovePhoto(false);
  }

  // Remove: drop a picked photo, and delete the saved one on Save.
  function handleRemovePhoto() {
    setNewPhoto(null);
    setRemovePhoto(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError("");

    // Step 1: the note's fields.
    let saved: Note;
    try {
      const input = { title: title.trim(), content, color, pinned };
      const existing = note ?? createdNote;
      saved = existing ? await updateNote(existing.id, input) : await createNote(input);
      if (!note) setCreatedNote(saved);
    } catch (err) {
      // Stay open so nothing the user typed is lost.
      setError(err instanceof Error ? err.message : "Couldn't save the note.");
      setSaving(false);
      return;
    }

    // Step 2: the photo (a separate request, after the note exists).
    try {
      if (newPhoto) {
        await uploadPhoto(saved.id, newPhoto.file);
      } else if (removePhoto && note?.hasPhoto) {
        await deletePhoto(saved.id);
      }
      onChanged();
    } catch (err) {
      const reason = err instanceof Error ? err.message : "unknown error";
      setError(`The note was saved, but the photo wasn't: ${reason}`);
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!note) return;
    setSaving(true);
    setError("");
    try {
      // The API also deletes the note's photo.
      await deleteNote(note.id);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete the note.");
      setConfirming(null);
      setSaving(false);
    }
  }

  return (
    // The dark backdrop. overflow-y-auto: a tall editor scrolls on small screens.
    <div className="fixed inset-0 z-50 overflow-y-auto bg-gray-900/50">
      {/* Clicking here (outside the modal, not inside it) tries to close. */}
      <div
        className="flex min-h-full items-center justify-center p-4"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) requestClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="note-editor-heading"
          className={`relative w-full max-w-2xl overflow-hidden rounded-3xl shadow-xl ${colors.card}`}
        >
          <h2 id="note-editor-heading" className="sr-only">
            {note ? "Edit note" : "New note"}
          </h2>

          {/* Photo area: the photo (or a placeholder icon) with its buttons. */}
          <div className={`relative flex h-56 items-center justify-center ${colors.photo}`}>
            {hasPhoto && photoUrl ? (
              // A blob: URL, so next/image doesn't fit.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <ImageIcon className="h-16 w-16 text-gray-600/70" />
            )}

            <button
              type="button"
              onClick={requestClose}
              aria-label="Close"
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-900 shadow-sm hover:bg-gray-50"
            >
              <CloseIcon className="h-5 w-5" />
            </button>

            <div className="absolute bottom-4 right-4 flex gap-2">
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={saving}
                className="rounded-xl bg-white px-4 py-2 font-semibold text-gray-900 shadow-sm hover:bg-gray-50"
              >
                {hasPhoto ? "Change photo" : "Add photo"}
              </button>
              {hasPhoto && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  disabled={saving}
                  className="rounded-xl bg-white px-4 py-2 font-semibold text-red-700 shadow-sm hover:bg-gray-50"
                >
                  Remove
                </button>
              )}
            </div>

            {/* Hidden file input; the buttons above open it. Clearing value
                lets the same file be picked again after Remove. */}
            <input
              ref={fileInput}
              type="file"
              accept={PHOTO_TYPES}
              className="hidden"
              onChange={(e) => {
                handlePhotoPicked(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>

          <form onSubmit={handleSave} className="flex flex-col p-6 sm:p-8">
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
              className="mt-2 rounded-xl border border-black/10 bg-white/60 px-4 py-3 font-display text-2xl font-bold text-gray-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />

            <label htmlFor="note-content" className="mt-6 text-sm font-semibold text-gray-700">
              Note
            </label>
            <textarea
              id="note-content"
              rows={5}
              maxLength={MAX_CONTENT}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your note…"
              className="mt-2 resize-y rounded-xl border border-black/10 bg-white/60 px-4 py-3 text-lg text-gray-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />

            {/* Colour swatches and the Pinned switch. */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span id="note-color-label" className="text-sm font-semibold text-gray-700">
                  Color
                </span>
                {/* radiogroup: screen readers announce "Blue, selected" etc. */}
                <div role="radiogroup" aria-labelledby="note-color-label" className="flex gap-2">
                  {NOTE_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={color === c}
                      aria-label={colorLabel(c)}
                      onClick={() => setColor(c)}
                      className={`h-10 w-10 rounded-full border ${COLOR_CLASSES[c].swatch} ${
                        color === c ? "border-[3px] border-gray-900" : ""
                      }`}
                    />
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-3 font-semibold text-gray-900">
                Pinned
                {/* role="switch": a toggle that's announced as on/off. */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={pinned}
                  onClick={() => setPinned(!pinned)}
                  className={`relative h-8 w-14 rounded-full transition ${pinned ? "bg-indigo-700" : "bg-gray-300"}`}
                >
                  <span
                    className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
                      pinned ? "left-7" : "left-1"
                    }`}
                  />
                </button>
              </label>
            </div>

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
                      className="rounded-xl border border-gray-400 px-5 py-2.5 font-semibold text-gray-900 hover:bg-white/50"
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
                      className="rounded-xl border border-gray-400 px-5 py-2.5 font-semibold text-gray-900 hover:bg-white/50"
                    >
                      Keep editing
                    </button>
                    <button
                      type="button"
                      onClick={close}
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
                      className="rounded-xl border border-gray-400 px-5 py-2.5 font-semibold text-gray-900 hover:bg-white/50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!canSave}
                      className="rounded-xl bg-indigo-700 px-6 py-2.5 font-semibold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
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
    </div>
  );
}
