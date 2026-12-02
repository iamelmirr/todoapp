import { addDays, dayRange, weekStart } from './dates';
import type { DayKey, Person, PrayerKey, PrayerLog, PrayerStatus } from './types';
import { PEOPLE, PRAYERS } from './types';

export type LogMap = Record<string, PrayerLog>;

export const logKey = (person: Person, day: DayKey, prayer: PrayerKey) => `${person}|${day}|${prayer}`;

export const POINTS: Record<PrayerStatus, number> = { on_time: 3, late: 2, qada: 1, missed: 0 };
export const JAMAAH_BONUS = 1;

export function isPrayed(status: PrayerStatus | undefined): boolean {
  return status === 'on_time' || status === 'late' || status === 'qada';
}

export function pointsFor(log: PrayerLog | undefined): number {
  if (!log) return 0;
  const base = POINTS[log.status];
  return base + (log.jamaah && (log.status === 'on_time' || log.status === 'late') ? JAMAAH_BONUS : 0);
}

export interface ScoreSummary {
  total: number;
  onTime: number;
  late: number;
  qada: number;
  missed: number;
  jamaah: number;
  prayed: number;
}

export function scoreRange(logs: LogMap, person: Person, from: DayKey, to: DayKey): ScoreSummary {
  const s: ScoreSummary = { total: 0, onTime: 0, late: 0, qada: 0, missed: 0, jamaah: 0, prayed: 0 };
  for (const day of dayRange(from, to)) {
    for (const p of PRAYERS) {
      const log = logs[logKey(person, day, p)];
      if (!log) continue;
      s.total += pointsFor(log);
      if (log.status === 'on_time') s.onTime++;
      if (log.status === 'late') s.late++;
      if (log.status === 'qada') s.qada++;
      if (log.status === 'missed') s.missed++;
      if (log.jamaah && isPrayed(log.status) && log.status !== 'qada') s.jamaah++;
      if (isPrayed(log.status)) s.prayed++;
    }
  }
  return s;
}

export function prayedCount(logs: LogMap, person: Person, day: DayKey): number {
  return PRAYERS.reduce((n, p) => n + (isPrayed(logs[logKey(person, day, p)]?.status) ? 1 : 0), 0);
}

export function dayComplete(logs: LogMap, person: Person, day: DayKey): boolean {
  return prayedCount(logs, person, day) === PRAYERS.length;
}

const bothComplete = (logs: LogMap, day: DayKey) => PEOPLE.every((p) => dayComplete(logs, p, day));

/**
 * Consecutive complete days ending today. Today only counts once it's complete —
 * an unfinished today never breaks the streak (the day isn't over yet).
 */
function streak(logs: LogMap, today: DayKey, complete: (day: DayKey) => boolean): number {
  let n = complete(today) ? 1 : 0;
  for (let d = addDays(today, -1); complete(d); d = addDays(d, -1)) n++;
  return n;
}

export const sharedStreak = (logs: LogMap, today: DayKey) => streak(logs, today, (d) => bothComplete(logs, d));
export const personalStreak = (logs: LogMap, person: Person, today: DayKey) =>
  streak(logs, today, (d) => dayComplete(logs, person, d));

function longestRun(days: DayKey[], ok: (d: DayKey) => boolean): number {
  let best = 0;
  let cur = 0;
  for (const d of days) {
    cur = ok(d) ? cur + 1 : 0;
    best = Math.max(best, cur);
  }
  return best;
}

export function earliestDay(logs: LogMap): DayKey | null {
  let min: DayKey | null = null;
  for (const l of Object.values(logs)) if (!min || l.day < min) min = l.day;
  return min;
}

export interface WeekResult {
  weekStart: DayKey;
  scores: Record<Person, number>;
  winner: Person | 'tie';
}

