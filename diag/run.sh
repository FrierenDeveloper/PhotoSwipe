adb root; sleep 3; adb wait-for-device
adb shell getprop ro.build.version.sdk; adb shell dumpsys package com.google.android.webview | grep versionName
sleep 40
for a in v*.apk; do
  echo "##### $a"; adb install -r $a >/dev/null; adb shell pm grant app.photoswipe android.permission.READ_MEDIA_IMAGES
  adb logcat -c; adb shell am start -W -n app.photoswipe/.MainActivity | grep Status; sleep 12
  echo "conexiones:"; adb shell dumpsys activity providers | grep -B3 -A25 "FontsProvider" | grep -E "photoswipe" | head
  adb logcat -d | grep -iE "font" | grep -v "skia" | head -8 | cut -c1-240
  adb shell am force-stop app.photoswipe; sleep 1
done
echo "##### matar GMS con la app completa abierta"
adb install -r v0-completa.apk >/dev/null; adb shell am start -W -n app.photoswipe/.MainActivity >/dev/null; sleep 12
echo "antes: $(adb shell pidof app.photoswipe)"; adb shell 'kill -9 $(pidof com.google.android.gms.persistent)'; sleep 4; echo "despues: $(adb shell pidof app.photoswipe)"
adb logcat -d | grep "Killing.*photoswipe"; true
