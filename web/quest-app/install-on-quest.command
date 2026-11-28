#!/bin/zsh
set -euo pipefail
cd "${0:A:h}"
adb_bin="$(command -v adb || true)"
if [[ -z "$adb_bin" && -x /usr/local/share/android-commandlinetools/platform-tools/adb ]]; then
 adb_bin=/usr/local/share/android-commandlinetools/platform-tools/adb
fi
if [[ -z "$adb_bin" ]]; then
 print 'Android Platform Tools (adb) was not found. Install Meta Quest Developer Hub or Android Platform Tools.'
 read '?Press Return to close.'; exit 1
fi
apk="$PWD/releases/brain-atlas-quest-1.0.0.apk"
if [[ ! -f "$apk" ]]; then print 'The signed APK is missing from releases/.';read '?Press Return to close.';exit 1;fi
print 'Connect Quest by USB, enable Developer Mode, and approve USB debugging inside the headset.'
"$adb_bin" devices -l
if [[ $("$adb_bin" devices | awk 'NR>1 && $2=="device" {count++} END {print count+0}') != 1 ]]; then
 print 'Exactly one authorized Android device must be connected. Disconnect other devices and authorize the Quest, then run this installer again.'
 read '?Press Return to close.';exit 1
fi
serial=$("$adb_bin" devices | awk 'NR>1 && $2=="device" {print $1}')
manufacturer=$("$adb_bin" -s "$serial" shell getprop ro.product.manufacturer | tr -d '\r')
model=$("$adb_bin" -s "$serial" shell getprop ro.product.model | tr -d '\r')
if [[ "$manufacturer $model" != *[Oo]culus* && "$model" != *Quest* && "$manufacturer" != *Meta* ]]; then
 print "The connected device ($model) is not recognized as a Quest. No installation was attempted."
 read '?Press Return to close.';exit 1
fi
"$adb_bin" -s "$serial" install -r "$apk"
print 'Installed Brain Atlas. On Quest, open Library > Unknown Sources > Brain Atlas.'
print 'On your Mac, open https://human-atlas-amir.pages.dev/organ?organ=brain and start a class.'
read '?Press Return to close.'
