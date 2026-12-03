import { findCity } from '@/lib/cities';
import { addDays, dayKey, dayRange, formatCountdown, formatLongDate, weekStart } from '@/lib/dates';
import { formatHijri, toHijri } from '@/lib/hijri';
import { calculateTimes, parseVaktija, prayerSlots, vakatState, hasStarted } from '@/lib/prayerTimes';
import {
  badges, dayComplete, logKey, LogMap, pastWeeks, personalStreak, pointsFor, prayerStats,
  scoreRange, sharedStreak, weekResult,
} from '@/lib/scoring';
import type { Person, PrayerKey, PrayerLog, PrayerStatus } from '@/lib/types';
import { PRAYERS } from '@/lib/types';

const sarajevo = findCity('sarajevo');
const getTimes = (d: string) => calculateTimes(sarajevo, d);
const at = (day: string, hhmm: string) => {
  const [y, m, d] = day.split('-').map(Number);
  const [h, mi] = hhmm.split(':').map(Number);
  return new Date(y, m - 1, d, h, mi);
};

function log(person: Person, day: string, prayer: PrayerKey, status: PrayerStatus, jamaah = false): PrayerLog {
  return { person, day, prayer, status, jamaah, updatedAt: '' };
}
function fullDay(map: LogMap, person: Person, day: string, status: PrayerStatus = 'on_time') {
  for (const p of PRAYERS) map[logKey(person, day, p)] = log(person, day, p, status);
}

