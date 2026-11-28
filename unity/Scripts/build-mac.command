#!/bin/zsh
set -euo pipefail
cd "${0:A:h}/.."
editor="${HUMAN_ATLAS_UNITY_EDITOR:-/Applications/Unity/Hub/Editor/6000.3.29f1/Unity.app/Contents/MacOS/Unity}"
if [[ ! -x "$editor" ]]; then
  print 'Set HUMAN_ATLAS_UNITY_EDITOR to the Unity 6000.3.29f1 executable.'
  exit 1
fi
mkdir -p Reports
"$editor" -batchmode -quit -projectPath "$PWD" -buildTarget OSXUniversal -executeMethod HumanAtlas.Editor.BuildMacAtlas.Build -logFile "$PWD/Reports/build.log"
