plugins { id("com.android.application") }

android {
    namespace = "io.github.khamphoenix.phoenix"
    compileSdk = 36
    defaultConfig {
        // The permanent identity of the app. Never change it once people have installed it.
        applicationId = "io.github.khamphoenix.phoenix"
        minSdk = 28        // Portal+ (Android 9)
        targetSdk = 29     // 10" Portal (Android 10)
        versionCode = 26
        versionName = "0.25"
    }
}

dependencies {
    implementation("com.google.zxing:core:3.5.3")     // reads barcodes for the Calorie counter
}
