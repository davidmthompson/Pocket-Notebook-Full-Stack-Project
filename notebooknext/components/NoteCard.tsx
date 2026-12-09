import type { Note } from "@/lib/notes";
import { COLOR_CLASSES } from "@/lib/noteColors";
import { useNotePhoto } from "@/lib/useNotePhoto";
import { ImageIcon, PinIcon } from "@/components/icons";

type NoteCardProps = {
  note: Note;
  // Called when the card is clicked; the notes screen opens the editor.
  onOpen: (note: Note) => void;
  // Called by the pin button; the notes screen PATCHes { pinned } and reloads.
  onTogglePin: (note: Note) => void;
};

// One note in the grid: optional photo on top, then title, pin and a preview,
// on the note's colour.
export default function NoteCard({ note, onOpen, onTogglePin }: NoteCardProps) {
  const colors = COLOR_CLASSES[note.color];
  const photoUrl = useNotePhoto(note);

  return (
    // A <div>, not a <button>: a button can't contain another button (the pin).
    // relative: the pin button is positioned inside it.
    <div className={`relative overflow-hidden rounded-2xl shadow-sm transition hover:shadow-md ${colors.card}`}>
      {/* The main button: opens the editor. Works with Tab + Enter too. */}
      <button
        type="button"
        onClick={() => onOpen(note)}
        className="flex w-full flex-col text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
      >
        {note.hasPhoto && (
          <div className={`flex h-40 w-full items-center justify-center ${colors.photo}`}>
            {photoUrl ? (
              // A blob: URL from useNotePhoto, so next/image (which needs a real URL) doesn't fit.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <ImageIcon className="h-12 w-12 text-gray-600/70" />
            )}
          </div>
        )}
        <div className="p-6">
          {/* pr-10 leaves room for the pin button. line-clamp: 2 lines of title, 3 of content. */}
          <h2 className="pr-10 font-display text-xl font-bold text-gray-900 line-clamp-2 break-words">
            {note.title}
          </h2>
          {note.content && (
            <p className="mt-3 whitespace-pre-line break-words text-gray-700 line-clamp-3">
              {note.content}
            </p>
          )}
        </div>
      </button>

      {/* Pin button, at the right of the title row: below the photo (h-40 = 160px)
          if there is one. Filled = pinned, outline = not pinned. */}
      <button
        type="button"
        onClick={() => onTogglePin(note)}
        aria-label={note.pinned ? "Unpin note" : "Pin note"}
        aria-pressed={note.pinned}
        className={`absolute right-4 rounded-lg p-1.5 text-gray-900 hover:bg-black/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
          note.hasPhoto ? "top-[176px]" : "top-4"
        }`}
      >
        <PinIcon filled={note.pinned} className="h-6 w-6" />
      </button>
    </div>
  );
}
