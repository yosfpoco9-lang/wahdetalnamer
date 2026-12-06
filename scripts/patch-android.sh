#!/usr/bin/env bash
# يثبّت الوضع الأفقي وملء الشاشة + إضافة شبكة الواي فاي المحلية بعد إضافة مشروع أندرويد
set -e
M=android/app/src/main/AndroidManifest.xml
S=android/app/src/main/res/values/styles.xml
grep -q sensorLandscape "$M" || sed -i 's#<activity#<activity android:screenOrientation="sensorLandscape"#' "$M"
grep -q windowFullscreen "$S" || sed -i '/<style name="AppTheme.NoActionBar"/a\        <item name="android:windowFullscreen">true</item>\n        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>' "$S"

# --- صلاحيات الشبكة المحلية ---
if ! grep -q CHANGE_WIFI_MULTICAST_STATE "$M"; then
  PERMS='    <uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />\n    <uses-permission android:name="android.permission.CHANGE_WIFI_MULTICAST_STATE" />\n    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />'
  if grep -q 'android.permission.INTERNET' "$M"; then
    sed -i "/android.permission.INTERNET/a\\$PERMS" "$M"
  else
    sed -i "s#</manifest>#$PERMS\n    <uses-permission android:name=\"android.permission.INTERNET\" />\n</manifest>#" "$M"
  fi
fi

# --- إضافة LanPlugin وتسجيلها في MainActivity ---
PKG=com.wahdat.alnimr
DIR=android/app/src/main/java/com/wahdat/alnimr
mkdir -p "$DIR"
cp native/LanPlugin.java "$DIR/LanPlugin.java"
cat > "$DIR/MainActivity.java" <<'JAVA'
package com.wahdat.alnimr;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LanPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
JAVA
echo "patched: landscape + fullscreen + lan plugin"
