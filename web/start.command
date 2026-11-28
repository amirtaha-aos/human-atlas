#!/bin/zsh
cd -- "$(dirname -- "$0")" || exit 1
print 'Human Atlas: http://127.0.0.1:8766/  (Ctrl+C to stop)'
python3 -m http.server 8766 --bind 127.0.0.1 --directory dist