export function weekResult(logs: LogMap, ws: DayKey): WeekResult {
  const to = addDays(ws, 6);
  const azra = scoreRange(logs, 'azra', ws, to).total;
  const elmo = scoreRange(logs, 'elmo', ws, to).total;
  return { weekStart: ws, scores: { azra, elmo }, winner: azra === elmo ? 'tie' : azra > elmo ? 'azra' : 'elmo' };
}

/** Finished weeks (newest first) since the first log, excluding the current week. */
export function pastWeeks(logs: LogMap, today: DayKey, limit = 8): WeekResult[] {
  const first = earliestDay(logs);
  if (!first) return [];
  const out: WeekResult[] = [];
  const firstWeek = weekStart(first);
  for (let ws = addDays(weekStart(today), -7); ws >= firstWeek && out.length < limit; ws = addDays(ws, -7)) {
    out.push(weekResult(logs, ws));
  }
  return out;
}

export interface PrayerStat {
  prayer: PrayerKey;
  onTimeRate: number; // 0..1
  prayedRate: number; // 0..1
}

/** Stats over the last `days` days (today included only if something is logged for it). */
export function prayerStats(logs: LogMap, person: Person, today: DayKey, days = 30): PrayerStat[] {
  const from = addDays(today, -(days - 1));
  return PRAYERS.map((prayer) => {
    let denom = 0;
    let onTime = 0;
    let prayed = 0;
    for (const d of dayRange(from, today)) {
      const log = logs[logKey(person, d, prayer)];
      if (d === today && !log) continue;
      denom++;
      if (log?.status === 'on_time') onTime++;
      if (isPrayed(log?.status)) prayed++;
    }
    return { prayer, onTimeRate: denom ? onTime / denom : 0, prayedRate: denom ? prayed / denom : 0 };
  });
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  progress: number; // 0..1
  earned: boolean;
}

export function badges(logs: LogMap, person: Person, today: DayKey): Badge[] {
  const first = earliestDay(logs) ?? today;
  const days = dayRange(first, today);
  const all = Object.values(logs).filter((l) => l.person === person);
  const onTimeTotal = all.filter((l) => l.status === 'on_time').length;
  const jamaahTotal = all.filter((l) => l.jamaah && (l.status === 'on_time' || l.status === 'late')).length;
  const anyPrayed = all.some((l) => isPrayed(l.status));
  const sabahRun = longestRun(days, (d) => logs[logKey(person, d, 'sabah')]?.status === 'on_time');
  const fullRun = longestRun(days, (d) => dayComplete(logs, person, d));
  const togetherRun = longestRun(days, (d) => bothComplete(logs, d));
  let fullWeek = false;
  for (let ws = weekStart(first); ws <= today; ws = addDays(ws, 7)) {
    if (scoreRange(logs, person, ws, addDays(ws, 6)).prayed === 35) fullWeek = true;
  }
  const mk = (id: string, title: string, description: string, value: number, goal: number): Badge => ({
    id, title, description, progress: Math.min(1, value / goal), earned: value >= goal,
  });
  return [
    mk('first', 'Prvi korak', 'Prvi označeni namaz', anyPrayed ? 1 : 0, 1),
    mk('sabahlija', 'Sabahlija', '7 dana zaredom sabah u vaktu', sabahRun, 7),
    mk('full-week', 'Puna sedmica', 'Svih 35 namaza u jednoj sedmici', fullWeek ? 1 : 0, 1),
    mk('together', 'Ruku pod ruku', '7 dana zaredom oboje svih 5', togetherRun, 7),
    mk('dzematlija', 'Džematlija', '10 namaza u džematu', jamaahTotal, 10),
    mk('steady', 'Postojanost', '30 dana zaredom svih 5 namaza', fullRun, 30),
    mk('hundred', 'Stotka', '100 namaza u vaktu', onTimeTotal, 100),
  ];
}

/** 0..5 per day for the heatmap */
export function heatmap(logs: LogMap, person: Person, from: DayKey, to: DayKey): { day: DayKey; count: number }[] {
  return dayRange(from, to).map((day) => ({ day, count: prayedCount(logs, person, day) }));
}
