import { addDays, dayRange } from './dates';
import { isPrayed, logKey, pointsFor, type LogMap } from './scoring';
import type { DayKey, DhikrKind, Person } from './types';
import { DHIKR_KINDS, PEOPLE, PRAYERS } from './types';

/** Both of you, all five, every day of the week. */
export const TEAM_WEEK_GOAL = PRAYERS.length * 7 * PEOPLE.length; // 70

export type DhikrMap = Record<string, number>;
export const dhikrKey = (person: Person, day: DayKey, kind: DhikrKind) => `${person}|${day}|${kind}`;

export const DHIKR_META: Record<DhikrKind, { label: string; meaning: string; goal: number }> = {
  subhanallah: { label: 'Subhanallah', meaning: 'Slavljen neka je Allah', goal: 33 },
  elhamdulillah: { label: 'Elhamdulillah', meaning: 'Hvala Allahu', goal: 33 },
  allahuekber: { label: 'Allahu ekber', meaning: 'Allah je najveći', goal: 34 },
  salavat: { label: 'Salavat', meaning: 'Allahumme salli ala Muhammed', goal: 100 },
  istigfar: { label: 'Estagfirullah', meaning: 'Allahu, oprosti mi', goal: 100 },
};

export function dhikrCount(map: DhikrMap, person: Person, day: DayKey, kind: DhikrKind): number {
  return map[dhikrKey(person, day, kind)] ?? 0;
}

/** Shared daily goal: both of your counts together. */
export function teamDhikr(map: DhikrMap, day: DayKey, kind: DhikrKind): { total: number; goal: number; byPerson: Record<Person, number> } {
  const byPerson = { azra: dhikrCount(map, 'azra', day, kind), elmo: dhikrCount(map, 'elmo', day, kind) };
  return { total: byPerson.azra + byPerson.elmo, goal: DHIKR_META[kind].goal * 2, byPerson };
}

export function dhikrRange(map: DhikrMap, kind: DhikrKind, from: DayKey, to: DayKey, person?: Person): number {
  let n = 0;
  for (const d of dayRange(from, to)) for (const p of person ? [person] : PEOPLE) n += dhikrCount(map, p, d, kind);
  return n;
}

export interface TeamDay {
  day: DayKey;
  /** prayers prayed by both together that day, 0..10 */
  prayed: number;
  complete: boolean;
}

export interface TeamWeek {
  weekStart: DayKey;
  prayed: number;
  goal: number;
  points: number;
  onTime: number;
  jamaah: number;
  days: TeamDay[];
}

export function teamWeek(logs: LogMap, ws: DayKey): TeamWeek {
  const days: TeamDay[] = [];
  let prayed = 0;
  let points = 0;
  let onTime = 0;
  let jamaah = 0;
  for (const day of dayRange(ws, addDays(ws, 6))) {
    let dayPrayed = 0;
    for (const person of PEOPLE) {
      for (const p of PRAYERS) {
        const log = logs[logKey(person, day, p)];
        if (!log) continue;
        points += pointsFor(log);
        if (isPrayed(log.status)) dayPrayed++;
        if (log.status === 'on_time') onTime++;
        if (log.jamaah && (log.status === 'on_time' || log.status === 'late')) jamaah++;
      }
    }
    prayed += dayPrayed;
    days.push({ day, prayed: dayPrayed, complete: dayPrayed === PRAYERS.length * PEOPLE.length });
  }
  return { weekStart: ws, prayed, goal: TEAM_WEEK_GOAL, points, onTime, jamaah, days };
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  value: number;
  goal: number;
  done: boolean;
}

type ChallengeDef = { id: string; title: string; description: string; goal: number; measure: (logs: LogMap, dhikr: DhikrMap, ws: DayKey, today: DayKey) => number };

const weekDaysUntil = (ws: DayKey, today: DayKey) => dayRange(ws, addDays(ws, 6)).filter((d) => d <= today);

const POOL: ChallengeDef[] = [
  {
    id: 'sabah-together', title: 'Sabah zajedno', description: '5 dana oboje klanjate sabah u vaktu', goal: 5,
    measure: (logs, _d, ws) => dayRange(ws, addDays(ws, 6)).filter((d) => PEOPLE.every((p) => logs[logKey(p, d, 'sabah')]?.status === 'on_time')).length,
  },
  {
    id: 'full-days', title: 'Puni dani', description: '4 dana oboje svih pet namaza', goal: 4,
    measure: (logs, _d, ws) => teamWeek(logs, ws).days.filter((d) => d.complete).length,
  },
  {
    id: 'jamaah', title: 'Džematlije', description: '5 namaza u džematu, ukupno', goal: 5,
    measure: (logs, _d, ws) => teamWeek(logs, ws).jamaah,
  },
  {
    id: 'no-missed', title: 'Bez propuštenog', description: 'Cijela sedmica bez ijednog propuštenog namaza', goal: 7,
    measure: (logs, _d, ws, today) => {
      const days = weekDaysUntil(ws, today);
      const missedAny = days.some((d) => PEOPLE.some((p) => PRAYERS.some((pr) => logs[logKey(p, d, pr)]?.status === 'missed')));
      return missedAny ? 0 : days.length;
    },
  },
  {
    id: 'salavat', title: 'Salavati', description: '700 salavata zajedno ove sedmice', goal: 700,
    measure: (_l, dhikr, ws) => dhikrRange(dhikr, 'salavat', ws, addDays(ws, 6)),
  },
  {
    id: 'on-time', title: 'Na vrijeme', description: '50 namaza u vaktu, ukupno', goal: 50,
    measure: (logs, _d, ws) => teamWeek(logs, ws).onTime,
  },
  {
    id: 'zikr', title: 'Tespih poslije namaza', description: '1000 zikrova zajedno (subhanallah, elhamdulillah, Allahu ekber)', goal: 1000,
    measure: (_l, dhikr, ws) =>
      (['subhanallah', 'elhamdulillah', 'allahuekber'] as DhikrKind[]).reduce((n, k) => n + dhikrRange(dhikr, k, ws, addDays(ws, 6)), 0),
  },
];

/** Three team challenges per week, rotating deterministically so both phones show the same ones. */
export function weeklyChallenges(logs: LogMap, dhikr: DhikrMap, ws: DayKey, today: DayKey): Challenge[] {
  const weekIndex = Math.floor(Date.UTC(+ws.slice(0, 4), +ws.slice(5, 7) - 1, +ws.slice(8, 10)) / (7 * 86400000));
  const picks = [0, 1, 2].map((i) => POOL[(weekIndex * 3 + i) % POOL.length]);
  return picks.map((c) => {
    const value = Math.min(c.goal, c.measure(logs, dhikr, ws, today));
    return { id: c.id, title: c.title, description: c.description, value, goal: c.goal, done: value >= c.goal };
  });
}

export { DHIKR_KINDS };
