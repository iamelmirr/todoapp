import type { Person, PrayerKey } from './types';

export const PERSON_NAME: Record<Person, string> = { azra: 'Azra', elmo: 'Elmo' };
/** vocative / dative-ish forms used in sentences */
export const PERSON_DATIVE: Record<Person, string> = { azra: 'Azri', elmo: 'Elmi' };
export const PERSON_ACCUSATIVE: Record<Person, string> = { azra: 'Azru', elmo: 'Elmu' };

export function partnerOf(p: Person): Person {
  return p === 'azra' ? 'elmo' : 'azra';
}

/** Bosnian past participle agrees with gender: klanjao / klanjala */
export function verb(p: Person, male: string, female: string): string {
  return p === 'azra' ? female : male;
}

/** Bosnian count noun: 1 dan, 2 dana, 5 dana, 21 dan */
export function daysWord(n: number): string {
  return n % 10 === 1 && n % 100 !== 11 ? 'dan' : 'dana';
}

/** 1 bod, 2–4 boda, 5+ bodova (11–14 → bodova) */
export function pointsWord(n: number): string {
  const d = n % 10;
  const t = n % 100;
  if (d === 1 && t !== 11) return 'bod';
  if (d >= 2 && d <= 4 && (t < 12 || t > 14)) return 'boda';
  return 'bodova';
}

export const PRAYER_NAME: Record<PrayerKey, string> = {
  sabah: 'Sabah',
  podne: 'Podne',
  ikindija: 'Ikindija',
  aksam: 'Akšam',
  jacija: 'Jacija',
};

/** accusative for "klanjao/la sam ___" */
export const PRAYER_ACC: Record<PrayerKey, string> = {
  sabah: 'sabah',
  podne: 'podne',
  ikindija: 'ikindiju',
  aksam: 'akšam',
  jacija: 'jaciju',
};

export const DAY_NAMES = ['Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak', 'Subota'];
export const DAY_SHORT = ['Ned', 'Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub'];
export const MONTH_GEN = [
  'januara', 'februara', 'marta', 'aprila', 'maja', 'juna',
  'jula', 'augusta', 'septembra', 'oktobra', 'novembra', 'decembra',
];
export const MONTH_SHORT = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
