//
//  NoteEditor.swift
//  NotebookiOS
//
//  Create or edit one note, on the note's colour. "< Notes" saves automatically
//  (if something changed), including colour, pinned and the photo; the trash
//  icon deletes after a confirmation.
//

import SwiftUI
import PhotosUI  // PhotosPicker

struct NoteEditor: View {
    // nil = a new note.
    let note: Note?

    // dismiss() pops this screen off the NavigationStack.
    @Environment(\.dismiss) private var dismiss

    @State private var title: String
    @State private var content: String
    @State private var color: NoteColor
    @State private var pinned: Bool
    // What PhotosPicker selected; loaded into newPhoto in onChange.
    @State private var pickerItem: PhotosPickerItem?
    // A photo picked but not uploaded yet (uploaded on "< Notes").
    @State private var newPhoto: UIImage?
    // True after "Remove": the note's saved photo is deleted on "< Notes".
    @State private var removePhoto = false
    // True while a save or delete request is running (disables the buttons).
    @State private var busy = false
    // Non-nil shows the "Couldn't save" alert with this message.
    @State private var saveError: String?
    // Non-nil shows the "Couldn't delete" alert with this message.
    @State private var deleteError: String?
    @State private var confirmingDelete = false
    // Set if a new note was created but its photo upload failed: trying again
    // then updates this note instead of creating a second one.
    @State private var createdNote: Note?

    // The fields start with the note's values (new notes: empty, gray, not pinned).
    // State(initialValue:) is how @State gets a starting value from init.
    init(note: Note?) {
        self.note = note
        _title = State(initialValue: note?.title ?? "")
        _content = State(initialValue: note?.content ?? "")
        _color = State(initialValue: note?.color ?? .gray)
        _pinned = State(initialValue: note?.pinned ?? false)
    }

    // Has anything changed since the editor opened?
    private var isDirty: Bool {
        title != (note?.title ?? "")
            || content != (note?.content ?? "")
            || color != (note?.color ?? .gray)
            || pinned != (note?.pinned ?? false)
            || newPhoto != nil
            || removePhoto
    }

