# Mood Tracker

One colour per day on a whole-year grid, with three check-ins behind each day:
on waking, midday and before bed. Plain HTML, CSS and JS with no build step.

- The day's colour is the most frequent mood; a tie goes to the latest check-in.
  It can also be picked by hand.
- The day turns over at 04:00, so a check-in after midnight counts for the day just lived.
- Twelve moods. Their ids are saved in entries and backups, so add new ones but never rename or remove one.
- Entries stay in the device's local storage. This repo is public: never commit a backup file.
- `native.js` runs only in the Android app (`../mood-app`): reminders, app lock, backup sharing.
  Alarms are set 21 days ahead and topped up whenever the app opens.
- Tests: `node --test mood-tracker/logic.test.js`
- APK: GitHub Actions builds it on push and publishes the `mood-latest` release.
