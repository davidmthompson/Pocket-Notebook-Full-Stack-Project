package edu.fhnw.notebookandroid

import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL

// What the API sent back: the HTTP status code and the response body as text.
data class APIResponse(val statusCode: Int, val body: String)

// Calls the NestJS API with the logged-in user's Firebase ID token
// (the Android version of fetchWithAuth in the web app's lib/api.ts).
object APIClient {
    // 10.0.2.2 is the emulator's address for the Mac (localhost would be the
    // emulator itself). Change this when the API is deployed.
    private const val BASE_URL = "http://10.0.2.2:3001"

    // Sends a request to `path` with "Authorization: Bearer <ID token>".
    // `method` defaults to GET; `body` (a JSON string) is sent for POST/PATCH.
    suspend fun fetchWithAuth(path: String, method: String = "GET", body: String? = null): APIResponse {
        val user = FirebaseAuth.getInstance().currentUser
            ?: throw IllegalStateException("Not logged in")

        // false = use the cached token unless it has expired (after 1 hour).
        val token = user.getIdToken(false).await().token
            ?: throw IllegalStateException("No ID token")

        // Network calls aren't allowed on the main (UI) thread, so switch to IO.
        return withContext(Dispatchers.IO) {
            val connection = URL(BASE_URL + path).openConnection() as HttpURLConnection
            try {
                // Without timeouts a stuck connection waits forever ("Checking…" never ends).
                connection.connectTimeout = 10_000
                connection.readTimeout = 10_000
                connection.requestMethod = method
                connection.setRequestProperty("Authorization", "Bearer $token")
                if (body != null) {
                    // Tells Nest to parse the body as JSON (otherwise the DTO sees nothing).
                    connection.setRequestProperty("Content-Type", "application/json")
                    connection.doOutput = true
                    connection.outputStream.use { it.write(body.toByteArray()) }
                }
                val status = connection.responseCode
                // For 4xx/5xx the body is in errorStream instead of inputStream.
                val stream = if (status in 200..299) connection.inputStream else connection.errorStream
                val responseBody = stream?.bufferedReader()?.use { it.readText() } ?: ""
                APIResponse(status, responseBody)
            } finally {
                connection.disconnect()
            }
        }
    }
}
