/* Life Planner: every Google Calendar in one unified view.
 * Pure static app: signs in with Google Identity Services (token model) and
 * reads calendars straight from the Google Calendar API in the browser.
 * No server, no secrets, nothing stored outside your own browser. */
(() => {
  "use strict";

  // Read every calendar, and create / edit / delete events on calendars you own.
  const SCOPE = "https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/calendar.events";
  const API = "https://www.googleapis.com/calendar/v3";
  const LS = {
    lang: "lp.lang", theme: "lp.theme", view: "lp.view",
    hidden: "lp.hiddenCalendars", clientId: "lp.clientId",
  };
  const SS_TOKEN = "lp.token";

  // ---------------------------------------------------------------- i18n
  const I18N = {
    th: {
      tagline: "ทุกปฏิทินในที่เดียว", settings: "ตั้งค่า", signIn: "เข้าสู่ระบบ Google", signOut: "ออกจากระบบ",
      today: "วันนี้", upcoming: "กำหนดส่ง & สอบที่ใกล้เข้ามา", calendars: "ปฏิทิน", toggleAll: "เลือกทั้งหมด",
      todayBtn: "วันนี้", month: "เดือน", week: "สัปดาห์", agenda: "รายการ", search: "ค้นหา…",
      nothingToday: "วันนี้ว่าง ✨", nothingUpcoming: "ไม่มีงานค้างใน 3 สัปดาห์นี้ 🎉", noEvents: "ไม่มีกิจกรรมในช่วงนี้",
      allDay: "ทั้งวัน", due: "ส่งภายใน", more: "อีก {n} รายการ", loading: "กำลังโหลดปฏิทิน…",
      openInGoogle: "เปิดใน Google Calendar", openClassroom: "เปิดใน Classroom", from: "จากปฏิทิน",
      demo: "โหมดตัวอย่าง: ข้อมูลนี้เป็นตัวอย่าง กด “เข้าสู่ระบบ Google” เพื่อดูปฏิทินจริงของคุณ",
      needClientId: "ยังไม่ได้ใส่ Google Client ID: เปิด “ตั้งค่า” แล้ววาง Client ID (วิธีทำอยู่ใน README)",
      clientIdLabel: "Google OAuth Client ID", save: "บันทึก", clear: "ล้าง",
      clientIdHint: "สร้างได้ที่ Google Cloud Console → APIs & Services → Credentials (ชนิด Web application) และเพิ่มที่อยู่เว็บนี้ใน Authorized JavaScript origins ค่านี้เก็บไว้ในเบราว์เซอร์นี้เท่านั้น",
      authError: "เข้าสู่ระบบไม่สำเร็จ: ", loadError: "โหลดบางปฏิทินไม่สำเร็จ: ",
      footer: "Life Planner · อ่านปฏิทินจาก Google โดยตรงในเบราว์เซอร์ ไม่มีการส่งข้อมูลไปที่อื่น",
      newEvent: "＋ เพิ่มกิจกรรม", editEvent: "แก้ไขกิจกรรม", edit: "แก้ไข", del: "ลบ", confirmDelete: "ยืนยันการลบ?", cancel: "ยกเลิก",
      fTitle: "ชื่อกิจกรรม", fCalendar: "ปฏิทิน", fTag: "สถานะ", tagNone: "ปกติ", tagBusy: "🔴 ไม่ว่าง", tagOff: "🟢 วันหยุด",
      fAllDay: "ทั้งวัน", fStart: "เริ่ม", fEnd: "สิ้นสุด", fLocation: "สถานที่", fDesc: "รายละเอียด",
      saving: "กำลังบันทึก…", saved: "บันทึกแล้ว ✓", deleted: "ลบแล้ว", saveError: "บันทึกไม่สำเร็จ: ",
      readOnly: "ปฏิทินนี้แก้ไขไม่ได้ (เป็นของ Classroom หรือปฏิทินวันหยุด)", recurringNote: "กิจกรรมที่เกิดซ้ำ: การแก้ไขนี้มีผลกับครั้งนี้เท่านั้น",
      endBeforeStart: "เวลาสิ้นสุดต้องไม่ก่อนเวลาเริ่ม", needTitle: "กรุณาใส่ชื่อกิจกรรม",
      needWrite: "ต้องเข้าสู่ระบบใหม่อีกครั้งเพื่ออนุญาตให้แก้ไขปฏิทิน", demoEdit: "โหมดตัวอย่าง: การแก้ไขจะไม่ถูกบันทึกลง Google",
      kind: { busy: "ไม่ว่าง", dayoff: "วันหยุด", due: "กำหนดส่ง", exam: "สอบ", holiday: "วันหยุด", event: "กิจกรรม" },
    },
    en: {
      tagline: "All my calendars, one view", settings: "Settings", signIn: "Sign in with Google", signOut: "Sign out",
      today: "Today", upcoming: "Upcoming deadlines & exams", calendars: "Calendars", toggleAll: "Toggle all",
      todayBtn: "Today", month: "Month", week: "Week", agenda: "Agenda", search: "Search…",
      nothingToday: "Nothing today ✨", nothingUpcoming: "Nothing due in the next 3 weeks 🎉", noEvents: "No events in this range",
      allDay: "All day", due: "Due", more: "+{n} more", loading: "Loading calendars…",
      openInGoogle: "Open in Google Calendar", openClassroom: "Open in Classroom", from: "From",
      demo: "Demo mode: this is sample data. Sign in with Google to see your real calendars.",
      needClientId: "No Google client ID yet: open Settings and paste your client ID (steps in the README).",
      clientIdLabel: "Google OAuth Client ID", save: "Save", clear: "Clear",
      clientIdHint: "Create one in Google Cloud Console → APIs & Services → Credentials (type: Web application) and add this site's address under Authorized JavaScript origins. Stored only in this browser.",
      authError: "Sign-in failed: ", loadError: "Some calendars failed to load: ",
      footer: "Life Planner · reads Google Calendar directly in your browser; no data is sent anywhere else",
      newEvent: "＋ New event", editEvent: "Edit event", edit: "Edit", del: "Delete", confirmDelete: "Really delete?", cancel: "Cancel",
      fTitle: "Title", fCalendar: "Calendar", fTag: "Status", tagNone: "Normal", tagBusy: "🔴 Busy (ไม่ว่าง)", tagOff: "🟢 Day off (วันหยุด)",
      fAllDay: "All day", fStart: "Start", fEnd: "End", fLocation: "Location", fDesc: "Description",
      saving: "Saving…", saved: "Saved ✓", deleted: "Deleted", saveError: "Could not save: ",
      readOnly: "This calendar is read-only (Classroom or holiday calendar)", recurringNote: "Repeating event: this change applies to this occurrence only",
      endBeforeStart: "End can't be before start", needTitle: "Please enter a title",
      needWrite: "Sign in again to allow editing your calendars", demoEdit: "Demo mode: changes are not saved to Google",
      kind: { busy: "Busy", dayoff: "Day off", due: "Due", exam: "Exam", holiday: "Holiday", event: "Event" },
    },
  };

  // ---------------------------------------------------------------- unified format
  // Every source calendar maps onto one of these groups, so the same kind of
  // event always looks the same no matter which calendar it came from.
  const GROUPS = {
    school:    { th: "โรงเรียน",           en: "School",          color: "#e5484d", icon: "🏫" },
    classwork: { th: "งานในชั้นเรียน",       en: "Classwork",       color: "#7c5cff", icon: "📚" },
    courses:   { th: "คอร์ส & มหาวิทยาลัย",  en: "Courses & Uni",   color: "#0b84e8", icon: "🎓" },
    personal:  { th: "My Calendar",        en: "My Calendar",     color: "#f08c00", icon: "✨" },
    family:    { th: "ครอบครัว",            en: "Family",          color: "#d6409f", icon: "🏠" },
    holiday:   { th: "วันหยุดไทย",          en: "Thai holidays",   color: "#2f9e44", icon: "🇹🇭" },
    world:     { th: "วันหยุดต่างประเทศ",     en: "World holidays",  color: "#868e96", icon: "🌍" },
  };
  const GROUP_ORDER = Object.keys(GROUPS);

  const SUBJECTS = [
    { re: /เคมี|chem/i,                 th: "เคมี",          en: "Chemistry",  icon: "⚗️" },
    { re: /ชีว|bio/i,                    th: "ชีววิทยา",       en: "Biology",    icon: "🧬" },
    { re: /ฟิสิกส์|physic/i,             th: "ฟิสิกส์",         en: "Physics",    icon: "🧲" },
    { re: /ดาราศาสตร์|astro/i,           th: "ดาราศาสตร์",      en: "Astronomy",  icon: "🔭" },
    { re: /วิทยาการคำนวณ|comput|coding/i, th: "วิทยาการคำนวณ",  en: "Computing",  icon: "💻" },
    { re: /โครงงาน|project/i,            th: "โครงงาน",        en: "Project",    icon: "🛠️" },
    { re: /คณิต|math/i,                  th: "คณิตศาสตร์",      en: "Math",       icon: "📐" },
    { re: /อังกฤษ|english/i,             th: "ภาษาอังกฤษ",     en: "English",    icon: "🔤" },
  ];

  function classifyCalendar(cal) {
    const id = cal.id || "", name = cal.summary || "";
    if (id.includes("#holiday@")) return /^(th|en)\.th#/.test(id) ? "holiday" : "world";
    if (id.startsWith("classroom")) return "classwork";
    if (id.startsWith("family")) return "family";
    if (cal.primary) return "school";
    if (/module|รามคำแหง|มหาวิทยาลัย|university|course/i.test(name)) return "courses";
    return "personal";
  }

  function subjectOf(name) {
    const s = SUBJECTS.find((x) => x.re.test(name));
    if (!s) return { th: name, en: name, icon: "📘" };
    // Keep the course term (e.g. "2" in วิทยาการคำนวณ2) so two computing classes stay distinct.
    const n = /วิทยาการคำนวณ\s*(\d)/.exec(name);
    return n ? { th: `${s.th} ${n[1]}`, en: `${s.en} ${n[1]}`, icon: s.icon } : s;
  }

  // Turns a raw Google event into the one format the whole UI uses.
  function normalize(raw, cal) {
    const group = cal.group;
    let title = (raw.summary || "(no title)").trim();
    let kind = "event";
    let tag = "";

    const busy = /^🔴\s*ไม่ว่าง\s*[:：]\s*/u;
    const off = /^🟢\s*วันหยุด\s*[:：]\s*/u;
    const task = /^(assignment|quiz assignment|question|material|งาน|คำถาม|แบบทดสอบ)\s*[:：]\s*/iu;
    if (busy.test(title)) { kind = "busy"; tag = "busy"; title = title.replace(busy, ""); }
    else if (off.test(title)) { kind = "dayoff"; tag = "dayoff"; title = title.replace(off, ""); }
    else if (task.test(title)) { kind = "due"; title = title.replace(task, ""); }
    else if (group === "holiday" || group === "world") kind = "holiday";
    else if (group === "classwork") kind = "due";
    if (/สอบ|exam|midterm|final|quiz/i.test(title) && kind !== "dayoff" && kind !== "holiday") kind = "exam";
    title = title.replace(/^[\p{Extended_Pictographic}️\s]+/u, "").trim() || title;

    const allDay = !!raw.start.date;
    const start = allDay ? parseDate(raw.start.date) : new Date(raw.start.dateTime);
    let end = allDay ? parseDate(raw.end.date) : new Date(raw.end.dateTime);
    if (allDay) end = addDays(end, -1); // Google's all-day end is exclusive.

    const desc = raw.description || "";
    const classroomLink = (desc.match(/https:\/\/classroom\.google\.com\/\S+/) || [])[0];
    return {
      id: `${cal.id}|${raw.id}`, calendarId: cal.id, calendarName: cal.name, group,
      subject: group === "classwork" ? cal.subject : null,
      title, kind, allDay, start, end,
      location: raw.location || "", description: desc,
      link: raw.htmlLink || "", classroomLink,
      rawId: raw.id, rawSummary: raw.summary || "", tag, writable: !!cal.writable,
      recurring: !!raw.recurringEventId,
      repeats: false, seriesKey: "", // set by markRepeating()
    };
  }

  // Thai holidays come in two calendars (Thai and English). Merge each pair
  // into one event that carries both names, so it shows once in either language.
  function mergeHolidayLanguages(events) {
    const isTh = (e) => e.calendarId.startsWith("th.th#");
    const isEn = (e) => e.calendarId.startsWith("en.th#");
    const enByDay = new Map();
    events.filter(isEn).forEach((e) => {
      const k = dayKey(e.start);
      if (!enByDay.has(k)) enByDay.set(k, []);
      enByDay.get(k).push(e);
    });
    const used = new Set();
    events.filter(isTh).forEach((th) => {
      const list = enByDay.get(dayKey(th.start));
      const en = list && list.find((x) => !used.has(x));
      if (en) { used.add(en); th.titleEn = en.title; }
    });
    return events.filter((e) => !used.has(e));
  }

  // "Routine" events: anything that repeats the same way, either a real Google
  // repeating event or the same title at the same time entered on 3+ days.
  // These are drawn as a continuous bar along the bottom of each day.
  function markRepeating(events) {
    const tod = (d) => `${d.getHours()}:${d.getMinutes()}`;
    const days = new Map();
    events.forEach((e) => {
      e.seriesKey = `${e.calendarId}|${e.title}|${e.allDay ? "allday" : `${tod(e.start)}-${tod(e.end)}`}`;
      if (!days.has(e.seriesKey)) days.set(e.seriesKey, new Set());
      days.get(e.seriesKey).add(dayKey(e.start));
    });
    events.forEach((e) => {
      const skip = e.kind === "holiday" || e.kind === "dayoff";
      e.repeats = !skip && (e.recurring || (!e.allDay && days.get(e.seriesKey).size >= 3));
    });
  }

  // ---------------------------------------------------------------- state
  const cfg = window.LIFE_PLANNER_CONFIG || {};
  const state = {
    lang: localStorage.getItem(LS.lang) || "th",
    view: localStorage.getItem(LS.view) || (innerWidth < 720 ? "agenda" : "month"),
    cursor: startOfDay(new Date()),
    hidden: new Set(JSON.parse(localStorage.getItem(LS.hidden) || "[]")),
    calendars: [], events: [], query: "",
    token: null, demo: true, cache: new Map(),
  };
  const t = (k) => I18N[state.lang][k];
  const locale = () => (state.lang === "th" ? "th-TH" : "en-GB");

  // ---------------------------------------------------------------- dates
  function parseDate(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function dayKey(d) { return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
  function sameDay(a, b) { return dayKey(a) === dayKey(b); }
  function startOfWeek(d) { const x = startOfDay(d); const wd = (x.getDay() + 6) % 7; return addDays(x, -wd); } // Monday
  function fmt(d, o) { return new Intl.DateTimeFormat(locale(), o).format(d); }
  function fmtTime(d) { return fmt(d, { hour: "2-digit", minute: "2-digit", hour12: false }); }

  function visibleRange() {
    const c = state.cursor;
    if (state.view === "week") { const s = startOfWeek(c); return [s, addDays(s, 7)]; }
    if (state.view === "agenda") { const s = new Date(c.getFullYear(), c.getMonth(), 1); return [s, new Date(c.getFullYear(), c.getMonth() + 1, 1)]; }
    const first = new Date(c.getFullYear(), c.getMonth(), 1);
    const s = startOfWeek(first);
    return [s, addDays(s, 42)];
  }
  // Load a little wider than what is shown so the sidebar always has the next 3 weeks.
  function fetchRange() {
    const [s, e] = visibleRange();
    const today = startOfDay(new Date());
    return [s < today ? s : today, new Date(Math.max(+e, +addDays(today, 22)))];
  }

  function eventsOn(day, list = filtered()) {
    const d0 = startOfDay(day), d1 = addDays(d0, 1);
    return list.filter((e) => (e.allDay ? e.start <= d0 && e.end >= d0 : e.start < d1 && e.end > d0))
      .sort(eventSort);
  }
  function eventSort(a, b) {
    if (a.repeats !== b.repeats) return a.repeats ? 1 : -1; // routines go last
    if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
    return a.start - b.start || GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group);
  }
  function filtered() {
    const q = state.query.toLowerCase();
    return state.events.filter((e) => !state.hidden.has(e.calendarId) &&
      (!q || `${e.title} ${e.titleEn || ""} ${e.calendarName} ${e.location}`.toLowerCase().includes(q)));
  }

  // ---------------------------------------------------------------- Google auth + API
  let tokenClient = null;
  const clientId = () => localStorage.getItem(LS.clientId) || cfg.clientId || "";

  function restoreToken() {
    try {
      const tok = JSON.parse(sessionStorage.getItem(SS_TOKEN) || "null");
      if (tok && tok.expiresAt > Date.now() + 60000) state.token = tok;
    } catch (_) { /* ignore */ }
  }

  function initTokenClient() {
    if (!clientId() || !window.google || !google.accounts || !google.accounts.oauth2) return false;
    tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: clientId(), scope: SCOPE,
      callback: (resp) => {
        if (resp.error) return showBanner(t("authError") + resp.error, "error");
        state.token = { value: resp.access_token, scope: resp.scope || "", expiresAt: Date.now() + (resp.expires_in - 30) * 1000 };
        sessionStorage.setItem(SS_TOKEN, JSON.stringify(state.token));
        state.demo = false; state.cache.clear();
        boot();
      },
      error_callback: (err) => showBanner(t("authError") + (err.message || err.type), "error"),
    });
    return true;
  }

  function signIn() {
    if (!clientId()) { showBanner(t("needClientId"), "warn"); return openModal("settingsModal"); }
    if (!tokenClient && !initTokenClient()) return setTimeout(signIn, 400); // GIS script still loading
    // Ask again with consent when the saved sign-in was read-only (older version of the app).
    tokenClient.requestAccessToken({ prompt: state.token && canWrite() ? "" : "consent" });
  }

  function signOut() {
    if (state.token && window.google) google.accounts.oauth2.revoke(state.token.value, () => {});
    state.token = null; sessionStorage.removeItem(SS_TOKEN);
    state.demo = true; state.cache.clear(); state.demoData = null;
    boot();
  }

  async function api(path, params = {}, method = "GET", body) {
    if (!state.token || state.token.expiresAt < Date.now()) { state.token = null; throw new Error("expired"); }
    const url = new URL(API + path);
    Object.entries(params).forEach(([k, v]) => v != null && url.searchParams.set(k, v));
    const headers = { Authorization: `Bearer ${state.token.value}` };
    if (body) headers["Content-Type"] = "application/json";
    const r = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 401) { state.token = null; sessionStorage.removeItem(SS_TOKEN); throw new Error("expired"); }
    if (!r.ok) throw new Error(`${r.status} ${(await r.json().catch(() => ({}))).error?.message || ""}`);
    return r.status === 204 ? null : r.json().catch(() => null);
  }
  const canWrite = () => !!(state.token && (state.token.scope || "").includes("calendar.events"));

  async function loadCalendars() {
    const items = [];
    let pageToken;
    do {
      const res = await api("/users/me/calendarList", { maxResults: 250, pageToken });
      items.push(...res.items); pageToken = res.nextPageToken;
    } while (pageToken);
    state.calendars = items.map((c) => {
      const cal = { id: c.id, name: c.summaryOverride || c.summary, primary: !!c.primary, summary: c.summary,
        writable: c.accessRole === "owner" || c.accessRole === "writer" };
      cal.group = classifyCalendar(cal);
      if (cal.primary && /@/.test(cal.name)) cal.name = state.lang === "th" ? "ปฏิทินโรงเรียน" : "School calendar";
      if (cal.group === "classwork") cal.subject = subjectOf(cal.name);
      return cal;
    }).sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) || a.name.localeCompare(b.name, "th"));
  }

  async function loadEvents() {
    const [from, to] = fetchRange();
    const key = `${+from}-${+to}`;
    if (state.cache.has(key)) { state.events = state.cache.get(key); return; }
    const errors = [];
    const lists = await Promise.all(state.calendars.map(async (cal) => {
      try {
        const out = [];
        let pageToken;
        do {
          const res = await api(`/calendars/${encodeURIComponent(cal.id)}/events`, {
            timeMin: from.toISOString(), timeMax: to.toISOString(),
            singleEvents: "true", orderBy: "startTime", maxResults: 2500, pageToken,
          });
          out.push(...res.items.filter((e) => e.status !== "cancelled").map((e) => normalize(e, cal)));
          pageToken = res.nextPageToken;
        } while (pageToken);
        return out;
      } catch (err) {
        if (err.message === "expired") throw err;
        errors.push(cal.name); return [];
      }
    }));
    state.events = mergeHolidayLanguages(lists.flat());
    state.cache.set(key, state.events);
    if (errors.length) showBanner(t("loadError") + errors.join(", "), "warn");
  }

  // ---------------------------------------------------------------- demo data
  function loadDemo() {
    if (state.demoData) { state.calendars = state.demoData.calendars; state.events = state.demoData.events; return; }
    const T = startOfDay(new Date());
    const at = (days, h, m = 0) => { const d = addDays(T, days); d.setHours(h, m); return d; };
    const cals = [
      { id: "demo-school", name: state.lang === "th" ? "ปฏิทินโรงเรียน" : "School calendar", group: "school", writable: true, primary: true },
      { id: "demo-chem", name: "เคมี 407", group: "classwork", subject: subjectOf("เคมี") },
      { id: "demo-phys", name: "Physics 4/7", group: "classwork", subject: subjectOf("Physics") },
      { id: "demo-comp", name: "วิทยาการคำนวณ2", group: "classwork", subject: subjectOf("วิทยาการคำนวณ2") },
      { id: "demo-module", name: "ปฏิทิน MODULE", group: "courses", writable: true },
      { id: "demo-me", name: "My Calendar", group: "personal", writable: true },
      { id: "demo-family", name: "ครอบครัว", group: "family", writable: true },
      { id: "th.th#demo", name: "วันหยุดในไทย", group: "holiday" },
      { id: "demo-de", name: "Holidays in Germany", group: "world" },
    ];
    const by = Object.fromEntries(cals.map((c) => [c.id, c]));
    const raw = [
      ["demo-school", "🔴 ไม่ว่าง: ประชุมผู้ปกครอง", at(1, 8, 30), at(1, 12)],
      ["demo-school", "🟢 วันหยุด: วันหยุดโรงเรียน", T, T, true],
      ["demo-school", "สอบกลางภาค วันที่ 1", addDays(T, 9), addDays(T, 9), true],
      ["demo-school", "🔴 ไม่ว่าง: ค่ายผู้นำ ม.4", addDays(T, 5), addDays(T, 6), true],
      ["demo-chem", "Assignment: แบบฝึกหัด พันธะเคมี", at(2, 23, 59), at(2, 23, 59)],
      ["demo-phys", "Assignment: Lab report — projectile motion", at(4, 23, 59), at(4, 23, 59)],
      ["demo-comp", "Quiz: Python loops", at(6, 9), at(6, 10)],
      ["demo-module", "Module 3 live session", at(3, 19), at(3, 21)],
      ["demo-me", "Gym", at(0, 17), at(0, 18)],
      ["demo-me", "Read 30 pages", at(2, 20), at(2, 21)],
      ["demo-family", "Dinner at grandma's", at(5, 18), at(5, 20)],
      ["th.th#demo", "วันรัฐธรรมนูญ", addDays(T, 3), addDays(T, 3), true, "Constitution Day"],
      ["demo-de", "2. Advent", addDays(T, 7), addDays(T, 7), true],
    ];
    // A routine: Thai music practice, Mon–Fri 16:40–18:30 (a repeating event).
    for (let i = -10; i < 35; i++) {
      const d = addDays(T, i);
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      raw.push(["demo-me", "ซ้อมดนตรีไทย", at(i, 16, 40), at(i, 18, 30), false, null, "practice"]);
    }
    state.calendars = cals;
    state.events = raw.map(([cid, summary, s, e, allDay, en, series], i) => {
      const toG = (d) => (allDay ? { date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` } : { dateTime: d.toISOString() });
      const ev = normalize({ id: `d${i}`, summary, start: toG(s), end: toG(allDay ? addDays(e, 1) : e), recurringEventId: series || undefined }, by[cid]);
      if (en) ev.titleEn = en;
      return ev;
    });
    state.demoData = { calendars: state.calendars, events: state.events };
  }

  // ---------------------------------------------------------------- rendering helpers
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const titleOf = (e) => (state.lang === "en" && e.titleEn ? e.titleEn : e.title);
  const groupLabel = (g) => GROUPS[g][state.lang];

  function badge(e) {
    if (e.subject) return `${e.subject.icon} ${e.subject[state.lang]}`;
    if (e.kind === "busy" || e.kind === "dayoff" || e.kind === "exam") return t("kind")[e.kind];
    return "";
  }
  function timeLabel(e) {
    if (e.kind === "due" && !e.allDay) return `${t("due")} ${fmtTime(e.end)}`;
    if (e.allDay) return t("allDay");
    return `${fmtTime(e.start)}–${fmtTime(e.end)}`;
  }

  function chip(e, compact) {
    const g = GROUPS[e.group];
    const time = e.allDay ? "" : `<span class="chip-time">${esc(e.kind === "due" ? fmtTime(e.end) : fmtTime(e.start))}</span>`;
    return `<button class="ev ev-${e.kind} ${e.allDay ? "ev-allday" : ""} ${compact ? "ev-compact" : ""}"
      style="--c:${g.color}" data-ev="${esc(e.id)}" title="${esc(titleOf(e))}">
      ${time}<span class="ev-title">${e.kind === "due" ? "📌 " : e.kind === "exam" ? "📝 " : ""}${esc(titleOf(e))}</span></button>`;
  }

  function row(e, showDate) {
    const g = GROUPS[e.group];
    const b = badge(e);
    const date = showDate ? `<span class="row-date">${esc(fmt(e.kind === "due" ? e.end : e.start, { weekday: "short", day: "numeric", month: "short" }))}</span>` : "";
    return `<li><button class="row ev-${e.kind}" style="--c:${g.color}" data-ev="${esc(e.id)}">
      <span class="row-bar"></span>
      <span class="row-main"><span class="row-title">${esc(titleOf(e))}</span>
      <span class="row-meta">${date}<span>${esc(timeLabel(e))}</span>${b ? `<span class="tag">${esc(b)}</span>` : ""}<span class="muted">${g.icon} ${esc(groupLabel(e.group))}</span></span></span>
    </button></li>`;
  }

  // Routine bars for one row of days (a month week or the week view). Each
  // series keeps the same lane across the row, so its bar lines up into one
  // continuous line from day to day, and its label shows where a run begins.
  function routineLanes(days, list) {
    const perDay = days.map((d) => eventsOn(d, list).filter((e) => e.repeats));
    const order = [];
    perDay.flat().forEach((e) => { if (!order.includes(e.seriesKey)) order.push(e.seriesKey); });
    return days.map((d, i) => {
      if (!order.length) return "";
      const bars = order.map((key) => {
        const e = perDay[i].find((x) => x.seriesKey === key);
        if (!e) return '<span class="rbar rbar-gap"></span>';
        const left = i > 0 && perDay[i - 1].some((x) => x.seriesKey === key);
        const right = i < days.length - 1 && perDay[i + 1].some((x) => x.seriesKey === key);
        const label = left ? "" : `${e.allDay ? "" : `<span class="chip-time">${esc(fmtTime(e.start))}</span>`}<span class="rbar-title">${esc(titleOf(e))}</span>`;
        return `<button class="rbar ${left ? "cont-l" : ""} ${right ? "cont-r" : ""}" style="--c:${GROUPS[e.group].color}"
          data-ev="${esc(e.id)}" title="${esc(`${timeLabel(e)} · ${titleOf(e)}`)}">${label}</button>`;
      }).join("");
      return `<div class="routines">${bars}</div>`;
    });
  }

  // ---------------------------------------------------------------- views
  function renderMonth() {
    const [s] = visibleRange();
    const month = state.cursor.getMonth();
    const today = new Date();
    const list = filtered();
    const heads = [...Array(7)].map((_, i) => `<div class="dow">${esc(fmt(addDays(s, i), { weekday: "short" }))}</div>`).join("");
    const lanes = [];
    for (let w = 0; w < 6; w++) lanes.push(...routineLanes([...Array(7)].map((_, i) => addDays(s, w * 7 + i)), list));
    const cells = [...Array(42)].map((_, i) => {
      const d = addDays(s, i);
      const all = eventsOn(d, list);
      const evs = all.filter((e) => !e.repeats);
      const max = 3;
      const holiday = all.some((e) => e.kind === "dayoff" || e.kind === "holiday");
      return `<div class="cell ${d.getMonth() !== month ? "out" : ""} ${sameDay(d, today) ? "is-today" : ""} ${holiday ? "is-holiday" : ""}" data-day="${+d}">
        <div class="cell-num">${d.getDate()}</div>
        ${evs.slice(0, max).map((e) => chip(e, true)).join("")}
        ${evs.length > max ? `<button class="more" data-day="${+d}">${esc(t("more").replace("{n}", evs.length - max))}</button>` : ""}
        ${lanes[i]}
      </div>`;
    }).join("");
    $("#view").innerHTML = `<div class="month">${heads}${cells}</div>`;
  }

  function renderWeek() {
    const [s] = visibleRange();
    const today = new Date();
    const list = filtered();
    const days = [...Array(7)].map((_, i) => addDays(s, i));
    const lanes = routineLanes(days, list);
    $("#view").innerHTML = `<div class="week">${days.map((d, i) => {
      const all = eventsOn(d, list);
      const evs = all.filter((e) => !e.repeats);
      return `<div class="wcol ${sameDay(d, today) ? "is-today" : ""}" data-day="${+d}">
        <div class="whead"><span>${esc(fmt(d, { weekday: "short" }))}</span><b>${d.getDate()}</b></div>
        <div class="wbody">${evs.map((e) => chip(e, false)).join("") || (all.length ? "" : '<span class="empty-dot">·</span>')}</div>
        ${lanes[i]}
      </div>`;
    }).join("")}</div>`;
  }

  function renderAgenda() {
    const [s, e] = visibleRange();
    const list = filtered();
    const out = [];
    for (let d = s; d < e; d = addDays(d, 1)) {
      const evs = eventsOn(d, list);
      if (!evs.length) continue;
      out.push(`<section class="aday ${sameDay(d, new Date()) ? "is-today" : ""}">
        <h3><span class="adnum">${d.getDate()}</span><span>${esc(fmt(d, { weekday: "long" }))}</span></h3>
        <ul class="rows">${evs.map((x) => row(x, false)).join("")}</ul></section>`);
    }
    $("#view").innerHTML = out.join("") || `<p class="empty">${esc(t("noEvents"))}</p>`;
  }

  function renderSidebar() {
    const today = startOfDay(new Date());
    $("#todayDate").textContent = fmt(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const tl = eventsOn(today);
    $("#todayList").innerHTML = tl.map((e) => row(e, false)).join("") || `<li class="empty">${esc(t("nothingToday"))}</li>`;

    const horizon = addDays(today, 21);
    const up = filtered().filter((e) => (e.kind === "due" || e.kind === "exam") && e.end >= today && e.start < horizon)
      .sort((a, b) => (a.kind === "due" ? a.end : a.start) - (b.kind === "due" ? b.end : b.start)).slice(0, 12);
    $("#upcomingList").innerHTML = up.map((e) => row(e, true)).join("") || `<li class="empty">${esc(t("nothingUpcoming"))}</li>`;

    const groups = GROUP_ORDER.map((g) => {
      const cals = state.calendars.filter((c) => c.group === g);
      if (!cals.length) return "";
      return `<div class="fgroup" style="--c:${GROUPS[g].color}">
        <div class="fgroup-head">${GROUPS[g].icon} ${esc(groupLabel(g))}</div>
        ${cals.map((c) => `<label class="fitem"><input type="checkbox" data-cal="${esc(c.id)}" ${state.hidden.has(c.id) ? "" : "checked"}>
          <span class="swatch"></span><span>${esc(c.subject ? `${c.subject.icon} ${c.subject[state.lang]}` : c.name)}</span></label>`).join("")}
      </div>`;
    }).join("");
    $("#filters").innerHTML = groups;
  }

  function renderTitle() {
    const c = state.cursor;
    if (state.view === "week") {
      const [s] = visibleRange(); const e = addDays(s, 6);
      $("#rangeTitle").textContent = `${fmt(s, { day: "numeric", month: "short" })} – ${fmt(e, { day: "numeric", month: "short", year: "numeric" })}`;
    } else {
      $("#rangeTitle").textContent = fmt(c, { month: "long", year: "numeric" });
    }
    document.querySelectorAll("[data-view]").forEach((b) => b.classList.toggle("active", b.dataset.view === state.view));
  }

  function renderStatic() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    $("#langBtn").textContent = state.lang === "th" ? "EN" : "ไทย";
    $("#authBtn").textContent = state.demo ? t("signIn") : t("signOut");
    $("#newEventBtn").hidden = !writableCals().length;
    $("#loading").textContent = t("loading");
  }

  function render() {
    markRepeating(state.events);
    renderStatic(); renderTitle(); renderSidebar();
    ({ month: renderMonth, week: renderWeek, agenda: renderAgenda })[state.view]();
  }

  // ---------------------------------------------------------------- detail modal
  function showEvent(id) {
    const e = state.events.find((x) => x.id === id);
    if (!e) return;
    const g = GROUPS[e.group];
    const multi = e.allDay && !sameDay(e.start, e.end);
    const when = e.allDay
      ? (multi ? `${fmt(e.start, { day: "numeric", month: "short" })} – ${fmt(e.end, { day: "numeric", month: "short", year: "numeric" })}` : fmt(e.start, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))
      : `${fmt(e.start, { weekday: "long", day: "numeric", month: "long" })} · ${timeLabel(e)}`;
    const desc = e.description.replace(/https:\/\/classroom\.google\.com\/\S+/g, "").replace(/<[^>]+>/g, " ").trim();
    const b = badge(e);
    $("#eventDetail").innerHTML = `
      <div class="detail-head" style="--c:${g.color}"><span class="tag tag-solid">${g.icon} ${esc(groupLabel(e.group))}</span>${b ? `<span class="tag">${esc(b)}</span>` : ""}</div>
      <h2 class="detail-title">${esc(titleOf(e))}</h2>
      ${e.titleEn && state.lang === "th" ? `<p class="muted">${esc(e.titleEn)}</p>` : ""}
      ${e.titleEn && state.lang === "en" ? `<p class="muted">${esc(e.title)}</p>` : ""}
      <p class="detail-when">🕒 ${esc(when)}</p>
      ${e.location ? `<p>📍 ${esc(e.location)}</p>` : ""}
      ${desc ? `<p class="detail-desc">${esc(desc)}</p>` : ""}
      <p class="muted">${esc(t("from"))}: ${esc(e.calendarName)}</p>
      ${e.writable ? "" : `<p class="hint">🔒 ${esc(t("readOnly"))}</p>`}
      <div class="modal-actions">
        ${e.writable ? `<button class="chip-btn danger" data-delete="${esc(e.id)}">${esc(t("del"))}</button><button class="chip-btn" data-edit="${esc(e.id)}">✏️ ${esc(t("edit"))}</button>` : ""}
        ${e.classroomLink ? `<a class="chip-btn" target="_blank" rel="noopener" href="${esc(e.classroomLink)}">${esc(t("openClassroom"))}</a>` : ""}
        ${e.link ? `<a class="primary-btn" target="_blank" rel="noopener" href="${esc(e.link)}">${esc(t("openInGoogle"))}</a>` : ""}
      </div>`;
    openModal("eventModal");
  }
  function openModal(id) { $("#" + id).hidden = false; }
  function closeModals() { document.querySelectorAll(".modal").forEach((m) => { m.hidden = true; }); }

  function showBanner(msg, type = "info") {
    const b = $("#banner");
    b.textContent = msg; b.className = `banner banner-${type}`; b.hidden = !msg;
  }


  // ---------------------------------------------------------------- editing
  // Create / edit / delete events on calendars you own. Classroom and holiday
  // calendars are read-only in Google, so they never offer these buttons.
  const TAG_PREFIX = { busy: "🔴 ไม่ว่าง: ", dayoff: "🟢 วันหยุด: " };
  const pad = (n) => String(n).padStart(2, "0");
  const dateVal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const timeVal = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const writableCals = () => state.calendars.filter((c) => c.writable);
  let editing = null; // the event being edited, or null for a new one

  function defaultCalendarId() {
    const ws = writableCals();
    const last = localStorage.getItem("lp.lastCalendar");
    return (ws.find((c) => c.id === last) || ws.find((c) => /^my calendar$/i.test(c.name)) || ws.find((c) => c.group === "personal") || ws[0] || {}).id;
  }

  function openEditor(ev, day) {
    if (!state.demo && !canWrite()) { showBanner(t("needWrite"), "warn"); return signIn(); }
    if (!writableCals().length) return;
    editing = ev || null;
    const f = $("#editForm");
    f.reset();
    $("#editHeading").textContent = ev ? t("editEvent") : t("newEvent").replace(/^＋\s*/, "");
    $("#fCalendar").innerHTML = writableCals().map((c) => `<option value="${esc(c.id)}">${GROUPS[c.group].icon} ${esc(c.name)}</option>`).join("");
    let start, end, allDay;
    if (ev) {
      start = ev.start; end = ev.end; allDay = ev.allDay;
      f.elements.evTitle.value = ev.rawSummary.replace(/^🔴\s*ไม่ว่าง\s*[:：]\s*|^🟢\s*วันหยุด\s*[:：]\s*/u, "") || ev.title; f.elements.calendar.value = ev.calendarId; f.elements.tag.value = ev.tag || "";
      f.elements.location.value = ev.location; f.elements.description.value = ev.description;
    } else {
      const base = day ? new Date(day) : new Date();
      start = new Date(base); start.setHours(day && !sameDay(base, new Date()) ? 9 : new Date().getHours() + 1, 0, 0, 0);
      end = new Date(+start + 3600e3); allDay = false;
      f.elements.calendar.value = defaultCalendarId();
    }
    f.elements.allDay.checked = allDay;
    f.elements.startDate.value = dateVal(start); f.elements.endDate.value = dateVal(end);
    f.elements.startTime.value = allDay ? "09:00" : timeVal(start); f.elements.endTime.value = allDay ? "10:00" : timeVal(end);
    f.elements.calendar.disabled = !!(ev && ev.recurring);
    $("#recurringNote").hidden = !(ev && ev.recurring);
    $("#demoNote").hidden = !state.demo;
    $("#deleteBtn").hidden = !ev;
    $("#deleteBtn").textContent = t("del"); delete $("#deleteBtn").dataset.armed;
    $("#formError").textContent = "";
    syncAllDay();
    closeModals(); openModal("editModal");
    f.elements.evTitle.focus();
  }

  function syncAllDay() {
    const on = $("#editForm").elements.allDay.checked;
    document.querySelectorAll(".time-input").forEach((el) => { el.hidden = on; });
  }

  function readForm() {
    const f = $("#editForm");
    const title = f.elements.evTitle.value.trim();
    if (!title) throw new Error(t("needTitle"));
    const allDay = f.elements.allDay.checked;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    let start, end;
    if (allDay) {
      if (f.elements.endDate.value < f.elements.startDate.value) throw new Error(t("endBeforeStart"));
      const endEx = dateVal(addDays(parseDate(f.elements.endDate.value), 1)); // Google wants an exclusive end date
      start = { date: f.elements.startDate.value, dateTime: null, timeZone: null };
      end = { date: endEx, dateTime: null, timeZone: null };
    } else {
      const s = new Date(`${f.elements.startDate.value}T${f.elements.startTime.value}`);
      const e = new Date(`${f.elements.endDate.value}T${f.elements.endTime.value}`);
      if (e < s) throw new Error(t("endBeforeStart"));
      start = { dateTime: s.toISOString(), timeZone: tz, date: null };
      end = { dateTime: e.toISOString(), timeZone: tz, date: null };
    }
    return {
      calendarId: f.elements.calendar.value,
      body: {
        summary: (TAG_PREFIX[f.elements.tag.value] || "") + title,
        location: f.elements.location.value.trim(), description: f.elements.description.value,
        start, end,
        // Day-off entries don't block your time, just like the school calendar marks them.
        transparency: f.elements.tag.value === "dayoff" ? "transparent" : "opaque",
      },
    };
  }

  async function saveEvent() {
    let data;
    try { data = readForm(); } catch (err) { $("#formError").textContent = err.message; return; }
    const { calendarId, body } = data;
    localStorage.setItem("lp.lastCalendar", calendarId);
    const btn = $("#saveEventBtn"); btn.disabled = true; btn.textContent = t("saving");
    try {
      if (state.demo) demoSave(calendarId, body);
      else if (editing) {
        let rawId = editing.rawId;
        if (calendarId !== editing.calendarId) {
          const moved = await api(`/calendars/${encodeURIComponent(editing.calendarId)}/events/${encodeURIComponent(rawId)}/move`, { destination: calendarId }, "POST");
          rawId = moved.id;
        }
        await api(`/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(rawId)}`, {}, "PATCH", body);
      } else {
        await api(`/calendars/${encodeURIComponent(calendarId)}/events`, {}, "POST", body);
      }
      closeModals(); state.cache.clear(); await refresh(); toast(t("saved"));
    } catch (err) {
      $("#formError").textContent = t("saveError") + (err.message === "expired" ? t("needWrite") : err.message);
    } finally { btn.disabled = false; btn.textContent = t("save"); }
  }

  async function deleteEvent(ev, btn) {
    if (!btn.dataset.armed) { btn.dataset.armed = "1"; btn.textContent = t("confirmDelete"); return; }
    btn.disabled = true;
    try {
      if (state.demo) state.events.splice(state.events.indexOf(ev), 1);
      else await api(`/calendars/${encodeURIComponent(ev.calendarId)}/events/${encodeURIComponent(ev.rawId)}`, {}, "DELETE");
      closeModals(); state.cache.clear(); await refresh(); toast(t("deleted"));
    } catch (err) {
      btn.textContent = t("saveError") + err.message;
    } finally { btn.disabled = false; }
  }

  function demoSave(calendarId, body) {
    const cal = state.calendars.find((c) => c.id === calendarId);
    const strip = (x) => (x.date ? { date: x.date } : { dateTime: x.dateTime });
    const raw = { id: editing ? editing.rawId : `new${Date.now()}`, summary: body.summary, location: body.location,
      description: body.description, start: strip(body.start), end: strip(body.end) };
    const ev = normalize(raw, cal);
    if (editing) state.events[state.events.indexOf(editing)] = ev; else state.events.push(ev);
  }

  let toastTimer;
  function toast(msg) {
    const el = $("#toast"); el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  // ---------------------------------------------------------------- boot + events
  let loadSeq = 0;
  async function refresh() {
    const seq = ++loadSeq;
    if (state.demo) { loadDemo(); render(); return; }
    $("#loading").hidden = false;
    try {
      if (!state.calendars.length || state.calendars[0].id.startsWith("demo")) await loadCalendars();
      await loadEvents();
    } catch (err) {
      if (err.message === "expired") { state.demo = true; state.calendars = []; showBanner(t("demo"), "info"); loadDemo(); }
      else showBanner(t("loadError") + err.message, "error");
    } finally {
      if (seq === loadSeq) { $("#loading").hidden = true; render(); }
    }
  }

  function boot() {
    state.demo = !state.token;
    state.calendars = [];
    showBanner(state.demo ? (clientId() ? t("demo") : t("needClientId")) : "", state.demo && !clientId() ? "warn" : "info");
    refresh();
  }

  function move(dir) {
    const c = state.cursor;
    state.cursor = state.view === "week" ? addDays(c, 7 * dir) : new Date(c.getFullYear(), c.getMonth() + dir, 1);
    refresh();
  }

  function wire() {
    $("#prevBtn").onclick = () => move(-1);
    $("#nextBtn").onclick = () => move(1);
    $("#todayBtn").onclick = () => { state.cursor = startOfDay(new Date()); refresh(); };
    document.querySelectorAll("[data-view]").forEach((b) => {
      b.onclick = () => { state.view = b.dataset.view; localStorage.setItem(LS.view, state.view); refresh(); };
    });
    $("#langBtn").onclick = () => {
      state.lang = state.lang === "th" ? "en" : "th"; localStorage.setItem(LS.lang, state.lang);
      state.calendars.forEach((c) => { if (c.primary) c.name = state.lang === "th" ? "ปฏิทินโรงเรียน" : "School calendar"; });
      if (state.demo) { boot(); } else render();
    };
    $("#themeBtn").onclick = () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next; localStorage.setItem(LS.theme, next);
    };
    $("#authBtn").onclick = () => (state.demo ? signIn() : signOut());
    $("#settingsBtn").onclick = () => { $("#clientIdInput").value = clientId(); openModal("settingsModal"); };
    $("#saveClientBtn").onclick = () => {
      const v = $("#clientIdInput").value.trim();
      if (v) localStorage.setItem(LS.clientId, v); else localStorage.removeItem(LS.clientId);
      tokenClient = null; closeModals(); boot();
    };
    $("#newEventBtn").onclick = () => openEditor(null);
    $("#editForm").onsubmit = (ev) => { ev.preventDefault(); saveEvent(); };
    $("#editForm").elements.allDay.onchange = syncAllDay;
    $("#editForm").elements.startDate.onchange = (ev) => {
      const f = $("#editForm"); if (f.elements.endDate.value < ev.target.value) f.elements.endDate.value = ev.target.value;
    };
    $("#clearClientBtn").onclick = () => { $("#clientIdInput").value = ""; };
    $("#searchBox").oninput = (ev) => { state.query = ev.target.value.trim(); render(); };
    $("#toggleAllBtn").onclick = () => {
      const allOn = state.calendars.every((c) => !state.hidden.has(c.id));
      state.calendars.forEach((c) => (allOn ? state.hidden.add(c.id) : state.hidden.delete(c.id)));
      localStorage.setItem(LS.hidden, JSON.stringify([...state.hidden])); render();
    };
    document.addEventListener("change", (ev) => {
      const id = ev.target.dataset && ev.target.dataset.cal;
      if (!id) return;
      ev.target.checked ? state.hidden.delete(id) : state.hidden.add(id);
      localStorage.setItem(LS.hidden, JSON.stringify([...state.hidden])); render();
    });
    document.addEventListener("click", (ev) => {
      const evBtn = ev.target.closest("[data-ev]");
      if (evBtn) return showEvent(evBtn.dataset.ev);
      const more = ev.target.closest(".more");
      if (more) { state.cursor = new Date(+more.dataset.day); state.view = "week"; return refresh(); }
      const ed = ev.target.closest("[data-edit]");
      if (ed) return openEditor(state.events.find((x) => x.id === ed.dataset.edit));
      const del = ev.target.closest("[data-delete]");
      if (del) return deleteEvent(state.events.find((x) => x.id === del.dataset.delete), del);
      if (ev.target.closest("#deleteBtn")) return editing && deleteEvent(editing, ev.target.closest("#deleteBtn"));
      const day = ev.target.closest(".cell[data-day], .wcol[data-day]");
      if (day && writableCals().length) return openEditor(null, +day.dataset.day);
      if (ev.target.closest("[data-close]") || ev.target.classList.contains("modal")) closeModals();
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") closeModals();
      if (ev.target.matches("input, textarea, select") || !$("#editModal").hidden) return;
      if (ev.key === "ArrowLeft") move(-1);
      if (ev.key === "ArrowRight") move(1);
      if (ev.key === "t") { state.cursor = startOfDay(new Date()); refresh(); }
    });
  }

  document.documentElement.dataset.theme = localStorage.getItem(LS.theme) ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  restoreToken();
  wire();
  boot();
})();
