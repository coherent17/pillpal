// Android and iOS: the operating system delivers these even when the app is closed.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Medicine } from './types';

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
      name: 'Medicine reminders',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 500, 250, 500],
    });
  }
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function reschedule(medicines: Medicine[]) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const m of medicines) {
    for (const time of m.times) {
      const [hour, minute] = time.split(':').map(Number);
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Time for your medicine 💊', body: `${m.name} ${m.dose}`.trim(), sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL },
      });
    }
  }
}

let queue: Promise<void> = Promise.resolve();

/** Replaces all scheduled reminders. Calls run one at a time so quick edits cannot duplicate alarms. */
export function syncReminders(medicines: Medicine[]): Promise<void> {
  queue = queue.catch(() => {}).then(() => reschedule(medicines));
  return queue;
}
