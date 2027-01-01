#!/usr/bin/env bash
# Builds build/imago.apk with Google's command line tools. Needs ANDROID_HOME (platforms;android-35, build-tools;35.0.0), a JDK and node.
# DEBUG=1 makes a copy whose page can be inspected from a computer.
# To sign with your own key set KEYSTORE and KEYPASS. Otherwise a key is made in build/ the first time.
set -euo pipefail
cd "$(dirname "$0")"
BT="$ANDROID_HOME/build-tools/35.0.0" JAR="$ANDROID_HOME/platforms/android-35/android.jar" OUT=build
mkdir -p $OUT/gen $OUT/classes $OUT/dex; rm -rf $OUT/classes/* $OUT/dex/* $OUT/*.zip $OUT/*.apk
node tools/export.mjs
"$BT/aapt2" compile --dir res -o $OUT/res.zip
"$BT/aapt2" link -o $OUT/raw.apk -I "$JAR" ${DEBUG:+--debug-mode} --manifest AndroidManifest.xml -A assets --java $OUT/gen $OUT/res.zip
javac -nowarn -source 8 -target 8 -Xlint:-options -bootclasspath "$BT/core-lambda-stubs.jar:$JAR" -classpath "$JAR" -d $OUT/classes $(find src $OUT/gen -name '*.java') 2>&1 | grep -v '^Picked up\|^Note:' || true
test -f $OUT/classes/app/imago/wallpaper/ImagoWallpaper.class
"$BT/d8" --release --min-api 26 --lib "$JAR" --output $OUT/dex $(find $OUT/classes -name '*.class') 2>&1 | grep -v '^Picked up' || true
(cd $OUT/dex && zip -q ../raw.apk classes.dex)
"$BT/zipalign" -f -p 4 $OUT/raw.apk $OUT/aligned.apk
KEYSTORE="${KEYSTORE:-$OUT/imago.keystore}" KEYPASS="${KEYPASS:-imago-local}"
[ -f "$KEYSTORE" ] || keytool -genkeypair -keystore "$KEYSTORE" -storepass "$KEYPASS" -alias imago -keyalg RSA -keysize 3072 -validity 12000 -dname "CN=Imago" 2>/dev/null
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "pass:$KEYPASS" --out $OUT/imago.apk $OUT/aligned.apk 2>&1 | grep -v '^Picked up' || true
"$BT/apksigner" verify --print-certs $OUT/imago.apk 2>&1 | grep -i 'SHA-256\|error' || true
ls -la $OUT/imago.apk
