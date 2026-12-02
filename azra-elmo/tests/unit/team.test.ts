import { logKey, type LogMap } from '@/lib/scoring';
import { DHIKR_META, dhikrKey, teamDhikr, teamWeek, TEAM_WEEK_GOAL, weeklyChallenges, type DhikrMap } from '@/lib/team';
import type { Person, PrayerKey, PrayerStatus } from '@/lib/types';
import { PRAYERS } from '@/lib/types';
import { addDays } from '@/lib/dates';

const put = (m: LogMap, person: Person, day: string, prayer: PrayerKey, status: PrayerStatus, jamaah = false) =>
  (m[logKey(person, day, prayer)] = { person, day, prayer, status, jamaah, updatedAt: '' });

const WS = '2026-11-30'; // Monday

describe('team week', () => {
  test('counts both partners towards one goal of 70', () => {
    const m: LogMap = {};
    for (const p of PRAYERS) {
      put(m, 'azra', WS, p, 'on_time');
      put(m, 'elmo', WS, p, p === 'sabah' ? 'late' : 'on_time', p === 'podne');
    }
    put(m, 'elmo', addDays(WS, 1), 'sabah', 'missed');
    const w = teamWeek(m, WS);
    expect(TEAM_WEEK_GOAL).toBe(70);
    expect(w.prayed).toBe(10);
    expect(w.days[0]).toEqual({ day: WS, prayed: 10, complete: true });
    expect(w.days[1].prayed).toBe(0);
    expect(w.onTime).toBe(9);
    expect(w.jamaah).toBe(1);
    expect(w.points).toBe(15 + 4 * 3 + 2 + 1);
  });
});

describe('dhikr', () => {
  test('team total is the sum, goal doubles', () => {
    const d: DhikrMap = { [dhikrKey('azra', WS, 'salavat')]: 60, [dhikrKey('elmo', WS, 'salavat')]: 47 };
    const t = teamDhikr(d, WS, 'salavat');
    expect(t.total).toBe(107);
    expect(t.goal).toBe(DHIKR_META.salavat.goal * 2);
    expect(t.byPerson).toEqual({ azra: 60, elmo: 47 });
  });
});

describe('weekly challenges', () => {
  test('same three challenges for both phones, rotating weekly', () => {
    const a = weeklyChallenges({}, {}, WS, WS).map((c) => c.id);
    const b = weeklyChallenges({}, {}, WS, WS).map((c) => c.id);
    const next = weeklyChallenges({}, {}, addDays(WS, 7), addDays(WS, 7)).map((c) => c.id);
    expect(a).toEqual(b);
    expect(new Set(a).size).toBe(3);
    expect(next).not.toEqual(a);
  });

  test('progress is capped at the goal and marks done', () => {
    // find a week that contains the jamaah challenge
    let ws = WS;
    for (let i = 0; i < 10 && !weeklyChallenges({}, {}, ws, ws).some((c) => c.id === 'jamaah'); i++) ws = addDays(ws, 7);
    const m: LogMap = {};
    for (let i = 0; i < 4; i++) for (const p of PRAYERS) put(m, i % 2 ? 'azra' : 'elmo', addDays(ws, i), p, 'on_time', true);
    const ch = weeklyChallenges(m, {}, ws, addDays(ws, 6)).find((c) => c.id === 'jamaah')!;
    expect(ch.value).toBe(ch.goal);
    expect(ch.done).toBe(true);
  });

  test('"no missed" resets to 0 after a missed prayer', () => {
    let ws = WS;
    for (let i = 0; i < 10 && !weeklyChallenges({}, {}, ws, ws).some((c) => c.id === 'no-missed'); i++) ws = addDays(ws, 7);
    const m: LogMap = {};
    const today = addDays(ws, 2);
    expect(weeklyChallenges(m, {}, ws, today).find((c) => c.id === 'no-missed')!.value).toBe(3);
    put(m, 'azra', addDays(ws, 1), 'aksam', 'missed');
    expect(weeklyChallenges(m, {}, ws, today).find((c) => c.id === 'no-missed')!.value).toBe(0);
  });
});
