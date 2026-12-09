//
//  AuthStore.swift
//  NotebookiOS
//
//  Holds who is logged in, for every screen to read (the iOS version of
//  onAuthStateChanged on the web).
//

import Foundation
import Observation
import FirebaseAuth

// @Observable: SwiftUI redraws any view that reads `user` when it changes.
@Observable
final class AuthStore {
    // Starts as the user Firebase restored from the Keychain (nil if nobody is
    // logged in), so a returning user never sees the Login screen flash first.
    // private(set): views can read it, but only this class changes it.
    private(set) var user: User? = Auth.auth().currentUser

    init() {
        // Firebase calls this whenever someone logs in, registers or logs out.
        // [weak self] avoids a retain cycle between Firebase and this object.
        // The store lives as long as the app, so the listener is never removed.
        _ = Auth.auth().addStateDidChangeListener { [weak self] _, user in
            self?.user = user
        }
    }

    // On success the listener above updates `user`; these don't set it themselves.
    func signIn(email: String, password: String) async throws {
        try await Auth.auth().signIn(withEmail: email, password: password)
    }

    // createUser also logs the new user in, like createUserWithEmailAndPassword on the web.
    func register(email: String, password: String) async throws {
        try await Auth.auth().createUser(withEmail: email, password: password)
    }

    func signOut() throws {
        try Auth.auth().signOut()
    }

    // Turns a Firebase error into the same messages the web app shows.
    static func message(for error: Error) -> String {
        let nsError = error as NSError
        guard nsError.domain == AuthErrorDomain,
              let code = AuthErrorCode(rawValue: nsError.code) else {
            return "Something went wrong. Please try again."
        }

        switch code {
        case .invalidCredential, .userNotFound, .wrongPassword:
            return "Wrong email or password."
        case .emailAlreadyInUse:
            return "An account with this email already exists."
        case .invalidEmail:
            return "Please enter a valid email address."
        case .weakPassword:
            return "Password must be at least 6 characters."
        case .tooManyRequests:
            return "Too many attempts. Try again later."
        case .networkError:
            return "Network error. Check your connection."
        default:
            return "Something went wrong. Please try again."
        }
    }
}
