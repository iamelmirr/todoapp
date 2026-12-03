import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { ntfyPayload, NTFY_SERVER, type NtfyMessage } from '@/lib/ntfy';
import type { PlannedNotification } from '@/lib/notificationPlan';

const supported = Platform.OS !== 'web';
// new ids: Android never lets an app raise a channel's importance after it's created
const CHANNEL_ADHAN = 'vakat-v2';
const CHANNEL_PARTNER = 'partner-v2';
const ANDROID_PACKAGE = 'ba.nasnamaz.app';

/** how many days ahead we schedule; iOS is capped by the 64 pending limit anyway */
export const SCHEDULE_DAYS = Platform.OS === 'ios' ? 6 : 14;
/** iOS keeps at most 64 pending local notifications; Android has no such cap */
export const SCHEDULE_MAX = Platform.OS === 'ios' ? 60 : 400;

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
      description: 'Kad nastupi vakat i prije nego što istekne',
      importance: AndroidImportance.MAX,
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
      vibrationPattern: [0, 400, 200, 400, 200, 400],
      enableVibrate: true,
      enableLights: true,
      lightColor: '#1F5C4A',
      sound: 'default',
    });
    void Notifications.setNotificationChannelAsync(CHANNEL_PARTNER, {
      name: 'Partner',
      description: 'Kad partner klanja ili te podsjeti',
      importance: AndroidImportance.HIGH,
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
      vibrationPattern: [0, 250, 150, 250],
      enableVibrate: true,
      sound: 'default',
    });
    // channels from the first versions had lower importance
    void Notifications.deleteNotificationChannelAsync('vakat').catch(() => {});
    void Notifications.deleteNotificationChannelAsync('partner').catch(() => {});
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

/** Android 12+: exact alarms let vakat notifications ring to the minute, even in deep sleep. */
export async function exactAlarmsAllowed(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.getExactAlarmPermissionsAsync()).granted;
  } catch {
    return true;
  }
}

export async function requestExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Replace all scheduled prayer notifications with the given plan. Returns how many were scheduled. */
export async function applySchedule(plan: PlannedNotification[]): Promise<number> {
  if (!supported) return 0;
  if ((await notificationPermission()) !== 'granted') return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  let ok = 0;
  for (const n of plan) {
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: n.id,
        content: {
          title: n.title,
          body: n.body,
          sound: 'default',
          data: { kind: n.kind },
          priority: Notifications.AndroidNotificationPriority.MAX,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: n.date,
          channelId: CHANNEL_ADHAN,
          // setAlarmClock(): delivered on the minute and never deferred by battery savers (MIUI included)
          delivery: n.kind === 'renew' ? 'bestEffort' : 'alarmClock',
        },
      });
      ok++;
    } catch {
      // one bad entry shouldn't stop the rest
    }
  }
  return ok;
}

export async function scheduledCount(): Promise<number> {
  if (!supported) return 0;
  return (await Notifications.getAllScheduledNotificationsAsync().catch(() => [])).length;
}

/** A real scheduled notification a few seconds from now, so you can lock the phone and check. */
export async function sendTestNotification(seconds = 10): Promise<boolean> {
  if (!supported) return false;
  if (!(await requestNotificationPermission())) return false;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: `test-${Date.now()}`,
      content: {
        title: 'Probna obavijest ✓',
        body: 'Ovako će izgledati kad nastupi vakat. Ako ovo vidiš sa zaključanim ekranom, sve radi.',
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(Date.now() + seconds * 1000),
        channelId: CHANNEL_ADHAN,
        delivery: 'alarmClock',
      },
    });
    return true;
  } catch {
    return false;
  }
}

/** Expo push token for partner nudges. Needs an EAS projectId (run `eas init`) and FCM on Android. */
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

/** Free push through ntfy.sh: the partner's phone receives it via the ntfy app. */
export async function sendNtfy(m: NtfyMessage): Promise<boolean> {
  try {
    const res = await fetch(NTFY_SERVER, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ntfyPayload(m)),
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
    trigger: Platform.OS === 'android' ? { channelId: CHANNEL_PARTNER } : null,
  }).catch(() => {});
}

/** Phone settings shortcuts, for the "Provjera obavijesti" card. */
export async function openAppNotificationSettings() {
  if (Platform.OS === 'android') {
    try {
      await IntentLauncher.startActivityAsync('android.settings.APP_NOTIFICATION_SETTINGS', {
        extra: { 'android.provider.extra.APP_PACKAGE': ANDROID_PACKAGE },
      });
      return;
    } catch {
      // fall through
    }
  }
  await Linking.openSettings().catch(() => {});
}

export async function openBatterySettings() {
  if (Platform.OS !== 'android') return;
  try {
    await IntentLauncher.startActivityAsync('android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS', {
      data: `package:${ANDROID_PACKAGE}`,
    });
  } catch {
    await IntentLauncher.startActivityAsync('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS').catch(() => {});
  }
}

/** Xiaomi / MIUI / HyperOS: the Autostart screen in Security. Falls back to app details. */
export async function openXiaomiAutostart() {
  if (Platform.OS !== 'android') return;
  try {
    await IntentLauncher.startActivityAsync('android.intent.action.MAIN', {
      packageName: 'com.miui.securitycenter',
      className: 'com.miui.permcenter.autostart.AutoStartManagementActivity',
    });
  } catch {
    await IntentLauncher.startActivityAsync('android.settings.APPLICATION_DETAILS_SETTINGS', {
      data: `package:${ANDROID_PACKAGE}`,
    }).catch(() => {});
  }
}

export function isXiaomi(): boolean {
  const brand = (Device.brand ?? Device.manufacturer ?? '').toLowerCase();
  return ['xiaomi', 'redmi', 'poco'].some((b) => brand.includes(b));
}
