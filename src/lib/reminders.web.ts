// Web: browsers cannot schedule alarms for a closed page without a push server,
// so these only fire while PillPal is open. The calendar export covers the rest.
import { dateKey, minutesOfDay, reminderSlots } from './schedule';
import type { Appointment } from './daily';
import { planFollowUps } from './plan';
import type { DoseLog, Medicine } from './types';

let timer: ReturnType<typeof setInterval> | undefined;
const fired = new Set<string>();

export async function remindersEnabled(): Promise<boolean> {
  return typeof Notification !== 'undefined' && Notification.permission === 'granted';
}

export async function enableReminders(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false;
  return (await Notification.requestPermission()) === 'granted';
}

async function notify(title: string, message: string) {
  try {
    // Android browsers only allow notifications sent through the service worker.
    const worker = await navigator.serviceWorker?.getRegistration();
    if (worker) await worker.showNotification(title, { body: message });
    else new Notification(title, { body: message });
  } catch {
    window.alert(`${title}\n${message}`);
  }
}

export async function syncReminders(medicines: Medicine[], _appointments: Appointment[], log: DoseLog, followUp: boolean): Promise<void> {
  clearInterval(timer);
  const check = () => {
    const now = new Date();
    const current = now.getHours() * 60 + now.getMinutes();
    for (const { time, title, body } of reminderSlots(medicines, now)) {
      const late = current - minutesOfDay(time);
      const key = `${dateKey(now)}|${time}|${body}`;
      // Background tabs are throttled, so allow a few minutes of delay.
      if (late >= 0 && late <= 5 && !fired.has(key)) {
        fired.add(key);
        notify(title, body);
      }
    }
    if (!followUp) return;
    // Looking a few minutes back finds follow-ups that have just come due.
    for (const { at, title, body } of planFollowUps(medicines, log, new Date(now.getTime() - 5 * 60_000))) {
      const key = `${at.getTime()}|${body}`;
      if (at <= now && !fired.has(key)) {
        fired.add(key);
        notify(title, body);
      }
    }
  };
  timer = setInterval(check, 20_000);
  check();
}
