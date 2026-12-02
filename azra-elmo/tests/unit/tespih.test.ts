import { dhikrKey } from '@/lib/team';
import { beadState, featuredKind, isDhikrKind, tapFeedback, teamRemainingText, tespihA11yLabel } from '@/lib/tespih';

describe('tespih helpers', () => {
  test('beadState lights beads and counts rounds', () => {
    expect(beadState(0)).toEqual({ lit: 0, rounds: 0 });
    expect(beadState(1)).toEqual({ lit: 1, rounds: 0 });
    expect(beadState(32)).toEqual({ lit: 32, rounds: 0 });
    expect(beadState(33)).toEqual({ lit: 33, rounds: 1 });
    expect(beadState(34)).toEqual({ lit: 1, rounds: 1 });
    expect(beadState(99)).toEqual({ lit: 33, rounds: 3 });
    expect(beadState(100)).toEqual({ lit: 1, rounds: 3 });
  });

  test('tapFeedback picks goal, round or plain tap', () => {
    expect(tapFeedback(32, 33, 33)).toBe('goal');
    expect(tapFeedback(33, 34, 33)).toBe('tap');
    expect(tapFeedback(32, 33, 100)).toBe('round');
    expect(tapFeedback(65, 66, 100)).toBe('round');
    expect(tapFeedback(99, 100, 100)).toBe('goal');
    expect(tapFeedback(34, 33, 100)).toBe('tap'); // undo never celebrates
    expect(tapFeedback(5, 6, 34)).toBe('tap');
  });

  test('labels', () => {
    expect(tespihA11yLabel('subhanallah', 12)).toBe('Brojač: Subhanallah, 12 od 33');
    expect(teamRemainingText(46, 66)).toBe('Još 20 do zajedničkog cilja');
    expect(teamRemainingText(70, 66)).toBe('Zajednički cilj ispunjen 🤍');
  });

  test('featuredKind picks the busiest kind today, defaulting to salavat', () => {
    const day = '2026-12-02';
    expect(featuredKind({}, day)).toBe('salavat');
    const map = { [dhikrKey('azra', day, 'istigfar')]: 10, [dhikrKey('elmo', day, 'subhanallah')]: 33 };
    expect(featuredKind(map, day)).toBe('subhanallah');
    expect(featuredKind({ [dhikrKey('azra', '2026-12-01', 'istigfar')]: 90 }, day)).toBe('salavat');
  });

  test('isDhikrKind', () => {
    expect(isDhikrKind('salavat')).toBe(true);
    expect(isDhikrKind('nope')).toBe(false);
    expect(isDhikrKind(undefined)).toBe(false);
  });
});
