import { useState } from 'react';
import { dateKey, eventTime, makeEvent, REMINDER_OPTIONS } from '../calendar';
import { dim } from '../utils';
import { notificationStatus, enableNotifications, showReminder } from '../notifications';
import ConfirmModal from '../components/ConfirmModal';

export default function CalendarPage({ events, onChange, initialDate }) {
  const now = new Date();
  const today = dateKey(now);
  const [selected, setSelected] = useState(initialDate || today);
  const [view, setView] = useState(() => (initialDate || today).slice(0, 7));
  const [draft, setDraft] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState(notificationStatus);
  const [notificationMessage, setNotificationMessage] = useState('');
  const [year, monthNumber] = view.split('-').map(Number);
  const month = monthNumber - 1;
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = dim(year, month);
  const monthLabel = new Date(year, month, 1).toLocaleDateString('en', { month: 'long', year: 'numeric' });
  const dayLabel = new Date(eventTime(selected, '12:00')).toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const dayEvents = events.filter(event => event.date === selected).sort((a, b) => a.time.localeCompare(b.time));
  const byDay = new Map();
  for (const event of events) {
    if (!byDay.has(event.date)) byDay.set(event.date, []);
    byDay.get(event.date).push(event);
  }
  const navigate = delta => {
    const next = new Date(year, month + delta, 1);
    next.setDate(Math.min(Number(selected.slice(-2)), dim(next.getFullYear(), next.getMonth())));
    const nextDate = dateKey(next);
    setView(nextDate.slice(0, 7)); setSelected(nextDate);
  };
  const addEvent = () => {
    const soon = new Date(Date.now() + 60 * 60000);
    const time = dateKey(soon) === selected ? `${String(soon.getHours()).padStart(2, '0')}:${String(soon.getMinutes()).padStart(2, '0')}` : '09:00';
    setDraft({ title: '', message: '', date: selected, time, reminderMinutes: '0' });
    setError('');
  };
  const submit = event => {
    event.preventDefault();
    try {
      const previous = events.find(item => item.id === draft.id);
      const saved = makeEvent(draft, previous);
      onChange(previous ? events.map(item => item.id === saved.id ? saved : item) : [...events, saved]);
      setSelected(saved.date); setView(saved.date.slice(0, 7)); setDraft(null); setError('');
    } catch (failure) { setError(failure.message); }
  };
  const remove = () => {
    try { onChange(events.filter(event => event.id !== deleting.id)); setDeleting(null); setError(''); }
    catch (failure) { setError(failure.message); setDeleting(null); }
  };
  const enable = async () => {
    try {
      const next = await enableNotifications();
      setStatus(next);
      setNotificationMessage(next === 'denied' ? 'Notifications are blocked. Allow them in your browser site settings; in-app reminders still work.' : '');
    } catch { setNotificationMessage('Could not enable notifications. In-app reminders still work.'); }
  };
  const testNotification = async () => {
    const shown = await showReminder('MindsetStack reminders', 'Your calendar notifications are ready.');
    setNotificationMessage(shown ? 'Test notification sent. If no banner appeared, check your system notification settings and Do Not Disturb.' : 'System notification unavailable. Check notification permissions; in-app reminders still work.');
  };

  return <section className="event-calendar" aria-label="Event calendar">
    <div className="calendar-heading">
      <div><div className="page-title">CALENDAR</div><p className="page-subtitle">Make room for what matters. Plan your day and get a reminder.</p></div>
      <button className="btn-primary" onClick={addEvent}>＋ Add event</button>
    </div>
    <div className="calendar-notification-settings">
      <div><strong>🔔 Reminders</strong><p>{status === 'desktop' ? 'Closing the window keeps reminders running in the system tray. Use the tray menu to quit.' : 'Keep this browser tab open for reminders. In-app messages work even without notification permission.'}</p></div>
      {status === 'desktop' || status === 'granted'
        ? <button className="btn-icon" onClick={testNotification}>Test notification</button>
        : <button className="btn-icon" onClick={enable} disabled={status === 'unsupported'}>{status === 'denied' ? 'Check notification permission' : 'Enable notifications'}</button>}
    </div>
    {notificationMessage && <p role="status" className="calendar-feedback">{notificationMessage}</p>}
    {error && !draft && <p role="alert" className="calendar-error">{error}</p>}
    <div className="calendar-layout">
      <div className="card calendar-month">
        <div className="calendar-month-nav">
          <h2>{monthLabel}</h2>
          <button className="btn-icon" onClick={() => { setView(today.slice(0, 7)); setSelected(today); }}>Today</button>
          <button className="btn-nav" aria-label="Previous calendar month" disabled={view === '1000-01'} onClick={() => navigate(-1)}>‹</button>
          <button className="btn-nav" aria-label="Next calendar month" disabled={view === '9999-12'} onClick={() => navigate(1)}>›</button>
        </div>
        <div className="calendar-weekdays" aria-hidden="true">{['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map(day => <span key={day}>{day}</span>)}</div>
        <div className="calendar-grid">
          {Array.from({ length: offset }, (_, index) => <div className="calendar-day-blank" key={`blank-${index}`} />)}
          {Array.from({ length: count }, (_, index) => {
            const day = index + 1;
            const key = `${view}-${String(day).padStart(2, '0')}`;
            const items = (byDay.get(key) || []).sort((a, b) => a.time.localeCompare(b.time));
            return <button key={key} className={`calendar-day${key === selected ? ' selected' : ''}${key === today ? ' today' : ''}`}
              aria-label={`${key}, ${items.length} event${items.length === 1 ? '' : 's'}`} aria-pressed={key === selected} aria-current={key === today ? 'date' : undefined}
              onClick={() => setSelected(key)}>
              <span className="calendar-day-number">{day}</span>
              {items.slice(0, 2).map(item => <span className="calendar-event-preview" key={item.id}><time>{item.time}</time> {item.title}</span>)}
              {items.length > 2 && <span className="calendar-more">+{items.length - 2} more</span>}
            </button>;
          })}
        </div>
        <p className="calendar-local-time">Times use your device’s local time zone: {Intl.DateTimeFormat().resolvedOptions().timeZone}.</p>
      </div>
      <aside className="card calendar-agenda" aria-label="Selected day events">
        <div className="calendar-agenda-heading"><span className="calendar-eyebrow">YOUR DAY</span><h2>{dayLabel}</h2><p>{dayEvents.length} planned event{dayEvents.length === 1 ? '' : 's'}</p></div>
        {dayEvents.length === 0 && <div className="calendar-empty"><span>☀</span><h3>A little space to plan</h3><p>Add a meeting, appointment, or something you’re looking forward to.</p><button className="btn-primary" onClick={addEvent}>Add an event</button></div>}
        {dayEvents.map(event => <article className="calendar-agenda-event" key={event.id}>
          <time>{event.time}</time><h3>{event.title}</h3>
          {event.message && <p className="calendar-event-message">{event.message}</p>}
          <p className="calendar-reminder-label">{event.reminderMinutes === null ? 'No reminder' : event.notifiedAt ? 'Reminder handled' : `🔔 ${REMINDER_OPTIONS.find(option => option.value === String(event.reminderMinutes))?.label}`}</p>
          <div className="calendar-event-actions"><button className="btn-icon" aria-label={`Edit ${event.title}`} onClick={() => { setDraft({ ...event, reminderMinutes: event.reminderMinutes === null ? '' : String(event.reminderMinutes) }); setError(''); }}>Edit</button><button className="btn-danger" aria-label={`Delete ${event.title}`} onClick={() => setDeleting(event)}>Delete</button></div>
        </article>)}
      </aside>
    </div>
    {draft && <div className="modal-overlay"><form className="calendar-event-form" onSubmit={submit} onKeyDown={event => { if (event.key === 'Escape') setDraft(null); }} role="dialog" aria-modal="true" aria-labelledby="event-form-title">
      <div className="calendar-heading"><h2 id="event-form-title">{draft.id ? 'Edit event' : 'New event'}</h2><button type="button" className="btn-icon" aria-label="Close event form" onClick={() => setDraft(null)}>×</button></div>
      <label>Event title<input autoFocus required maxLength={120} value={draft.title} placeholder="e.g. Dentist appointment" onChange={event => setDraft({ ...draft, title: event.target.value })} /></label>
      <div className="calendar-form-row"><label>Date<input type="date" required min="1000-01-01" max="9999-12-31" value={draft.date} onChange={event => setDraft({ ...draft, date: event.target.value })} /></label><label>Time<input type="time" required value={draft.time} onChange={event => setDraft({ ...draft, time: event.target.value })} /></label></div>
      <label>Remind me<select value={draft.reminderMinutes} onChange={event => setDraft({ ...draft, reminderMinutes: event.target.value })}>{REMINDER_OPTIONS.map(option => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label>
      <label>Notification message (optional)<textarea rows={3} maxLength={2000} value={draft.message} placeholder="Anything you want to remember…" onChange={event => setDraft({ ...draft, message: event.target.value })} /></label>
      {eventTime(draft.date, draft.time) <= now.getTime() && <p className="calendar-feedback">This event is in the past. It will be saved without sending a reminder.</p>}
      {error && <p role="alert" className="calendar-error">{error}</p>}
      <div className="calendar-form-actions"><button type="button" className="btn-icon" onClick={() => setDraft(null)}>Cancel</button><button type="submit" className="btn-primary">Save event</button></div>
    </form></div>}
    {deleting && <ConfirmModal title="DELETE EVENT?" message={`Delete “${deleting.title}” and cancel its reminder?`} onConfirm={remove} onCancel={() => setDeleting(null)} />}
  </section>;
}
