package edu.fhnw.notebookandroid

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import edu.fhnw.notebookandroid.ui.theme.NotebookAndroidTheme

class MainActivity : ComponentActivity() {
    // The one AuthStore for the whole app. by viewModels() keeps the same
    // instance across screen rotation (like @State in NotebookiOSApp).
    private val authStore: AuthStore by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            NotebookAndroidTheme {
                // Which logged-out screen to show. rememberSaveable keeps it across rotation.
                var showRegister by rememberSaveable { mutableStateOf(false) }
                // Which note the editor is open for; null = show the notes list.
                // Plain remember (not saveable): Note can't go in a Bundle, so
                // rotating the screen closes the editor.
                var openNote by remember { mutableStateOf<EditorTarget?>(null) }

                // After a successful sign-up, go back to "Login" as the logged-out
                // screen, so logging out later shows Login and not Register.
                LaunchedEffect(authStore.user) {
                    if (authStore.user != null) showRegister = false
                }

                // The phone's Back gesture on Register returns to Login
                // (like the back button NavigationStack gives you on iOS).
                BackHandler(enabled = showRegister && authStore.user == null) {
                    showRegister = false
                }

                // Reading authStore.user here means Compose redraws this when it changes:
                // logging in or registering switches to the notes, logging out back to Login.
                // The screens draw their own full-screen backgrounds, so no Scaffold.
                when {
                    authStore.user != null -> {
                        val target = openNote
                        if (target != null) {
                            NoteEditor(note = target.note, onClose = { openNote = null })
                        } else {
                            NotesList(authStore, onOpen = { openNote = it })
                        }
                    }
                    showRegister -> Register(authStore, onLogIn = { showRegister = false })
                    else -> Login(authStore, onCreateAccount = { showRegister = true })
                }
            }
        }
    }
}
