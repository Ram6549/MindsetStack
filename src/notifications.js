export function notificationStatus() {
  if (window.mindsetNotifications) return 'desktop';
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

export async function enableNotifications() {
  if (window.mindsetNotifications) return 'desktop';
  if (!('Notification' in window)) return 'unsupported';
  return Notification.requestPermission();
}

export async function showReminder(title, body) {
  try {
    if (window.mindsetNotifications) return await window.mindsetNotifications.show({ title, body });
    if (notificationStatus() === 'granted') {
      const notification = new Notification(title, { body, icon: './favicon.svg' });
      notification.onclick = () => { window.focus(); notification.close(); };
      return true;
    }
  } catch { /* The in-app reminder remains available if the OS rejects delivery. */ }
  return false;
}
