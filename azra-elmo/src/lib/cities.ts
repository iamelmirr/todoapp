export interface City {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  /** true when vaktija.ba (Islamska zajednica u BiH) publishes times for this place */
  vaktija: boolean;
}

export const CITIES: City[] = [
  { id: 'banovici', name: 'Banovići', country: 'BiH', lat: 44.4086, lng: 18.5294, vaktija: true },
  { id: 'sarajevo', name: 'Sarajevo', country: 'BiH', lat: 43.8563, lng: 18.4131, vaktija: true },
  { id: 'banja-luka', name: 'Banja Luka', country: 'BiH', lat: 44.7722, lng: 17.191, vaktija: true },
  { id: 'bihac', name: 'Bihać', country: 'BiH', lat: 44.8169, lng: 15.8708, vaktija: true },
  { id: 'brcko', name: 'Brčko', country: 'BiH', lat: 44.8727, lng: 18.8106, vaktija: true },
  { id: 'bugojno', name: 'Bugojno', country: 'BiH', lat: 44.0572, lng: 17.4508, vaktija: true },
  { id: 'cazin', name: 'Cazin', country: 'BiH', lat: 44.9669, lng: 15.9431, vaktija: true },
  { id: 'doboj', name: 'Doboj', country: 'BiH', lat: 44.7314, lng: 18.0844, vaktija: true },
  { id: 'gorazde', name: 'Goražde', country: 'BiH', lat: 43.6683, lng: 18.9756, vaktija: true },
  { id: 'gracanica', name: 'Gračanica', country: 'BiH', lat: 44.7036, lng: 18.3086, vaktija: true },
  { id: 'gradacac', name: 'Gradačac', country: 'BiH', lat: 44.8786, lng: 18.4269, vaktija: true },
  { id: 'jajce', name: 'Jajce', country: 'BiH', lat: 44.3419, lng: 17.2706, vaktija: true },
  { id: 'kakanj', name: 'Kakanj', country: 'BiH', lat: 44.1286, lng: 18.1206, vaktija: true },
  { id: 'konjic', name: 'Konjic', country: 'BiH', lat: 43.6519, lng: 17.9617, vaktija: true },
  { id: 'livno', name: 'Livno', country: 'BiH', lat: 43.8269, lng: 17.0075, vaktija: true },
  { id: 'lukavac', name: 'Lukavac', country: 'BiH', lat: 44.5414, lng: 18.5303, vaktija: true },
  { id: 'mostar', name: 'Mostar', country: 'BiH', lat: 43.3438, lng: 17.8078, vaktija: true },
  { id: 'novi-pazar', name: 'Novi Pazar', country: 'Sandžak', lat: 43.1367, lng: 20.5122, vaktija: true },
  { id: 'prijedor', name: 'Prijedor', country: 'BiH', lat: 44.9797, lng: 16.7139, vaktija: true },
  { id: 'sanski-most', name: 'Sanski Most', country: 'BiH', lat: 44.7661, lng: 16.6681, vaktija: true },
  { id: 'srebrenik', name: 'Srebrenik', country: 'BiH', lat: 44.7067, lng: 18.4889, vaktija: true },
  { id: 'travnik', name: 'Travnik', country: 'BiH', lat: 44.2264, lng: 17.6658, vaktija: true },
  { id: 'trebinje', name: 'Trebinje', country: 'BiH', lat: 42.7114, lng: 18.3436, vaktija: true },
  { id: 'tuzla', name: 'Tuzla', country: 'BiH', lat: 44.5384, lng: 18.6763, vaktija: true },
  { id: 'velika-kladusa', name: 'Velika Kladuša', country: 'BiH', lat: 45.1847, lng: 15.8058, vaktija: true },
  { id: 'visoko', name: 'Visoko', country: 'BiH', lat: 43.9889, lng: 18.1781, vaktija: true },
  { id: 'zavidovici', name: 'Zavidovići', country: 'BiH', lat: 44.4458, lng: 18.1497, vaktija: true },
  { id: 'zenica', name: 'Zenica', country: 'BiH', lat: 44.2034, lng: 17.9077, vaktija: true },
  { id: 'zivinice', name: 'Živinice', country: 'BiH', lat: 44.4492, lng: 18.6497, vaktija: true },
  { id: 'zvornik', name: 'Zvornik', country: 'BiH', lat: 44.3864, lng: 19.1028, vaktija: true },
  { id: 'beograd', name: 'Beograd', country: 'Srbija', lat: 44.7866, lng: 20.4489, vaktija: false },
  { id: 'zagreb', name: 'Zagreb', country: 'Hrvatska', lat: 45.815, lng: 15.9819, vaktija: false },
  { id: 'podgorica', name: 'Podgorica', country: 'Crna Gora', lat: 42.4304, lng: 19.2594, vaktija: false },
  { id: 'ljubljana', name: 'Ljubljana', country: 'Slovenija', lat: 46.0569, lng: 14.5058, vaktija: false },
  { id: 'bec', name: 'Beč', country: 'Austrija', lat: 48.2082, lng: 16.3738, vaktija: false },
  { id: 'minhen', name: 'Minhen', country: 'Njemačka', lat: 48.1351, lng: 11.582, vaktija: false },
  { id: 'berlin', name: 'Berlin', country: 'Njemačka', lat: 52.52, lng: 13.405, vaktija: false },
  { id: 'cirih', name: 'Cirih', country: 'Švicarska', lat: 47.3769, lng: 8.5417, vaktija: false },
  { id: 'stokholm', name: 'Stokholm', country: 'Švedska', lat: 59.3293, lng: 18.0686, vaktija: false },
];

export const DEFAULT_CITY = CITIES[0]; // Banovići — your home

export function findCity(id: string | undefined | null): City {
  return CITIES.find((c) => c.id === id) ?? DEFAULT_CITY;
}

/** strip diacritics + lowercase for matching against vaktija.ba location names */
export function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .replace(/[čć]/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'dj')
    .replace(/[^a-z]/g, '');
}
