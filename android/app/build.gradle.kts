plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
android { namespace = "pe.riorutas"; compileSdk = 35
 defaultConfig { applicationId = "pe.riorutas"; minSdk = 23; targetSdk = 35; versionCode = 1; versionName = "1.0" }
 buildFeatures { viewBinding = true }
 androidResources { noCompress += "tflite" }
 compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
 kotlinOptions { jvmTarget = "17" }
}
dependencies { implementation("androidx.appcompat:appcompat:1.7.0"); implementation("androidx.activity:activity-ktx:1.10.1"); implementation("androidx.lifecycle:lifecycle-viewmodel-ktx:2.8.7"); implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7"); implementation("com.squareup.retrofit2:retrofit:2.11.0"); implementation("com.squareup.retrofit2:converter-gson:2.11.0"); implementation("com.google.ai.edge.litert:litert:2.3.0") }
