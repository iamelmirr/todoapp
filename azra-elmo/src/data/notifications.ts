import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import type { PlannedNotification } from '@/lib/notificationPlan';

const supported = Platform.OS !== 'web';
const CHANNEL_ADHAN = 'vakat';
const CHANNEL_PARTNER = 'partner';

export function configureNotifications() {
  if (!supported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    void Notifications.setNotificationChannelAsync(CHANNEL_ADHAN, {
      name: 'Vaktovi i podsjetnici',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 180, 120, 180],
      lightColor: '#1F5C4A',
    });
    void Notifications.setNotificationChannelAsync(CHANNEL_PARTNER, {
      name: 'Partner',
      importance: AndroidImportance.DEFAULT,
    });
  }
}

export async function notificationPermission(): Promise<'granted' | 'denied' | 'undetermined' | 'unsupported'> {
  if (!supported) return 'unsupported';
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!supported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') return true;
  const res = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return res.status === 'granted';
}

/** Replace all scheduled prayer notifications with the given plan. */
export async function applySchedule(plan: PlannedNotification[]) {
  if (!supported) return;
  if ((await notificationPermission()) !== 'granted') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const n of plan) {
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: n.id,
        content: { title: n.title, body: n.body, sound: 'default', data: { kind: n.kind } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: n.date,
          channelId: CHANNEL_ADHAN,
        },
      });
    } catch {
      // one bad entry shouldn't stop the rest
    }
  }
}

/** Expo push token for partner nudges. Needs an EAS projectId (run `eas init`). */
export async function getPushToken(): Promise<string | null> {
  if (!supported || !Device.isDevice) return null;
  if ((await notificationPermission()) !== 'granted') return null;
  const projectId =
    (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId) return null;
  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return data;
  } catch {
    return null;
  }
}

/** Send a push to the partner through Expo's push service. */
export async function sendPush(to: string, title: string, body: string): Promise<boolean> {
  try {
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ to, title, body, sound: 'default', channelId: CHANNEL_PARTNER, priority: 'high' }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Show a notification right now (used when a partner event arrives over realtime). */
export async function presentLocal(title: string, body: string) {
  if (!supported) return;
  if ((await notificationPermission()) !== 'granted') return;
  await Notifications.scheduleNotificationAsync({
    content: { title, body, sound: 'default' },
    trigger: null,
  }).catch(() => {});
}
