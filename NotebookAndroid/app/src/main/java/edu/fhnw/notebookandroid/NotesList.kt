package edu.fhnw.notebookandroid

import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyGridScope
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import edu.fhnw.notebookandroid.ui.theme.BrandBlue
import edu.fhnw.notebookandroid.ui.theme.GroupedBackground
import kotlinx.coroutines.launch

// Written as a string because the Manifest.permission constant only exists
// when compiling against SDK 37+.
private const val LOCAL_NETWORK_PERMISSION = "android.permission.ACCESS_LOCAL_NETWORK"

// The logged-in screen: account menu, + button, "Notes" title, search, and
// PINNED / NOTES sections of coloured note cards in 2 columns
// (the Android version of NotesList.swift and app/page.tsx).
@Composable
fun NotesList(authStore: AuthStore, onOpen: (EditorTarget) -> Unit) {
    // null = not loaded yet (shows "Loading notes…").
    var notes by remember { mutableStateOf<List<Note>?>(null) }
    // null = no error; otherwise shows "Couldn't load your notes." with Retry.
    var loadError by remember { mutableStateOf<String?>(null) }
    // Changing this number re-runs the load effect below (used by Retry).
    var reloadKey by remember { mutableIntStateOf(0) }
    var menuOpen by remember { mutableStateOf(false) }
    // What's typed in the search box. Filtering happens here in the app.
    var query by remember { mutableStateOf("") }
    // Shown above the grid if pinning from a card fails.
    var pinError by remember { mutableStateOf<String?>(null) }

    // Runs the pin request from a click.
    val scope = rememberCoroutineScope()

    // The card's pin button: flip pinned on the server, then reload so the
    // note moves to the right section.
    fun togglePin(note: Note) {
        pinError = null
        scope.launch {
            try {
                NotesAPI.setPinned(note.id, !note.pinned)
                reloadKey++
            } catch (e: Exception) {
                pinError = NotesAPI.messageFor(e)
            }
        }
    }

    val context = LocalContext.current

    // Android 17 (SDK 37) blocks connections to the local network (10.0.2.2 = the
    // Mac running the API) unless the user grants ACCESS_LOCAL_NETWORK. Older
    // Android versions don't have this permission, so they count as granted.
    // (Moved here from Home.kt.)
    fun hasLocalNetworkPermission(): Boolean =
        Build.VERSION.SDK_INT < 37 ||
            ContextCompat.checkSelfPermission(context, LOCAL_NETWORK_PERMISSION) ==
            PackageManager.PERMISSION_GRANTED

    // null = not decided yet; true/false = the user's answer (or already granted).
    var permissionGranted by remember {
        mutableStateOf<Boolean?>(if (hasLocalNetworkPermission()) true else null)
    }

    // Shows the system permission pop-up; the callback gets the user's answer.
    val permissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        permissionGranted = granted
    }

    // Runs when the list appears (also each time you come back from the editor,
    // because MainActivity swaps the screens: that's the refetch after save/delete)
    // and again whenever the permission answer or reloadKey changes.
    LaunchedEffect(permissionGranted, reloadKey) {
        loadError = null
        when (permissionGranted) {
            null -> permissionLauncher.launch(LOCAL_NETWORK_PERMISSION)
            false -> loadError = "Local network permission denied."
            true -> {
                try {
                    notes = NotesAPI.getNotes()
                } catch (e: Exception) {
                    loadError = NotesAPI.messageFor(e)
                }
            }
        }
    }

    fun retry() {
        // Denied before: ask again. Otherwise just load again.
        if (permissionGranted == false) permissionGranted = null else reloadKey++
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(GroupedBackground)
    ) {
        Column(modifier = Modifier.safeDrawingPadding()) {
            // Top bar: Account menu on the left, + on the right.
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                // A Box so the DropdownMenu opens under the Account button.
                Box {
                    IconButton(onClick = { menuOpen = true }) {
                        Icon(
                            painter = painterResource(R.drawable.ic_person),
                            contentDescription = "Account",
                            tint = BrandBlue,
                        )
                    }
                    DropdownMenu(expanded = menuOpen, onDismissRequest = { menuOpen = false }) {
                        // Disabled item = just a label showing who is logged in.
                        DropdownMenuItem(
                            text = { Text(authStore.user?.email ?: "") },
                            onClick = {},
                            enabled = false,
                        )
                        DropdownMenuItem(
                            text = { Text("Log out", color = Color(0xFFB91C1C)) },
                            onClick = {
                                menuOpen = false
                                // signOut makes AuthStore's listener set user to null,
                                // so MainActivity switches back to Login.
                                authStore.signOut()
                            },
                        )
                    }
                }
                IconButton(onClick = { onOpen(EditorTarget(null)) }) {
                    Icon(
                        painter = painterResource(R.drawable.ic_plus),
                        contentDescription = "New note",
                        tint = BrandBlue,
                        modifier = Modifier.size(28.dp),
                    )
                }
            }

            Text(
                text = "Notes",
                fontSize = 34.sp,
                fontWeight = FontWeight.Bold,
                color = Color.Black,
                modifier = Modifier.padding(start = 16.dp, bottom = 8.dp),
            )

            // Search box: grey, rounded, no underline, like the design.
            TextField(
                value = query,
                onValueChange = { query = it },
                placeholder = { Text("Search") },
                leadingIcon = {
                    Icon(painterResource(R.drawable.ic_search), contentDescription = null, tint = Color.Gray)
                },
                singleLine = true,
                shape = RoundedCornerShape(12.dp),
                colors = TextFieldDefaults.colors(
                    focusedContainerColor = Color(0xFFE3E3E8),
                    unfocusedContainerColor = Color(0xFFE3E3E8),
                    focusedIndicatorColor = Color.Transparent,
                    unfocusedIndicatorColor = Color.Transparent,
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 4.dp),
            )

            pinError?.let {
                Text(it, color = Color(0xFFB91C1C), modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp))
            }

            val currentNotes = notes
            val error = loadError
            when {
                error != null -> CenteredMessage(
                    title = "Couldn't load your notes.",
                    detail = error,
                    buttonText = "Retry",
                    onClick = { retry() },
                )
                currentNotes == null -> Box(
                    modifier = Modifier.fillMaxSize(),
                    contentAlignment = Alignment.Center,
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        CircularProgressIndicator(color = BrandBlue)
                        Spacer(Modifier.height(12.dp))
                        Text("Loading notes…", color = Color.Gray)
                    }
                }
                currentNotes.isEmpty() -> CenteredMessage(
                    title = "No notes yet",
                    detail = null,
                    buttonText = "Create your first note",
                    onClick = { onOpen(EditorTarget(null)) },
                )
                else -> {
                    // Search: notes whose title or content contains the text (any case).
                    val search = query.trim()
                    val shown = currentNotes.filter {
                        search.isEmpty() ||
                            it.title.contains(search, ignoreCase = true) ||
                            it.content.contains(search, ignoreCase = true)
                    }
                    // Each section keeps the API's order (most recently edited first).
                    val pinned = shown.filter { it.pinned }
                    val others = shown.filter { !it.pinned }

                    if (shown.isEmpty()) {
                        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                            Text("No notes match \"$search\"", color = Color.Gray)
                        }
                    } else {
                        LazyVerticalGrid(
                            columns = GridCells.Fixed(2),
                            contentPadding = PaddingValues(16.dp),
                            horizontalArrangement = Arrangement.spacedBy(16.dp),
                            verticalArrangement = Arrangement.spacedBy(16.dp),
                        ) {
                            // PINNED, then NOTES. Without pinned notes there are no headings.
                            if (pinned.isNotEmpty()) {
                                sectionHeader("PINNED")
                                noteCards(pinned, onOpen, ::togglePin)
                                if (others.isNotEmpty()) sectionHeader("NOTES")
                            }
                            noteCards(others, onOpen, ::togglePin)
                        }
                    }
                }
            }
        }
    }
}

