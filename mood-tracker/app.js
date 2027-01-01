(() => {
  const L = window.Mood;
  const $ = id => document.getElementById(id);
  const STORE = 'mood-tracker-v1';
  const NAMES = {
    happy: 'มีความสุข', proud: 'ภูมิใจ', excited: 'ตื่นเต้น', soso: 'เฉยๆ', bored: 'เบื่อหน่าย', stressed: 'เครียด',
    angry: 'โกรธ', anxious: 'กังวล', disappointed: 'ผิดหวัง', sad: 'เสียใจ', lonely: 'เหงา', confused: 'สับสน',
  };
  const SLOT_NAMES = { wake: 'ตื่นนอน', mid: 'กลางวัน', bed: 'ก่อนนอน' };
  const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  const WEEKDAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];

  let days = load();
  let today = L.dayKey(new Date());
  let year = +today.slice(0, 4);
  let open = null;
  let slot = 'wake';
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
    happy: '<path d="M32 49q6-8 12 0M56 49q6-8 12 0"/><path class="mouth" d="M41 62h18q-2 11-9 11t-9-11z"/>',
    proud: '<path d="M32 45q6 7 12 0M56 45q6 7 12 0"/><path d="M41 62q9 10 18 0"/><path class="star" d="M78 30l2.6 6 6.4.6-4.8 4.3 1.4 6.3-5.6-3.3-5.6 3.3 1.4-6.3-4.8-4.3 6.400-.6z"/>',
    excited: '<circle class="dot" cx="37" cy="46" r="6"/><circle class="dot" cx="63" cy="46" r="6"/><circle class="shine" cx="39" cy="44" r="2"/><circle class="shine" cx="65" cy="44" r="2"/><path d="M31 34q5-4 10-1M59 33q5-3 10 1"/><ellipse class="mouth" cx="50" cy="67" rx="5" ry="6"/>',
    soso: '<circle class="dot" cx="38" cy="48" r="3"/><circle class="dot" cx="62" cy="48" r="3"/><path d="M44 66h12"/>',
    bored: '<path d="M31 44h13M56 44h13"/><path d="M36 44a4 4 0 0 0 8 0M61 44a4 4 0 0 0 8 0" class="dot"/><path d="M45 67q6-3 11 0"/>',
    stressed: '<path d="M32 38l11 4M68 38l-11 4"/><circle class="dot" cx="38" cy="49" r="3"/><circle class="dot" cx="62" cy="49" r="3"/><path d="M41 67l4-3 4 3 4-3 4 3 3-3"/>',
    angry: '<path d="M30 38l14 8M70 38l-14 8" stroke-width="4"/><circle class="dot" cx="39" cy="50" r="3"/><circle class="dot" cx="61" cy="50" r="3"/><path d="M42 70q8-9 16 0"/><path class="vein" d="M70 22q1 5-4 5M75 22q0 5 5 5M70 36q0-5-4-5M75 36q0-5 5-5"/>',
    anxious: '<path d="M33 43l9 5-9 5M67 43l-9 5 9 5"/><path class="mouth" d="M42 70q8-11 16 0z"/><path class="tear" d="M80 34q6 9 0 11q-6-2 0-11zM19 42q5 7 0 9q-5-2 0-9z"/>',
    disappointed: '<path d="M32 51q6 3 12-3M68 51q-6 3-12-3"/><path d="M33 41l9-4M67 41l-9-4"/><path d="M44 68q6-3 12 0"/>',
    sad: '<path d="M32 42l10-5M68 42l-10-5"/><circle class="dot" cx="38" cy="49" r="3"/><circle class="dot" cx="62" cy="49" r="3"/><path d="M43 69q7-8 14 0"/><path class="tear" d="M69 52q6 9 0 11q-6-2 0-11z"/>',
    lonely: '<circle class="dot" cx="37" cy="48" r="5"/><circle class="dot" cx="61" cy="48" r="5"/><circle class="shine" cx="35" cy="50" r="2"/><circle class="shine" cx="59" cy="50" r="2"/><path d="M31 39l8-3M67 39l-8-3"/><path d="M47 68q3-2 6 0"/>',
    confused: '<path d="M33 43l9 9M42 43l-9 9M58 43l9 9M67 43l-9 9"/><path d="M40 67q3.5-4 7 0t7 0t6 0"/>',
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
  const badge = mood => `<span class="badge ${mood || ''}">${mood ? face(mood) : ''}</span>`;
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
        ${badge(day[s])}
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
    $('legend').innerHTML = L.MOODS.map(m => `<li>${badge(m)}<span>${NAMES[m]}<b>${c[m]} วัน</b></span></li>`).join('');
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
      const label = total ? L.MOODS.filter(x => c[x]).sort((a, b) => c[b] - c[a]).slice(0, 3).map(x => `${NAMES[x]} ${c[x]}`).join(', ') : 'ยังไม่มีบันทึก';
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
    $('slots').innerHTML = L.SLOTS.map(s => `<button data-slot="${s}" aria-pressed="${s === slot}" aria-label="${SLOT_NAMES[s]} ${day[s] ? NAMES[day[s]] : 'ยังไม่บันทึก'}">
      ${badge(day[s])}<span>${SLOT_NAMES[s]}</span></button>`).join('');
    $('moods').setAttribute('aria-label', `อารมณ์ช่วง${SLOT_NAMES[slot]}`);
    $('moods').innerHTML = L.MOODS.map(m => `<button data-mood="${m}" aria-pressed="${day[slot] === m}">${badge(m)}<span>${NAMES[m]}</span></button>`).join('');
    // Only the day's own moods make sense as its colour; nothing to choose when there is just one.
    const auto = L.autoMood(day);
    const options = L.MOODS.filter(m => m === day.cover || L.SLOTS.some(s => day[s] === m));
    $('coverRow').hidden = options.length < 2;
    $('cover').innerHTML = `<button data-cover="" class="auto" aria-pressed="${!day.cover}"><i class="${auto || ''}"></i>อัตโนมัติ</button>` +
      options.map(m => `<button data-cover="${m}" aria-pressed="${day.cover === m}" aria-label="${NAMES[m]}"><i class="${m}"></i></button>`).join('');
  }
  function openDay(k, at) {
    open = k;
    slot = at || (k === today ? L.currentSlot(new Date()) : L.SLOTS.find(s => !(days[k] || {})[s]) || 'wake');
    renderDay();
    $('note').value = (days[k] || {}).note || '';
    if (!$('day').open) $('day').showModal();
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
    slot = b.dataset.slot;
    press({}, `[data-slot="${slot}"]`);
  };
  $('moods').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const { mood } = b.dataset;
    press({ [slot]: (days[open] || {})[slot] === mood ? undefined : mood }, `[data-mood="${mood}"]`);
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
