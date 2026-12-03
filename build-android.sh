#!/bin/bash
# Builds the Android app. Debug APK by default. With KEYSTORE_FILE/KEYSTORE_PASS/KEY_ALIAS set: signed release APK + AAB (Google Play).
set -e
P=android-build
rm -rf $P; mkdir -p $P/app/src/main/java/app/tilawat $P/app/src/main/assets/www $P/app/src/main/res/values $P/app/src/main/res/mipmap-anydpi-v26 $P/app/src/main/res/mipmap-xxxhdpi $P/app/src/main/res/drawable
cp index.html quran.js style.css data.json qa.json manifest.webmanifest $P/app/src/main/assets/www/
cp icon-192.png $P/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png
cp icon-maskable-512.png $P/app/src/main/res/drawable/ic_fg.png
cat > $P/app/src/main/res/values/colors.xml <<'X'
<resources><color name="ic_bg">#0F5132</color></resources>
X
cat > $P/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml <<'X'
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@color/ic_bg"/>
  <foreground android:drawable="@drawable/ic_fg"/>
</adaptive-icon>
X
cat > $P/settings.gradle <<'X'
pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositories { google(); mavenCentral() } }
rootProject.name = "Tilawat"
include ':app'
X
cat > $P/build.gradle <<'X'
plugins { id 'com.android.application' version '8.9.1' apply false }
X
cat > $P/gradle.properties <<'X'
android.useAndroidX=true
org.gradle.jvmargs=-Xmx900m
org.gradle.daemon=false
X
cat > $P/app/build.gradle <<'X'
plugins { id 'com.android.application' }
android {
  namespace 'app.tilawat'
  compileSdk 36
  defaultConfig {
    applicationId 'app.tilawat.quran'
    minSdk 24
    targetSdk 36
    versionCode Integer.parseInt(System.getenv('VERSION_CODE') ?: '1')
    versionName System.getenv('VERSION_NAME') ?: '1.1'
  }
  if (System.getenv('KEYSTORE_FILE')) {
    signingConfigs { release {
      storeFile file(System.getenv('KEYSTORE_FILE'))
      storePassword System.getenv('KEYSTORE_PASS')
      keyAlias System.getenv('KEY_ALIAS')
      keyPassword System.getenv('KEYSTORE_PASS')
    } }
  }
  buildTypes { release {
    minifyEnabled true
    shrinkResources true
    proguardFiles getDefaultProguardFile('proguard-android-optimize.txt')
    if (System.getenv('KEYSTORE_FILE')) signingConfig signingConfigs.release
  } }
}
dependencies {
  implementation 'androidx.webkit:webkit:1.12.1'
  implementation 'androidx.core:core:1.15.0'
}
X
cat > $P/app/src/main/AndroidManifest.xml <<'X'
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.INTERNET"/>
  <application android:label="تلاوات القرآن" android:icon="@mipmap/ic_launcher" android:allowBackup="false" android:supportsRtl="true" android:usesCleartextTraffic="false" android:theme="@android:style/Theme.DeviceDefault.Light.NoActionBar">
    <activity android:name=".MainActivity" android:exported="true" android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize|screenLayout|uiMode">
      <intent-filter>
        <action android:name="android.intent.action.MAIN"/>
        <category android:name="android.intent.category.LAUNCHER"/>
      </intent-filter>
    </activity>
  </application>
</manifest>
X
cat > $P/app/src/main/java/app/tilawat/MainActivity.java <<'X'
package app.tilawat;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.FrameLayout;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewAssetLoader;

public class MainActivity extends Activity {
  private WebView web;
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    FrameLayout root = new FrameLayout(this);
    root.setBackgroundColor(Color.parseColor("#0f5132"));
    web = new WebView(this);
    web.setBackgroundColor(Color.parseColor("#f6f3ea"));
    root.addView(web, new FrameLayout.LayoutParams(-1, -1));
    setContentView(root);
    ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
      Insets i = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
      v.setPadding(i.left, i.top, i.right, i.bottom);
      return WindowInsetsCompat.CONSUMED;
    });
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setMediaPlaybackRequiresUserGesture(false);
    final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
      .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        return loader.shouldInterceptRequest(r.getUrl());
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if ("appassets.androidplatform.net".equals(u.getHost())) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) {}
        return true;
      }
    });
    web.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");
  }
  @Override public void onBackPressed() {
    if (web.canGoBack()) web.goBack(); else super.onBackPressed();
  }
}
X
cat > $P/app/proguard-rules.pro <<'X'
X
cd $P
[ -n "$ANDROID_HOME" ] && echo "sdk.dir=$ANDROID_HOME" > local.properties
G=${GRADLE:-}
if [ -z "$G" ]; then
  if gradle --version 2>/dev/null | grep -q 'Gradle 8\.1[1-9]'; then G=gradle; else
    curl -sL -o /tmp/g.zip https://services.gradle.org/distributions/gradle-8.11.1-bin.zip && unzip -q -o /tmp/g.zip -d /tmp && G=/tmp/gradle-8.11.1/bin/gradle
  fi
fi
if [ -n "$KEYSTORE_FILE" ]; then
  $G --no-daemon bundleRelease assembleRelease
  cp app/build/outputs/bundle/release/app-release.aab ../Tilawat-release.aab
  cp app/build/outputs/apk/release/app-release.apk ../Quran-Recitations.apk
else
  $G --no-daemon assembleDebug
  cp app/build/outputs/apk/debug/app-debug.apk ../Quran-Recitations.apk
fi
