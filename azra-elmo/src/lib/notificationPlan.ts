import { addDays, formatTime } from './dates';
import { PERSON_NAME, PRAYER_ACC, PRAYER_NAME, partnerOf, verb } from './people';
import { prayerSlots, type TimesGetter } from './prayerTimes';
import { isPrayed, logKey, type LogMap } from './scoring';
import type { DayKey, NotificationPrefs, Person } from './types';

export interface PlannedNotification {
  id: string;
  date: Date;
  title: string;
  body: string;
  kind: 'adhan' | 'reminder' | 'renew';
}

/** iOS keeps at most 64 pending local notifications; stay well under. */
export const MAX_PENDING = 60;

export function planNotifications(opts: {
  now: Date;
  today: DayKey;
  days: number;
  getTimes: TimesGetter;
  prefs: NotificationPrefs;
  logs: LogMap;
  me: Person;
  /** iOS: MAX_PENDING; Android has no such limit */
  max?: number;
}): PlannedNotification[] {
  const { now, today, days, getTimes, prefs, logs, me, max = MAX_PENDING } = opts;
  const partner = PERSON_NAME[partnerOf(me)];
  const out: PlannedNotification[] = [];
  for (let i = -1; i < days; i++) {
    const day = addDays(today, i);
    for (const slot of prayerSlots(getTimes(day), getTimes(addDays(day, 1)))) {
      const name = PRAYER_NAME[slot.prayer];
      const done = isPrayed(logs[logKey(me, slot.day, slot.prayer)]?.status);
      if (prefs.adhan[slot.prayer] && slot.start > now && !done) {
        out.push({
          id: `adhan-${slot.day}-${slot.prayer}`,
          date: slot.start,
          kind: 'adhan',
          title: `${name} · ${formatTime(slot.start)}`,
          body: `Vrijeme je za namaz. Kad klanjaš, označi — ${partner} će vidjeti 🤍`,
        });
      }
      if (prefs.reminderBefore > 0 && !done) {
        const at = new Date(slot.end.getTime() - prefs.reminderBefore * 60_000);
        if (at > now && at > slot.start) {
          out.push({
            id: `remind-${slot.day}-${slot.prayer}`,
            date: at,
            kind: 'reminder',
            title: `${name} ističe za ${prefs.reminderBefore} min`,
            body: `Još nisi ${verb(me, 'označio', 'označila')} ${PRAYER_ACC[slot.prayer]}. Stigneš, inšallah.`,
          });
        }
      }
    }
  }
  const sorted = out.sort((a, b) => a.date.getTime() - b.date.getTime());
  if (sorted.length === 0) return sorted;
  // if the app isn't opened for days, the schedule would silently run out — end it with a
  // gentle "open the app" note so reminders never just stop
  const kept = sorted.slice(0, max - 1);
  const last = kept[kept.length - 1];
  kept.push({
    id: 'renew',
    date: new Date(last.date.getTime() + 5 * 60_000),
    kind: 'renew',
    title: 'Otvori Naš namaz 🤍',
    body: 'Da bi podsjetnici za vaktove stizali i narednih dana, samo otvori aplikaciju.',
  });
  return kept;
}
