// Shared by the page (app.js) and the service worker (sw.js).
// Plain functions only: no DOM, no localStorage.
(function (root) {
  const DOW = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
  const MON = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromIso = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = fromIso(s); d.setDate(d.getDate() + n); return iso(d); };
  const today = () => iso(new Date());

  function occurs(list, day) {
    if (!list.start || day < list.start) return false;
    if (list.until && day > list.until) return false;
    const dow = fromIso(day).getDay();
    switch (list.repeat) {
      case "DAILY": return true;
      case "WEEKDAYS": return dow >= 1 && dow <= 5;
      case "WEEKLY": return dow === fromIso(list.start).getDay();
      default: return day === list.start;
    }
  }

  const checkedOf = (state, day, listId) => (state.checks[day] && state.checks[day][listId]) || [];
  const isSkipped = (state, day, listId) => !!(state.skips[day] && state.skips[day][listId]);

  // Lists for a day that still have things left to pack.
  function pending(state, day) {
    const out = [];
    for (const list of state.lists) {
      if (!occurs(list, day) || isSkipped(state, day, list.id)) continue;
      const done = checkedOf(state, day, list.id);
      const left = list.items.filter((it) => !done.includes(it));
      if (left.length) out.push({ list, left });
    }
    return out;
  }

  function longDate(day) {
    const d = fromIso(day);
    return `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]} ${String(d.getFullYear() + 543).slice(2)}`;
  }

  // Build the notification for one reminder; null when there is nothing to say.
  function buildNotice(state, reminder, firedOn) {
    const day = reminder.target === "tomorrow" ? addDays(firedOn, 1) : firedOn;
    const p = pending(state, day);
    if (!p.length) return null;
    const total = p.reduce((n, x) => n + x.left.length, 0);
    const names = p.map((x) => x.list.name).join(", ");
    const left = p.flatMap((x) => x.left);
    const shown = left.slice(0, 4).join(", ") + (left.length > 4 ? ` และอีก ${left.length - 4} ชิ้น` : "");
    const title = reminder.target === "tomorrow"
      ? `พรุ่งนี้${names} ยังขาด ${total} ชิ้น`
      : `ก่อนออกจากบ้าน ยังขาด ${total} ชิ้น`;
    return {
      title,
      body: `ยังไม่ได้ใส่กระเป๋า: ${shown}`,
      tag: `packlist-${day}`,
      day,
    };
  }

  // Reminders whose time has passed today (within `graceMin` minutes) — used to catch up.
  function dueReminders(state, now, graceMin) {
    const day = iso(now);
    const mins = now.getHours() * 60 + now.getMinutes();
    return state.reminders.filter((r) => {
      const [h, m] = r.time.split(":").map(Number);
      const at = h * 60 + m;
      return mins >= at && mins - at <= graceMin;
    }).map((r) => ({ reminder: r, key: `${day}|${r.time}|${r.target}`, firedOn: day }));
  }

  root.PackCore = { DOW, MON, iso, fromIso, addDays, today, occurs, checkedOf, isSkipped, pending, longDate, buildNotice, dueReminders };
})(typeof self !== "undefined" ? self : window);
