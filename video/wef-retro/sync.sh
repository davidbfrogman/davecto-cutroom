#!/bin/sh
# Copy this video's shared sprites, helpers and screenshots into every beat folder (the build only sees a beat's own files).
cd "$(dirname "$0")"
for b in beats/*/; do
  for f in sw.js rebels.js chewie.js np.js np.css wef.js wef.css; do grep -q "\"$f\"" "$b/index.html" && cp -f "$f" "$b"; done
  for s in $(grep -o "[a-z0-9-]*\.png" "$b/index.html" | sort -u); do [ -f "shots/$s" ] && mkdir -p "$b/shots" && cp -f "shots/$s" "$b/shots/$s"; done
done
