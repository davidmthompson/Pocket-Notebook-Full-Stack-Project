"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { getNotes, updateNote, type Note } from "@/lib/notes";
import NoteCard from "@/components/NoteCard";
import NoteEditor from "@/components/NoteEditor";
import { PlusIcon, SearchIcon } from "@/components/icons";

// Closed, or open on a note (null = creating a new one).
type EditorState = { open: false } | { open: true; note: Note | null };

// The main Pocket Notebook screen: the user's notes as a grid of cards.
export default function NotesPage() {
  const router = useRouter();
  // null until Firebase tells us who is logged in.
  const [user, setUser] = useState<User | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [editor, setEditor] = useState<EditorState>({ open: false });
  // What's typed in the search box. Filtering happens here in the browser.
  const [query, setQuery] = useState("");
  // Shown above the grid if pinning from a card fails.
  const [pinError, setPinError] = useState("");

  // Fetches the notes from the API. Also used by Retry and after every save/delete,
  // so the grid always matches the server (including the updatedAt order).
  async function loadNotes() {
    setLoading(true);
    setLoadError(false);
    try {
      setNotes(await getNotes());
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }

  // Firebase restores a saved login when the page loads, then calls this.
  // Logged in: load the notes. Not logged in (or just logged out): go to /login.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        loadNotes();
      } else {
        router.replace("/login");
      }
    });
    return unsubscribe;
  }, [router]);

  // After a save or delete: close the editor and reload the list.
  function handleChanged() {
    setEditor({ open: false });
    loadNotes();
  }

  // The card's pin button: flip pinned on the server, then reload so the
  // note moves to the right section.
  async function handleTogglePin(note: Note) {
    setPinError("");
    try {
      await updateNote(note.id, { pinned: !note.pinned });
      loadNotes();
    } catch (err) {
      setPinError(err instanceof Error ? err.message : "Couldn't change the pin.");
    }
  }

  // Search: notes whose title or content contains the text (any case).
  const search = query.trim().toLowerCase();
  const matchingNotes = search
    ? notes.filter(
        (n) => n.title.toLowerCase().includes(search) || n.content.toLowerCase().includes(search),
      )
    : notes;
  // Each section keeps the API's order (most recently edited first).
  const pinnedNotes = matchingNotes.filter((n) => n.pinned);
  const otherNotes = matchingNotes.filter((n) => !n.pinned);

  // One grid of cards; used for both sections.
  function renderGrid(list: Note[]) {
    return (
      // More columns on wider screens; items-start lets each card keep its own height.
      <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((note) => (
          <NoteCard
            key={note.id}
            note={note}
            onOpen={(n) => setEditor({ open: true, note: n })}
            onTogglePin={handleTogglePin}
          />
        ))}
      </div>
    );
  }

  // Show nothing while checking, so a logged-out user never sees this page flash.
  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div className="flex shrink-0 items-center gap-3">
            <img src="/pocket-notebook-logo.svg" alt="" className="h-9 w-9" />
            <span className="hidden font-display text-xl font-bold text-gray-900 sm:inline sm:text-2xl">
              Pocket Notebook
            </span>
          </div>
          {/* Search box: filters the notes below as you type. */}
          <div className="relative max-w-xl flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes"
              aria-label="Search notes"
              className="w-full rounded-xl border border-gray-300 bg-gray-50 py-2.5 pl-10 pr-4 text-gray-900 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          <div className="flex shrink-0 items-center gap-4 sm:gap-6">
            <button
              type="button"
              onClick={() => setEditor({ open: true, note: null })}
              className="flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 font-semibold text-white hover:bg-indigo-800 sm:px-5"
            >
              <PlusIcon className="h-5 w-5" />
              <span className="hidden sm:inline">New note</span>
              <span className="sr-only sm:hidden">New note</span>
            </button>
            {/* signOut makes onAuthStateChanged above fire with no user, which redirects to /login */}
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="font-semibold text-indigo-700 hover:text-indigo-800"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
        {loading && notes.length === 0 && <p className="text-gray-600">Loading notes…</p>}

        {!loading && loadError && (
          <div role="alert" className="flex flex-col items-start gap-3">
            <p className="text-red-700">Couldn&apos;t load your notes.</p>
            <button
              type="button"
              onClick={loadNotes}
              className="rounded-xl border border-gray-300 bg-white px-5 py-2.5 font-semibold text-gray-900 hover:bg-gray-50"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !loadError && notes.length === 0 && (
          <div className="flex flex-col items-center gap-4 py-24 text-center">
            <p className="font-display text-2xl font-bold text-gray-900">No notes yet</p>
            <button
              type="button"
              onClick={() => setEditor({ open: true, note: null })}
              className="rounded-xl bg-indigo-700 px-5 py-2.5 font-semibold text-white hover:bg-indigo-800"
            >
              Create your first note
            </button>
          </div>
        )}

        {pinError && (
          <p role="alert" className="mb-6 text-red-700">
            {pinError}
          </p>
        )}

        {!loadError && notes.length > 0 && matchingNotes.length === 0 && (
          <p className="py-24 text-center text-gray-600">No notes match &ldquo;{query.trim()}&rdquo;.</p>
        )}

        {/* PINNED, then NOTES. Without pinned notes there are no headings, just the grid. */}
        {!loadError && pinnedNotes.length > 0 && (
          <>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-600">Pinned</h2>
            {renderGrid(pinnedNotes)}
            {otherNotes.length > 0 && (
              <h2 className="mb-4 mt-10 text-sm font-semibold uppercase tracking-wider text-gray-600">
                Notes
              </h2>
            )}
          </>
        )}
        {!loadError && otherNotes.length > 0 && renderGrid(otherNotes)}
      </main>

      {editor.open && (
        // key: a fresh editor (empty state) for each note opened.
        <NoteEditor
          key={editor.note?.id ?? "new"}
          note={editor.note}
          onClose={() => setEditor({ open: false })}
          onChanged={handleChanged}
        />
      )}
    </div>
  );
}
