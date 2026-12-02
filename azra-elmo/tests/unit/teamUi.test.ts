import { logKey, type LogMap } from '@/lib/scoring';
import { fmtRange, pointsInstr, prayersWord, scoreShare, teamMessage, verdictText, weekStripData } from '@/lib/teamUi';
import type { Person, PrayerKey, PrayerStatus } from '@/lib/types';

const put = (logs: LogMap, person: Person, day: string, prayer: PrayerKey, status: PrayerStatus = 'on_time') => {
  logs[logKey(person, day, prayer)] = { person, day, prayer, status, jamaah: false, updatedAt: '' };
};

describe('teamUi', () => {
  it('teamMessage follows progress', () => {
    expect(teamMessage(0, 70)).toBe('Svaki namaz se broji. Počnimo.');
    expect(teamMessage(10, 70)).toBe('Dobar početak, nastavite zajedno.');
    expect(teamMessage(40, 70)).toMatch(/pola/);
    expect(teamMessage(56, 70)).toBe('Još malo do punog cilja!');
    expect(teamMessage(70, 70)).toMatch(/MašaAllah/);
  });

  it('verdict uses the instrumental and handles ties', () => {
    expect(verdictText({ azra: 0, elmo: 0 })).toBe('Prvi namaz donosi prve bodove.');
    expect(verdictText({ azra: 5, elmo: 5 })).toMatch(/^Izjednačeno/);
    expect(verdictText({ azra: 8, elmo: 7 })).toBe('Azra vodi sa 1 bodom');
    expect(verdictText({ azra: 4, elmo: 7 })).toBe('Elmo vodi sa 3 boda');
    expect(verdictText({ azra: 0, elmo: 11 })).toBe('Elmo vodi sa 11 bodova');
    expect(pointsInstr(21)).toBe('bodom');
    expect(prayersWord(1)).toBe('namaz');
    expect(prayersWord(11)).toBe('namaza');
    expect(prayersWord(21)).toBe('namaz');
  });

  it('scoreShare is 0.5 with no points', () => {
    expect(scoreShare(0, 0)).toBe(0.5);
    expect(scoreShare(3, 1)).toBe(0.75);
  });

  it('fmtRange formats across months', () => {
    expect(fmtRange('2026-11-30', '2026-12-06')).toBe('30. nov – 6. dec');
  });

  it('weekStripData counts per person and marks phases', () => {
    const logs: LogMap = {};
    const prayers: PrayerKey[] = ['sabah', 'podne', 'ikindija', 'aksam', 'jacija'];
    for (const p of prayers) {
      put(logs, 'azra', '2026-11-30', p);
      put(logs, 'elmo', '2026-11-30', p);
    }
    put(logs, 'azra', '2026-12-01', 'sabah');
    put(logs, 'elmo', '2026-12-01', 'podne', 'missed');
    const days = weekStripData(logs, '2026-11-30', '2026-12-02');
    expect(days).toHaveLength(7);
    expect(days[0]).toMatchObject({ label: 'Pon', date: 30, phase: 'past', total: 10, complete: true });
    expect(days[1].byPerson).toEqual({ azra: 1, elmo: 0 });
    expect(days[2].phase).toBe('today');
    expect(days[6]).toMatchObject({ label: 'Ned', phase: 'future', total: 0, complete: false });
  });
});
