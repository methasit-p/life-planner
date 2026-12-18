# Packlist signing key

`packlist.jks` signs every Packlist APK build so updates install over the old
app without an uninstall (which would wipe the checklist data).

It is committed on purpose: this is a personal, sideloaded app and Earth chose
convenience over keeping the key private. Anyone with this repo could sign an
APK that installs as an update, so only install Packlist from this repo's
`packlist-latest` release.

Alias `packlist`, password `packlist-signing`. To use a private key instead,
set the `PACKLIST_KEYSTORE_B64` and `PACKLIST_KEYSTORE_PASSWORD` repo secrets;
the workflow prefers them.
