//
//  NotesList.swift
//  NotebookiOS
//
//  The logged-in screen: "Notes" title, account menu, + button, search, and
//  PINNED / NOTES sections of coloured note cards (the iOS version of app/page.tsx).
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
    // What's typed in the search bar. Filtering happens here in the app.
    @State private var query = ""
    // Non-nil shows the "Couldn't change the pin" alert.
    @State private var pinError: String?

    // Two equal columns. alignment .top keeps a short card next to a tall one
    // at the top of the row instead of centred.
    private let columns = [
        GridItem(.flexible(), spacing: 16, alignment: .top),
        GridItem(.flexible(), spacing: 16, alignment: .top),
    ]

    // Notes whose title or content contains the search text (any case).
    private func matching(_ notes: [Note]) -> [Note] {
        let search = query.trimmingCharacters(in: .whitespaces)
        guard !search.isEmpty else { return notes }
        return notes.filter {
            $0.title.localizedCaseInsensitiveContains(search)
                || $0.content.localizedCaseInsensitiveContains(search)
        }
    }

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
                    let shown = matching(notes)
                    if shown.isEmpty {
                        // The system's "No Results for …" screen.
                        ContentUnavailableView.search(text: query)
                    } else {
                        notesGrid(shown)
                    }
                }
            } else {
                ProgressView("Loading notes…")
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Notes")
        // The search bar under the large title, like the design.
        .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always))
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
                }
            }
            ToolbarItem(placement: .topBarTrailing) {
                Button {
                    openNote = EditorTarget(note: nil)
                } label: {
                    Image(systemName: "plus")
                }
            }
        }
        .navigationDestination(item: $openNote) { target in
            NoteEditor(note: target.note)
        }
        .alert(
            "Couldn't change the pin",
            isPresented: Binding(
                get: { pinError != nil },
                set: { if !$0 { pinError = nil } }
            ),
            presenting: pinError
        ) { _ in
            Button("OK", role: .cancel) {}
        } message: { message in
            Text(message)
        }
        // .task runs every time the list appears: on first load and each time
        // you come back from the editor, so a save or delete shows up (refetch).
        .task {
            await loadNotes()
        }
    }

    // PINNED, then NOTES. Without pinned notes there are no headings, just the grid.
    // Each section keeps the API's order (most recently edited first).
    private func notesGrid(_ shown: [Note]) -> some View {
        let pinned = shown.filter { $0.pinned }
        let others = shown.filter { !$0.pinned }
        return ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                if !pinned.isEmpty {
                    sectionHeader("Pinned")
                    grid(pinned)
                    if !others.isEmpty {
                        sectionHeader("Notes")
                            .padding(.top, 12)
                    }
                }
                grid(others)
            }
            .padding()
        }
    }

    private func sectionHeader(_ title: String) -> some View {
        Text(title.uppercased())
            .font(.footnote)
            .fontWeight(.semibold)
            .foregroundStyle(.secondary)
    }

    private func grid(_ list: [Note]) -> some View {
        LazyVGrid(columns: columns, spacing: 16) {
            ForEach(list) { note in
                NoteCard(
                    note: note,
                    onOpen: { openNote = EditorTarget(note: note) },
                    onTogglePin: { Task { await togglePin(note) } }
                )
            }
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

    // The card's pin button: flip pinned on the server, then reload so the
    // note moves to the right section.
    private func togglePin(_ note: Note) async {
        do {
            _ = try await NotesAPI.updateNote(id: note.id, PinInput(pinned: !note.pinned))
            await loadNotes()
        } catch {
            pinError = error.localizedDescription
        }
    }
}

// One card on the note's colour: optional photo on top, then title + pin
// button, then the content preview (max 3 lines, ends in "…").
private struct NoteCard: View {
    let note: Note
    let onOpen: () -> Void
    let onTogglePin: () -> Void

    private let photoHeight: CGFloat = 120

    var body: some View {
        // Two buttons side by side in a ZStack (a Button can't contain another
        // Button): the whole card opens the editor, the pin sits on top of it.
        ZStack(alignment: .topTrailing) {
            Button(action: onOpen) {
                VStack(alignment: .leading, spacing: 0) {
                    if note.hasPhoto {
                        NotePhotoView(note: note)
                            .frame(height: photoHeight)
                            .frame(maxWidth: .infinity)
                    }
                    VStack(alignment: .leading, spacing: 8) {
                        Text(note.title)
                            .font(.headline)
                            .foregroundStyle(.primary)
                            .lineLimit(2)
                            // Room for the pin button.
                            .padding(.trailing, 28)
                        if !note.content.isEmpty {
                            Text(note.content)
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                                .lineLimit(3)
                        }
                    }
                    .padding()
                    .frame(maxWidth: .infinity, alignment: .topLeading)
                }
                .background(note.color.card)
                .clipShape(RoundedRectangle(cornerRadius: 16))
            }
            // .plain stops the whole card turning blue like a link.
            .buttonStyle(.plain)

            // Filled = pinned, outline = not pinned. Below the photo if there is one.
            Button(action: onTogglePin) {
                Image(systemName: note.pinned ? "pin.fill" : "pin")
                    .foregroundStyle(.black)
                    .padding(12)
            }
            .accessibilityLabel(note.pinned ? "Unpin note" : "Pin note")
            .padding(.top, note.hasPhoto ? photoHeight : 0)
        }
    }
}
