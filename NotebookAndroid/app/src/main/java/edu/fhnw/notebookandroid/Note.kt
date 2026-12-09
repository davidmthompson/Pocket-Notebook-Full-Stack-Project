package edu.fhnw.notebookandroid

import org.json.JSONObject

// The note JSON the API returns (same shape as Note.swift on iOS and lib/notes.ts on the web).
data class Note(
    val id: String,
    val owner: String,
    val title: String,
    val content: String,
    // Kept as the ISO strings the API sends; the app doesn't display them yet,
    // and the API already sorts the list by updatedAt.
    val createdAt: String,
    val updatedAt: String,
) {
    companion object {
        // org.json has no automatic decoding (unlike Codable), so each field is read by hand.
        // getString throws if a field is missing, which NotesAPI reports as an error.
        fun fromJson(json: JSONObject) = Note(
            id = json.getString("id"),
            owner = json.getString("owner"),
            title = json.getString("title"),
            content = json.optString("content", ""),
            createdAt = json.getString("createdAt"),
            updatedAt = json.getString("updatedAt"),
        )
    }
}

// What the app sends for POST /notes and PATCH /notes/:id.
// No owner: the API takes the owner from the ID token, never from the body.
data class NoteInput(val title: String, val content: String) {
    // JSONObject escapes quotes and newlines in the text for us.
    fun toJson(): String = JSONObject()
        .put("title", title)
        .put("content", content)
        .toString()
}

// Which note the editor is open for. note == null means a new note.
data class EditorTarget(val note: Note?)
