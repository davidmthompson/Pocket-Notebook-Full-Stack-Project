import { useEffect, useState } from "react";
import { getPhotoUrl, type Note } from "@/lib/notes";

// Loads a note's photo as a blob: URL (null while loading, if it has none,
// or if loading failed). updatedAt is a dependency because uploading a new
// photo saves the note, so a changed photo is downloaded again.
export function useNotePhoto(note: Note | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  const id = note?.id;
  const hasPhoto = note?.hasPhoto ?? false;
  const updatedAt = note?.updatedAt;

  useEffect(() => {
    if (!id || !hasPhoto) return;
    // cancelled: if the note changes before the download finishes, don't show the old photo.
    let cancelled = false;
    let objectUrl: string | null = null;
    getPhotoUrl(id)
      .then((u) => {
        objectUrl = u;
        if (!cancelled) setUrl(u);
        else URL.revokeObjectURL(u);
      })
      .catch(() => {
        // Show the placeholder instead of a broken image.
        if (!cancelled) setUrl(null);
      });
    return () => {
      cancelled = true;
      // Frees the memory the blob used.
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setUrl(null);
    };
  }, [id, hasPhoto, updatedAt]);

  return hasPhoto ? url : null;
}
