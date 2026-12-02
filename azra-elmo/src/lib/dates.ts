import type { DayKey } from './types';
import { DAY_NAMES, MONTH_GEN } from './people';

const pad = (n: number) => String(n).padStart(2, '0');

export function dayKey(d: Date): DayKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDay(key: DayKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0); // noon avoids DST edge cases
}

export function addDays(key: DayKey, n: number): DayKey {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

/** Monday-based week start */
export function weekStart(key: DayKey): DayKey {
  const d = parseDay(key);
  const dow = (d.getDay() + 6) % 7; // 0 = Monday
  return addDays(key, -dow);
}

export function monthStart(key: DayKey): DayKey {
  return key.slice(0, 8) + '01';
}

export function daysBetween(from: DayKey, to: DayKey): number {
  return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / 86400000);
}

/** inclusive range */
export function dayRange(from: DayKey, to: DayKey): DayKey[] {
  const out: DayKey[] = [];
  for (let k = from; k <= to; k = addDays(k, 1)) out.push(k);
  return out;
}

export function formatTime(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatLongDate(key: DayKey): string {
  const d = parseDay(key);
  return `${DAY_NAMES[d.getDay()]}, ${d.getDate()}. ${MONTH_GEN[d.getMonth()]}`;
}

/** "za 1 h 23 min", "za 12 min", "za manje od minute" */
export function formatCountdown(ms: number): string {
  if (ms < 60_000) return 'za manje od minute';
  const totalMin = Math.floor(ms / 60_000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `za ${m} min`;
  if (m === 0) return `za ${h} h`;
  return `za ${h} h ${m} min`;
}

export function formatDuration(ms: number): string {
  return formatCountdown(ms).replace(/^za /, '');
}
