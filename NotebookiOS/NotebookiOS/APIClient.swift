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

    // Sends a GET to `path` with "Authorization: Bearer <ID token>".
    // Returns the body and the HTTP response so the caller can check the status code.
    static func fetchWithAuth(path: String) async throws -> (Data, HTTPURLResponse) {
        guard let user = Auth.auth().currentUser else {
            throw APIError.notLoggedIn
        }
        // Firebase returns a cached token, or a fresh one if it has expired (after 1 hour).
        let token = try await user.getIDToken()

        var request = URLRequest(url: baseURL.appending(path: path))
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let httpResponse = response as? HTTPURLResponse else {
            throw URLError(.badServerResponse)
        }
        return (data, httpResponse)
    }
}
