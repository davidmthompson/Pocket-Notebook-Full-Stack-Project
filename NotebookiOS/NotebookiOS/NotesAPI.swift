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

    // PATCH /notes/:id: returns the updated note (200). Generic so it takes a
    // full NoteInput (editor) or just a PinInput (card's pin button).
    static func updateNote(id: String, _ input: some Encodable) async throws -> Note {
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

    // PUT /notes/:id/photo: uploads (or replaces) the photo as multipart/form-data
    // in the field "photo". `jpeg` is JPEG data (the editor converts every photo,
    // because iPhone photos are often HEIC, which the API doesn't accept).
    static func uploadPhoto(id: String, jpeg: Data) async throws -> Note {
        // Multipart: parts separated by a random "boundary" line that can't appear in the data.
        let boundary = "Boundary-\(UUID().uuidString)"
        var body = Data()
        body.append("--\(boundary)\r\n".data(using: .utf8)!)
        body.append("Content-Disposition: form-data; name=\"photo\"; filename=\"photo.jpg\"\r\n".data(using: .utf8)!)
        body.append("Content-Type: image/jpeg\r\n\r\n".data(using: .utf8)!)
        body.append(jpeg)
        body.append("\r\n--\(boundary)--\r\n".data(using: .utf8)!)

        let (data, response) = try await APIClient.fetchWithAuth(
            path: "/notes/\(id)/photo",
            method: "PUT",
            body: body,
            contentType: "multipart/form-data; boundary=\(boundary)"
        )
        try throwIfNotOk(data: data, response: response)
        return try JSONDecoder().decode(Note.self, from: data)
    }

    // DELETE /notes/:id/photo: 204.
    static func deletePhoto(id: String) async throws {
        let (data, response) = try await APIClient.fetchWithAuth(path: "/notes/\(id)/photo", method: "DELETE")
        try throwIfNotOk(data: data, response: response)
    }

    // GET /notes/:id/photo: the image bytes (needs the token, like every route).
    static func getPhoto(id: String) async throws -> Data {
        let (data, response) = try await APIClient.fetchWithAuth(path: "/notes/\(id)/photo")
        try throwIfNotOk(data: data, response: response)
        return data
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
