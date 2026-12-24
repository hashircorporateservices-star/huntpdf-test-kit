#!/bin/bash
# Puts the newest screens (dist) into the finished Android app and signs it with a throwaway key.
# repack.sh <finished.apk> <web files> <output.apk>
set -e; IN=$(realpath "$1"); WEB=$(realpath "$2"); OUT=$(realpath -m "$3"); B=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1); T=$(mktemp -d); mkdir -p "$(dirname "$OUT")"
cp "$IN" "$T/a.apk"; cd "$T"; mkdir -p assets/public; unzip -qo a.apk 'assets/public/cordova*' || true
zip -qd a.apk 'assets/public/*' 'META-INF/*.SF' 'META-INF/*.RSA' 'META-INF/MANIFEST.MF' || true
cp -r "$WEB"/. assets/public/; zip -qr a.apk assets/public; "$B/zipalign" -f -P 16 4 a.apk b.apk
[ -f "$OLDPWD/test.keystore" ] || keytool -genkeypair -keystore "$OLDPWD/test.keystore" -storepass testing -alias test -dname CN=HuntPDF-test -keyalg RSA -validity 3650 2>/dev/null
"$B/apksigner" sign --ks "$OLDPWD/test.keystore" --ks-pass pass:testing --out "$OUT" b.apk; ls -la "$OUT"
