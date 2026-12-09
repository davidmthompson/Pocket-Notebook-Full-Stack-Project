package edu.fhnw.notebookandroid

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import edu.fhnw.notebookandroid.ui.theme.BrandBlue
import edu.fhnw.notebookandroid.ui.theme.GroupedBackground
import kotlinx.coroutines.launch

// authStore does the Firebase call; onCreateAccount switches MainActivity to Register.
@Composable
fun Login(authStore: AuthStore, onCreateAccount: () -> Unit) {
    // What the user types into the two fields.
    // remember keeps the value between redraws, like @State in SwiftUI.
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    // null = no error; otherwise shown in red under the card.
    var errorMessage by remember { mutableStateOf<String?>(null) }
    // Lets the button start a coroutine, because signIn is a suspend function
    // (like Task { } on iOS). It's cancelled if Login leaves the screen.
    val scope = rememberCoroutineScope()

    // Removes Material's grey fill and underline so the fields look like the
    // plain iOS fields inside the white card. Text is fixed to black so it
    // stays readable on the white card even if the phone is in dark mode.
    val plainFieldColors = TextFieldDefaults.colors(
        focusedContainerColor = Color.Transparent,
        unfocusedContainerColor = Color.Transparent,
        focusedIndicatorColor = Color.Transparent,
        unfocusedIndicatorColor = Color.Transparent,
        focusedTextColor = Color.Black,
        unfocusedTextColor = Color.Black,
        focusedPlaceholderColor = Color.Gray,
        unfocusedPlaceholderColor = Color.Gray,
        cursorColor = BrandBlue,
    )

    // Box lets the grey background fill the whole screen behind the content,
    // including behind the status bar (like ZStack + ignoresSafeArea on iOS).
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(GroupedBackground)
    ) {
        // Column = VStack. CenterHorizontally matches VStack's default centring.
        // safeDrawingPadding keeps the content out from under the status bar.
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier
                .safeDrawingPadding()
                .padding(start = 20.dp, end = 20.dp, top = 100.dp)
        ) {
            // Logo: the PNG is 512x512, so size it down and round the corners.
            Image(
                painter = painterResource(R.drawable.pocket_notebook_logo),
                contentDescription = "Pocket Notebook logo",
                contentScale = ContentScale.Fit,
                modifier = Modifier
                    .size(72.dp)
                    .clip(RoundedCornerShape(18.dp))
            )
            Spacer(Modifier.height(20.dp))

            Text(
                text = "Pocket Notebook",
                fontSize = 34.sp, // iOS .largeTitle size
                fontWeight = FontWeight.Bold,
                color = Color.Black,
            )
            Spacer(Modifier.height(8.dp))

            Text(
                text = "Log in to see your notes.",
                fontSize = 17.sp,
                color = Color.Gray,
            )
            Spacer(Modifier.height(28.dp))

            // The white card: both fields stacked with a divider between them.
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(Color.White)
            ) {
                TextField(
                    value = email,
                    onValueChange = { email = it },
                    placeholder = { Text("Email") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(
                        keyboardType = KeyboardType.Email,
                        autoCorrectEnabled = false,
                    ),
                    colors = plainFieldColors,
                    modifier = Modifier.fillMaxWidth()
                )

                HorizontalDivider(modifier = Modifier.padding(start = 16.dp))

                TextField(
                    value = password,
                    onValueChange = { password = it },
                    placeholder = { Text("Password") },
                    singleLine = true,
                    visualTransformation = PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                    colors = plainFieldColors,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            // Only shown when something went wrong.
            errorMessage?.let {
                Spacer(Modifier.height(12.dp))
                Text(
                    text = it,
                    color = Color(0xFFB91C1C),
                    fontSize = 15.sp,
                    modifier = Modifier.fillMaxWidth()
                )
            }
            Spacer(Modifier.height(28.dp))

            // Full-width blue "Log in" button.
            Button(
                onClick = {
                    errorMessage = null
                    scope.launch {
                        try {
                            authStore.signIn(email, password)
                            // On success AuthStore's listener sets user, and MainActivity shows Home.
                        } catch (e: Exception) {
                            errorMessage = AuthStore.message(e)
                        }
                    }
                },
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = BrandBlue,
                    contentColor = Color.White,
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
            ) {
                Text(text = "Log in", fontSize = 17.sp, fontWeight = FontWeight.SemiBold)
            }
            Spacer(Modifier.height(20.dp))

            // "Create account" text link: shows the Register screen.
            TextButton(onClick = onCreateAccount) {
                Text(text = "Create account", fontSize = 17.sp, color = BrandBlue)
            }
        }
    }
}

