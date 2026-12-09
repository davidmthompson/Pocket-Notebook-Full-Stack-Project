//
//  APIClient.swift
//  NotebookiOS
//
//  Calls the NestJS API with the logged-in user's Firebase ID token
//  (the iOS version of fetchWithAuth in the web app's lib/api.ts).
//

import Foundation
import FirebaseAuth

enum APIClient {
    // The Simulator shares the Mac's network, so localhost reaches the API.
    // Change this when the API is deployed.
    static let baseURL = URL(string: "http://localhost:3001")!

    enum APIError: Error {
        case notLoggedIn
    }

    // Sends a request to `path` with "Authorization: Bearer <ID token>".
    // `method` defaults to GET; `body` is sent for POST/PATCH/PUT. `contentType`
    // says what the body is: JSON by default, multipart/form-data for photo uploads.
    // Returns the body and the HTTP response so the caller can check the status code.
    static func fetchWithAuth(
        path: String,
        method: String = "GET",
        body: Data? = nil,
        contentType: String = "application/json"
    ) async throws -> (Data, HTTPURLResponse) {
        guard let user = Auth.auth().currentUser else {
            throw APIError.notLoggedIn
        }
        // Firebase returns a cached token, or a fresh one if it has expired (after 1 hour).
        let token = try await user.getIDToken()

        var request = URLRequest(url: baseURL.appending(path: path))
        request.httpMethod = method
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        if let body {
            // Tells Nest how to parse the body (otherwise the DTO sees nothing).
            request.setValue(contentType, forHTTPHeaderField: "Content-Type")
            request.httpBody = body
        }

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let httpResponse = response as? HTTPURLResponse else {
            throw URLError(.badServerResponse)
        }
        return (data, httpResponse)
    }
}
