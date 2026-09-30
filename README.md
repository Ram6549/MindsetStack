# MindsetStack

A local React/Vite habit, task, calendar and weekly-review tracker with an Electron desktop app.

## Development

Use Node.js 22.12+ and npm (audit checks used Node 24).

```sh
npm ci
npm run dev
npm test
npm run lint
npm run build
```

For desktop development, start `npm run dev`, then run `npx electron .` after Vite reports port 5173 is ready. `npm run electron:dev` starts both concurrently; if Electron starts before Vite is ready, restart Electron. Build the Windows installer with `npm run electron:build`.

## Data and privacy

- Profiles, habits, tasks and journals are stored locally in unencrypted browser/Electron storage. Profiles organize data; they are not accounts or access-control boundaries.
- Exported JSON backups also contain plaintext personal data. Keep backups in a trusted location. Encryption and password protection are not implemented.
- The app uses Google Fonts, which makes requests to Google's font servers. Task and journal content is not sent by the application.
- The desktop app permits one instance at a time. Browser tabs do not synchronize edits; use one tab to avoid overwriting data.
- Edits save immediately. If saving fails, keep the window open, use **Export backup** to preserve the active profile's in-memory edits, free storage, then retry. Profile operations roll back completed writes on ordinary storage failures; localStorage cannot guarantee transactions across a process crash or storage-device failure.
- The recycle bin retains the ten most recently deleted profiles. Removing entries or emptying it is permanent.
- Imports accept version 1 exports up to 2 MB, with validated habits, tasks, dates, completion states and journal fields. Legacy string habits remain supported. Larger backups require a separately designed import/storage change.

## Scoring

Only explicit success counts: `done` for normal habits and `missed` for avoidance habits (shown as a green check in the tracker). Blank days count as incomplete. Habit scores include elapsed days through today; future days remain editable but do not contribute until their date arrives. Past months use the full month. This rule applies to the tracker, dashboard, weekly review and year view.

## Calendar and reminders

Open **Calendar**, select a day, and choose **Add event**. Give the event a title, date and time, plus an optional notification message. Reminders can appear at the event time or 5, 15, 30, 60 minutes or one day beforehand. Choose **No reminder** to keep an event on the calendar without an alert. Events can be edited or deleted from the selected day's agenda.

- Times follow the device's local time zone, shown below the calendar. Invalid dates and nonexistent local times are rejected. Historical events can be saved without sending an immediate reminder.
- Events belong to their profile, but pending reminders are checked for **all profiles**, regardless of the tab/profile currently selected. Editing the date, time or reminder updates its schedule; deleting/resetting a profile cancels its pending events.
- Desktop: closing the window hides it in the **system tray** and keeps reminders running. Double-click the tray icon or use **Open MindsetStack** to return. **Quit MindsetStack** in the tray menu fully exits. Clicking a native reminder reopens the window.
- Browser: use **Enable notifications** and allow the browser's permission request. Keep the tab open. If system notifications are denied or unavailable, reminders still appear as in-app messages. Desktop notifications use a narrow, sender-validated preload bridge; unrelated browser permissions remain denied.
- **Test notification** checks delivery. System settings and Do Not Disturb can suppress banners. Reminders missed during sleep or a full quit are checked on resume/reopen, once. This feature does not start the app automatically at login or wake a powered-off computer.
- Events and their delivered-reminder state are included in profile exports, imports and recycle-bin restoration. Old backups without events still import. No new package dependency is required.

## Security and checks

Production builds include a Content Security Policy. Electron blocks in-app navigation, denies unused permissions, and permits external links only through HTTP(S), without URL credentials. Development stays bound to the loopback interface.

`npm test` runs focused storage-failure, import-validation, external-link-policy, scoring/date, and calendar/reminder tests. These are regression checks, not complete application coverage. `npm audit` includes development/build tooling and Electron; Electron is shipped in the desktop app even though npm lists it as a development dependency.
