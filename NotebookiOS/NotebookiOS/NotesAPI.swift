//
//  NotesAPI.swift
//  NotebookiOS
//
//  The four note calls, built on APIClient.fetchWithAuth
//  (the iOS version of the web's lib/notes.ts).
//

import Foundation

enum NotesAPI {
    // An error with the message the API sent back, e.g. "title should not be empty".
    // LocalizedError makes error.localizedDescription return that message.
    struct RequestFailed: LocalizedError {
        let message: String
        var errorDescription: String? { message }
    }

    // GET /notes: the logged-in user's notes, newest edited first.
    static func getNotes() async throws -> [Note] {
        let (data, response) = try await APIClient.fetchWithAuth(path: "/notes")
        try throwIfNotOk(data: data, response: response)
        return try JSONDecoder().decode([Note].self, from: data)
    }

    // POST /notes: returns the created note (201).
    static func createNote(_ input: NoteInput) async throws -> Note {
        let body = try JSONEncoder().encode(input)
        let (data, response) = try await APIClient.fetchWithAuth(path: "/notes", method: "POST", body: body)
        try throwIfNotOk(data: data, response: response)
        return try JSONDecoder().decode(Note.self, from: data)
    }

    // PATCH /notes/:id: returns the updated note (200).
    static func updateNote(id: String, _ input: NoteInput) async throws -> Note {
        let body = try JSONEncoder().encode(input)
        let (data, response) = try await APIClient.fetchWithAuth(path: "/notes/\(id)", method: "PATCH", body: body)
        try throwIfNotOk(data: data, response: response)
        return try JSONDecoder().decode(Note.self, from: data)
    }

    // DELETE /notes/:id: 204 with an empty body, so nothing to decode.
    static func deleteNote(id: String) async throws {
        let (data, response) = try await APIClient.fetchWithAuth(path: "/notes/\(id)", method: "DELETE")
        try throwIfNotOk(data: data, response: response)
    }

    // Throws RequestFailed for any non-2xx status. Nest errors look like
    // { "message": "Note not found" } or, from the ValidationPipe,
    // { "message": ["title should not be empty"] }, so both shapes are handled.
    private static func throwIfNotOk(data: Data, response: HTTPURLResponse) throws {
        guard !(200..<300).contains(response.statusCode) else { return }

        let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
        if let message = json?["message"] as? String {
            throw RequestFailed(message: message)
        } else if let messages = json?["message"] as? [String] {
            throw RequestFailed(message: messages.joined(separator: ", "))
        } else {
            throw RequestFailed(message: "Request failed (\(response.statusCode))")
        }
    }
}
