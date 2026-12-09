//
//  NotesList.swift
//  NotebookiOS
//
//  The logged-in screen: "Notes" title, account menu, + button and a
//  2-column grid of note cards (the iOS version of the web's app/page.tsx).
//

import SwiftUI
import FirebaseAuth  // for user.email (MemberImportVisibility needs the explicit import)

// Which note the editor is open for. note == nil means a new note.
// It's a separate type so "new note" can also be a navigation value.
struct EditorTarget: Hashable {
    let note: Note?
}

struct NotesList: View {
    @Environment(AuthStore.self) private var authStore

    // nil = not loaded yet (shows "Loading notes…").
    @State private var notes: [Note]?
    // nil = no error; otherwise shows "Couldn't load your notes." with Retry.
    @State private var loadError: String?
    // Setting this pushes NoteEditor; the back button sets it to nil again.
    @State private var openNote: EditorTarget?

    // Two equal columns. alignment .top keeps a short card next to a tall one
    // at the top of the row instead of centred.
    private let columns = [
        GridItem(.flexible(), spacing: 16, alignment: .top),
        GridItem(.flexible(), spacing: 16, alignment: .top),
    ]

    var body: some View {
        Group {
            if let loadError {
                ContentUnavailableView {
                    Label("Couldn't load your notes.", systemImage: "exclamationmark.triangle")
                } description: {
                    Text(loadError)
                } actions: {
                    Button("Retry") {
                        Task { await loadNotes() }
                    }
                }
            } else if let notes {
                if notes.isEmpty {
                    ContentUnavailableView {
                        Label("No notes yet", systemImage: "note.text")
                    } actions: {
                        Button("Create your first note") {
                            openNote = EditorTarget(note: nil)
                        }
                    }
                } else {
                    ScrollView {
                        LazyVGrid(columns: columns, spacing: 16) {
                            ForEach(notes) { note in
                                Button {
                                    openNote = EditorTarget(note: note)
                                } label: {
                                    NoteCard(note: note)
                                }
                                // .plain stops the whole card turning blue like a link.
                                .buttonStyle(.plain)
                            }
                        }
                        .padding()
                    }
                }
            } else {
                ProgressView("Loading notes…")
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Notes")
        .toolbar {
            // Account menu: shows who is logged in, and Log out.
            ToolbarItem(placement: .topBarLeading) {
                Menu {
                    Text(authStore.user?.email ?? "")
                    // signOut makes AuthStore's listener set user to nil,
                    // so NotebookiOSApp switches back to Login.
                    Button("Log out", role: .destructive) {
                        try? authStore.signOut()
                    }
                } label: {
                    Image(systemName: "person.crop.circle")
                        // Set on the icon itself: iOS 27 draws toolbar buttons black
                        // and ignores AccentColor there.
                        .foregroundStyle(Color("BrandBlue"))
                }
            }
            ToolbarItem(placement: .topBarTrailing) {
                Button {
                    openNote = EditorTarget(note: nil)
                } label: {
                    Image(systemName: "plus")
                        .foregroundStyle(Color("BrandBlue"))
                }
            }
        }
        .navigationDestination(item: $openNote) { target in
            NoteEditor(note: target.note)
        }
        // .task runs every time the list appears: on first load and each time
        // you come back from the editor, so a save or delete shows up (refetch).
        .task {
            await loadNotes()
        }
    }

    private func loadNotes() async {
        // Clearing the error shows the spinner again on Retry (if nothing is loaded yet).
        loadError = nil
        do {
            notes = try await NotesAPI.getNotes()
        } catch {
            loadError = error.localizedDescription
        }
    }
}

// One white card: title (max 2 lines) and content preview (max 3 lines, ends in "…").
private struct NoteCard: View {
    let note: Note

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(note.title)
                .font(.headline)
                .lineLimit(2)
            if !note.content.isEmpty {
                Text(note.content)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .lineLimit(3)
            }
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .topLeading)
        .background(Color.white)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }
}
