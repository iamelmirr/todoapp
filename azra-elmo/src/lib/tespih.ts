import { DHIKR_META, teamDhikr, type DhikrMap } from './team';
import type { DayKey, DhikrKind } from './types';
import { DHIKR_KINDS } from './types';

/** A classic tespih has 33 beads. */
export const BEADS = 33;

/**
 * How many beads are lit for a count, and how many full rounds of 33 are done.
 * A full round shows all 33 lit (not 0) so 33/33 reads as complete.
 */
export function beadState(count: number): { lit: number; rounds: number } {
  if (count <= 0) return { lit: 0, rounds: 0 };
  return { lit: ((count - 1) % BEADS) + 1, rounds: Math.floor(count / BEADS) };
}

export type TapFeedback = 'goal' | 'round' | 'tap';

/** Which haptic / effect a tap from `prev` to `next` deserves. */
export function tapFeedback(prev: number, next: number, goal: number): TapFeedback {
  if (prev < goal && next >= goal) return 'goal';
  if (next > prev && next % BEADS === 0) return 'round';
  return 'tap';
}

export function tespihA11yLabel(kind: DhikrKind, count: number): string {
  const { label, goal } = DHIKR_META[kind];
  return `Brojač: ${label}, ${count} od ${goal}`;
}

/** "Još 20 do zajedničkog cilja" / "Zajednički cilj ispunjen 🤍" */
export function teamRemainingText(total: number, goal: number): string {
  const left = goal - total;
  return left <= 0 ? 'Zajednički cilj ispunjen 🤍' : `Još ${left} do zajedničkog cilja`;
}

/** The kind worth showing on a compact card: the one with the most team taps today, else salavat. */
export function featuredKind(map: DhikrMap, day: DayKey): DhikrKind {
  let best: DhikrKind = 'salavat';
  let bestTotal = 0;
  for (const k of DHIKR_KINDS) {
    const t = teamDhikr(map, day, k).total;
    if (t > bestTotal) {
      best = k;
      bestTotal = t;
    }
  }
  return best;
}

export function isDhikrKind(v: unknown): v is DhikrKind {
  return typeof v === 'string' && (DHIKR_KINDS as string[]).includes(v);
}
