# Mood Tracker signing key

`mood.jks` signs every Mood Tracker APK, so updates install over the old app
without an uninstall, which would wipe the entries.

It is committed on purpose, the same choice made for Packlist: a personal,
sideloaded app where updates matter more than a private key. Anyone with this
repo could sign an APK that installs as an update, so only install Mood Tracker
from this repo's `mood-latest` release.

Alias `mood`, password `mood-signing`. To use a private key instead, set the
`MOOD_KEYSTORE_B64` and `MOOD_KEYSTORE_PASSWORD` repo secrets; the workflow
prefers them.
