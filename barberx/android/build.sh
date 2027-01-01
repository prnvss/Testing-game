#!/bin/sh
# Builds the Android widget. Needs: apt install android-sdk-platform-23 aapt dalvik-exchange apksigner zipalign, and a JDK.
# Usage: sh build.sh <keystore>   (made on first use; keep it to publish updates over an installed copy)
set -e; cd "$(dirname "$0")"; KEY=${1:?keystore path}; O=$(mktemp -d); J=/usr/lib/android-sdk/platforms/android-23/android.jar
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass barberx -keypass barberx -alias bx -keyalg RSA -keysize 2048 -validity 20000 -dname "CN=Barber X" 2>/dev/null
mkdir -p $O/gen $O/cls; aapt package -f -m -J $O/gen -M AndroidManifest.xml -S res -I $J
javac -nowarn -source 8 -target 8 -bootclasspath $J:"${JAVA_RT:-}" -d $O/cls $(find src $O/gen -name '*.java') 2>&1 | grep -v "^warning\|^Note\|^[0-9]* warn" || true
dalvik-exchange --dex --min-sdk-version=21 --output=$O/classes.dex $O/cls
aapt package -f -M AndroidManifest.xml -S res -I $J -F $O/a.apk; (cd $O && aapt add a.apk classes.dex >/dev/null); zipalign -f 4 $O/a.apk $O/b.apk
apksigner sign --ks "$KEY" --ks-pass pass:barberx --min-sdk-version 21 --out ../plugin/barberx-bookings/assets/barberx-widget.apk $O/b.apk; rm -rf $O ../plugin/barberx-bookings/assets/*.idsig; ls -l ../plugin/barberx-bookings/assets/barberx-widget.apk
