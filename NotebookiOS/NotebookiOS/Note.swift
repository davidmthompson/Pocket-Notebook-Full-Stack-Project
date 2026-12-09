//
//  Note.swift
//  NotebookiOS
//
//  The note JSON the API returns (same shape as the Note type in the web's lib/notes.ts).
//

import Foundation

// Decodable: built from the API's JSON.
// Identifiable: ForEach can loop over notes using `id`.
// Hashable: a note can be used as a navigation value when the editor opens.
struct Note: Decodable, Identifiable, Hashable {
    let id: String
    let owner: String
    let title: String
    let content: String
    // Kept as the ISO strings the API sends; the app doesn't display them yet,
    // and the API already sorts the list by updatedAt.
    let createdAt: String
    let updatedAt: String
}

// What the app sends for POST /notes and PATCH /notes/:id.
// No owner: the API takes the owner from the ID token, never from the body.
struct NoteInput: Encodable {
    let title: String
    let content: String
}
