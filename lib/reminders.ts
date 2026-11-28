// Local "time to train" reminders on the weekdays your plan uses. iOS and Android only.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { DAY_NAMES, trainingDays } from './engine';

export const remindersSupported = Platform.OS !== 'web';

// Show reminders as a banner even when the app is open.
if (remindersSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

// expo-notifications weekdays: 1 = Sunday … 7 = Saturday. Ours: 0 = Monday … 6 = Sunday.
const toExpoWeekday = (d: number) => ((d + 1) % 7) + 1;

export type ReminderResult = { ok: true; days: string[] } | { ok: false; reason: 'denied' | 'unsupported' | 'error' };

// Replace any existing reminders with one per training day at hour:minute.
export async function scheduleReminders(days: number, hour: number, minute: number): Promise<ReminderResult> {
  if (!remindersSupported) return { ok: false, reason: 'unsupported' };
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('training', { name: 'Training reminders', importance: Notifications.AndroidImportance.DEFAULT });
    }
    let perm = await Notifications.getPermissionsAsync();
    if (perm.status !== 'granted') perm = await Notifications.requestPermissionsAsync();
    if (perm.status !== 'granted') return { ok: false, reason: 'denied' };
    await Notifications.cancelAllScheduledNotificationsAsync();
    const wd = trainingDays(days);
    for (const d of wd) {
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Training day 💪', body: 'Your workout is ready when you are. Open Mini Fit to start.' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: toExpoWeekday(d), hour, minute, ...(Platform.OS === 'android' ? { channelId: 'training' } : {}) },
      });
    }
    return { ok: true, days: wd.map(d => DAY_NAMES[d]) };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

export async function cancelReminders() {
  if (!remindersSupported) return;
  try { await Notifications.cancelAllScheduledNotificationsAsync(); } catch {}
}
