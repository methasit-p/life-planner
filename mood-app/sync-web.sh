#!/bin/sh
# Copy the web app (../mood-tracker) into www/ for the Android build, plus the Capacitor runtime.
set -e
cd "$(dirname "$0")"
rm -rf www && mkdir www
cp -R ../mood-tracker/. www/
# The APK doesn't need the service worker, the install manifest or the tests.
rm -f www/sw.js www/manifest.webmanifest www/logic.test.js
cp node_modules/@capacitor/core/dist/capacitor.js www/capacitor-core.js
sed -i 's|<script src="logic.js"></script>|<script src="capacitor-core.js"></script>\n  <script src="logic.js"></script>|; /rel="manifest"/d' www/index.html
