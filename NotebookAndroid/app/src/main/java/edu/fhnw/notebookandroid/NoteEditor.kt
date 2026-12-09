package edu.fhnw.notebookandroid

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import edu.fhnw.notebookandroid.ui.theme.BrandBlue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream

private val DeleteRed = Color(0xFFB91C1C)

// Create or edit one note, on the note's colour. "‹ Notes" and the system Back
// gesture both save (if something changed), including colour, pinned and the
// photo; the trash icon deletes after a confirmation.
// note == null means a new note. onClose goes back to the list.
@Composable
fun NoteEditor(note: Note?, onClose: () -> Unit) {
    // The fields start with the note's values (new notes: empty, gray, not pinned).
    var title by remember { mutableStateOf(note?.title ?: "") }
    var content by remember { mutableStateOf(note?.content ?: "") }
    var color by remember { mutableStateOf(note?.color ?: NoteColor.GRAY) }
    var pinned by remember { mutableStateOf(note?.pinned ?: false) }
    // A photo picked but not uploaded yet (uploaded on "‹ Notes" / Back).
    var newPhoto by remember { mutableStateOf<Bitmap?>(null) }
    // True after "Remove": the note's saved photo is deleted on "‹ Notes" / Back.
    var removePhoto by remember { mutableStateOf(false) }
    // True while a save or delete request is running (ignores more taps).
    var busy by remember { mutableStateOf(false) }
    // Non-null shows the "Couldn't save" dialog with this message.
    var saveError by remember { mutableStateOf<String?>(null) }
    // Non-null shows the "Couldn't delete" dialog with this message.
    var deleteError by remember { mutableStateOf<String?>(null) }
    var confirmingDelete by remember { mutableStateOf(false) }
    // Set if a new note was created but its photo upload failed: trying again
    // then updates this note instead of creating a second one.
    var createdNote by remember { mutableStateOf<Note?>(null) }

    // Runs the suspend API calls from button clicks.
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    // The system Photo Picker (no storage permission needed). It returns a
    // content:// Uri, which is decoded into a Bitmap off the main thread.
    val photoPicker = rememberLauncherForActivityResult(
        ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult // cancelled
        scope.launch {
            val bitmap = withContext(Dispatchers.IO) {
                context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it) }
            }
            if (bitmap != null) {
                newPhoto = bitmap
                removePhoto = false
            }
        }
    }

    // Has anything changed since the editor opened?
    val isDirty = title != (note?.title ?: "") ||
        content != (note?.content ?: "") ||
        color != (note?.color ?: NoteColor.GRAY) ||
        pinned != (note?.pinned ?: false) ||
        newPhoto != null ||
        removePhoto

    // Is a photo shown: a newly picked one, or the saved one (unless removed)?
    val hasPhoto = newPhoto != null || (note?.hasPhoto == true && !removePhoto)

    // "‹ Notes" / Back: save if needed, then go back.
    fun goBack() {
        if (busy) return
        // Nothing changed (this also covers a new note where nothing was typed): no API call.
        if (!isDirty) {
            onClose()
            return
        }
        // A new note with only spaces typed and no photo: treat it as nothing typed.
        if (note == null && newPhoto == null && title.isBlank() && content.isBlank()) {
            onClose()
            return
        }
        busy = true
        // The title is trimmed like on the web and iOS; an empty title is sent anyway
        // so the API's validation answers (400 "title should not be empty").
        val input = NoteInput(title = title.trim(), content = content, color = color, pinned = pinned)
        val photo = newPhoto
        scope.launch {
            try {
                // Step 1: the note's fields.
                val saved = try {
                    val existing = note ?: createdNote
                    if (existing != null) {
                        NotesAPI.updateNote(existing.id, input)
                    } else {
                        NotesAPI.createNote(input).also { createdNote = it }
                    }
                } catch (e: Exception) {
                    saveError = NotesAPI.messageFor(e)
                    return@launch
                }

                // Step 2: the photo (a separate request, after the note exists).
                try {
                    if (photo != null) {
                        // Always JPEG: picked photos can be HEIC etc., which the API rejects.
                        val jpeg = withContext(Dispatchers.Default) {
                            ByteArrayOutputStream().also {
                                photo.compress(Bitmap.CompressFormat.JPEG, 85, it)
                            }.toByteArray()
                        }
                        NotesAPI.uploadPhoto(saved.id, jpeg)
                    } else if (removePhoto && note?.hasPhoto == true) {
                        NotesAPI.deletePhoto(saved.id)
                    }
                    // The list refetches when it appears again.
                    onClose()
                } catch (e: Exception) {
                    saveError = "The note was saved, but the photo wasn't: ${NotesAPI.messageFor(e)}"
                }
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
                // The API also deletes the note's photo.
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
            .background(color.card)
    ) {
        Column(modifier = Modifier.safeDrawingPadding()) {
            // Top bar: "‹ Notes" on the left; pin and (existing notes only) trash on the right.
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 4.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                TextButton(onClick = { goBack() }, enabled = !busy) {
                    Icon(painterResource(R.drawable.ic_back), contentDescription = null, tint = BrandBlue)
                    Text("Notes", color = BrandBlue, fontSize = 17.sp)
                }
                Row {
                    // Same as the Pinned switch below, as in the design.
                    IconButton(onClick = { pinned = !pinned }, enabled = !busy) {
                        Icon(
                            painter = painterResource(if (pinned) R.drawable.ic_pin_filled else R.drawable.ic_pin),
                            contentDescription = if (pinned) "Unpin note" else "Pin note",
                            tint = BrandBlue,
                        )
                    }
                    if (note != null) {
                        IconButton(onClick = { confirmingDelete = true }, enabled = !busy) {
                            Icon(painterResource(R.drawable.ic_trash), contentDescription = "Delete note", tint = DeleteRed)
                        }
                    }
                }
            }

            // The scrolling part: photo, title and note. weight(1f) leaves room
            // for the options panel at the bottom.
            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 16.dp)
            ) {
                // Photo area with "Change photo"/"Add photo" and "Remove".
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(220.dp)
                        .clip(RoundedCornerShape(16.dp))
                ) {
                    val picked = newPhoto
                    when {
                        picked != null -> PhotoBox(picked, color.photo, Modifier.fillMaxSize())
                        hasPhoto && note != null -> NotePhoto(note, Modifier.fillMaxSize())
                        else -> PhotoBox(null, color.photo, Modifier.fillMaxSize())
                    }
                    Row(
                        modifier = Modifier
                            .align(Alignment.BottomEnd)
                            .padding(12.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        PillButton(
                            text = if (hasPhoto) "Change photo" else "Add photo",
                            iconRes = R.drawable.ic_camera,
                            textColor = Color.Black,
                            enabled = !busy,
                        ) {
                            // ImageOnly: photos, no videos.
                            photoPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                        }
                        if (hasPhoto) {
                            PillButton(text = "Remove", iconRes = null, textColor = DeleteRed, enabled = !busy) {
                                newPhoto = null
                                removePhoto = true
                            }
                        }
                    }
                }

                // BasicTextField = a plain text field without Material's box/underline,
                // so it looks like the design. decorationBox adds the grey placeholder.
                BasicTextField(
                    value = title,
                    onValueChange = { title = it },
                    textStyle = TextStyle(fontSize = 28.sp, fontWeight = FontWeight.Bold, color = Color.Black),
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 20.dp),
                    decorationBox = { field ->
                        if (title.isEmpty()) Text("Title", fontSize = 28.sp, fontWeight = FontWeight.Bold, color = Color.Gray)
                        field()
                    },
                )
                BasicTextField(
                    value = content,
                    onValueChange = { content = it },
                    textStyle = TextStyle(fontSize = 17.sp, color = Color.Black),
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 12.dp, bottom = 16.dp),
                    decorationBox = { field ->
                        if (content.isEmpty()) Text("Note", fontSize = 17.sp, color = Color.Gray)
                        field()
                    },
                )
            }

            // Bottom panel: colour swatches and the Pinned switch.
            Column(
                modifier = Modifier
                    .padding(16.dp)
                    .clip(RoundedCornerShape(16.dp))
                    .background(Color.White.copy(alpha = 0.7f))
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Color", fontSize = 17.sp, color = Color.Black)
                    Spacer(Modifier.weight(1f))
                    NoteColor.entries.forEach { option ->
                        val selected = color == option
                        Box(
                            modifier = Modifier
                                .padding(start = 10.dp)
                                .size(32.dp)
                                .clip(CircleShape)
                                .background(option.card)
                                // The selected colour gets a thick dark ring.
                                .border(
                                    width = if (selected) 3.dp else 1.dp,
                                    color = if (selected) Color.Black else option.border,
                                    shape = CircleShape,
                                )
                                .clickable(enabled = !busy, role = Role.RadioButton) { color = option }
                                // TalkBack: "Blue, selected".
                                .semantics {
                                    contentDescription = option.label
                                    this.selected = selected
                                }
                        )
                    }
                }
                HorizontalDivider(modifier = Modifier.padding(start = 16.dp))
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text("Pinned", fontSize = 17.sp, color = Color.Black, modifier = Modifier.weight(1f))
                    Switch(
                        checked = pinned,
                        onCheckedChange = { pinned = it },
                        enabled = !busy,
                        // Green when on, like the design.
                        colors = SwitchDefaults.colors(checkedTrackColor = Color(0xFF34C759)),
                    )
                }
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

// The white rounded buttons on the photo ("Change photo", "Remove").
@Composable
private fun PillButton(text: String, iconRes: Int?, textColor: Color, enabled: Boolean, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(Color.White)
            .clickable(enabled = enabled, role = Role.Button, onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (iconRes != null) {
            Icon(painterResource(iconRes), contentDescription = null, tint = textColor, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(6.dp))
        }
        Text(text, color = textColor, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
    }
}
