#!/bin/zsh
set -euo pipefail
cd "${0:A:h}"
apk="$PWD/Brain-Atlas-Quest-Unity.apk"
if [[ ! -f "$apk" ]]; then
  apk="$PWD/../Build/Brain-Atlas-Quest-Unity.apk"
fi
if [[ ! -f "$apk" ]]; then
  print 'Keep this installer beside Brain-Atlas-Quest-Unity.apk.'
  exit 1
fi
adb_bin="$(command -v adb || true)"
if [[ -z "$adb_bin" ]]; then
  adb_bin="$HOME/Library/Android/HumanAtlasUnity/SDK/platform-tools/adb"
fi
if [[ ! -x "$adb_bin" ]]; then
  print 'Android platform-tools are needed. You can also install this APK with Meta Quest Developer Hub or SideQuest.'
  exit 1
fi
devices=("${(@f)$("$adb_bin" devices | awk 'NR>1 && $2=="device" {print $1}')}" )
devices=("${(@)devices:#}")
if (( ${#devices} != 1 )); then
  print 'Connect exactly one Quest using a USB data cable, and approve USB debugging inside the headset.'
  "$adb_bin" devices
  exit 1
fi
serial="${devices[1]}"
model="$("$adb_bin" -s "$serial" shell getprop ro.product.model | tr -d '\r')"
if [[ "$model" != *Quest* && "$model" != *quest* ]]; then
  print "The connected device is not recognized as a Quest: $model"
  exit 1
fi
"$adb_bin" -s "$serial" install -r "$apk"
print 'Installed Brain Atlas Quest. Open it in the headset app library under Unknown Sources.'
