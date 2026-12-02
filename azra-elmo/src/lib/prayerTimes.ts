import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';
import type { City } from './cities';
import { addDays, parseDay } from './dates';
import type { DayKey, PrayerKey } from './types';
import { PRAYERS } from './types';

export interface DayTimes {
  day: DayKey;
  fajr: Date; // zora — početak sabaha
  sunrise: Date; // izlazak sunca — kraj sabaha
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  source: 'vaktija' | 'calc';
  /** hijri date as published by vaktija.ba (if available) */
  hijri?: string;
}

export const PRAYER_START: Record<PrayerKey, keyof Pick<DayTimes, 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'>> = {
  sabah: 'fajr',
  podne: 'dhuhr',
  ikindija: 'asr',
  aksam: 'maghrib',
  jacija: 'isha',
};

/**
 * Astronomical fallback. Muslim World League angles (18°/17°) with the standard (Shafi) asr
 * shadow track vaktija.ba within a few minutes for Bosnia; vaktija.ba is preferred when reachable.
 */
export function calculateTimes(city: City, day: DayKey): DayTimes {
  const params = CalculationMethod.MuslimWorldLeague();
  params.madhab = Madhab.Shafi;
  const pt = new PrayerTimes(new Coordinates(city.lat, city.lng), parseDay(day), params);
  return {
    day,
    fajr: pt.fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
    source: 'calc',
  };
}

const HHMM = /^(\d{1,2}):(\d{2})$/;

/**
 * vaktija.ba API → `{ vakat: ["05:38","07:16","11:44","13:57","16:13","17:45"], datum: [hijri, gregorian] }`
 * Returns null for anything that doesn't look right, so we can fall back safely.
 */
export function parseVaktija(json: unknown, day: DayKey): DayTimes | null {
  if (!json || typeof json !== 'object') return null;
  const vakat = (json as { vakat?: unknown }).vakat;
  if (!Array.isArray(vakat) || vakat.length !== 6) return null;
  const base = parseDay(day);
  const dates: Date[] = [];
  for (const v of vakat) {
    const m = typeof v === 'string' ? HHMM.exec(v.trim()) : null;
    if (!m) return null;
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h > 23 || min > 59) return null;
    dates.push(new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, min, 0, 0));
  }
  for (let i = 1; i < dates.length; i++) if (dates[i] <= dates[i - 1]) return null;
  const datum = (json as { datum?: unknown }).datum;
  const hijri = Array.isArray(datum) && typeof datum[0] === 'string' ? datum[0] : undefined;
  const [fajr, sunrise, dhuhr, asr, maghrib, isha] = dates;
  return { day, fajr, sunrise, dhuhr, asr, maghrib, isha, source: 'vaktija', hijri };
}

export interface PrayerSlot {
  prayer: PrayerKey;
  day: DayKey;
  start: Date;
  end: Date;
}

/** Each fard prayer's window; jacija lasts until next day's zora. */
export function prayerSlots(today: DayTimes, tomorrow: DayTimes): PrayerSlot[] {
  return [
    { prayer: 'sabah', day: today.day, start: today.fajr, end: today.sunrise },
    { prayer: 'podne', day: today.day, start: today.dhuhr, end: today.asr },
    { prayer: 'ikindija', day: today.day, start: today.asr, end: today.maghrib },
    { prayer: 'aksam', day: today.day, start: today.maghrib, end: today.isha },
    { prayer: 'jacija', day: today.day, start: today.isha, end: tomorrow.fajr },
  ];
}

export interface VakatState {
  /** the prayer whose window we're in right now (null between sunrise and podne) */
  current: PrayerSlot | null;
  /** the next prayer that starts */
  next: PrayerSlot;
  /** the "prayer day" — after midnight but before zora we still belong to yesterday's jacija */
  prayerDay: DayKey;
}

export type TimesGetter = (day: DayKey) => DayTimes;

export function vakatState(now: Date, calendarDay: DayKey, getTimes: TimesGetter): VakatState {
  const today = getTimes(calendarDay);
  if (now < today.fajr) {
    const yesterday = getTimes(addDays(calendarDay, -1));
    const ySlots = prayerSlots(yesterday, today);
    const tSlots = prayerSlots(today, getTimes(addDays(calendarDay, 1)));
    const jacija = ySlots[4];
    return { current: now >= jacija.start ? jacija : null, next: tSlots[0], prayerDay: yesterday.day };
  }
  const tomorrowDay = addDays(calendarDay, 1);
  const slots = prayerSlots(today, getTimes(tomorrowDay));
  const current = slots.find((s) => now >= s.start && now < s.end) ?? null;
  const upcoming = slots.find((s) => s.start > now);
  const next = upcoming ?? prayerSlots(getTimes(tomorrowDay), getTimes(addDays(tomorrowDay, 1)))[0];
  return { current, next, prayerDay: calendarDay };
}

/** Has this prayer's time started yet? (You can't mark a prayer before its vakat.) */
export function hasStarted(prayer: PrayerKey, day: DayKey, now: Date, getTimes: TimesGetter): boolean {
  return now >= getTimes(day)[PRAYER_START[prayer]];
}

export function slotFor(prayer: PrayerKey, day: DayKey, getTimes: TimesGetter): PrayerSlot {
  const slots = prayerSlots(getTimes(day), getTimes(addDays(day, 1)));
  return slots[PRAYERS.indexOf(prayer)];
}

/** What status fits if you mark the prayer right now. */
export function suggestStatus(slot: PrayerSlot, now: Date): 'on_time' | 'late' | 'qada' {
  // after the vakat has gone out, the prayer is made up (kaza)
  if (now > slot.end) return 'qada';
  // the last fifth of the window counts as "pred kraj vakta"
  const late = slot.start.getTime() + (slot.end.getTime() - slot.start.getTime()) * 0.8;
  return now.getTime() > late ? 'late' : 'on_time';
}
