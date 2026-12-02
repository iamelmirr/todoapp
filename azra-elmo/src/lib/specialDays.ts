import { toHijri } from './hijri';
import type { IconName } from '@/components/Icon';

export interface SpecialDay {
  id: string;
  title: string;
  body: string;
  icon: IconName;
  tone: 'gold' | 'primary';
}

const RAMAZAN = 9;

function shift(date: Date, n: number): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12);
  return d;
}

/** Days until 1. ramazan (tabular calendar, may be ±1 day), or null if more than `within` days away. */
export function daysUntilRamazan(date: Date, within = 30): number | null {
  const h = toHijri(date);
  if (h.month === RAMAZAN) return null;
  for (let i = 1; i <= within; i++) {
    const t = toHijri(shift(date, i));
    if (t.month === RAMAZAN && t.day === 1) return i;
  }
  return null;
}

/** At most one message for the given local date, highest priority first. */
export function specialDayFor(date: Date): SpecialDay | null {
  const h = toHijri(date);
  const dow = date.getDay(); // 0 = nedjelja

  if (h.month === RAMAZAN) {
    // the night that begins this evening is the (day+1)th night
    const tonight = h.day + 1;
    const qadr = tonight >= 21 && tonight <= 29 && tonight % 2 === 1;
    return {
      id: 'ramazan',
      title: `Ramazan mubarek — ${h.day}. dan posta`,
      body: qadr ? 'Lejletul-kadr je možda večeras. Neka nam Allah ukaže njenu vrijednost.' : 'Neka Allah primi naš post, namaze i dove.',
      icon: 'moon',
      tone: 'gold',
    };
  }
  if ((h.month === 10 && h.day <= 3) || (h.month === 12 && h.day >= 10 && h.day <= 13)) {
    return {
      id: h.month === 10 ? 'ramazanski-bajram' : 'kurban-bajram',
      title: 'Bajram šerif mubarek olsun!',
      body: h.month === 10 ? 'Ramazanski bajram — neka Allah primi post i dobra djela.' : 'Kurban-bajram — neka Allah primi kurbane i dobra djela.',
      icon: 'sparkle',
      tone: 'gold',
    };
  }
  if (h.month === 12 && h.day === 9) {
    return { id: 'arefat', title: 'Dan Arefata', body: 'Post na ovaj dan briše grijehe prošle i naredne godine (Muslim).', icon: 'star', tone: 'gold' };
  }
  if (h.month === 1 && h.day === 10) {
    return { id: 'asura', title: 'Ašura — dan posta', body: 'Post Ašure briše grijehe prethodne godine (Muslim). Sunnet je postiti i dan prije.', icon: 'moon', tone: 'primary' };
  }
  if (dow === 5) {
    return { id: 'dzuma', title: 'Džuma mubarek 🤍', body: 'Prouči suru El-Kehf i donesi više salavata.', icon: 'mosque', tone: 'primary' };
  }
  if (h.day >= 13 && h.day <= 15) {
    return { id: 'bijeli-dani', title: 'Bijeli dani', body: 'Sunnet je postiti 13., 14. i 15. dan hidžretskog mjeseca.', icon: 'moon', tone: 'primary' };
  }
  const until = daysUntilRamazan(date);
  if (until != null) {
    return {
      id: 'do-ramazana',
      title: `Do Ramazana još otprilike ${until} ${until % 10 === 1 && until % 100 !== 11 ? 'dan' : 'dana'} 🌙`,
      body: 'Vrijeme je da se srce i navike polahko spreme.',
      icon: 'calendar',
      tone: 'primary',
    };
  }
  if (dow === 1 || dow === 4) {
    return {
      id: dow === 1 ? 'ponedjeljak' : 'cetvrtak',
      title: `${dow === 1 ? 'Ponedjeljak' : 'Četvrtak'} — dan sunnet posta`,
      body: 'Djela se ponedjeljkom i četvrtkom prikazuju Allahu (Muslim).',
      icon: 'calendar',
      tone: 'primary',
    };
  }
  return null;
}
