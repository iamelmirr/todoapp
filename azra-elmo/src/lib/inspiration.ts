import { daysBetween } from './dates';
import type { DayKey } from './types';

export type InspirationKind = 'ayah' | 'hadith';

export interface Inspiration {
  kind: InspirationKind;
  text: string;
  /** "El-Bekare, 2:153" or "Buhari i Muslim" */
  ref: string;
}

/**
 * Short, well-known, authentic texts only (Kur'an by sura:ajet; hadisi iz Buharije/Muslima
 * ili Tirmizija s ocjenom). Prijevodi su sažeti, u duhu Korkutovog prijevoda.
 * Ayat and hadith alternate so consecutive days vary.
 */
export const INSPIRATIONS: Inspiration[] = [
  { kind: 'ayah', text: 'Namaz je vjernicima propisan da ga u tačno određeno vrijeme obavljaju.', ref: 'En-Nisa, 4:103' },
  { kind: 'hadith', text: 'Allahu su najdraža ona djela koja su stalna, makar bila i mala.', ref: 'Buhari i Muslim' },
  { kind: 'ayah', text: 'O vjernici, tražite sebi pomoć u strpljenju i namazu! Allah je, zaista, sa strpljivima.', ref: 'El-Bekare, 2:153' },
  { kind: 'hadith', text: 'Najbolji od vas je onaj ko je najbolji prema svojoj porodici, a ja sam od vas najbolji prema svojoj porodici.', ref: 'Tirmizi (hasen)' },
  { kind: 'ayah', text: 'Sjećajte se Mene, i Ja ću se vas sjećati; zahvaljujte Mi i ne budite nezahvalni!', ref: 'El-Bekare, 2:152' },
  { kind: 'hadith', text: 'Namaz u džematu vrijedniji je od namaza obavljenog pojedinačno dvadeset i sedam stepeni.', ref: 'Buhari i Muslim' },
  { kind: 'ayah', text: 'I pomažite jedni drugima u dobročinstvu i bogobojaznosti, a ne pomažite se u grijehu i neprijateljstvu.', ref: 'El-Maide, 5:2' },
  { kind: 'hadith', text: 'Djela se vrednuju samo prema namjerama, i svakom čovjeku pripada ono što je naumio.', ref: 'Buhari i Muslim' },
  { kind: 'ayah', text: 'Zaista, s teškoćom je i olakšanje.', ref: 'El-Inširah, 94:6' },
  { kind: 'hadith', text: 'Dvije riječi su lahke na jeziku, teške na vagi, a drage Milostivom: Subhanallahi ve bihamdihi, subhanallahil-azim.', ref: 'Buhari i Muslim' },
  { kind: 'ayah', text: 'Zar se srca ne smiruju kad se Allah spominje?', ref: 'Er-Ra\'d, 13:28' },
  { kind: 'hadith', text: 'Rob je najbliži svome Gospodaru dok je na sedždi, zato na sedždi mnogo dove činite.', ref: 'Muslim' },
  { kind: 'ayah', text: 'I jedan od dokaza Njegovih je to što vam od vas samih stvara žene da se uz njih smirite, i između vas ljubav i milost uspostavlja.', ref: 'Er-Rum, 30:21' },
  { kind: 'hadith', text: 'Ko na mene donese jedan salavat, Allah će njemu za to deset puta donijeti salavat.', ref: 'Muslim' },
  { kind: 'ayah', text: 'Gospodaru naš, podari nam u ženama našim i djeci našoj radost i učini nas uzorom onima koji se Allaha boje.', ref: 'El-Furkan, 25:74' },
  { kind: 'hadith', text: 'Kad bi pred vratima nekog od vas bila rijeka u kojoj se kupa pet puta dnevno, bi li na njemu ostalo prljavštine? Tako i pet dnevnih namaza: njima Allah briše grijehe.', ref: 'Buhari i Muslim' },
  { kind: 'ayah', text: 'Namaz, uistinu, odvraća od razvrata i od svega što je ružno.', ref: 'El-Ankebut, 29:45' },
  { kind: 'hadith', text: 'Ko klanja sabah namaz, on je pod Allahovom zaštitom.', ref: 'Muslim' },
  { kind: 'ayah', text: 'A kad te robovi Moji za Mene upitaju – Ja sam zaista blizu: odazivam se molbi molitelja kad Me zamoli.', ref: 'El-Bekare, 2:186' },
  { kind: 'hadith', text: 'Nijedan od vas neće istinski vjerovati sve dok ne bude želio svome bratu ono što želi sebi.', ref: 'Buhari i Muslim' },
  { kind: 'ayah', text: 'I naređuj svojoj porodici da obavlja namaz, i ti ustraj u tome.', ref: 'Ta-Ha, 20:132' },
  { kind: 'hadith', text: 'Lijepa riječ je sadaka.', ref: 'Buhari i Muslim' },
  { kind: 'ayah', text: 'Allah nikoga ne opterećuje preko njegovih mogućnosti.', ref: 'El-Bekare, 2:286' },
  { kind: 'hadith', text: 'Kada čovjek troši na svoju porodicu nadajući se nagradi, to mu se piše kao sadaka.', ref: 'Buhari i Muslim' },
  { kind: 'ayah', text: 'Gospodar vaš je rekao: „Pozovite Me, odazvat ću vam se!“', ref: 'Gafir, 40:60' },
  { kind: 'hadith', text: 'Ne potcjenjuj nijedno dobro djelo, makar to bilo da svoga brata susretneš vedra lica.', ref: 'Muslim' },
  { kind: 'ayah', text: 'Ako budete zahvalni, Ja ću vam, zacijelo, još više dati.', ref: 'Ibrahim, 14:7' },
  { kind: 'hadith', text: 'Allah kaže: Ja sam onakav kakvim Me Moj rob smatra, i Ja sam s njim kada Me spominje.', ref: 'Buhari i Muslim' },
  { kind: 'ayah', text: 'Uspjeli su vjernici, koji namaz svoj ponizno obavljaju.', ref: 'El-Mu\'minun, 23:1–2' },
  { kind: 'hadith', text: 'Čistoća je pola vjere.', ref: 'Muslim' },
  { kind: 'ayah', text: 'A ko se pouzda u Allaha, On mu je dovoljan.', ref: 'Et-Talak, 65:3' },
  { kind: 'hadith', text: 'Primjer onoga koji spominje svoga Gospodara i onoga koji Ga ne spominje jeste kao primjer živog i mrtvog.', ref: 'Buhari' },
  { kind: 'ayah', text: 'Pa ko bude uradio koliko trun dobra – vidjet će ga.', ref: 'Ez-Zelzele, 99:7' },
  { kind: 'hadith', text: 'Ko uputi na dobro, ima nagradu kao onaj ko ga učini.', ref: 'Muslim' },
];

const ANCHOR: DayKey = '2026-01-01';

/** Same text on both phones for the same local day; walks the whole list before repeating. */
export function pickForDay(day: DayKey): Inspiration {
  const n = INSPIRATIONS.length;
  const i = ((daysBetween(ANCHOR, day) % n) + n) % n;
  return INSPIRATIONS[i];
}

export function inspirationLabel(kind: InspirationKind): string {
  return kind === 'ayah' ? 'Ajet dana' : 'Hadis dana';
}
