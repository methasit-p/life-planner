(() => {
  const L = window.Mood;
  const $ = id => document.getElementById(id);
  const STORE = 'mood-tracker-v1';
  const NAMES = { happy: 'happy', soso: 'so so', bored: 'bored', sad: 'sad' };
  const SLOT_NAMES = { wake: 'ตื่นนอน', mid: 'กลางวัน', bed: 'ก่อนนอน' };
  const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  const WEEKDAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];

  let days = load();
  let today = L.dayKey(new Date());
  let year = +today.slice(0, 4);
  let open = null;
  let focusKey = today;

  function load() {
    try { return L.cleanDays(JSON.parse(localStorage.getItem(STORE) || '{}')); } catch { return {}; }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(days)); }
    catch { say('บันทึกไม่สำเร็จ พื้นที่ในเครื่องอาจเต็มหรือเบราว์เซอร์ไม่อนุญาต'); return false; }
    document.dispatchEvent(new Event('mood:saved'));
    return true;
  }
  function say(text) { $('status').textContent = text; }

  // ---------- drawing ----------
  const FACES = {
    happy: '<path d="M33 49q5-7 10 0M57 49q5-7 10 0"/><path d="M43 63q7 8 14 0"/>',
    soso: '<circle class="dot" cx="38" cy="48" r="3"/><circle class="dot" cx="62" cy="48" r="3"/><path d="M44 65h12"/>',
    bored: '<path d="M32 46h12M56 46h12"/><path d="M35 46a3.5 3.5 0 0 0 7 0M59 46a3.5 3.5 0 0 0 7 0" class="dot"/><path d="M45 66q6-3 11 1"/>',
    sad: '<path d="M33 46q5 5 10 1M57 47q5 4 10-1"/><path d="M44 67q6-6 12 0"/><path class="tear" d="M66 53q5 7 0 9q-5-2 0-9z"/>',
  };
  const head = mood => `
    <circle class="fur" cx="24" cy="25" r="13"/><circle class="fur" cx="76" cy="25" r="13"/>
    <circle class="inner" cx="24" cy="26" r="6"/><circle class="inner" cx="76" cy="26" r="6"/>
    <ellipse class="fur" cx="50" cy="52" rx="40" ry="35"/>
    <ellipse class="muzzle" cx="50" cy="61" rx="16" ry="12"/>
    <ellipse class="nose" cx="50" cy="55" rx="4.5" ry="3"/>
    <circle class="cheek" cx="24" cy="60" r="5.5"/><circle class="cheek" cx="76" cy="60" r="5.5"/>
    <g class="face">${FACES[mood]}</g>`;
  const face = mood => `<svg viewBox="4 8 92 84" aria-hidden="true">${head(mood)}</svg>`;
  const bigBear = mood => `<svg viewBox="0 0 150 112">
    <path class="cloud" d="M14 112q-16-2-10-15q5-10 17-6q5-13 20-9h70q14-5 20 8q14-3 17 8q2 12-12 14z"/>
    <g transform="translate(28 0)">${head(mood)}
      <ellipse class="fur paw" cx="23" cy="88" rx="11" ry="8"/><ellipse class="fur paw" cx="77" cy="88" rx="11" ry="8"/>
    </g></svg>`;

  // ---------- rendering ----------
  const parts = k => k.split('-').map(Number);
  function longDate(k) {
    const [y, m, d] = parts(k);
    return `${WEEKDAYS[new Date(y, m - 1, d).getDay()]} ${d} ${MONTHS[m - 1]} ${y + 543}`;
  }
  function describe(k) {
    const m = L.dayMood(days[k]);
    return `${longDate(k)} ${m ? NAMES[m] : 'ยังไม่บันทึก'}`;
  }

  function renderHeader() {
    $('yearLabel').textContent = year + 543;
    $('nextYear').disabled = year >= +today.slice(0, 4);
    $('bear').innerHTML = bigBear(L.dayMood(days[today]) || 'happy');
  }

  function renderToday() {
    const now = L.currentSlot(new Date());
    const day = days[today] || {};
    $('today').innerHTML = `<h2>วันนี้</h2><div class="today-slots">${L.SLOTS.map(s => `
      <button data-slot="${s}" class="${s === now ? 'now' : ''}" aria-label="${SLOT_NAMES[s]} ${day[s] ? NAMES[day[s]] : 'ยังไม่บันทึก'}">
        <span class="badge ${day[s] || ''}">${day[s] ? face(day[s]) : ''}</span>
        <span>${SLOT_NAMES[s]}</span>
      </button>`).join('')}</div>`;
  }

  function renderGrid() {
    const inYear = focusKey.startsWith(`${year}-`) && focusKey <= today;
    if (!inYear) focusKey = `${year}-01-01`;
    let html = '<span></span>' + [...'JFMAMJJASOND'].map((c, i) => `<span class="mon" title="${MONTHS[i]}">${c}</span>`).join('');
    for (let d = 1; d <= 31; d++) {
      html += `<span class="num">${d}</span>`;
      for (let m = 0; m < 12; m++) {
        if (d > L.daysIn(year, m)) { html += '<span class="void"></span>'; continue; }
        const k = L.key(year, m, d);
        const cls = [L.dayMood(days[k]) || '', k === today ? 'is-today' : ''].join(' ').trim();
        html += `<button class="${cls}" data-k="${k}" tabindex="${k === focusKey ? 0 : -1}" ${k > today ? 'disabled' : ''} aria-label="${describe(k)}"></button>`;
      }
    }
    $('grid').innerHTML = html;
  }

  function renderLegend() {
    const c = L.counts(days, `${year}-`);
    $('legend').innerHTML = L.MOODS.map(m => `<li><span class="face-sm">${face(m)}</span><i class="${m}"></i>${NAMES[m]}<b>${c[m]} วัน</b></li>`).join('');
  }

  function renderRange() {
    const last = year === +today.slice(0, 4) ? +today.slice(5, 7) : 12;
    const old = $('range').value;
    $('range').innerHTML = `<option value="">ทั้งปี ${year + 543}</option>` +
      MONTHS.slice(0, last).map((n, i) => `<option value="${i + 1}">${n}</option>`).join('');
    if (old && +old <= last) $('range').value = old;
  }

  function renderSummary() {
    const m = $('range').value;
    const prefix = m ? `${year}-${String(m).padStart(2, '0')}-` : `${year}-`;
    $('bars').innerHTML = L.SLOTS.map(s => {
      const c = L.counts(days, prefix, s);
      const total = L.MOODS.reduce((n, x) => n + c[x], 0);
      const label = total ? L.MOODS.filter(x => c[x]).map(x => `${NAMES[x]} ${c[x]}`).join(', ') : 'ยังไม่มีบันทึก';
      return `<div class="bar-row"><span>${SLOT_NAMES[s]}</span><div><div class="bar" aria-hidden="true">${
        L.MOODS.filter(x => c[x]).map(x => `<i class="${x}" style="flex:${c[x]}"></i>`).join('')
      }</div><small>${label}</small></div></div>`;
    }).join('');
  }

  function render() {
    renderHeader(); renderToday(); renderGrid(); renderLegend(); renderRange(); renderSummary();
  }

  // ---------- day sheet ----------
  function renderDay() {
    const day = days[open] || {};
    $('dayTitle').textContent = longDate(open);
    $('nextDay').disabled = open >= today;
    $('slots').innerHTML = L.SLOTS.map(s => `<fieldset><legend>${SLOT_NAMES[s]}</legend><div class="choices">${
      L.MOODS.map(m => `<button data-slot="${s}" data-mood="${m}" class="${m}" aria-pressed="${day[s] === m}">${face(m)}<span>${NAMES[m]}</span></button>`).join('')
    }</div></fieldset>`).join('');
    const auto = L.autoMood(day);
    $('cover').innerHTML = `<button data-cover="" class="auto" aria-pressed="${!day.cover}"><i class="${auto || ''}"></i>อัตโนมัติ</button>` +
      L.MOODS.map(m => `<button data-cover="${m}" aria-pressed="${day.cover === m}" aria-label="${NAMES[m]}"><i class="${m}"></i></button>`).join('');
  }
  function openDay(k, slot) {
    open = k;
    renderDay();
    $('note').value = (days[k] || {}).note || '';
    if (!$('day').open) $('day').showModal();
    if (slot) $('slots').querySelector(`[data-slot="${slot}"]`).focus({ focusVisible: false });
  }
  function change(patch) {
    const day = L.cleanDay({ ...days[open], ...patch });
    if (day) days[open] = day; else delete days[open];
    if (save() && navigator.storage && navigator.storage.persist) navigator.storage.persist();
  }
  // Redrawing replaces the pressed button, so put keyboard focus back on its replacement.
  function press(patch, selector) {
    change(patch);
    renderDay();
    const again = $('day').querySelector(selector);
    if (again) again.focus({ focusVisible: false });
  }

  $('slots').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const { slot, mood } = b.dataset;
    press({ [slot]: (days[open] || {})[slot] === mood ? undefined : mood }, `[data-slot="${slot}"][data-mood="${mood}"]`);
  };
  $('cover').onclick = e => {
    const b = e.target.closest('button');
    if (b) press({ cover: b.dataset.cover || undefined }, `[data-cover="${b.dataset.cover}"]`);
  };
  $('note').oninput = e => change({ note: e.target.value });
  $('prevDay').onclick = () => openDay(L.shift(open, -1));
  $('nextDay').onclick = () => openDay(L.shift(open, 1));
  $('closeDay').onclick = () => $('day').close();
  $('day').onclick = e => {
    if (e.target !== $('day')) return;
    const r = $('day').getBoundingClientRect();
    if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) $('day').close();
  };
  $('day').onclose = () => {
    focusKey = open;
    year = +open.slice(0, 4);
    render();
    const cell = $('grid').querySelector(`[data-k="${focusKey}"]`);
    if (cell) cell.focus({ preventScroll: true, focusVisible: false });
  };

  // ---------- page controls ----------
  $('today').onclick = e => {
    const b = e.target.closest('button');
    if (b) openDay(today, b.dataset.slot);
  };
  $('grid').onclick = e => {
    const b = e.target.closest('button');
    if (b) openDay(b.dataset.k);
  };
  $('grid').onkeydown = e => {
    const step = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (!step || !e.target.dataset.k) return;
    e.preventDefault();
    const [y, m, d] = parts(e.target.dataset.k);
    const next = $('grid').querySelector(`[data-k="${L.key(y, m - 1 + step[0], d + step[1])}"]:not([disabled])`);
    if (!next) return;
    e.target.tabIndex = -1; next.tabIndex = 0; next.focus();
    focusKey = next.dataset.k;
  };
  $('prevYear').onclick = () => { year--; render(); };
  $('nextYear').onclick = () => { year++; render(); };
  $('range').onchange = renderSummary;

  $('exportBtn').onclick = async () => {
    const name = `mood-tracker-${today}.json`;
    const text = JSON.stringify({ app: 'mood-tracker', version: 1, days }, null, 1);
    if (window.MoodNative) return say(await window.MoodNative.share(name, text));
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    say(`สร้างไฟล์สำรองแล้ว ${Object.keys(days).length} วัน`);
  };
  $('importBtn').onclick = () => $('importFile').click();
  $('importFile').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const incoming = L.parseBackup(await file.text());
      const clash = Object.keys(incoming).filter(k => days[k] && JSON.stringify(days[k]) !== JSON.stringify(incoming[k])).length;
      if (clash && !confirm(`มี ${clash} วันที่ข้อมูลไม่ตรงกับในเครื่อง ใช้ข้อมูลจากไฟล์แทนไหม`)) return say('ยกเลิกแล้ว ข้อมูลในเครื่องยังเหมือนเดิม');
      days = { ...days, ...incoming };
      const ok = save();
      render();
      if (ok) say(`นำเข้าแล้ว ${Object.keys(incoming).length} วัน`);
    } catch { say('อ่านไฟล์นี้ไม่ได้ ต้องเป็นไฟล์ที่สำรองจากแอปนี้'); }
  };

  // Left open overnight, the page must move on to the new day.
  function refresh() {
    if (document.hidden || $('day').open) return;
    const now = L.dayKey(new Date());
    if (now !== today) { today = now; focusKey = now; year = +now.slice(0, 4); }
    render();
  }
  document.addEventListener('visibilitychange', refresh);

  window.MoodApp = { say, openDay, getDays: () => days, slotNames: SLOT_NAMES, lockFace: bigBear('bored') };
  render();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.Capacitor) navigator.serviceWorker.register('sw.js');
})();
