// node --test mood-tracker/
const test = require('node:test');
const eq = require('node:assert').deepStrictEqual;
const L = require('./logic.js');

test('after midnight still counts as the day just lived', () => {
  eq(L.dayKey(new Date(2027, 0, 1, 0, 30)), '2026-12-31');
  eq(L.dayKey(new Date(2027, 0, 1, 4, 0)), '2027-01-01');
  eq(['03:59', '04:00', '11:00', '18:00'].map(t => L.currentSlot(new Date(`2027-01-01T${t}:00`))), ['bed', 'wake', 'mid', 'bed']);
});
test('day colour: own pick, then majority, then the latest check-in', () => {
  eq(L.dayMood({ wake: 'sad', mid: 'sad', bed: 'happy' }), 'sad');
  eq(L.dayMood({ wake: 'sad', mid: 'bored', bed: 'happy' }), 'happy');
  eq(L.dayMood({ wake: 'sad', mid: 'bored' }), 'bored');
  eq(L.dayMood({ wake: 'sad', cover: 'soso' }), 'soso');
  eq(L.dayMood({ note: 'x' }), null);
});
test('backups drop anything unknown', () => {
  const days = { '2027-02-30': { wake: 'sad' }, '2027-01-01': { wake: 'sad', mid: '<b>', x: 1 }, '2027-01-02': {} };
  eq(L.parseBackup(JSON.stringify({ app: 'mood-tracker', days })), { '2027-01-01': { wake: 'sad' } });
  for (const bad of ['{}', 'null', 'x']) { let threw = false; try { L.parseBackup(bad); } catch { threw = true; } eq(threw, true); }
});
test('dates and counts', () => {
  eq(L.shift('2027-03-01', -1), '2027-02-28');
  eq(L.daysIn(2028, 1), 29);
  eq(L.counts({ '2027-01-01': { bed: 'sad' }, '2026-01-01': { bed: 'sad' } }, '2027-', 'bed').sad, 1);
});
test('reminders skip logged and past check-ins, and late-night ones follow their day', () => {
  const now = new Date(2027, 0, 1, 12, 0);
  const s = L.cleanSettings({ lock: 'x', reminders: { wake: { time: '99:00' }, bed: { time: '00:30' } } });
  eq([s.lock, s.reminders.wake.time, s.reminders.bed.time], [true, '07:00', '00:30']);
  const list = L.upcoming(now, { '2027-01-02': { wake: 'sad' } }, s, 2);
  eq(list.map(r => [r.day, r.slot, r.at.getDate(), r.at.getHours()]),
    [['2027-01-01', 'mid', 1, 12], ['2027-01-01', 'bed', 2, 0], ['2027-01-02', 'mid', 2, 12], ['2027-01-02', 'bed', 3, 0]]);
  eq(new Set(list.map(r => r.id)).size, 4);
  s.reminders.mid.on = false;
  eq(L.upcoming(now, {}, s, 1).map(r => r.slot), ['bed']);
});
test('entries saved by the first version (four moods) still load', () => {
  const old = { '2027-01-01': { wake: 'happy', mid: 'soso', bed: 'bored', cover: 'sad', note: 'x' } };
  eq(L.cleanDays(old), old);
});
