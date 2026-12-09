//
//  Note.swift
//  NotebookiOS
//
//  The note JSON the API returns (same shape as the Note type in the web's lib/notes.ts).
//

import Foundation

// The colours a note can have (same list as NOTE_COLORS in the API).
// String raw values = the names in the JSON. CaseIterable: the editor loops over allCases.
enum NoteColor: String, Codable, CaseIterable {
    case yellow, blue, green, pink, gray
}

// Decodable: built from the API's JSON.
// Identifiable: ForEach can loop over notes using `id`.
// Hashable: a note can be used as a navigation value when the editor opens.
struct Note: Decodable, Identifiable, Hashable {
    let id: String
    let owner: String
    let title: String
    let content: String
    let color: NoteColor
    let pinned: Bool
    // Load the picture itself with NotesAPI.getPhoto.
    let hasPhoto: Bool
    // Kept as the ISO strings the API sends; the app doesn't display them yet,
    // and the API already sorts the list by updatedAt.
    let createdAt: String
    let updatedAt: String
}

// What the editor sends for POST /notes and PATCH /notes/:id.
// No owner: the API takes the owner from the ID token, never from the body.
struct NoteInput: Encodable {
    let title: String
    let content: String
    let color: NoteColor
    let pinned: Bool
}

// What the card's pin button sends: PATCH with only { "pinned": … }.
struct PinInput: Encodable {
    let pinned: Bool
}
