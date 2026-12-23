// Android and iOS: the operating system delivers these even when the app is closed.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Appointment } from './daily';
import { atTime, planFollowUps, planReminders } from './plan';
import type { DoseLog, Medicine } from './types';

const CHANNEL = 'medicine';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function remindersEnabled(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

export async function enableReminders(): Promise<boolean> {
  // Android 13+ only shows the permission prompt after a channel exists.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: '吃藥提醒',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 500, 250, 500],
    });
  }
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function reschedule(medicines: Medicine[], appointments: Appointment[], log: DoseLog, followUp: boolean) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  // One that cannot be scheduled must not stop the others; the failure is reported at the end.
  let failed = 0;
  const schedule = async (request: Notifications.NotificationRequestInput) => {
    try {
      await Notifications.scheduleNotificationAsync(request);
    } catch {
      failed++;
    }
  };
  const types = Notifications.SchedulableTriggerInputTypes;
  const planned = planReminders(medicines, new Date(), 48 - Math.min(appointments.length, 8));
  for (const { when, time, title, body } of planned) {
    const [hour, minute] = time.split(':').map(Number);
    await schedule({
      content: { title, body, sound: true },
      trigger: when.kind === 'daily'
        ? { type: types.DAILY, hour, minute, channelId: CHANNEL }
        : when.kind === 'weekly'
          // Expo counts weekdays from 1 for Sunday.
          ? { type: types.WEEKLY, weekday: when.weekday + 1, hour, minute, channelId: CHANNEL }
          : { type: types.DATE, date: atTime(when.date, time), channelId: CHANNEL },
    });
  }
  // Follow-ups take whatever room is left under the iPhone's limit of 64.
  const room = Math.max(0, 62 - planned.length - appointments.length);
  for (const { at, title, body } of followUp ? planFollowUps(medicines, log, new Date()).slice(0, room) : []) {
    await schedule({
      content: { title, body, sound: true },
      trigger: { type: types.DATE, date: at, channelId: CHANNEL },
    });
  }
  for (const a of appointments) {
    const [year, month, day] = a.date.split('-').map(Number);
    const date = new Date(year, month - 1, day - 1, 18, 0); // the evening before
    if (date.getTime() <= Date.now()) continue;
    await schedule({
      content: { title: '明天要回診／領藥 🏥', body: a.title, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  }
  if (failed > 0) throw new Error(`${failed} reminders could not be scheduled`);
}

let queue: Promise<void> = Promise.resolve();

/** Replaces all scheduled reminders. Calls run one at a time so quick edits cannot duplicate alarms. */
export function syncReminders(medicines: Medicine[], appointments: Appointment[], log: DoseLog, followUp: boolean): Promise<void> {
  queue = queue.catch(() => {}).then(() => reschedule(medicines, appointments, log, followUp));
  return queue;
}
