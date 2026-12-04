// Web: browsers cannot schedule alarms for a closed page without a push server,
// so these only fire while PillPal is open. The calendar export covers the rest.
import { dateKey, minutesOfDay } from './schedule';
import type { Appointment } from './daily';
import type { Medicine } from './types';

let timer: ReturnType<typeof setInterval> | undefined;
const fired = new Set<string>();

export async function remindersEnabled(): Promise<boolean> {
  return typeof Notification !== 'undefined' && Notification.permission === 'granted';
}

export async function enableReminders(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false;
  return (await Notification.requestPermission()) === 'granted';
}

async function notify(message: string) {
  const title = '該吃藥了 💊';
  try {
    // Android browsers only allow notifications sent through the service worker.
    const worker = await navigator.serviceWorker?.getRegistration();
    if (worker) await worker.showNotification(title, { body: message });
    else new Notification(title, { body: message });
  } catch {
    window.alert(`該吃藥了：${message}`);
  }
}

export async function syncReminders(medicines: Medicine[], _appointments: Appointment[]): Promise<void> {
  clearInterval(timer);
  const check = () => {
    const now = new Date();
    const current = now.getHours() * 60 + now.getMinutes();
    for (const m of medicines) {
      for (const time of m.times) {
        const late = current - minutesOfDay(time);
        const key = `${dateKey(now)}|${m.id}|${time}`;
        // Background tabs are throttled, so allow a few minutes of delay.
        if (late >= 0 && late <= 5 && !fired.has(key)) {
          fired.add(key);
          notify(`${m.name} ${m.dose}`.trim());
        }
      }
    }
  };
  timer = setInterval(check, 20_000);
  check();
}
