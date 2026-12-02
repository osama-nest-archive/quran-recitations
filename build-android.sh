#!/bin/bash
set -e
P=android-build
rm -rf $P; mkdir -p $P/app/src/main/java/app/tilawat $P/app/src/main/assets/www $P/app/src/main/res/mipmap-xxxhdpi $P/app/src/main/res/values
cp index.html quran.js style.css data.json manifest.webmanifest $P/app/src/main/assets/www/
cp icon-192.png $P/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png
cat > $P/settings.gradle <<'EOF'
pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositories { google(); mavenCentral() } }
rootProject.name = "Tilawat"
include ':app'
EOF
cat > $P/build.gradle <<'EOF'
plugins { id 'com.android.application' version '8.5.2' apply false }
EOF
cat > $P/gradle.properties <<'EOF'
android.useAndroidX=true
org.gradle.jvmargs=-Xmx2g
EOF
cat > $P/app/build.gradle <<'EOF'
plugins { id 'com.android.application' }
android {
  namespace 'app.tilawat'
  compileSdk 34
  defaultConfig {
    applicationId 'app.tilawat.quran'
    minSdk 24
    targetSdk 34
    versionCode 1
    versionName '1.0'
  }
  buildTypes { release { minifyEnabled false } }
}
dependencies { implementation 'androidx.webkit:webkit:1.8.0' }
EOF
cat > $P/app/src/main/AndroidManifest.xml <<'EOF'
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.INTERNET"/>
  <application android:label="تلاوات القرآن" android:icon="@mipmap/ic_launcher" android:allowBackup="true" android:supportsRtl="true" android:theme="@android:style/Theme.DeviceDefault.Light.NoActionBar">
    <activity android:name=".MainActivity" android:exported="true" android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize|screenLayout">
      <intent-filter>
        <action android:name="android.intent.action.MAIN"/>
        <category android:name="android.intent.category.LAUNCHER"/>
      </intent-filter>
    </activity>
  </application>
</manifest>
EOF
cat > $P/app/src/main/java/app/tilawat/MainActivity.java <<'EOF'
package app.tilawat;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;

public class MainActivity extends Activity {
  private WebView web;
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().setStatusBarColor(Color.parseColor("#0f5132"));
    web = new WebView(this);
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
      .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        return loader.shouldInterceptRequest(r.getUrl());
      }
    });
    web.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");
  }
  @Override public void onBackPressed() {
    if (web.canGoBack()) web.goBack(); else super.onBackPressed();
  }
}
EOF
cd $P && gradle --no-daemon assembleDebug
cp app/build/outputs/apk/debug/app-debug.apk ../Quran-Recitations.apk
