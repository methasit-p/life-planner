(function () {
  const C = window.PackCore;
  const KEY = "packlist.v1";
  const STATE_URL = "./__state.json";
  const SENT_URL = "./__sent.json";
  const $ = (id) => document.getElementById(id);
  // Inside the Android app (APK) we hand reminders to Android's own alarm system.
  const NATIVE = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  const LN = !NATIVE ? null : window.capacitorLocalNotifications ? capacitorLocalNotifications.LocalNotifications : Capacitor.Plugins.LocalNotifications;
  document.documentElement.classList.toggle("native", NATIVE);

  // ---------- state

  const SEED = {
    lists: [{
      id: "school",
      name: "ไปโรงเรียน",
      items: ["น้ำเปล่า", "ร่ม", "สายชาร์จ 2 อัน", "พาวเวอร์แบงค์", "ทิชชู่", "ยาดม", "หูฟัง", "ยาพารา", "น้ำมันปลา", "ที่รองแก้ว"],
      repeat: "WEEKDAYS",
      start: "2026-12-21",
      until: "2027-03-05",
    }],
    checks: {},
    // Days off that fall on weekdays this term.
    skips: { "2026-12-31": { school: true }, "2027-01-01": { school: true }, "2027-02-22": { school: true } },
    reminders: [{ time: "20:00", target: "tomorrow" }, { time: "06:30", target: "today" }],
  };

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.lists)) return s;
    } catch (e) { /* fall through */ }
    return JSON.parse(JSON.stringify(SEED));
  }
  let state = load();

  function save() {
    // Keep two weeks of ticks; older ones are noise.
    const cutoff = C.addDays(C.today(), -14);
    for (const k of Object.keys(state.checks)) if (k < cutoff) delete state.checks[k];
    for (const k of Object.keys(state.skips)) if (k < cutoff) delete state.skips[k];
    localStorage.setItem(KEY, JSON.stringify(state));
    mirror();
    if (NATIVE) scheduleNative(); else scheduleTimers();
  }

  // The service worker can't read localStorage, so hand it a copy.
  function mirror() {
    if (!("caches" in window)) return;
    caches.open("packlist-data").then((c) =>
      c.put(STATE_URL, new Response(JSON.stringify(state), { headers: { "content-type": "application/json" } }))
    ).catch(() => {});
  }

  // ---------- day screen

  let selected = new Date().getHours() >= 12 ? C.addDays(C.today(), 1) : C.today();

  function relLabel(day) {
    const t = C.today();
    if (day === t) return "วันนี้";
    if (day === C.addDays(t, 1)) return "พรุ่งนี้";
    if (day === C.addDays(t, -1)) return "เมื่อวาน";
    const diff = Math.round((C.fromIso(day) - C.fromIso(t)) / 864e5);
    return diff > 0 ? `อีก ${diff} วัน` : `${-diff} วันก่อน`;
  }

  function dayLists(day) { return state.lists.filter((l) => C.occurs(l, day)); }

  function dayDone(day) {
    const ls = dayLists(day).filter((l) => !C.isSkipped(state, day, l.id));
    return ls.length > 0 && ls.every((l) => C.checkedOf(state, day, l.id).length >= l.items.length);
  }

  function renderStrip() {
    const strip = $("day-strip");
    strip.textContent = "";
    const t = C.today();
    for (let i = 0; i < 7; i++) {
      const day = C.addDays(t, i);
      const d = C.fromIso(day);
      const b = document.createElement("button");
      const has = dayLists(day).some((l) => !C.isSkipped(state, day, l.id));
      b.className = [has && "has", has && dayDone(day) && "done", day === selected && "sel", i === 0 && "today"].filter(Boolean).join(" ");
      b.innerHTML = `<span class="dow">${C.DOW[d.getDay()]}</span><span class="dnum">${d.getDate()}</span><span class="mark"></span>`;
      b.onclick = () => { selected = day; renderDay(); };
      strip.appendChild(b);
    }
  }

  const TICK = '<svg viewBox="0 0 32 32"><path d="M6 17l6 6L27 6"/></svg>';

  function renderDay() {
    $("day-eyebrow").textContent = relLabel(selected);
    $("day-title").textContent = C.longDate(selected);
    const t = C.today();
    $("btn-jump-today").hidden = selected >= t && selected <= C.addDays(t, 6);
    renderStrip();

    const body = $("day-body");
    body.textContent = "";
    const lists = dayLists(selected);

    if (!lists.length) {
      body.innerHTML = `<div class="empty"><p class="big">ว่าง ไม่ต้องเตรียมอะไร</p><p>วันนี้ไม่มีลิสต์ไหนตรงวัน</p></div>`;
      return;
    }

    for (const list of lists) {
      const done = C.checkedOf(state, selected, list.id);
      const skipped = C.isSkipped(state, selected, list.id);
      const n = list.items.filter((it) => done.includes(it)).length;
      const complete = n === list.items.length;

      const card = document.createElement("article");
      card.className = "tag" + (complete && !skipped ? " complete" : "") + (skipped ? " skipped" : "");

      const top = document.createElement("div");
      top.className = "tag-top";
      const h = document.createElement("h2");
      h.className = "tag-name";
      h.textContent = list.name;
      const count = document.createElement("span");
      count.className = "tag-count";
      count.textContent = skipped ? "งด" : `${n}/${list.items.length}`;
      top.append(h, count);

      const meta = document.createElement("p");
      meta.className = "tag-meta";
      meta.textContent = skipped ? "วันนี้ไม่ต้องไป ไม่เตือน" : (complete ? "ครบแล้ว ปิดกระเป๋าได้" : `เหลืออีก ${list.items.length - n} ชิ้น`);

      card.append(top, meta);
      if (complete && !skipped) {
        const s = document.createElement("span");
        s.className = "stamp";
        s.textContent = "ครบ";
        card.appendChild(s);
      }

      const ul = document.createElement("ul");
      ul.className = "items";
      for (const it of list.items) {
        const li = document.createElement("li");
        const b = document.createElement("button");
        b.className = "item" + (done.includes(it) ? " on" : "");
        b.setAttribute("aria-pressed", done.includes(it));
        b.innerHTML = `<span class="box">${TICK}</span><span class="txt"></span>`;
        b.querySelector(".txt").textContent = it;
        b.onclick = () => toggle(list, it);
        li.appendChild(b);
        ul.appendChild(li);
      }
      card.appendChild(ul);

      const foot = document.createElement("div");
      foot.className = "tag-foot";
      const bulk = document.createElement("button");
      bulk.className = "bulk";
      bulk.textContent = n ? "เริ่มใหม่" : "ติ๊กทั้งหมด";
      bulk.onclick = () => setAll(list, !n);
      const skip = document.createElement("button");
      skip.textContent = skipped ? "วันนี้ต้องไป" : "วันนี้ไม่ต้องไป";
      skip.onclick = () => toggleSkip(list);
      foot.append(bulk, skip);
      card.appendChild(foot);

      body.appendChild(card);
    }
  }

  function setChecks(listId, arr) {
    state.checks[selected] = state.checks[selected] || {};
    state.checks[selected][listId] = arr;
  }

  function toggle(list, item) {
    const done = C.checkedOf(state, selected, list.id).slice();
    const i = done.indexOf(item);
    if (i >= 0) done.splice(i, 1); else done.push(item);
    setChecks(list.id, done);
    save();
    if (navigator.vibrate) navigator.vibrate(8);
    renderDay();
  }

  function setAll(list, on) {
    setChecks(list.id, on ? list.items.slice() : []);
    save();
    renderDay();
  }

  function toggleSkip(list) {
    state.skips[selected] = state.skips[selected] || {};
    if (state.skips[selected][list.id]) delete state.skips[selected][list.id];
    else state.skips[selected][list.id] = true;
    save();
    renderDay();
  }

  $("btn-jump-today").onclick = () => { selected = C.today(); renderDay(); };

  // ---------- lists screen

  const REPEAT_TXT = { NONE: "วันเดียว", DAILY: "ทุกวัน", WEEKDAYS: "จันทร์–ศุกร์", WEEKLY: "ทุกสัปดาห์" };

  function renderLists() {
    const body = $("lists-body");
    body.textContent = "";
    if (!state.lists.length) {
      body.innerHTML = `<div class="empty"><p class="big">ยังไม่มีลิสต์</p><p>กด "+ ลิสต์ใหม่" ด้านบน</p></div>`;
      return;
    }
    for (const list of state.lists) {
      const b = document.createElement("button");
      b.className = "list-row";
      let when = list.repeat === "NONE" ? C.longDate(list.start) : REPEAT_TXT[list.repeat];
      if (list.repeat === "WEEKLY") when = `ทุกวัน${C.DOW[C.fromIso(list.start).getDay()].replace(".", "")}`;
      if (list.repeat !== "NONE" && list.until) when += ` ถึง ${C.longDate(list.until)}`;
      b.innerHTML = `<b></b><p></p><div class="peek"></div>`;
      b.querySelector("b").textContent = list.name;
      b.querySelector("p").textContent = `${list.items.length} ชิ้น · ${when}`;
      b.querySelector(".peek").textContent = list.items.join(" · ");
      b.onclick = () => openEditor(list);
      body.appendChild(b);
    }
  }

  const dlg = $("editor");
  const form = $("editor-form");
  let editing = null;

  function syncUntil() { $("until-field").hidden = form.repeat.value === "NONE"; }
  form.repeat.onchange = syncUntil;

  function openEditor(list) {
    editing = list || null;
    $("editor-title").textContent = list ? "แก้ลิสต์" : "ลิสต์ใหม่";
    form.name.value = list ? list.name : "";
    form.items.value = list ? list.items.join("\n") : "";
    form.start.value = list ? list.start : selected;
    form.repeat.value = list ? list.repeat : "NONE";
    form.until.value = list ? (list.until || "") : "";
    $("btn-delete-list").hidden = !list;
    syncUntil();
    dlg.showModal();
  }

  $("btn-new-list").onclick = () => openEditor(null);

  form.addEventListener("submit", (e) => {
    if (e.submitter && e.submitter.value === "cancel") return;
    const items = [...new Set(form.items.value.split("\n").map((s) => s.trim()).filter(Boolean))];
    if (!items.length) { e.preventDefault(); toast("ใส่ของอย่างน้อยหนึ่งชิ้น"); return; }
    const repeat = form.repeat.value;
    const until = repeat === "NONE" ? "" : form.until.value;
    if (until && until < form.start.value) { e.preventDefault(); toast("วันสุดท้ายต้องไม่ก่อนวันแรก"); return; }
    const data = { name: form.name.value.trim(), items, repeat, start: form.start.value, until };
    if (editing) Object.assign(editing, data);
    else state.lists.push(Object.assign({ id: Date.now().toString(36) }, data));
    save();
    renderLists();
    renderDay();
    toast("บันทึกแล้ว");
  });

  $("btn-delete-list").onclick = () => {
    if (!editing) return;
    if (!confirm(`ลบ "${editing.name}" ?`)) return;
    state.lists = state.lists.filter((l) => l !== editing);
    save();
    dlg.close();
    renderLists();
    renderDay();
  };

  // ---------- settings screen

  function renderSettings() {
    const ul = $("reminders");
    ul.textContent = "";
    state.reminders.forEach((r, i) => {
      const li = document.createElement("li");
      const t = document.createElement("input");
      t.type = "time";
      t.value = r.time;
      t.onchange = () => { if (t.value) { r.time = t.value; save(); } };
      const s = document.createElement("select");
      s.innerHTML = `<option value="tomorrow">ของที่ต้องใช้พรุ่งนี้</option><option value="today">ของที่ต้องใช้วันนี้</option>`;
      s.value = r.target;
      s.onchange = () => { r.target = s.value; save(); };
      const x = document.createElement("button");
      x.className = "x";
      x.setAttribute("aria-label", "ลบเวลานี้");
      x.textContent = "×";
      x.onclick = () => { state.reminders.splice(i, 1); save(); renderSettings(); };
      li.append(t, s, x);
      ul.appendChild(li);
    });
    renderPerm();
  }

  $("btn-add-reminder").onclick = () => {
    state.reminders.push({ time: "21:00", target: "tomorrow" });
    save();
    renderSettings();
  };

  async function renderPerm() {
    const st = $("perm-state");
    const btn = $("btn-perm");
    if (NATIVE) {
      const p = (await LN.checkPermissions()).display;
      st.textContent = p === "granted" ? "เปิดแล้ว" : p === "denied" ? "ถูกปิดไว้ ไปเปิดในตั้งค่าแอป" : "ยังไม่ได้เปิด";
      btn.hidden = p === "granted";
      return;
    }
    if (!("Notification" in window)) { st.textContent = "เบราว์เซอร์นี้ส่งแจ้งเตือนไม่ได้"; btn.hidden = true; return; }
    const p = Notification.permission;
    st.textContent = p === "granted" ? "เปิดแล้ว" : p === "denied" ? "ถูกปิดไว้ ไปเปิดในตั้งค่าเว็บไซต์ของ Chrome" : "ยังไม่ได้เปิด";
    btn.hidden = p !== "default";
  }

  $("btn-perm").onclick = async () => {
    if (NATIVE) {
      await LN.requestPermissions();
      await renderPerm();
      scheduleNative();
      return;
    }
    await Notification.requestPermission();
    renderPerm();
    if (Notification.permission === "granted") { await registerPeriodic(); toast("เปิดแจ้งเตือนแล้ว"); }
  };

  $("btn-test").onclick = async () => {
    if (NATIVE) {
      const n = C.buildNotice(state, { target: "tomorrow" }, C.today()) || { title: "ทดสอบ", body: "พรุ่งนี้ยังไม่มีอะไรต้องเตรียม", day: C.today() };
      await LN.schedule({ notifications: [nativeNotice(1, n, new Date(Date.now() + 3000))] });
      toast("อีก 3 วินาทีจะเด้ง");
      return;
    }
    if (!("Notification" in window) || Notification.permission !== "granted") { toast("เปิดแจ้งเตือนก่อน"); return; }
    const n = C.buildNotice(state, { target: "tomorrow" }, C.today()) || C.buildNotice(state, { target: "today" }, C.today());
    await notify(n || { title: "ทดสอบ", body: "พรุ่งนี้ยังไม่มีอะไรต้องเตรียม", tag: "packlist-test", day: C.today() });
  };

  $("btn-export").onclick = async () => {
    if (NATIVE) {
      // No downloads folder inside the app: put the backup on the clipboard instead.
      try { await navigator.clipboard.writeText(JSON.stringify(state)); toast("คัดลอกข้อมูลแล้ว วางเก็บไว้ในโน้ตได้"); }
      catch (e) { toast("คัดลอกไม่ได้"); }
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
    a.download = `packlist-${C.today()}.json`;
    a.click();
  };

  $("file-import").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const s = JSON.parse(await f.text());
      if (!Array.isArray(s.lists)) throw new Error();
      state = Object.assign({ checks: {}, skips: {}, reminders: [] }, s);
      save();
      renderAll();
      toast("เอาข้อมูลเข้าแล้ว");
    } catch (err) { toast("ไฟล์นี้ใช้ไม่ได้"); }
    e.target.value = "";
  };

  // ---------- notifications

  async function readSent() {
    try { const r = await (await caches.open("packlist-data")).match(SENT_URL); return r ? await r.json() : {}; }
    catch (e) { return {}; }
  }
  async function markSent(key) {
    const sent = await readSent();
    sent[key] = Date.now();
    for (const k of Object.keys(sent)) if (Date.now() - sent[k] > 3 * 864e5) delete sent[k];
    try { await (await caches.open("packlist-data")).put(SENT_URL, new Response(JSON.stringify(sent))); } catch (e) {}
  }

  async function notify(n) {
    const opts = { body: n.body, tag: n.tag, renotify: true, icon: "icons/icon-192.png", badge: "icons/badge.png", data: { day: n.day } };
    const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
    if (reg) return reg.showNotification(n.title, opts);
    return new Notification(n.title, opts);
  }

  async function fire(reminder, firedOn, key) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const sent = await readSent();
    if (sent[key]) return;
    const n = C.buildNotice(state, reminder, firedOn);
    await markSent(key);
    if (n) await notify(n);
  }

  let timers = [];
  function scheduleTimers() {
    timers.forEach(clearTimeout);
    timers = [];
    const now = new Date();
    for (const r of state.reminders) {
      const [h, m] = r.time.split(":").map(Number);
      const at = new Date(now);
      at.setHours(h, m, 0, 0);
      if (at <= now) at.setDate(at.getDate() + 1);
      const firedOn = C.iso(at);
      timers.push(setTimeout(() => fire(r, firedOn, `${firedOn}|${r.time}|${r.target}`), at - now));
    }
  }

  // ---------- native (APK) reminders

  function nativeNotice(id, n, at) {
    return {
      id, title: n.title, body: n.body, channelId: "packlist",
      schedule: { at, allowWhileIdle: true },
      extra: { day: n.day },
    };
  }

  let nativeTimer;
  function scheduleNative() {
    clearTimeout(nativeTimer);
    nativeTimer = setTimeout(async () => {
      try {
        const pend = await LN.getPending();
        if (pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map((x) => ({ id: x.id })) });
        const now = new Date();
        const out = [];
        // Three weeks ahead; every app open pushes the window forward again.
        for (let i = 0; i < 21; i++) {
          const day = C.addDays(C.today(), i);
          state.reminders.forEach((r, k) => {
            const [h, m] = r.time.split(":").map(Number);
            const at = C.fromIso(day);
            at.setHours(h, m, 0, 0);
            if (at <= now) return;
            const n = C.buildNotice(state, r, day);
            if (n) out.push(nativeNotice(Number(day.replace(/-/g, "").slice(2)) * 10 + k, n, at));
          });
        }
        if (out.length) await LN.schedule({ notifications: out });
      } catch (e) { console.error("schedule failed", e); }
    }, 300);
  }

  // If the phone was asleep when a reminder was due, say it late rather than never.
  function catchUp() {
    for (const d of C.dueReminders(state, new Date(), 120)) fire(d.reminder, d.firedOn, d.key);
  }

  async function registerPeriodic() {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (!("periodicSync" in reg)) return;
      const st = await navigator.permissions.query({ name: "periodic-background-sync" });
      if (st.state === "granted") await reg.periodicSync.register("packlist-check", { minInterval: 30 * 60 * 1000 });
    } catch (e) { /* not supported: page timers + calendar reminder still work */ }
  }

  // ---------- shell

  function showTab(name) {
    for (const s of ["day", "lists", "settings"]) $("screen-" + s).hidden = s !== name;
    document.querySelectorAll(".tabbar button").forEach((b) => b.classList.toggle("on", b.dataset.tab === name));
    if (name === "lists") renderLists();
    if (name === "settings") renderSettings();
    if (name === "day") renderDay();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".tabbar button").forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));

  let toastTimer;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2000);
  }

  function renderAll() { renderDay(); renderLists(); renderSettings(); }

  // Opened from a notification: jump to that day.
  const q = new URLSearchParams(location.search);
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.get("d") || "")) selected = q.get("d");

  let lastDay = C.today();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    state = load();
    if (C.today() !== lastDay) { lastDay = C.today(); selected = new Date().getHours() >= 12 ? C.addDays(lastDay, 1) : lastDay; }
    renderDay();
    if (NATIVE) { scheduleNative(); return; }
    scheduleTimers();
    catchUp();
  });

  if (NATIVE) {
    LN.createChannel({ id: "packlist", name: "เตือนเตรียมของ", importance: 4, vibration: true }).catch(() => {});
    LN.addListener("localNotificationActionPerformed", (e) => {
      const day = e.notification && e.notification.extra && e.notification.extra.day;
      if (day) selected = day;
      showTab("day");
    });
    LN.checkPermissions().then((p) => { if (p.display !== "granted") LN.requestPermissions().then(scheduleNative); });
  } else if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").then(() => {
      if ("Notification" in window && Notification.permission === "granted") registerPeriodic();
    }).catch(() => {});
    navigator.serviceWorker.addEventListener("message", (e) => {
      if (e.data && e.data.openDay) { selected = e.data.openDay; showTab("day"); }
    });
  }

  if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, JSON.stringify(state));
  mirror();
  showTab("day");
  if (NATIVE) scheduleNative();
  else { scheduleTimers(); catchUp(); }
})();
