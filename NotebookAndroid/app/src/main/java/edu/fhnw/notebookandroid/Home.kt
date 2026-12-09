package edu.fhnw.notebookandroid

import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import edu.fhnw.notebookandroid.ui.theme.BrandBlue
import edu.fhnw.notebookandroid.ui.theme.GroupedBackground
import org.json.JSONObject

// The logged-in screen (same as "/" on the web and Home.swift on iOS):
// who is logged in, the temporary /authed API check, and Log out.
// Written as a string because the Manifest.permission constant only exists
// when compiling against SDK 37+.
private const val LOCAL_NETWORK_PERMISSION = "android.permission.ACCESS_LOCAL_NETWORK"

@Composable
fun Home(authStore: AuthStore) {
    // Exactly one of these is set once the check finishes; both null = still checking.
    var apiResult by remember { mutableStateOf<String?>(null) }
    var apiError by remember { mutableStateOf<String?>(null) }

    val context = LocalContext.current

    // Android 17 (SDK 37) blocks connections to the local network (10.0.2.2 = the
    // Mac running the API) unless the user grants ACCESS_LOCAL_NETWORK. Older
    // Android versions don't have this permission, so they count as granted.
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

    // Runs when Home appears and again whenever permissionGranted changes
    // (like useEffect on the web / .task on iOS).
    LaunchedEffect(permissionGranted) {
        when (permissionGranted) {
            // Not asked yet: show the pop-up. Its answer changes permissionGranted,
            // which runs this effect again.
            null -> permissionLauncher.launch(LOCAL_NETWORK_PERMISSION)
            false -> apiError = "API check failed (local network permission denied)"
            true -> {
                try {
                    val response = APIClient.fetchWithAuth("/authed")
                    if (response.statusCode in 200..299) {
                        // The API returns { "uid": "...", "email": "..." }.
                        val json = JSONObject(response.body)
                        apiResult = "✓ Verified — uid: ${json.getString("uid")}, " +
                            "email: ${json.optString("email", "none")}"
                    } else {
                        apiError = "API check failed (${response.statusCode})"
                    }
                } catch (e: Exception) {
                    apiError = "API check failed (could not reach the API)"
                }
            }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(GroupedBackground)
    ) {
        Column(
            modifier = Modifier
                .safeDrawingPadding()
                .padding(start = 20.dp, end = 20.dp, top = 100.dp)
        ) {
            Text(
                text = "Pocket Notebook",
                fontSize = 34.sp,
                fontWeight = FontWeight.Bold,
                color = Color.Black,
            )
            Spacer(Modifier.height(28.dp))

            Text(text = "Logged in as", fontSize = 17.sp, color = Color.Gray)
            Text(
                text = authStore.user?.email ?: "",
                fontSize = 17.sp,
                fontWeight = FontWeight.SemiBold,
                color = Color.Black,
            )
            Spacer(Modifier.height(24.dp))

            // Temporary: shows what the API's /authed endpoint says about this user.
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(Color.White)
                    .padding(16.dp)
            ) {
                Text(
                    text = "API check (/authed)",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = Color.Black,
                )
                Spacer(Modifier.height(6.dp))
                val result = apiResult
                val error = apiError
                when {
                    result != null -> Text(result, fontSize = 15.sp, color = Color(0xFF15803D))
                    error != null -> Text(error, fontSize = 15.sp, color = Color(0xFFB91C1C))
                    else -> Text("Checking…", fontSize = 15.sp, color = Color.Gray)
                }
            }
            Spacer(Modifier.height(28.dp))

            // signOut makes AuthStore's listener set user to null,
            // so MainActivity switches back to Login.
            Button(
                onClick = { authStore.signOut() },
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = Color.White,
                    contentColor = BrandBlue,
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
            ) {
                Text(text = "Log out", fontSize = 17.sp, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}
