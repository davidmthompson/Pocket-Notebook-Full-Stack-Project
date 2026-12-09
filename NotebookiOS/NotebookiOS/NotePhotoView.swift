//
//  NotePhotoView.swift
//  NotebookiOS
//
//  Shows a note's saved photo, downloaded with the token from GET /notes/:id/photo.
//  Used by the cards and the editor (the iOS version of the web's useNotePhoto).
//

import SwiftUI

struct NotePhotoView: View {
    let note: Note

    @State private var image: UIImage?

    var body: some View {
        ZStack {
            note.color.photo
            if let image {
                Image(uiImage: image)
                    .resizable()
                    .scaledToFill()
            } else {
                // While loading, or if it failed: the placeholder from the design.
                Image(systemName: "photo")
                    .font(.system(size: 40))
                    .foregroundStyle(.black.opacity(0.4))
            }
        }
        // Keeps a scaledToFill photo inside the frame the parent gives it.
        .clipped()
        // .task(id:) runs again when the id changes: uploading a photo saves the
        // note (new updatedAt), so a replaced photo is downloaded again.
        .task(id: "\(note.id)-\(note.updatedAt)") {
            guard note.hasPhoto else { return }
            if let data = try? await NotesAPI.getPhoto(id: note.id) {
                image = UIImage(data: data)
            }
        }
    }
}
