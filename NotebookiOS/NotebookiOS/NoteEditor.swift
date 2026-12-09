//
//  NoteEditor.swift
//  NotebookiOS
//
//  Create or edit one note. "< Notes" saves automatically (if something changed);
//  the trash icon deletes after a confirmation.
//

import SwiftUI

struct NoteEditor: View {
    // nil = a new note.
    let note: Note?

    // dismiss() pops this screen off the NavigationStack.
    @Environment(\.dismiss) private var dismiss

    @State private var title: String
    @State private var content: String
    // True while a save or delete request is running (disables the buttons).
    @State private var busy = false
    // Non-nil shows the "Couldn't save" alert with this message.
    @State private var saveError: String?
    // Non-nil shows the "Couldn't delete" alert with this message.
    @State private var deleteError: String?
    @State private var confirmingDelete = false

    // The fields start with the note's values (or empty for a new note).
    // State(initialValue:) is how @State gets a starting value from init.
    init(note: Note?) {
        self.note = note
        _title = State(initialValue: note?.title ?? "")
        _content = State(initialValue: note?.content ?? "")
    }

    // Has anything changed since the editor opened?
    private var isDirty: Bool {
        title != (note?.title ?? "") || content != (note?.content ?? "")
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            // axis: .vertical lets a long title wrap onto more lines.
            TextField("Title", text: $title, axis: .vertical)
                .font(.title2)
                .fontWeight(.bold)

            // TextEditor has no placeholder, so show grey "Note" behind it when empty.
            TextEditor(text: $content)
                .overlay(alignment: .topLeading) {
                    if content.isEmpty {
                        Text("Note")
                            .foregroundStyle(.tertiary)
                            .padding(.top, 8)
                            .padding(.leading, 5)
                            // Taps go through to the TextEditor underneath.
                            .allowsHitTesting(false)
                    }
                }
        }
        .padding()
        // Our own back button replaces the system one, because the system one
        // can't wait for a save or stay on the screen when it fails.
        // (This also turns off swipe-to-go-back, so every exit goes through goBack.)
        .navigationBarBackButtonHidden(true)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                Button {
                    Task { await goBack() }
                } label: {
                    HStack(spacing: 4) {
                        Image(systemName: "chevron.left")
                        Text("Notes")
                    }
                    // Set here: iOS 27 draws toolbar buttons black and ignores AccentColor there.
                    .foregroundStyle(Color("BrandBlue"))
                }
                .disabled(busy)
            }
            // Only an existing note can be deleted.
            if note != nil {
                ToolbarItem(placement: .topBarTrailing) {
                    Button(role: .destructive) {
                        confirmingDelete = true
                    } label: {
                        Image(systemName: "trash")
                            .foregroundStyle(.red)
                    }
                    .disabled(busy)
                }
            }
        }
        .confirmationDialog(
            "Delete this note? This can't be undone.",
            isPresented: $confirmingDelete,
            titleVisibility: .visible
        ) {
            Button("Delete", role: .destructive) {
                Task { await deleteNote() }
            }
            Button("Cancel", role: .cancel) {}
        }
        // Save failed: stay and fix it, or leave without saving.
        .alert(
            "Couldn't save",
            isPresented: Binding(
                get: { saveError != nil },
                set: { if !$0 { saveError = nil } }
            ),
            presenting: saveError
        ) { _ in
            Button("Keep editing", role: .cancel) {}
            Button("Discard changes", role: .destructive) {
                dismiss()
            }
        } message: { message in
            Text(message)
        }
        .alert(
            "Couldn't delete",
            isPresented: Binding(
                get: { deleteError != nil },
                set: { if !$0 { deleteError = nil } }
            ),
            presenting: deleteError
        ) { _ in
            Button("OK", role: .cancel) {}
        } message: { message in
            Text(message)
        }
    }

    // "< Notes": save if needed, then go back.
    private func goBack() async {
        // Nothing changed (this also covers a new note where nothing was typed):
        // no API call.
        guard isDirty else {
            dismiss()
            return
        }
        // A new note with only spaces typed: treat it as nothing typed.
        if note == nil
            && title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && content.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            dismiss()
            return
        }

        busy = true
        defer { busy = false }
        // The title is trimmed like on the web; an empty title is sent anyway
        // so the API's validation answers (400 "title should not be empty").
        let input = NoteInput(
            title: title.trimmingCharacters(in: .whitespacesAndNewlines),
            content: content
        )
        do {
            if let note {
                _ = try await NotesAPI.updateNote(id: note.id, input)
            } else {
                _ = try await NotesAPI.createNote(input)
            }
            // The list refetches when it appears again.
            dismiss()
        } catch {
            saveError = error.localizedDescription
        }
    }

    private func deleteNote() async {
        guard let note else { return }
        busy = true
        defer { busy = false }
        do {
            try await NotesAPI.deleteNote(id: note.id)
            dismiss()
        } catch {
            deleteError = error.localizedDescription
        }
    }
}
