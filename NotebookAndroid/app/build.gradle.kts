plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
    // Reads app/google-services.json and turns it into resources Firebase uses at startup.
    alias(libs.plugins.google.services)
}

android {
    namespace = "edu.fhnw.notebookandroid"
    compileSdk {
        version = release(37)
    }

    defaultConfig {
        applicationId = "edu.fhnw.notebookandroid"
        minSdk = 24
        targetSdk = 37
        versionCode = 1
        versionName = "1.0"
    }

    buildTypes {
        release {
            optimization {
                enable = true
                packageScope = setOf("androidx.**", "kotlin.**", "kotlinx.**")
            }
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
    buildFeatures {
        compose = true
    }
}

dependencies {
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    debugImplementation(libs.androidx.compose.ui.tooling)

    // Firebase: the BoM picks matching versions, so firebase-auth needs no version.
    implementation(platform(libs.firebase.bom))
    implementation(libs.firebase.auth)
    // Adds .await() so Firebase Tasks can be used from suspend functions.
    implementation(libs.kotlinx.coroutines.play.services)
}