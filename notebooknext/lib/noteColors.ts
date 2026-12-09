import type { NoteColor } from "@/lib/notes";

// Tailwind classes for each note colour, taken from the designs.
// card: the card/editor background. photo: the darker area behind a photo.
// swatch: the circle in the editor's colour picker.
// Written out in full because Tailwind only generates classes it finds as
// complete strings in the source (so no `bg-[${hex}]`).
export const COLOR_CLASSES: Record<NoteColor, { card: string; photo: string; swatch: string }> = {
  yellow: { card: "bg-[#FBEDB3]", photo: "bg-[#EADBA0]", swatch: "bg-[#FBEDB3] border-[#E2CF7E]" },
  blue: { card: "bg-[#CFE2FB]", photo: "bg-[#B9CBE6]", swatch: "bg-[#CFE2FB] border-[#A9C2E6]" },
  green: { card: "bg-[#D3F0DC]", photo: "bg-[#BFDBC8]", swatch: "bg-[#D3F0DC] border-[#A8D2B5]" },
  pink: { card: "bg-[#F9D6E1]", photo: "bg-[#E6C2CE]", swatch: "bg-[#F9D6E1] border-[#E5AFC0]" },
  gray: { card: "bg-[#E6E7EA]", photo: "bg-[#D2D4D8]", swatch: "bg-[#E6E7EA] border-[#C5C7CC]" },
};

// Names for screen readers ("Blue", …).
export function colorLabel(color: NoteColor): string {
  return color[0].toUpperCase() + color.slice(1);
}