// The error and empty states: a title, optional detail line and one button.
@Composable
private fun CenteredMessage(title: String, detail: String?, buttonText: String, onClick: () -> Unit) {
    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(title, fontSize = 20.sp, fontWeight = FontWeight.SemiBold, color = Color.Black)
            if (detail != null) {
                Spacer(Modifier.height(6.dp))
                Text(detail, color = Color.Gray)
            }
            Spacer(Modifier.height(8.dp))
            TextButton(onClick = onClick) {
                Text(buttonText, color = BrandBlue, fontSize = 17.sp)
            }
        }
    }
}

// A heading that spans both columns of the grid.
private fun LazyGridScope.sectionHeader(title: String) {
    item(span = { GridItemSpan(maxLineSpan) }) {
        Text(
            text = title,
            fontSize = 13.sp,
            fontWeight = FontWeight.SemiBold,
            color = Color.Gray,
            modifier = Modifier.padding(top = 8.dp),
        )
    }
}

private fun LazyGridScope.noteCards(
    notes: List<Note>,
    onOpen: (EditorTarget) -> Unit,
    onTogglePin: (Note) -> Unit,
) {
    // key = id lets Compose keep track of each card when the list changes.
    items(notes, key = { it.id }) { note ->
        NoteCard(
            note = note,
            onClick = { onOpen(EditorTarget(note)) },
            onTogglePin = { onTogglePin(note) },
        )
    }
}

// One card on the note's colour: optional photo on top, then title + pin
// button, then the content preview (max 3 lines, ends in "…").
@Composable
private fun NoteCard(note: Note, onClick: () -> Unit, onTogglePin: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(note.color.card)
            .clickable(onClick = onClick)
    ) {
        if (note.hasPhoto) {
            NotePhoto(
                note = note,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(120.dp),
            )
        }
        Column(modifier = Modifier.padding(start = 16.dp, bottom = 16.dp)) {
            Row(verticalAlignment = Alignment.Top) {
                Text(
                    text = note.title,
                    fontSize = 17.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = Color.Black,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier
                        .weight(1f)
                        .padding(top = 14.dp),
                )
                // A separate click target inside the card: tapping it only
                // toggles the pin, it doesn't open the editor.
                IconButton(onClick = onTogglePin) {
                    Icon(
                        painter = painterResource(if (note.pinned) R.drawable.ic_pin_filled else R.drawable.ic_pin),
                        contentDescription = if (note.pinned) "Unpin note" else "Pin note",
                        tint = Color.Black,
                        modifier = Modifier.size(20.dp),
                    )
                }
            }
            if (note.content.isNotEmpty()) {
                Text(
                    text = note.content,
                    fontSize = 15.sp,
                    color = Color.DarkGray,
                    maxLines = 3,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(end = 16.dp),
                )
            }
        }
    }
}
