package edu.fhnw.notebookandroid

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import edu.fhnw.notebookandroid.ui.theme.BrandBlue
import kotlinx.coroutines.launch

private val DeleteRed = Color(0xFFB91C1C)

// Create or edit one note. "‹ Notes" and the system Back gesture both save
// (if something changed); Delete removes the note after a confirmation.
// note == null means a new note. onClose goes back to the list.
@Composable
fun NoteEditor(note: Note?, onClose: () -> Unit) {
    // The fields start with the note's values (or empty for a new note).
    var title by remember { mutableStateOf(note?.title ?: "") }
    var content by remember { mutableStateOf(note?.content ?: "") }
    // True while a save or delete request is running (ignores more taps).
    var busy by remember { mutableStateOf(false) }
    // Non-null shows the "Couldn't save" dialog with this message.
    var saveError by remember { mutableStateOf<String?>(null) }
    // Non-null shows the "Couldn't delete" dialog with this message.
    var deleteError by remember { mutableStateOf<String?>(null) }
    var confirmingDelete by remember { mutableStateOf(false) }

    // Runs the suspend API calls from button clicks.
    val scope = rememberCoroutineScope()

    // Has anything changed since the editor opened?
    val isDirty = title != (note?.title ?: "") || content != (note?.content ?: "")

    // "‹ Notes" / Back: save if needed, then go back.
    fun goBack() {
        if (busy) return
        // Nothing changed (this also covers a new note where nothing was typed): no API call.
        if (!isDirty) {
            onClose()
            return
        }
        // A new note with only spaces typed: treat it as nothing typed.
        if (note == null && title.isBlank() && content.isBlank()) {
            onClose()
            return
        }
        busy = true
        // The title is trimmed like on the web and iOS; an empty title is sent anyway
        // so the API's validation answers (400 "title should not be empty").
        val input = NoteInput(title = title.trim(), content = content)
        scope.launch {
            try {
                if (note != null) NotesAPI.updateNote(note.id, input) else NotesAPI.createNote(input)
                // The list refetches when it appears again.
                onClose()
            } catch (e: Exception) {
                saveError = NotesAPI.messageFor(e)
            } finally {
                busy = false
            }
        }
    }

    fun deleteNote() {
        if (note == null) return
        busy = true
        scope.launch {
            try {
                NotesAPI.deleteNote(note.id)
                onClose()
            } catch (e: Exception) {
                deleteError = NotesAPI.messageFor(e)
            } finally {
                busy = false
            }
        }
    }

    // The system Back gesture/button goes through goBack too, so it also saves.
    BackHandler { goBack() }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.White)
    ) {
        Column(modifier = Modifier.safeDrawingPadding()) {
            // Top bar: "‹ Notes" on the left, Delete on the right (existing notes only).
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                TextButton(onClick = { goBack() }, enabled = !busy) {
                    Text("‹ Notes", color = BrandBlue, fontSize = 17.sp)
                }
                if (note != null) {
                    TextButton(onClick = { confirmingDelete = true }, enabled = !busy) {
                        Text("Delete", color = DeleteRed, fontSize = 17.sp)
                    }
                }
            }

            Column(modifier = Modifier.padding(horizontal = 16.dp)) {
                // BasicTextField = a plain text field without Material's box/underline,
                // so it looks like the iOS editor. decorationBox adds the grey placeholder.
                BasicTextField(
                    value = title,
                    onValueChange = { title = it },
                    textStyle = TextStyle(fontSize = 22.sp, fontWeight = FontWeight.Bold, color = Color.Black),
                    modifier = Modifier.fillMaxWidth(),
                    decorationBox = { field ->
                        if (title.isEmpty()) Text("Title", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = Color.LightGray)
                        field()
                    },
                )
                BasicTextField(
                    value = content,
                    onValueChange = { content = it },
                    textStyle = TextStyle(fontSize = 17.sp, color = Color.Black),
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(top = 12.dp),
                    decorationBox = { field ->
                        if (content.isEmpty()) Text("Note", fontSize = 17.sp, color = Color.LightGray)
                        field()
                    },
                )
            }
        }
    }

    if (confirmingDelete) {
        AlertDialog(
            onDismissRequest = { confirmingDelete = false },
            title = { Text("Delete this note?") },
            text = { Text("This can't be undone.") },
            confirmButton = {
                TextButton(onClick = {
                    confirmingDelete = false
                    deleteNote()
                }) { Text("Delete", color = DeleteRed) }
            },
            dismissButton = {
                TextButton(onClick = { confirmingDelete = false }) { Text("Cancel") }
            },
        )
    }

    // Save failed: stay and fix it, or leave without saving.
    saveError?.let { message ->
        AlertDialog(
            onDismissRequest = { saveError = null },
            title = { Text("Couldn't save") },
            text = { Text(message) },
            confirmButton = {
                TextButton(onClick = { saveError = null }) { Text("Keep editing") }
            },
            dismissButton = {
                TextButton(onClick = {
                    saveError = null
                    onClose()
                }) { Text("Discard changes", color = DeleteRed) }
            },
        )
    }

    deleteError?.let { message ->
        AlertDialog(
            onDismissRequest = { deleteError = null },
            title = { Text("Couldn't delete") },
            text = { Text(message) },
            confirmButton = {
                TextButton(onClick = { deleteError = null }) { Text("OK") }
            },
        )
    }
}
