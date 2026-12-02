import { toHijri } from '@/lib/hijri';
import { daysUntilRamazan, specialDayFor } from '@/lib/specialDays';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day, 12);

/** first date from `start` (scanning forward) whose tabular hijri date matches */
function findHijri(start: Date, month: number, day: number): Date {
  for (let i = 0; i < 400; i++) {
    const x = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12);
    const h = toHijri(x);
    if (h.month === month && h.day === day) return x;
  }
  throw new Error('not found');
}

describe('specialDayFor', () => {
  test('Friday → Džuma', () => {
    const fri = d(2026, 12, 4);
    expect(fri.getDay()).toBe(5);
    expect([13, 14, 15]).not.toContain(toHijri(fri).day);
    expect(specialDayFor(fri)?.id).toBe('dzuma');
  });
  test('plain Wednesday → nothing', () => {
    const wed = d(2026, 12, 2);
    expect(wed.getDay()).toBe(3);
    expect(specialDayFor(wed)).toBeNull();
  });
  test('Monday/Thursday sunnet post', () => {
    const mon = d(2026, 12, 7);
    expect(mon.getDay()).toBe(1);
    expect(specialDayFor(mon)?.id).toBe('ponedjeljak');
  });
  test('Ramazan 1448 (≈ Feb 2027) with day count and Lejletul-kadr hint', () => {
    const r1 = findHijri(d(2027, 1, 1), 9, 1);
    expect(r1.getFullYear()).toBe(2027);
    expect(r1.getMonth()).toBe(1); // February
    const s = specialDayFor(r1)!;
    expect(s.id).toBe('ramazan');
    expect(s.title).toBe('Ramazan mubarek — 1. dan posta');
    expect(s.tone).toBe('gold');
    const r26 = findHijri(r1, 9, 26);
    expect(specialDayFor(r26)!.body).toMatch(/Lejletul-kadr/); // 27th night is tonight
    const r25 = findHijri(r1, 9, 25);
    expect(specialDayFor(r25)!.body).not.toMatch(/Lejletul-kadr/);
  });
  test('Bajrams, Arefat, Ašura', () => {
    expect(specialDayFor(findHijri(d(2027, 1, 1), 10, 1))?.id).toBe('ramazanski-bajram');
    expect(specialDayFor(findHijri(d(2027, 1, 1), 10, 1))?.title).toBe('Bajram šerif mubarek olsun!');
    expect(specialDayFor(findHijri(d(2027, 1, 1), 12, 9))?.id).toBe('arefat');
    expect(specialDayFor(findHijri(d(2027, 1, 1), 12, 13))?.id).toBe('kurban-bajram');
    expect(specialDayFor(findHijri(d(2027, 1, 1), 1, 10))?.id).toBe('asura');
  });
  test('Bijeli dani (unless Friday)', () => {
    let x = findHijri(d(2026, 12, 1), 7, 13);
    if (x.getDay() === 5) x = findHijri(d(2026, 12, 1), 7, 14);
    expect(specialDayFor(x)?.id).toBe('bijeli-dani');
  });
  test('countdown to Ramazan within 30 days', () => {
    const r1 = findHijri(d(2027, 1, 1), 9, 1);
    const before = new Date(r1.getFullYear(), r1.getMonth(), r1.getDate() - 10, 12);
    expect(daysUntilRamazan(before)).toBe(10);
    // pick a non-special weekday 10–12 days before
    let probe = before;
    for (let i = 10; i <= 16; i++) {
      probe = new Date(r1.getFullYear(), r1.getMonth(), r1.getDate() - i, 12);
      const h = toHijri(probe);
      if (probe.getDay() !== 5 && !(h.day >= 13 && h.day <= 15)) break;
    }
    expect(specialDayFor(probe)?.id).toBe('do-ramazana');
    expect(daysUntilRamazan(new Date(r1.getFullYear(), r1.getMonth(), r1.getDate() - 45, 12))).toBeNull();
  });
});
