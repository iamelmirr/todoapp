import { addDays, dayRange } from './dates';
import type { DayKey, Person, PrayerKey, PrayerLog, PrayerStatus } from './types';
import { PRAYERS } from './types';

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/**
 * Plausible history for the partner in local/demo mode, so the shared screens
 * aren't empty before you connect. Deterministic per day so it doesn't jump around.
 */
export function demoHistory(
  person: Person,
  today: DayKey,
  started: (prayer: PrayerKey, day: DayKey) => boolean,
  days = 42,
): PrayerLog[] {
  const out: PrayerLog[] = [];
  for (const day of dayRange(addDays(today, -days), today)) {
    for (const prayer of PRAYERS) {
      if (day === today && !started(prayer, day)) continue;
      const r = hash(`${person}${day}${prayer}`);
      // skip the newest prayer today sometimes, so a nudge is possible
      if (day === today && r < 0.35) continue;
      let status: PrayerStatus = 'on_time';
      if (r > 0.97) status = 'missed';
      else if (r > 0.9) status = 'qada';
      else if (r > 0.72) status = 'late';
      if (prayer === 'sabah' && r > 0.62 && r <= 0.72) status = 'late';
      const jamaah = status !== 'missed' && status !== 'qada' && hash(`j${day}${prayer}`) > 0.86;
      out.push({ person, day, prayer, status, jamaah, updatedAt: new Date(0).toISOString() });
    }
  }
  return out;
}
