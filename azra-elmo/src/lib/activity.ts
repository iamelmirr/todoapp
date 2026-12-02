import { addDays, dayKey, formatTime } from './dates';
import { PERSON_ACCUSATIVE, PERSON_NAME, PRAYER_ACC, PRAYER_NAME, MONTH_SHORT, verb } from './people';
import { DHIKR_META } from './team';
import type { ActivityEvent, Person } from './types';

/**
 * Bosnian, gender-correct sentence for one shared activity event, seen from `me`'s side.
 * `now` is only used to say "danas" vs "jučer" for day_complete.
 */
export function describeEvent(ev: ActivityEvent, me: Person, now: Date = new Date()): string {
  const mine = ev.person === me;
  const name = PERSON_NAME[ev.person];
  const p = ev.person;
  switch (ev.kind) {
    case 'prayed': {
      const prayer = ev.prayer ? PRAYER_ACC[ev.prayer] : 'namaz';
      let s: string;
      if (ev.status === 'qada') {
        s = mine ? `${verb(p, 'Naklanjao si', 'Naklanjala si')} ${prayer}` : `${name} je ${verb(p, 'naklanjao', 'naklanjala')} ${prayer}`;
      } else if (ev.status === 'missed') {
        s = mine ? `${verb(p, 'Propustio si', 'Propustila si')} ${prayer}` : `${name} je ${verb(p, 'propustio', 'propustila')} ${prayer}`;
      } else {
        s = mine ? `${verb(p, 'Klanjao si', 'Klanjala si')} ${prayer}` : `${name} je ${verb(p, 'klanjao', 'klanjala')} ${prayer}`;
      }
      if (ev.jamaah && ev.status !== 'missed') s += ' u džematu 🕌';
      if (ev.status === 'late') s += ' (pred kraj vakta)';
      return s;
    }
    case 'nudge': {
      const prayerNom = ev.prayer ? PRAYER_NAME[ev.prayer].toLowerCase() : 'namaz';
      const prayerAcc = ev.prayer ? PRAYER_ACC[ev.prayer] : 'namaz';
      if (mine) {
        const other: Person = p === 'azra' ? 'elmo' : 'azra';
        return `${verb(p, 'Podsjetio si', 'Podsjetila si')} ${PERSON_ACCUSATIVE[other]} na ${prayerAcc}`;
      }
      return `${name} te podsjeća: ${prayerNom} još čeka 💚`;
    }
    case 'day_complete': {
      const when = dayKey(new Date(ev.at)) === dayKey(now) ? 'danas' : 'jučer';
      return mine
        ? `${verb(p, 'Klanjao si', 'Klanjala si')} svih 5 ${when} ✨`
        : `${name} je ${verb(p, 'klanjao', 'klanjala')} svih 5 ${when} ✨`;
    }
    case 'dhikr_goal': {
      const label = ev.dhikr ? DHIKR_META[ev.dhikr].label : 'zikr';
      return mine
        ? `${verb(p, 'Završio si', 'Završila si')} tespih: ${label}`
        : `${name} je ${verb(p, 'završio', 'završila')} tespih: ${label}`;
    }
    default:
      return name;
  }
}

/** "upravo", "prije 5 min", "prije 2 h", "jučer 21:14", "3. dec 08:10" */
export function relativeTime(iso: string, now: Date): string {
  const d = new Date(iso);
  const diff = now.getTime() - d.getTime();
  if (Number.isNaN(diff) || diff < 120_000) return 'upravo';
  const today = dayKey(now);
  const k = dayKey(d);
  if (diff < 3_600_000) return `prije ${Math.floor(diff / 60_000)} min`;
  if (k === today) return `prije ${Math.floor(diff / 3_600_000)} h`;
  if (k === addDays(today, -1)) return `jučer ${formatTime(d)}`;
  return `${d.getDate()}. ${MONTH_SHORT[d.getMonth()]} ${formatTime(d)}`;
}

/** A partner's event that is newer than what I last saw. */
export function isUnread(ev: ActivityEvent, me: Person, seenAt: string | null | undefined): boolean {
  if (ev.person === me) return false;
  if (!seenAt) return true;
  return new Date(ev.at).getTime() > new Date(seenAt).getTime();
}

/** Today's and yesterday's events (local dates), newest first. */
export function recentEvents(events: ActivityEvent[], now: Date): ActivityEvent[] {
  const today = dayKey(now);
  const yesterday = addDays(today, -1);
  return events
    .filter((e) => {
      const k = dayKey(new Date(e.at));
      return k === today || k === yesterday;
    })
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
}

/** Accessible label for a row. */
export function eventA11y(ev: ActivityEvent, me: Person, now: Date): string {
  return `${describeEvent(ev, me, now).replace(/\s*[🕌💚✨]/gu, '')}, ${relativeTime(ev.at, now)}`;
}
