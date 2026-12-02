import { addDays, dayRange, parseDay } from './dates';
import { DAY_SHORT, MONTH_SHORT, PERSON_NAME, pointsWord } from './people';
import { prayedCount, type LogMap } from './scoring';
import type { DayKey, Person } from './types';
import { PEOPLE, PRAYERS } from './types';

/** "30. nov – 6. dec" */
export function fmtRange(from: DayKey, to: DayKey): string {
  const a = parseDay(from);
  const b = parseDay(to);
  return `${a.getDate()}. ${MONTH_SHORT[a.getMonth()]} – ${b.getDate()}. ${MONTH_SHORT[b.getMonth()]}`;
}

/** Encouraging line for the team ring, by how far along the week's goal is. */
export function teamMessage(prayed: number, goal: number): string {
  if (prayed <= 0) return 'Svaki namaz se broji. Počnimo.';
  const r = prayed / goal;
  if (r >= 1) return 'MašaAllah — puna sedmica, oboje! 🤍';
  if (r >= 0.8) return 'Još malo do punog cilja!';
  if (r >= 0.5) return 'Više od pola puta — samo tako, zajedno.';
  return 'Dobar početak, nastavite zajedno.';
}

/** Instrumental after "sa": 1 bodom, 2 boda, 5 bodova */
export function pointsInstr(n: number): string {
  return n % 10 === 1 && n % 100 !== 11 ? 'bodom' : pointsWord(n);
}

/** 1 namaz, 2 namaza, 5 namaza, 21 namaz */
export function prayersWord(n: number): string {
  return n % 10 === 1 && n % 100 !== 11 ? 'namaz' : 'namaza';
}

/** "Azra vodi sa 3 boda" / "Izjednačeno — savršen par 🤝" / first-points hint */
export function verdictText(scores: Record<Person, number>): string {
  const { azra, elmo } = scores;
  if (azra + elmo === 0) return 'Prvi namaz donosi prve bodove.';
  if (azra === elmo) return 'Izjednačeno — savršen par 🤝';
  const leader: Person = azra > elmo ? 'azra' : 'elmo';
  const diff = Math.abs(azra - elmo);
  return `${PERSON_NAME[leader]} vodi sa ${diff} ${pointsInstr(diff)}`;
}

/** Share of the split bar that belongs to `me` (0.5 when nobody has points yet). */
export function scoreShare(mine: number, theirs: number): number {
  const total = mine + theirs;
  return total === 0 ? 0.5 : mine / total;
}

export type DayPhase = 'past' | 'today' | 'future';

export interface StripDay {
  day: DayKey;
  label: string;
  date: number;
  phase: DayPhase;
  byPerson: Record<Person, number>;
  total: number;
  complete: boolean;
}

/** Monday..Sunday of the given week with per-person prayed counts (0..5 each). */
export function weekStripData(logs: LogMap, ws: DayKey, today: DayKey): StripDay[] {
  return dayRange(ws, addDays(ws, 6)).map((day) => {
    const d = parseDay(day);
    const byPerson = { azra: prayedCount(logs, 'azra', day), elmo: prayedCount(logs, 'elmo', day) };
    const total = byPerson.azra + byPerson.elmo;
    return {
      day,
      label: DAY_SHORT[d.getDay()],
      date: d.getDate(),
      phase: day < today ? 'past' : day === today ? 'today' : 'future',
      byPerson,
      total,
      complete: total === PRAYERS.length * PEOPLE.length,
    };
  });
}

export const REWARD_IDEAS = ['Idemo na baklavu 🍯', 'Šetnja i kafa ☕', 'Večera vani 🍽️', 'Zajednički iftar 🌙'];
