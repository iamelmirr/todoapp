import { describeEvent, eventA11y, isUnread, recentEvents, relativeTime } from '@/lib/activity';
import type { ActivityEvent } from '@/lib/types';

const now = new Date(2026, 11, 2, 15, 0);
const iso = (d: number, h: number, m: number) => new Date(2026, 11, d, h, m).toISOString();
const ev = (p: Partial<ActivityEvent>): ActivityEvent => ({
  id: Math.random().toString(36), person: 'azra', kind: 'prayed', at: iso(2, 14, 0), ...p,
});

describe('describeEvent', () => {
  test('prayed, partner and me, gender-correct', () => {
    expect(describeEvent(ev({ prayer: 'podne', status: 'on_time' }), 'elmo', now)).toBe('Azra je klanjala podne');
    expect(describeEvent(ev({ person: 'elmo', prayer: 'ikindija', status: 'on_time' }), 'azra', now)).toBe('Elmo je klanjao ikindiju');
    expect(describeEvent(ev({ person: 'elmo', prayer: 'podne', status: 'on_time' }), 'elmo', now)).toBe('Klanjao si podne');
    expect(describeEvent(ev({ prayer: 'podne', status: 'on_time' }), 'azra', now)).toBe('Klanjala si podne');
  });
  test('jamaah and late suffixes', () => {
    expect(describeEvent(ev({ person: 'elmo', prayer: 'aksam', status: 'on_time', jamaah: true }), 'azra', now))
      .toBe('Elmo je klanjao akšam u džematu 🕌');
    expect(describeEvent(ev({ prayer: 'jacija', status: 'late' }), 'elmo', now)).toBe('Azra je klanjala jaciju (pred kraj vakta)');
  });
  test('nudge both directions', () => {
    expect(describeEvent(ev({ person: 'elmo', kind: 'nudge', prayer: 'podne' }), 'azra', now)).toBe('Elmo te podsjeća: podne još čeka 💚');
    expect(describeEvent(ev({ person: 'elmo', kind: 'nudge', prayer: 'podne' }), 'elmo', now)).toBe('Podsjetio si Azru na podne');
    expect(describeEvent(ev({ person: 'azra', kind: 'nudge', prayer: 'ikindija' }), 'azra', now)).toBe('Podsjetila si Elmu na ikindiju');
  });
  test('day_complete and dhikr_goal', () => {
    expect(describeEvent(ev({ person: 'elmo', kind: 'day_complete' }), 'azra', now)).toBe('Elmo je klanjao svih 5 danas ✨');
    expect(describeEvent(ev({ kind: 'day_complete' }), 'azra', now)).toBe('Klanjala si svih 5 danas ✨');
    expect(describeEvent(ev({ kind: 'day_complete', at: iso(1, 21, 0) }), 'elmo', now)).toBe('Azra je klanjala svih 5 jučer ✨');
    expect(describeEvent(ev({ kind: 'dhikr_goal', dhikr: 'salavat' }), 'elmo', now)).toBe('Azra je završila tespih: Salavat');
    expect(describeEvent(ev({ person: 'elmo', kind: 'dhikr_goal', dhikr: 'istigfar' }), 'elmo', now)).toBe('Završio si tespih: Estagfirullah');
  });
  test('a11y label drops emoji', () => {
    expect(eventA11y(ev({ person: 'elmo', kind: 'day_complete', at: iso(2, 14, 59) }), 'azra', now)).toBe('Elmo je klanjao svih 5 danas, upravo');
  });
});

describe('relativeTime', () => {
  test('buckets', () => {
    expect(relativeTime(iso(2, 14, 59), now)).toBe('upravo');
    expect(relativeTime(iso(2, 15, 3), now)).toBe('upravo'); // clock skew
    expect(relativeTime(iso(2, 14, 55), now)).toBe('prije 5 min');
    expect(relativeTime(iso(2, 12, 30), now)).toBe('prije 2 h');
    expect(relativeTime(iso(1, 21, 14), now)).toBe('jučer 21:14');
    expect(relativeTime(iso(1, 21, 14), new Date(2026, 11, 2, 0, 30))).toBe('jučer 21:14');
    expect(relativeTime(iso(1, 0, 5), new Date(2026, 11, 2, 0, 30))).toBe('jučer 00:05');
    expect(relativeTime(new Date(2026, 10, 28, 8, 10).toISOString(), now)).toBe('28. nov 08:10');
  });
});

describe('isUnread / recentEvents', () => {
  test('only partner events newer than seenAt', () => {
    const seen = iso(2, 14, 0);
    expect(isUnread(ev({ person: 'elmo', at: iso(2, 14, 30) }), 'azra', seen)).toBe(true);
    expect(isUnread(ev({ person: 'elmo', at: iso(2, 13, 30) }), 'azra', seen)).toBe(false);
    expect(isUnread(ev({ person: 'elmo', at: seen }), 'azra', seen)).toBe(false);
    expect(isUnread(ev({ person: 'azra', at: iso(2, 14, 30) }), 'azra', seen)).toBe(false);
    expect(isUnread(ev({ person: 'elmo' }), 'azra', null)).toBe(true);
  });
  test('keeps today and yesterday, newest first', () => {
    const list = [ev({ id: 'a', at: iso(1, 9, 0) }), ev({ id: 'b', at: iso(2, 9, 0) }), ev({ id: 'c', at: new Date(2026, 10, 30, 9, 0).toISOString() }), ev({ id: 'd', at: iso(2, 11, 0) })];
    expect(recentEvents(list, now).map((e) => e.id)).toEqual(['d', 'b', 'a']);
  });
});
