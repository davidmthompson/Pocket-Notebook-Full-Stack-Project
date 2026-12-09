import type { Note } from "@/lib/notes";

type NoteCardProps = {
  note: Note;
  // Called when the card is clicked; the notes screen opens the editor.
  onOpen: (note: Note) => void;
};

// One note in the grid. Reusable: the notes screen renders one per note from
// the API. Colors, pin and photo are added in later steps.
export default function NoteCard({ note, onOpen }: NoteCardProps) {
  return (
    // A <button>, so the card works with the keyboard (Tab + Enter) as well as the mouse.
    <button
      type="button"
      onClick={() => onOpen(note)}
      className="flex w-full flex-col rounded-2xl border border-gray-200 bg-white p-6 text-left shadow-sm transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      {/* line-clamp keeps every card a similar size: 2 lines of title, 3 of content, then "…" */}
      <h2 className="font-display text-xl font-bold text-gray-900 line-clamp-2 break-words">
        {note.title}
      </h2>
      {note.content && (
        <p className="mt-3 whitespace-pre-line break-words text-gray-700 line-clamp-3">
          {note.content}
        </p>
      )}
    </button>
  );
}
