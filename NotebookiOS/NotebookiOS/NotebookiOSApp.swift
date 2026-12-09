//
//  NotebookiOSApp.swift
//  NotebookiOS
//
//  Created by Morgan Pritchard on 11/29/26.
//

import SwiftUI
import SwiftData
import FirebaseCore

@main
struct NotebookiOSApp: App {
    var sharedModelContainer: ModelContainer = {
        let schema = Schema([
            Item.self,
        ])
        let modelConfiguration = ModelConfiguration(schema: schema, isStoredInMemoryOnly: false)

        do {
            return try ModelContainer(for: schema, configurations: [modelConfiguration])
        } catch {
            fatalError("Could not create ModelContainer: \(error)")
        }
    }()

    // The one AuthStore for the whole app. @State keeps it alive across redraws.
    @State private var authStore: AuthStore

    init() {
        // Reads GoogleService-Info.plist. It must run before anything touches
        // Auth.auth(), which is why authStore is created here and not with
        // `= AuthStore()` above (that would run before init's body).
        FirebaseApp.configure()
        _authStore = State(initialValue: AuthStore())
    }

    var body: some Scene {
        WindowGroup {
            Group {
                if authStore.user != nil {
                    // NavigationStack so the notes list can push NoteEditor.
                    NavigationStack {
                        NotesList()
                    }
                } else {
                    // NavigationStack so Login can push Register.
                    NavigationStack {
                        Login()
                    }
                }
            }
            // Every view inside can read it with @Environment(AuthStore.self).
            .environment(authStore)
        }
        .modelContainer(sharedModelContainer)
    }
}
