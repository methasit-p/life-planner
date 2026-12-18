#!/bin/sh
# Copy the web app (../packlist) into www/ for the Android build,
# plus the Capacitor runtime and the notifications plugin.
set -e
cd "$(dirname "$0")"
rm -rf www && mkdir www
cp -R ../packlist/. www/
# The APK doesn't need the web service worker or the install manifest.
rm -f www/sw.js www/manifest.webmanifest
cp node_modules/@capacitor/core/dist/capacitor.js www/capacitor-core.js
cp node_modules/@capacitor/local-notifications/dist/plugin.js www/capacitor-notifications.js
sed -i 's|<script src="core.js"></script>|<script src="capacitor-core.js"></script>\n  <script src="capacitor-notifications.js"></script>\n  <script src="core.js"></script>|' www/index.html
sed -i 's|<link rel="manifest" href="manifest.webmanifest">||' www/index.html
