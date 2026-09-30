export const REMINDER_OPTIONS = [
  { value: '0', label: 'At event time' },
  { value: '5', label: '5 minutes before' },
  { value: '15', label: '15 minutes before' },
  { value: '30', label: '30 minutes before' },
  { value: '60', label: '1 hour before' },
  { value: '1440', label: '1 day before' },
  { value: '', label: 'No reminder' },
];

export const dateKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

// Dates/times are local wall-clock values, not UTC strings.
export function eventTime(date, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return NaN;
  const [year, month, day] = date.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  if (year < 1000 || year > 9999) return NaN;
  const value = new Date(year, month - 1, day, hours, minutes);
  return value.getFullYear() === year && value.getMonth() === month - 1 && value.getDate() === day && value.getHours() === hours && value.getMinutes() === minutes ? value.getTime() : NaN;
}

export function validateEvents(events) {
  if (!Array.isArray(events) || events.length > 5000) throw new Error('Invalid calendar events (maximum 5,000).');
  const ids = new Set();
  for (const event of events) {
    if (!event || typeof event.id !== 'string' || !event.id || event.id.length > 100 || ids.has(event.id) ||
      typeof event.title !== 'string' || !event.title.trim() || event.title.length > 120 ||
      typeof event.message !== 'string' || event.message.length > 2000 ||
      typeof event.date !== 'string' || typeof event.time !== 'string' || !Number.isFinite(eventTime(event.date, event.time)) ||
      ![null, 0, 5, 15, 30, 60, 1440].includes(event.reminderMinutes) ||
      !(event.notifiedAt === null || (Number.isFinite(event.notifiedAt) && event.notifiedAt > 0))) {
      throw new Error('Invalid calendar event. Check its title, date, time and reminder.');
    }
    ids.add(event.id);
  }
  return events;
}

export const reminderTime = event => event.reminderMinutes === null ? Infinity : eventTime(event.date, event.time) - event.reminderMinutes * 60000;
export const dueEvents = (events, now = Date.now()) => events.filter(event => event.notifiedAt === null && reminderTime(event) <= now);

export function makeEvent(fields, previous = null, now = Date.now()) {
  const event = {
    id: previous?.id ?? crypto.randomUUID(),
    title: fields.title.trim(), message: fields.message.trim(), date: fields.date, time: fields.time,
    reminderMinutes: fields.reminderMinutes === '' ? null : Number(fields.reminderMinutes),
    // Saving a historical event should not unexpectedly issue a notification.
    notifiedAt: eventTime(fields.date, fields.time) <= now ? now : null,
  };
  if (previous && ['title', 'message', 'date', 'time', 'reminderMinutes'].every(key => event[key] === previous[key])) event.notifiedAt = previous.notifiedAt;
  validateEvents([event]);
  return event;
}
