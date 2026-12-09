package edu.fhnw.notebookandroid

import androidx.compose.ui.graphics.Color

// The Compose colours for each NoteColor (same hex values as the web's
// lib/noteColors.ts and iOS's NoteColor+Shades.swift).

// Card and editor background.
val NoteColor.card: Color
    get() = when (this) {
        NoteColor.YELLOW -> Color(0xFFFBEDB3)
        NoteColor.BLUE -> Color(0xFFCFE2FB)
        NoteColor.GREEN -> Color(0xFFD3F0DC)
        NoteColor.PINK -> Color(0xFFF9D6E1)
        NoteColor.GRAY -> Color(0xFFE6E7EA)
    }

// The darker area behind a photo.
val NoteColor.photo: Color
    get() = when (this) {
        NoteColor.YELLOW -> Color(0xFFEADBA0)
        NoteColor.BLUE -> Color(0xFFB9CBE6)
        NoteColor.GREEN -> Color(0xFFBFDBC8)
        NoteColor.PINK -> Color(0xFFE6C2CE)
        NoteColor.GRAY -> Color(0xFFD2D4D8)
    }

// The swatch's thin outline in the editor.
val NoteColor.border: Color
    get() = when (this) {
        NoteColor.YELLOW -> Color(0xFFE2CF7E)
        NoteColor.BLUE -> Color(0xFFA9C2E6)
        NoteColor.GREEN -> Color(0xFFA8D2B5)
        NoteColor.PINK -> Color(0xFFE5AFC0)
        NoteColor.GRAY -> Color(0xFFC5C7CC)
    }

// For TalkBack ("Blue").
val NoteColor.label: String
    get() = apiName.replaceFirstChar { it.uppercase() }
