package edu.fhnw.notebookandroid

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import com.google.firebase.FirebaseNetworkException
import com.google.firebase.FirebaseTooManyRequestsException
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseAuthException
import com.google.firebase.auth.FirebaseAuthUserCollisionException
import com.google.firebase.auth.FirebaseAuthWeakPasswordException
import com.google.firebase.auth.FirebaseUser
import kotlinx.coroutines.tasks.await

// Holds who is logged in, for every screen to read (the Android version of
// AuthStore.swift on iOS and onAuthStateChanged on the web).
// A ViewModel survives screen rotation, so the listener isn't re-added each time.
class AuthStore : ViewModel() {
    private val auth = FirebaseAuth.getInstance()

    // mutableStateOf: Compose redraws any screen that reads `user` when it changes.
    // Starts as the user Firebase restored from storage (null if nobody is logged in),
    // so a returning user never sees the Login screen flash first.
    // private set: screens can read it, but only this class changes it.
    var user: FirebaseUser? by mutableStateOf(auth.currentUser)
        private set

    // Firebase calls this whenever someone logs in, registers or logs out.
    private val listener = FirebaseAuth.AuthStateListener { firebaseAuth ->
        user = firebaseAuth.currentUser
    }

    init {
        auth.addAuthStateListener(listener)
    }

    // Called when the ViewModel is destroyed: stop listening so it can be freed.
    override fun onCleared() {
        auth.removeAuthStateListener(listener)
    }

    // On success the listener above updates `user`; these don't set it themselves.
    // await() suspends until Firebase finishes, and throws if it failed.
    suspend fun signIn(email: String, password: String) {
        auth.signInWithEmailAndPassword(email, password).await()
    }

    // createUser also logs the new user in, like on the web and iOS.
    suspend fun register(email: String, password: String) {
        auth.createUserWithEmailAndPassword(email, password).await()
    }

    fun signOut() {
        auth.signOut()
    }

    companion object {
        // Turns a Firebase error into the same messages the web and iOS apps show.
        fun message(error: Exception): String = when (error) {
            // Checked before FirebaseAuthException, because these are subclasses of it.
            is FirebaseAuthUserCollisionException -> "An account with this email already exists."
            is FirebaseAuthWeakPasswordException -> "Password must be at least 6 characters."
            is FirebaseAuthException -> when (error.errorCode) {
                "ERROR_INVALID_CREDENTIAL",
                "ERROR_USER_NOT_FOUND",
                "ERROR_WRONG_PASSWORD" -> "Wrong email or password."
                "ERROR_INVALID_EMAIL" -> "Please enter a valid email address."
                else -> "Something went wrong. Please try again."
            }
            is FirebaseTooManyRequestsException -> "Too many attempts. Try again later."
            is FirebaseNetworkException -> "Network error. Check your connection."
            // Also covers empty fields: Firebase throws IllegalArgumentException for "".
            else -> "Something went wrong. Please try again."
        }
    }
}