describe('dates', () => {
  test('dayKey / addDays across month and year', () => {
    expect(dayKey(new Date(2026, 11, 2, 23, 59))).toBe('2026-12-02');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  test('weekStart is Monday', () => {
    expect(weekStart('2026-12-02')).toBe('2026-11-30'); // Wednesday → Monday
    expect(weekStart('2026-11-30')).toBe('2026-11-30');
    expect(weekStart('2026-12-06')).toBe('2026-11-30'); // Sunday
  });
  test('dayRange inclusive', () => {
    expect(dayRange('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  });
  test('Bosnian formatting', () => {
    expect(formatLongDate('2026-12-02')).toBe('Srijeda, 2. decembra');
    expect(formatCountdown(30_000)).toBe('za manje od minute');
    expect(formatCountdown(12 * 60_000)).toBe('za 12 min');
    expect(formatCountdown(83 * 60_000)).toBe('za 1 h 23 min');
    expect(formatCountdown(120 * 60_000)).toBe('za 2 h');
  });
});

describe('hijri', () => {
  test('known dates (tabular calendar, ±1 day tolerance)', () => {
    // 1 Ramazan 1447 ≈ 18/19 Feb 2026
    const r = toHijri(new Date(2026, 1, 19));
    expect(r.year).toBe(1447);
    expect(r.month === 9 || r.month === 8).toBe(true);
    // 1 Muharrem 1448 ≈ 16/17 Jun 2026
    const m = toHijri(new Date(2026, 5, 17));
    expect(m.year === 1448 || m.year === 1447).toBe(true);
    expect(formatHijri(new Date(2026, 11, 2))).toMatch(/1448\.$/);
  });
});

describe('prayer times', () => {
  test('Sarajevo winter times are in a sane order and range', () => {
    const t = getTimes('2026-12-02');
    const order = [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha].map((d) => d.getTime());
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // vaktija.ba Sarajevo early December: zora ~05:40, podne ~11:44, akšam ~16:13 (CET).
    // The container TZ may be UTC, so compare durations instead of wall clock.
    const minutes = (a: Date, b: Date) => (b.getTime() - a.getTime()) / 60000;
    expect(minutes(t.dhuhr, t.maghrib)).toBeGreaterThan(260);
    expect(minutes(t.dhuhr, t.maghrib)).toBeLessThan(280);
    expect(minutes(t.fajr, t.sunrise)).toBeGreaterThan(90);
    expect(minutes(t.fajr, t.sunrise)).toBeLessThan(110);
    expect(minutes(t.maghrib, t.isha)).toBeGreaterThan(85);
    expect(minutes(t.maghrib, t.isha)).toBeLessThan(105);
  });

  test('parseVaktija accepts the API shape and rejects garbage', () => {
    const ok = parseVaktija(
      { vakat: ['5:40', '07:18', '11:44', '13:57', '16:13', '17:46'], datum: ['22. džumade-l-uhra 1448', '2. decembar 2026'] },
      '2026-12-02',
    );
    expect(ok?.source).toBe('vaktija');
    expect(ok?.hijri).toContain('1448');
    expect(ok?.fajr.getHours()).toBe(5);
    expect(ok?.fajr.getMinutes()).toBe(40);
    expect(parseVaktija({ vakat: ['x'] }, '2026-12-02')).toBeNull();
    expect(parseVaktija({ vakat: ['05:40', '04:00', '11:44', '13:57', '16:13', '17:46'] }, '2026-12-02')).toBeNull();
    expect(parseVaktija(null, '2026-12-02')).toBeNull();
    expect(parseVaktija({ vakat: ['25:00', '07:18', '11:44', '13:57', '16:13', '17:46'] }, '2026-12-02')).toBeNull();
  });

  // Use vaktija-shaped fixed times so wall-clock tests don't depend on the machine TZ.
  const fixed = (day: string) =>
    parseVaktija({ vakat: ['05:40', '07:18', '11:44', '13:57', '16:13', '17:46'] }, day)!;

  test('jacija lasts until next zora', () => {
    const slots = prayerSlots(fixed('2026-12-02'), fixed('2026-12-03'));
    expect(slots[4].end.getTime()).toBe(at('2026-12-03', '05:40').getTime());
  });

  test('vakatState during podne', () => {
    const s = vakatState(at('2026-12-02', '12:30'), '2026-12-02', fixed);
    expect(s.current?.prayer).toBe('podne');
    expect(s.next.prayer).toBe('ikindija');
    expect(s.prayerDay).toBe('2026-12-02');
  });

  test('between sunrise and podne there is no current fard prayer', () => {
    const s = vakatState(at('2026-12-02', '09:00'), '2026-12-02', fixed);
    expect(s.current).toBeNull();
    expect(s.next.prayer).toBe('podne');
  });

  test('after midnight, before zora → still yesterday’s jacija', () => {
    const s = vakatState(at('2026-12-03', '01:15'), '2026-12-03', fixed);
    expect(s.current?.prayer).toBe('jacija');
    expect(s.current?.day).toBe('2026-12-02');
    expect(s.prayerDay).toBe('2026-12-02');
    expect(s.next.prayer).toBe('sabah');
    expect(s.next.day).toBe('2026-12-03');
  });

  test('after jacija starts, next is tomorrow’s sabah', () => {
    const s = vakatState(at('2026-12-02', '20:00'), '2026-12-02', fixed);
    expect(s.current?.prayer).toBe('jacija');
    expect(s.next.prayer).toBe('sabah');
    expect(s.next.day).toBe('2026-12-03');
  });

  test('cannot mark a prayer before it starts', () => {
    expect(hasStarted('ikindija', '2026-12-02', at('2026-12-02', '12:00'), fixed)).toBe(false);
    expect(hasStarted('podne', '2026-12-02', at('2026-12-02', '12:00'), fixed)).toBe(true);
  });
});

describe('scoring', () => {
  test('points incl. džemat bonus (not for kaza)', () => {
    expect(pointsFor(log('elmo', 'd', 'podne', 'on_time'))).toBe(3);
    expect(pointsFor(log('elmo', 'd', 'podne', 'on_time', true))).toBe(4);
    expect(pointsFor(log('elmo', 'd', 'podne', 'late', true))).toBe(3);
    expect(pointsFor(log('elmo', 'd', 'podne', 'qada', true))).toBe(1);
    expect(pointsFor(log('elmo', 'd', 'podne', 'missed'))).toBe(0);
    expect(pointsFor(undefined)).toBe(0);
  });

  test('scoreRange sums a week', () => {
    const m: LogMap = {};
    fullDay(m, 'azra', '2026-11-30');
    m[logKey('azra', '2026-12-01', 'sabah')] = log('azra', '2026-12-01', 'sabah', 'late');
    m[logKey('azra', '2026-12-01', 'podne')] = log('azra', '2026-12-01', 'podne', 'missed');
    const s = scoreRange(m, 'azra', '2026-11-30', '2026-12-06');
    expect(s.total).toBe(15 + 2);
    expect(s.onTime).toBe(5);
    expect(s.late).toBe(1);
    expect(s.missed).toBe(1);
    expect(s.prayed).toBe(6);
  });

  test('shared streak: unfinished today does not break it', () => {
    const m: LogMap = {};
    for (const d of ['2026-11-29', '2026-11-30', '2026-12-01']) {
      fullDay(m, 'azra', d);
      fullDay(m, 'elmo', d, 'late');
    }
    expect(sharedStreak(m, '2026-12-02')).toBe(3);
    fullDay(m, 'azra', '2026-12-02');
    expect(sharedStreak(m, '2026-12-02')).toBe(3);
    fullDay(m, 'elmo', '2026-12-02');
    expect(sharedStreak(m, '2026-12-02')).toBe(4);
    // a missed prayer breaks it
    m[logKey('elmo', '2026-11-30', 'aksam')] = log('elmo', '2026-11-30', 'aksam', 'missed');
    expect(sharedStreak(m, '2026-12-02')).toBe(2);
    expect(personalStreak(m, 'azra', '2026-12-02')).toBe(4);
    expect(dayComplete(m, 'elmo', '2026-11-30')).toBe(false);
  });

  test('week results and winner', () => {
    const m: LogMap = {};
    fullDay(m, 'azra', '2026-11-24');
    m[logKey('elmo', '2026-11-24', 'sabah')] = log('elmo', '2026-11-24', 'sabah', 'on_time', true);
    const w = weekResult(m, '2026-11-23');
    expect(w.scores).toEqual({ azra: 15, elmo: 4 });
    expect(w.winner).toBe('azra');
    const past = pastWeeks(m, '2026-12-02');
    expect(past).toHaveLength(1);
    expect(past[0].weekStart).toBe('2026-11-23');
  });

  test('prayer stats ignore an unlogged today', () => {
    const m: LogMap = {};
    fullDay(m, 'elmo', '2026-12-01');
    const stats = prayerStats(m, 'elmo', '2026-12-02', 2);
    expect(stats[0].onTimeRate).toBe(1);
    m[logKey('elmo', '2026-12-02', 'sabah')] = log('elmo', '2026-12-02', 'sabah', 'late');
    const s2 = prayerStats(m, 'elmo', '2026-12-02', 2);
    expect(s2[0].onTimeRate).toBe(0.5);
    expect(s2[0].prayedRate).toBe(1);
  });

  test('badges', () => {
    const m: LogMap = {};
    const days = dayRange('2026-11-23', '2026-11-29');
    for (const d of days) {
      fullDay(m, 'azra', d);
      fullDay(m, 'elmo', d);
    }
    const b = Object.fromEntries(badges(m, 'azra', '2026-12-02').map((x) => [x.id, x]));
    expect(b.first.earned).toBe(true);
    expect(b.sabahlija.earned).toBe(true);
    expect(b['full-week'].earned).toBe(true);
    expect(b.together.earned).toBe(true);
    expect(b.dzematlija.earned).toBe(false);
    expect(b.hundred.progress).toBeCloseTo(35 / 100);
  });
});

import { daysWord, pointsWord } from '@/lib/people';
import { planNotifications, MAX_PENDING } from '@/lib/notificationPlan';
import { suggestStatus } from '@/lib/prayerTimes';
import { demoHistory } from '@/lib/demo';

const fixedT = (day: string) =>
  parseVaktija({ vakat: ['05:40', '07:18', '11:44', '13:57', '16:13', '17:46'] }, day)!;
const prefs = {
  adhan: { sabah: true, podne: true, ikindija: true, aksam: true, jacija: true },
  reminderBefore: 30,
  partnerActivity: true, ntfy: true,
};

describe('copy helpers', () => {
  test('Bosnian plurals', () => {
    expect([1, 2, 5, 11, 21, 22].map(daysWord)).toEqual(['dan', 'dana', 'dana', 'dana', 'dan', 'dana']);
    expect([1, 2, 4, 5, 12, 22, 31].map(pointsWord)).toEqual(['bod', 'boda', 'boda', 'bodova', 'bodova', 'boda', 'bod']);
  });
});

describe('suggestStatus', () => {
  const slot = prayerSlots(fixedT('2026-12-02'), fixedT('2026-12-03'))[1]; // podne 11:44–13:57
  test('early → on time, last fifth → late, after → kaza', () => {
    expect(suggestStatus(slot, at('2026-12-02', '12:00'))).toBe('on_time');
    expect(suggestStatus(slot, at('2026-12-02', '13:45'))).toBe('late');
    expect(suggestStatus(slot, at('2026-12-02', '15:00'))).toBe('qada');
  });
});

describe('notification plan', () => {
  test('schedules adhan + reminders in the future only, skips prayed ones', () => {
    const m: LogMap = {};
    m[logKey('elmo', '2026-12-02', 'ikindija')] = log('elmo', '2026-12-02', 'ikindija', 'on_time');
    const plan = planNotifications({
      now: at('2026-12-02', '12:30'), today: '2026-12-02', days: 2, getTimes: fixedT, prefs, logs: m, me: 'elmo',
    });
    expect(plan.every((n) => n.date > at('2026-12-02', '12:30'))).toBe(true);
    expect(plan.find((n) => n.id === 'adhan-2026-12-02-ikindija')).toBeUndefined();
    expect(plan.find((n) => n.id === 'remind-2026-12-02-ikindija')).toBeUndefined();
    const podne = plan.find((n) => n.id === 'remind-2026-12-02-podne');
    expect(podne?.date.getTime()).toBe(at('2026-12-02', '13:27').getTime());
    expect(podne?.title).toBe('Podne ističe za 30 min');
    expect(podne?.body).toContain('označio');
    const aksam = plan.find((n) => n.id === 'adhan-2026-12-02-aksam');
    expect(aksam?.title).toBe('Akšam · 16:13');
    // sorted
    for (let i = 1; i < plan.length; i++) expect(plan[i].date >= plan[i - 1].date).toBe(true);
  });
  test('respects switches and the iOS pending limit', () => {
    const off = { ...prefs, adhan: { ...prefs.adhan, sabah: false }, reminderBefore: 0 };
    const plan = planNotifications({
      now: at('2026-12-02', '00:30'), today: '2026-12-02', days: 3, getTimes: fixedT, prefs: off, logs: {}, me: 'azra',
    });
    expect(plan.some((n) => n.id.includes('sabah'))).toBe(false);
    expect(plan.some((n) => n.kind === 'reminder')).toBe(false);
    const many = planNotifications({
      now: at('2026-12-02', '00:30'), today: '2026-12-02', days: 30, getTimes: fixedT, prefs, logs: {}, me: 'azra',
    });
    expect(many.length).toBe(MAX_PENDING);
    expect(many.find((n) => n.kind === 'reminder')?.body).toContain('označila');
    // the schedule never just stops: last entry asks to open the app, after everything else
    const last = many[many.length - 1];
    expect(last.kind).toBe('renew');
    expect(last.date > many[many.length - 2].date).toBe(true);
    // Android: no 64 limit, two weeks fit
    const android = planNotifications({
      now: at('2026-12-02', '00:30'), today: '2026-12-02', days: 14, getTimes: fixedT, prefs, logs: {}, me: 'azra', max: 500,
    });
    // 14 days x (5 adhan + 5 reminders) + last night's jacija reminder (still running at 00:30) + renew
    expect(android.length).toBe(14 * 10 + 1 + 1);
  });
});

describe('demo history', () => {
  test('deterministic and never logs future prayers', () => {
    const started = (p: PrayerKey, d: string) => !(d === '2026-12-02' && (p === 'aksam' || p === 'jacija'));
    const a = demoHistory('azra', '2026-12-02', started, 10);
    const b = demoHistory('azra', '2026-12-02', started, 10);
    expect(a).toEqual(b);
    expect(a.some((l) => l.day === '2026-12-02' && (l.prayer === 'aksam' || l.prayer === 'jacija'))).toBe(false);
    expect(a.every((l) => l.person === 'azra')).toBe(true);
    expect(a.length).toBeGreaterThan(40);
  });
});
