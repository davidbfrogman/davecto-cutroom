#!/bin/sh
# Copy this video's shared sprites and helpers into every beat folder (the build only sees a beat's own files).
cd "$(dirname "$0")"
for b in beats/*/; do
  for f in sw.js rebels.js crew.js chewie.js falcon.js sd.js np.js np.css rt.js rt.css; do grep -q "\"$f\"" "$b/index.html" && cp -f "$f" "$b"; done
done
exit 0
