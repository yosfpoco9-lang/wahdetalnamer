#!/usr/bin/env bash
# يثبّت الوضع الأفقي وملء الشاشة بعد إضافة مشروع أندرويد
set -e
M=android/app/src/main/AndroidManifest.xml
S=android/app/src/main/res/values/styles.xml
grep -q sensorLandscape "$M" || sed -i 's#<activity#<activity android:screenOrientation="sensorLandscape"#' "$M"
grep -q windowFullscreen "$S" || sed -i '/<style name="AppTheme.NoActionBar"/a\        <item name="android:windowFullscreen">true</item>\n        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>' "$S"
echo "patched: landscape + fullscreen"
