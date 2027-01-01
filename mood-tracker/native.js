// Android app only: reminders, app lock and sharing the backup file. Does nothing on the web.
(() => {
  const Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform()) return;
  const L = window.Mood, App = window.MoodApp;
  const $ = id => document.getElementById(id);
  const plugin = name => Cap.registerPlugin(name);
  const Notify = plugin('LocalNotifications'), Bio = plugin('BiometricAuthNative');
  const Phone = plugin('App'), Files = plugin('Filesystem'), Share = plugin('Share');
  const STORE = 'mood-tracker-settings';
  const DAYS_AHEAD = 21;   // topped up every time the app opens or saves
  const GRACE = 30000;     // a quick trip to another app does not lock

  let settings;
  try { settings = L.cleanSettings(JSON.parse(localStorage.getItem(STORE))); } catch { settings = L.cleanSettings(); }
  const store = () => localStorage.setItem(STORE, JSON.stringify(settings));

  // ---------- lock ----------
  let locked = false, asking = false, covered = false, pending = null;
  let lastSeen = Date.now();

  function cover(on) {
    document.documentElement.classList.toggle('locked', on);
    $('lock').hidden = !on;
  }
  function lock() {
    locked = true;
    if ($('day').open) $('day').close();   // a modal dialog would sit above the lock screen
    cover(true);
    unlock();
  }
  function opened() {
    locked = covered = false;
    lastSeen = Date.now();
    cover(false);
    if (pending) { App.openDay(pending.day, pending.slot); pending = null; }
  }
  async function unlock() {
    if (asking) return;
    asking = true;
    $('lockStatus').textContent = '';
    try {
      const { deviceIsSecure } = await Bio.checkBiometry();
      // No screen lock on the phone means nothing to check against; removing one already needs the phone's PIN.
      if (deviceIsSecure) {
        await Bio.internalAuthenticate({ androidTitle: 'ปลดล็อก Mood Tracker', allowDeviceCredential: true, androidConfirmationRequired: false });
      }
      opened();
    } catch (e) {
      $('lockStatus').textContent = e && e.code === 'biometryLockout' ? 'ลองหลายครั้งเกินไป รอสักครู่แล้วลองใหม่' : 'ยังไม่ได้ปลดล็อก';
    } finally { asking = false; }
  }
  $('unlock').onclick = unlock;

  // Time away is measured from the last moment the page was on screen, not from the pause event:
  // Android can freeze the page before that event is handled and deliver it late.
  function checkAway() {
    if (locked || asking || document.hidden) return;
    if (settings.lock && Date.now() - lastSeen > GRACE) return lock();
    lastSeen = Date.now();
    if (covered) opened();
  }
  setInterval(checkAway, 5000);
  document.addEventListener('visibilitychange', checkAway);
  Phone.addListener('pause', () => {
    if (!settings.lock || asking || locked) return;
    covered = true;
    cover(true);   // nothing readable if the phone is handed over mid-switch
  });
  Phone.addListener('resume', () => {
    checkAway();
    schedule();
    showPermission();
  });
  Phone.addListener('backButton', () => {
    if ($('day').open) $('day').close(); else Phone.minimizeApp();
  });

  // ---------- reminders ----------
  const TEXT = { wake: 'ตื่นมาแล้วรู้สึกยังไงบ้าง', mid: 'ครึ่งวันแล้ว ตอนนี้เป็นยังไง', bed: 'ก่อนนอน วันนี้เป็นยังไงบ้าง' };
  const notice = (id, day, slot, at) => ({
    id, title: App.slotNames[slot], body: TEXT[slot], channelId: 'mood',
    schedule: { at, allowWhileIdle: true }, extra: { day, slot },
  });
  let timer;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        const old = (await Notify.getPending()).notifications;
        if (old.length) await Notify.cancel({ notifications: old.map(n => ({ id: n.id })) });
        const next = L.upcoming(new Date(), App.getDays(), settings, DAYS_AHEAD).map(r => notice(r.id, r.day, r.slot, r.at));
        if (next.length) await Notify.schedule({ notifications: next });
      } catch (e) { console.error('schedule failed', e); App.say('ตั้งการเตือนไม่สำเร็จ ลองเปิดแอปใหม่'); }
    }, 400);
  }
  async function showPermission() {
    $('permission').hidden = (await Notify.checkPermissions()).display === 'granted';
  }
  async function askPermission() {
    await Notify.requestPermissions();
    await showPermission();
    if (!$('permission').hidden) App.say('ถ้าไม่มีหน้าต่างขึ้น ให้เปิดการแจ้งเตือนของ Mood Tracker ในการตั้งค่าของมือถือ');
    schedule();
  }
  Notify.addListener('localNotificationActionPerformed', e => {
    const to = e.notification && e.notification.extra;
    if (!to || !to.day) return;
    if (locked || covered || asking) pending = to; else App.openDay(to.day, to.slot);
  });
  document.addEventListener('mood:saved', schedule);

  // ---------- settings ----------
  $('reminders').innerHTML = L.SLOTS.map(s => `<div class="reminder">
    <label><input type="checkbox" data-on="${s}">${App.slotNames[s]}</label>
    <input type="time" data-time="${s}" aria-label="เวลาเตือน ${App.slotNames[s]}"></div>`).join('');
  function showSettings() {
    for (const s of L.SLOTS) {
      const r = settings.reminders[s];
      document.querySelector(`[data-on=${s}]`).checked = r.on;
      const t = document.querySelector(`[data-time=${s}]`);
      t.value = r.time; t.disabled = !r.on;
    }
    $('lockToggle').checked = settings.lock;
  }
  $('reminders').onchange = e => {
    const { on, time } = e.target.dataset;
    if (on) settings.reminders[on].on = e.target.checked;
    if (time && e.target.value) settings.reminders[time].time = e.target.value;
    store(); showSettings(); schedule();
  };
  $('lockToggle').onchange = e => { settings.lock = e.target.checked; store(); };
  $('askPermission').onclick = askPermission;
  $('testReminder').onclick = async () => {
    await askPermission();
    if ($('permission').hidden) {
      const now = new Date();
      await Notify.schedule({ notifications: [notice(1, L.dayKey(now), L.currentSlot(now), new Date(Date.now() + 3000))] });
      App.say('อีก 3 วินาทีจะเด้ง');
    }
  };

  // A web page's download link does nothing inside an app, so hand the file to Android's share sheet.
  window.MoodNative = {
    async share(name, text) {
      try {
        const { uri } = await Files.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
        await Share.share({ title: name, files: [uri] });
        return 'ส่งไฟล์สำรองออกแล้ว';
      } catch (e) {
        return /cancel/i.test((e && e.message) || '') ? 'ยังไม่ได้เก็บไฟล์สำรอง' : 'สร้างไฟล์สำรองไม่สำเร็จ';
      }
    },
  };

  $('settings').hidden = false;
  $('webOnly').hidden = true;
  $('lockBear').innerHTML = App.lockFace;
  showSettings();
  if (settings.lock) lock();
  Bio.checkBiometry().then(r => { $('lockHint').hidden = r.deviceIsSecure; });
  Notify.createChannel({ id: 'mood', name: 'เตือนบันทึกอารมณ์', importance: 4, vibration: true })
    .then(() => Notify.checkPermissions())
    .then(p => (p.display === 'granted' ? schedule() : askPermission()))
    .then(showPermission);
})();
