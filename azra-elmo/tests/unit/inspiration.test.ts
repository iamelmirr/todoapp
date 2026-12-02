import { addDays } from '@/lib/dates';
import { INSPIRATIONS, inspirationLabel, pickForDay } from '@/lib/inspiration';

describe('inspiration', () => {
  test('list is non-empty and every item has text and a reference', () => {
    expect(INSPIRATIONS.length).toBeGreaterThanOrEqual(20);
    for (const it of INSPIRATIONS) {
      expect(it.text.trim().length).toBeGreaterThan(5);
      expect(it.ref.trim().length).toBeGreaterThan(3);
      if (it.kind === 'ayah') expect(it.ref).toMatch(/, \d{1,3}:\d{1,3}(–\d{1,3})?$/);
      else expect(it.ref).toMatch(/^(Buhari i Muslim|Buhari|Muslim|Tirmizi \(hasen\))$/);
    }
  });
  test('no duplicate texts', () => {
    expect(new Set(INSPIRATIONS.map((i) => i.text)).size).toBe(INSPIRATIONS.length);
  });
  test('deterministic by day and cycles through the whole list', () => {
    expect(pickForDay('2026-12-02')).toBe(pickForDay('2026-12-02'));
    const seen = new Set<string>();
    let d = '2026-12-02';
    for (let i = 0; i < INSPIRATIONS.length; i++, d = addDays(d, 1)) seen.add(pickForDay(d).text);
    expect(seen.size).toBe(INSPIRATIONS.length);
    expect(pickForDay('2019-03-04')).toBeDefined(); // before the anchor
  });
  test('labels', () => {
    expect(inspirationLabel('ayah')).toBe('Ajet dana');
    expect(inspirationLabel('hadith')).toBe('Hadis dana');
  });
});
