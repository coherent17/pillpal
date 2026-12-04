// Web: browsers cannot schedule alarms for a closed page without a push server,
// so these only fire while PillPal is open. The calendar export covers the rest.
import { dateKey, minutesOfDay } from './schedule';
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

function notify(message: string) {
  try {
    new Notification('Time for your medicine 💊', { body: message });
  } catch {
    // Some mobile browsers do not allow page notifications.
    window.alert(`Time for your medicine: ${message}`);
  }
}

export async function syncReminders(medicines: Medicine[]): Promise<void> {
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
