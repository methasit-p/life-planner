// Pure date, colour and data rules. No DOM here, so Node can test it.
(function (root) {
  // Ids are stored in people's saved entries and backups: add to this list, never rename or remove.
  const MOODS = ['happy', 'proud', 'excited', 'soso', 'bored', 'stressed', 'angry', 'anxious', 'disappointed', 'sad', 'lonely', 'confused'];
  const SLOTS = ['wake', 'mid', 'bed'];
  const pad = n => String(n).padStart(2, '0');
  const key = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();

  // The day turns over at 04:00, so a "before bed" check-in at 00:30 lands on the day just lived.
  function dayKey(now) {
    const t = new Date(now);
    if (t.getHours() < 4) t.setDate(t.getDate() - 1);
    return key(t.getFullYear(), t.getMonth(), t.getDate());
  }
  function currentSlot(now) {
    const h = now.getHours();
    return h >= 4 && h < 11 ? 'wake' : h >= 11 && h < 18 ? 'mid' : 'bed';
  }
  function shift(k, n) {
    const [y, m, d] = k.split('-').map(Number);
    const t = new Date(y, m - 1, d + n);
    return key(t.getFullYear(), t.getMonth(), t.getDate());
  }

  // Grid colour: the person's own pick, else the most frequent mood, ties going to the latest check-in.
  function autoMood(day) {
    if (!day) return null;
    const logged = SLOTS.map(s => day[s]).filter(Boolean);
    let best = null, top = 0;
    for (const m of logged) {
      const n = logged.filter(x => x === m).length;
      if (n >= top) { best = m; top = n; }
    }
    return best;
  }
  const dayMood = day => (day && day.cover) || autoMood(day);

  function validKey(k) {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(k);
    return !!m && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= daysIn(+m[1], +m[2] - 1);
  }
  // Keeps only known fields and values. Returns null for a day with nothing in it.
  function cleanDay(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const out = {};
    for (const f of [...SLOTS, 'cover']) if (MOODS.includes(raw[f])) out[f] = raw[f];
    if (typeof raw.note === 'string' && raw.note.trim()) out.note = raw.note.slice(0, 500);
    return Object.keys(out).length ? out : null;
  }
  function cleanDays(raw) {
    const out = {};
    for (const [k, v] of Object.entries(raw || {})) {
      const day = validKey(k) && cleanDay(v);
      if (day) out[k] = day;
    }
    return out;
  }
  function parseBackup(text) {
    const data = JSON.parse(text);
    if (!data || data.app !== 'mood-tracker' || !data.days || typeof data.days !== 'object') throw new Error('not a backup');
    return cleanDays(data.days);
  }
  function counts(days, prefix, slot) {
    const out = Object.fromEntries(MOODS.map(m => [m, 0]));
    for (const k in days) {
      if (!k.startsWith(prefix)) continue;
      const m = slot ? days[k][slot] : dayMood(days[k]);
      if (m) out[m]++;
    }
    return out;
  }

  // ---------- reminders ----------
  const DEFAULTS = {
    lock: true,
    reminders: { wake: { on: true, time: '07:00' }, mid: { on: true, time: '12:30' }, bed: { on: true, time: '21:30' } },
  };
  function cleanSettings(raw) {
    const out = JSON.parse(JSON.stringify(DEFAULTS));
    if (!raw || typeof raw !== 'object') return out;
    if (typeof raw.lock === 'boolean') out.lock = raw.lock;
    for (const s of SLOTS) {
      const r = raw.reminders && raw.reminders[s];
      if (!r) continue;
      if (typeof r.on === 'boolean') out.reminders[s].on = r.on;
      if (/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)) out.reminders[s].time = r.time;
    }
    return out;
  }
  // Reminders still ahead for check-ins not logged yet. Times before 04:00 belong to the day before, like entries do.
  function upcoming(now, days, settings, count) {
    const out = [];
    const first = dayKey(now);
    for (let i = 0; i < count; i++) {
      const k = shift(first, i);
      const [y, m, d] = k.split('-').map(Number);
      SLOTS.forEach((slot, n) => {
        const r = settings.reminders[slot];
        if (!r.on || (days[k] && days[k][slot])) return;
        const [hh, mm] = r.time.split(':').map(Number);
        const at = new Date(y, m - 1, d + (hh < 4 ? 1 : 0), hh, mm);
        if (at > now) out.push({ id: Number(k.replace(/-/g, '').slice(2)) * 10 + n, day: k, slot, at });
      });
    }
    return out;
  }

  const api = { cleanSettings, upcoming, MOODS, SLOTS, key, daysIn, dayKey, currentSlot, shift, autoMood, dayMood, cleanDay, cleanDays, parseBackup, counts };
  if (typeof module !== 'undefined') module.exports = api; else root.Mood = api;
})(this);