    // Is a photo shown: a newly picked one, or the saved one (unless removed)?
    private var hasPhoto: Bool {
        newPhoto != nil || (note?.hasPhoto == true && !removePhoto)
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                photoArea

                // axis: .vertical lets the text wrap onto more lines as you type.
                TextField("Title", text: $title, axis: .vertical)
                    .font(.title)
                    .fontWeight(.bold)

                TextField("Note", text: $content, axis: .vertical)
                    .font(.body)
            }
            .padding()
        }
        // The colour and pinned panel stays at the bottom of the screen.
        .safeAreaInset(edge: .bottom) {
            optionsPanel
        }
        // The whole screen takes the note's colour, behind the bars too.
        .background(color.card.ignoresSafeArea())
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
                }
                .disabled(busy)
            }
            ToolbarItemGroup(placement: .topBarTrailing) {
                // Same as the Pinned toggle below, as in the design.
                Button {
                    pinned.toggle()
                } label: {
                    Image(systemName: pinned ? "pin.fill" : "pin")
                }
                .accessibilityLabel(pinned ? "Unpin note" : "Pin note")
                .disabled(busy)

                // Only an existing note can be deleted.
                if note != nil {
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
        // PhotosPicker only gives an item; load its data into a UIImage.
        .onChange(of: pickerItem) {
            Task { await loadPickedPhoto() }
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

    // The photo (or the placeholder icon) with "Change photo"/"Add photo" and "Remove".
    private var photoArea: some View {
        ZStack(alignment: .bottomTrailing) {
            Group {
                if let newPhoto {
                    Image(uiImage: newPhoto)
                        .resizable()
                        .scaledToFill()
                } else if hasPhoto, let note {
                    NotePhotoView(note: note)
                } else {
                    ZStack {
                        color.photo
                        Image(systemName: "photo")
                            .font(.system(size: 44))
                            .foregroundStyle(.black.opacity(0.4))
                    }
                }
            }
            .frame(height: 220)
            .frame(maxWidth: .infinity)
            .clipShape(RoundedRectangle(cornerRadius: 16))

            HStack(spacing: 8) {
                // matching: .images = only photos, no videos. The system picker
                // needs no photo-library permission.
                PhotosPicker(selection: $pickerItem, matching: .images) {
                    Label(hasPhoto ? "Change photo" : "Add photo", systemImage: "camera")
                        .font(.subheadline)
                        .fontWeight(.semibold)
                        .foregroundStyle(.black)
                        .padding(.horizontal, 14)
                        .padding(.vertical, 8)
                        .background(Color.white, in: Capsule())
                }
                if hasPhoto {
                    Button {
                        newPhoto = nil
                        removePhoto = true
                    } label: {
                        Text("Remove")
                            .font(.subheadline)
                            .fontWeight(.semibold)
                            .foregroundStyle(.red)
                            .padding(.horizontal, 14)
                            .padding(.vertical, 8)
                            .background(Color.white, in: Capsule())
                    }
                }
            }
            .disabled(busy)
            .padding(12)
        }
    }

    // The bottom panel: colour swatches and the Pinned toggle.
    private var optionsPanel: some View {
        VStack(spacing: 0) {
            HStack {
                Text("Color")
                Spacer()
                HStack(spacing: 10) {
                    ForEach(NoteColor.allCases, id: \.self) { option in
                        Button {
                            color = option
                        } label: {
                            Circle()
                                .fill(option.card)
                                // The selected colour gets a thick dark ring.
                                .overlay(
                                    Circle().stroke(
                                        color == option ? Color.black : option.border,
                                        lineWidth: color == option ? 3 : 1
                                    )
                                )
                                .frame(width: 32, height: 32)
                        }
                        .accessibilityLabel(option.label)
                        .accessibilityAddTraits(color == option ? .isSelected : [])
                    }
                }
            }
            .padding()

            Divider()
                .padding(.leading)

            Toggle("Pinned", isOn: $pinned)
                .padding()
        }
        .background(Color.white.opacity(0.7))
        .clipShape(RoundedRectangle(cornerRadius: 16))
        .padding()
        .disabled(busy)
    }

    private func loadPickedPhoto() async {
        guard let item = pickerItem else { return }
        // Data, not Image: we need the bytes to upload later.
        if let data = try? await item.loadTransferable(type: Data.self),
           let image = UIImage(data: data) {
            newPhoto = image
            removePhoto = false
        }
        // Clear it so picking the same photo again still triggers onChange.
        pickerItem = nil
    }

    // "< Notes": save if needed, then go back.
    private func goBack() async {
        // Nothing changed (this also covers a new note where nothing was typed):
        // no API call.
        guard isDirty else {
            dismiss()
            return
        }
        // A new note with only spaces typed and no photo: treat it as nothing typed.
        if note == nil
            && newPhoto == nil
            && title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && content.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            dismiss()
            return
        }

        busy = true
        defer { busy = false }

        // Step 1: the note's fields. The title is trimmed like on the web; an empty
        // title is sent anyway so the API's validation answers ("title should not be empty").
        let input = NoteInput(
            title: title.trimmingCharacters(in: .whitespacesAndNewlines),
            content: content,
            color: color,
            pinned: pinned
        )
        let saved: Note
        do {
            if let existing = note ?? createdNote {
                saved = try await NotesAPI.updateNote(id: existing.id, input)
            } else {
                saved = try await NotesAPI.createNote(input)
                createdNote = saved
            }
        } catch {
            saveError = error.localizedDescription
            return
        }

        // Step 2: the photo (a separate request, after the note exists).
        do {
            if let newPhoto {
                // Always JPEG: iPhone photos are often HEIC, which the API rejects.
                guard let jpeg = newPhoto.jpegData(compressionQuality: 0.8) else {
                    saveError = "The note was saved, but the photo couldn't be converted."
                    return
                }
                _ = try await NotesAPI.uploadPhoto(id: saved.id, jpeg: jpeg)
            } else if removePhoto && note?.hasPhoto == true {
                try await NotesAPI.deletePhoto(id: saved.id)
            }
            // The list refetches when it appears again.
            dismiss()
        } catch {
            saveError = "The note was saved, but the photo wasn't: \(error.localizedDescription)"
        }
    }

    private func deleteNote() async {
        guard let note else { return }
        busy = true
        defer { busy = false }
        do {
            // The API also deletes the note's photo.
            try await NotesAPI.deleteNote(id: note.id)
            dismiss()
        } catch {
            deleteError = error.localizedDescription
        }
    }
}
