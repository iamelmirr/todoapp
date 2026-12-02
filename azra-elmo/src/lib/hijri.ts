/**
 * Tabular (arithmetical) Islamic calendar. It can differ by ±1 day from the
 * officially announced date, so when vaktija.ba provides the hijri date we prefer that.
 */
export const HIJRI_MONTHS = [
  'muharrem', 'safer', 'rebiu-l-evvel', 'rebiu-l-ahir', 'džumade-l-ula', 'džumade-l-uhra',
  'redžeb', 'ša\'ban', 'ramazan', 'ševval', 'zu-l-ka\'de', 'zu-l-hidždže',
];

const ISLAMIC_EPOCH = 1948439.5;

function gregorianToJD(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return (
    d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) -
    Math.floor(yy / 100) + Math.floor(yy / 400) - 32045 - 0.5
  );
}

function islamicToJD(y: number, m: number, d: number): number {
  return d + Math.ceil(29.5 * (m - 1)) + (y - 1) * 354 + Math.floor((3 + 11 * y) / 30) + ISLAMIC_EPOCH - 1;
}

export interface HijriDate { year: number; month: number; day: number }

export function toHijri(date: Date): HijriDate {
  const jd = Math.floor(gregorianToJD(date.getFullYear(), date.getMonth() + 1, date.getDate())) + 0.5;
  const year = Math.floor((30 * (jd - ISLAMIC_EPOCH) + 10646) / 10631);
  const month = Math.min(12, Math.ceil((jd - (29 + islamicToJD(year, 1, 1))) / 29.5) + 1);
  const day = jd - islamicToJD(year, month, 1) + 1;
  return { year, month, day };
}

export function formatHijri(date: Date): string {
  const h = toHijri(date);
  return `${h.day}. ${HIJRI_MONTHS[h.month - 1]} ${h.year}.`;
}
