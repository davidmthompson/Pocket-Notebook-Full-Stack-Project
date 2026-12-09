package edu.fhnw.notebookandroid

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

// Shows a note's saved photo, downloaded with the token from GET /notes/:id/photo.
// Used by the cards and the editor (the Android version of NotePhotoView.swift).
// The caller sets the size with `modifier`.
@Composable
fun NotePhoto(note: Note, modifier: Modifier = Modifier) {
    var bitmap by remember { mutableStateOf<Bitmap?>(null) }

    // Runs again when updatedAt changes: uploading a photo saves the note,
    // so a replaced photo is downloaded again.
    LaunchedEffect(note.id, note.updatedAt) {
        if (!note.hasPhoto) return@LaunchedEffect
        bitmap = try {
            val bytes = NotesAPI.getPhoto(note.id)
            // Decoding a big image is slow, so not on the main (UI) thread.
            withContext(Dispatchers.Default) { BitmapFactory.decodeByteArray(bytes, 0, bytes.size) }
        } catch (e: Exception) {
            null // keep the placeholder
        }
    }

    PhotoBox(bitmap = bitmap, background = note.color.photo, modifier = modifier)
}

// The photo area itself: the image cropped to fill, or the placeholder icon.
// Also used by the editor for a newly picked photo.
@Composable
fun PhotoBox(bitmap: Bitmap?, background: Color, modifier: Modifier = Modifier) {
    Box(
        modifier = modifier
            .background(background)
            .clipToBounds(),
        contentAlignment = Alignment.Center,
    ) {
        if (bitmap != null) {
            Image(
                bitmap = bitmap.asImageBitmap(),
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier.matchParentSize(),
            )
        } else {
            Icon(
                painter = painterResource(R.drawable.ic_image),
                contentDescription = null,
                tint = Color.Black.copy(alpha = 0.4f),
                modifier = Modifier.size(44.dp),
            )
        }
    }
}
