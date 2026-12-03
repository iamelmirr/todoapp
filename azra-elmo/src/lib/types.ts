export type Person = 'azra' | 'elmo';
export const PEOPLE: Person[] = ['azra', 'elmo'];

export type PrayerKey = 'sabah' | 'podne' | 'ikindija' | 'aksam' | 'jacija';
export const PRAYERS: PrayerKey[] = ['sabah', 'podne', 'ikindija', 'aksam', 'jacija'];

/** on_time = u vaktu, late = kasnije ali u vaktu/odmah nakon, qada = naklanjano, missed = propušteno */
export type PrayerStatus = 'on_time' | 'late' | 'qada' | 'missed';

/** YYYY-MM-DD in the device's local time */
export type DayKey = string;

export interface PrayerLog {
  person: Person;
  day: DayKey;
  prayer: PrayerKey;
  status: PrayerStatus;
  jamaah: boolean;
  updatedAt: string;
}

export interface Wager {
  weekStart: DayKey;
  text: string;
}

export type ThemePref = 'system' | 'light' | 'dark';

export interface NotificationPrefs {
  adhan: Record<PrayerKey, boolean>;
  /** minutes before the vakat ends; 0 = off */
  reminderBefore: number;
  partnerActivity: boolean;
  /** send my activity to the partner's ntfy app (free push for iPhone without a paid Apple account) */
  ntfy: boolean;
}

export type DhikrKind = 'subhanallah' | 'elhamdulillah' | 'allahuekber' | 'salavat' | 'istigfar';
export const DHIKR_KINDS: DhikrKind[] = ['subhanallah', 'elhamdulillah', 'allahuekber', 'salavat', 'istigfar'];

/** how many times `person` said `kind` on `day` */
export interface DhikrEntry {
  person: Person;
  day: DayKey;
  kind: DhikrKind;
  count: number;
}

export type ActivityKind = 'prayed' | 'nudge' | 'day_complete' | 'dhikr_goal';

/** A small shared feed: "Azra je klanjala podne", "Elmo te podsjetio", … */
export interface ActivityEvent {
  id: string;
  person: Person;
  kind: ActivityKind;
  prayer?: PrayerKey;
  status?: PrayerStatus;
  jamaah?: boolean;
  dhikr?: DhikrKind;
  at: string; // ISO
}
