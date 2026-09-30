import { useEffect, useState } from 'react';
import { loadEvents, saveEvents } from '../storage';
import { dueEvents } from '../calendar';
import { showReminder } from '../notifications';

export default function ReminderCenter({ profiles, onEventsChanged, onOpen }) {
  const [notices, setNotices] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let busy = false;
    let stopped = false;
    const check = async () => {
      if (busy) return;
      busy = true;
      const deliver = async () => {
        for (const profile of profiles) {
          if (stopped) return;
          const events = loadEvents(profile.id);
          const due = dueEvents(events).slice(0, 3);
          if (!due.length) continue;
          const ids = new Set(due.map(event => event.id));
          const updated = events.map(event => ids.has(event.id) ? { ...event, notifiedAt: Date.now() } : event);
          // Persist delivery before notifying so repeated ticks/reloads cannot repeat it.
          saveEvents(profile.id, updated);
          onEventsChanged(profile.id, updated);
          setNotices(previous => [...previous.filter(event => event.profileId !== profile.id || !ids.has(event.id)), ...due.map(event => ({ ...event, profileId: profile.id, profileName: profile.name }))].slice(-10));
          for (const event of due) {
            const body = `${event.date} at ${event.time} · ${profile.name}${event.message ? '\n' + event.message : ''}`;
            await showReminder(event.title, body.slice(0, 2400));
          }
        }
      };
      try {
        if (navigator.locks) await navigator.locks.request('mindset-calendar-reminders', { ifAvailable: true }, lock => lock ? deliver() : undefined);
        else await deliver();
        setError('');
      } catch (failure) { setError(failure.message); }
      finally { busy = false; }
    };
    const timer = setInterval(check, 1000);
    return () => { stopped = true; clearInterval(timer); };
  }, [profiles, onEventsChanged]);

  return <aside className="calendar-reminders" aria-label="Calendar reminders">
    {error && <div role="alert" className="calendar-notice">Reminders could not be checked: {error}</div>}
    {notices.filter(event => profiles.some(profile => profile.id === event.profileId)).map(event => <div role="alert" className="calendar-notice" key={`${event.profileId}:${event.id}`}>
      <button className="calendar-notice-close" aria-label={`Dismiss reminder for ${event.title}`} onClick={() => setNotices(items => items.filter(item => item !== event))}>×</button>
      <strong>🔔 {event.title}</strong>
      <p>{event.date} · {event.time} · {event.profileName}</p>
      {event.message && <p>{event.message}</p>}
      <button className="btn-icon" onClick={() => onOpen(event.profileId, event.date)}>Open calendar</button>
    </div>)}
  </aside>;
}
