package edu.fhnw.notebookandroid

import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

// An error with the message the API sent back, e.g. "title should not be empty".
class RequestFailed(message: String) : Exception(message)

// The four note calls, built on APIClient.fetchWithAuth
// (the Android version of NotesAPI.swift and the web's lib/notes.ts).
object NotesAPI {
    // GET /notes: the logged-in user's notes, newest edited first.
    suspend fun getNotes(): List<Note> {
        val response = APIClient.fetchWithAuth("/notes")
        throwIfNotOk(response)
        val array = JSONArray(response.body)
        return List(array.length()) { i -> Note.fromJson(array.getJSONObject(i)) }
    }

    // POST /notes: returns the created note (201).
    suspend fun createNote(input: NoteInput): Note {
        val response = APIClient.fetchWithAuth("/notes", method = "POST", body = input.toJson().toByteArray())
        throwIfNotOk(response)
        return Note.fromJson(JSONObject(response.body))
    }

    // PATCH /notes/:id: returns the updated note (200).
    suspend fun updateNote(id: String, input: NoteInput): Note = patch(id, input.toJson())

    // The card's pin button: PATCH with only { "pinned": … }.
    suspend fun setPinned(id: String, pinned: Boolean): Note =
        patch(id, JSONObject().put("pinned", pinned).toString())

    private suspend fun patch(id: String, json: String): Note {
        val response = APIClient.fetchWithAuth("/notes/$id", method = "PATCH", body = json.toByteArray())
        throwIfNotOk(response)
        return Note.fromJson(JSONObject(response.body))
    }

    // DELETE /notes/:id: 204 with an empty body, so nothing to decode.
    suspend fun deleteNote(id: String) {
        val response = APIClient.fetchWithAuth("/notes/$id", method = "DELETE")
        throwIfNotOk(response)
    }

    // PUT /notes/:id/photo: uploads (or replaces) the photo as multipart/form-data
    // in the field "photo". `jpeg` is JPEG bytes (the editor converts every photo,
    // because picked photos can be HEIC etc., which the API doesn't accept).
    suspend fun uploadPhoto(id: String, jpeg: ByteArray): Note {
        // Multipart: parts separated by a random "boundary" line that can't appear in the data.
        val boundary = "Boundary-${UUID.randomUUID()}"
        val head = "--$boundary\r\n" +
            "Content-Disposition: form-data; name=\"photo\"; filename=\"photo.jpg\"\r\n" +
            "Content-Type: image/jpeg\r\n\r\n"
        val tail = "\r\n--$boundary--\r\n"
        val body = head.toByteArray() + jpeg + tail.toByteArray()

        val response = APIClient.fetchWithAuth(
            "/notes/$id/photo",
            method = "PUT",
            body = body,
            contentType = "multipart/form-data; boundary=$boundary",
        )
        throwIfNotOk(response)
        return Note.fromJson(JSONObject(response.body))
    }

    // DELETE /notes/:id/photo: 204.
    suspend fun deletePhoto(id: String) {
        val response = APIClient.fetchWithAuth("/notes/$id/photo", method = "DELETE")
        throwIfNotOk(response)
    }

    // GET /notes/:id/photo: the image bytes (needs the token, like every route).
    suspend fun getPhoto(id: String): ByteArray {
        val response = APIClient.fetchWithAuth("/notes/$id/photo")
        throwIfNotOk(response)
        return response.bytes
    }

    // Throws RequestFailed for any non-2xx status. Nest errors look like
    // { "message": "Note not found" } or, from the ValidationPipe,
    // { "message": ["title should not be empty"] }, so both shapes are handled.
    private fun throwIfNotOk(response: APIResponse) {
        if (response.statusCode in 200..299) return

        val message = try {
            when (val m = JSONObject(response.body).opt("message")) {
                is String -> m
                is JSONArray -> List(m.length()) { i -> m.getString(i) }.joinToString(", ")
                else -> null
            }
        } catch (e: Exception) {
            null // body wasn't JSON
        }
        throw RequestFailed(message ?: "Request failed (${response.statusCode})")
    }

    // The text to show for any error from these calls: the API's message,
    // or a plain sentence for network errors (whose messages are technical).
    fun messageFor(e: Exception): String =
        if (e is RequestFailed) e.message ?: "Request failed" else "Could not reach the API."
}
