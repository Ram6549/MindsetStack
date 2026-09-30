import test from 'node:test';
import assert from 'node:assert/strict';
import { dateKey, eventTime, makeEvent, validateEvents, dueEvents, reminderTime } from '../src/calendar.js';

const now = new Date(2026, 8, 30, 8).getTime();
const fields = { title: 'Appointment', date: '2026-09-30', time: '10:30', message: 'Bring documents', reminderMinutes: '15' };

test('calendar uses real local dates and rejects invalid dates/times', () => {
  assert.equal(eventTime('2026-09-30', '10:30'), new Date(2026, 8, 30, 10, 30).getTime());
  for (const [date, time] of [['2026-02-29', '10:00'], ['2026-04-31', '10:00'], ['2026-09-30', '24:00'], ['2026-09-30', '12:60']]) assert.equal(Number.isNaN(eventTime(date, time)), true);
  assert.equal(dateKey(new Date(2024, 1, 29, 23, 59)), '2024-02-29');
});

test('reminders fire at the chosen lead time, not early or again after delivery', () => {
  const event = makeEvent(fields, null, now);
  const due = new Date(2026, 8, 30, 10, 15).getTime();
  assert.equal(reminderTime(event), due);
  assert.deepEqual(dueEvents([event], due - 1), []);
  assert.deepEqual(dueEvents([event], due), [event]);
  assert.deepEqual(dueEvents([{ ...event, notifiedAt: due }], due + 1000), []);
  assert.deepEqual(dueEvents([{ ...event, reminderMinutes: null }], due + 1000), []);
});

test('editing/rescheduling rearms a reminder; unchanged edits preserve delivery', () => {
  const delivered = { ...makeEvent(fields, null, now), notifiedAt: now };
  assert.equal(makeEvent(fields, delivered, now).notifiedAt, now);
  const moved = makeEvent({ ...fields, time: '11:00' }, delivered, now);
  assert.equal(moved.id, delivered.id);
  assert.equal(moved.notifiedAt, null);
  assert.equal(reminderTime(moved), new Date(2026, 8, 30, 10, 45).getTime());
});

test('historical event creation stays quiet; pending reminders catch up after a restart', () => {
  const past = makeEvent({ ...fields, time: '07:00' }, null, now);
  assert.deepEqual(dueEvents([past], now), []);
  const pending = makeEvent(fields, null, now);
  assert.deepEqual(dueEvents([pending], now + 24 * 60 * 60000), [pending]);
});

test('calendar validation rejects malformed imports and duplicate IDs', () => {
  const event = makeEvent(fields, null, now);
  for (const input of [{}, [null], [{ ...event, reminderMinutes: -1 }], [{ ...event, title: '' }], [{ ...event, notifiedAt: 'yes' }], [event, event]]) assert.throws(() => validateEvents(input));
  assert.deepEqual(validateEvents([]), []);
});
