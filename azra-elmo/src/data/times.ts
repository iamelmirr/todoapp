import { kv } from './kv';
import { findCity, normalizeName, type City } from '@/lib/cities';
import { addDays, dayKey } from '@/lib/dates';
import { calculateTimes, parseVaktija, type DayTimes } from '@/lib/prayerTimes';
import type { DayKey } from '@/lib/types';

const API = 'https://api.vaktija.ba/vaktija/v1';
const CACHE_KEY = 'ae.vaktija.v1';
const LOC_KEY = 'ae.vaktija.locations.v1';

type RawCache = Record<string, unknown>; // `${cityId}|${day}` → raw vaktija.ba JSON

let raw: RawCache = {};
const parsed = new Map<string, DayTimes>();
let locations: string[] | null = null;

export async function loadTimesCache() {
  raw = await kv.get<RawCache>(CACHE_KEY, {});
  locations = await kv.get<string[] | null>(LOC_KEY, null);
  // drop entries older than a week
  const cutoff = addDays(dayKey(new Date()), -7);
  for (const k of Object.keys(raw)) if (k.split('|')[1] < cutoff) delete raw[k];
}

/** Synchronous: vaktija.ba data when cached, astronomical calculation otherwise. */
export function getTimes(cityId: string, day: DayKey): DayTimes {
  const k = `${cityId}|${day}`;
  const hit = parsed.get(k);
  if (hit) return hit;
  const fromApi = raw[k] ? parseVaktija(raw[k], day) : null;
  const t = fromApi ?? calculateTimes(findCity(cityId), day);
  parsed.set(k, t);
  return t;
}

async function fetchJson(url: string, timeoutMs = 8000): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function vaktijaLocationId(city: City): Promise<number | null> {
  if (!locations) {
    const json = await fetchJson(`${API}/lokacije`);
    if (!Array.isArray(json) || !json.every((x) => typeof x === 'string')) return null;
    locations = json as string[];
    void kv.set(LOC_KEY, locations);
  }
  const idx = locations.findIndex((n) => normalizeName(n) === normalizeName(city.name));
  return idx >= 0 ? idx : null;
}

/**
 * Fetch official IZ BiH times for the next `days` days. Never throws; returns true if anything changed.
 */
export async function prefetchVaktija(cityId: string, days = 14): Promise<boolean> {
  const city = findCity(cityId);
  if (!city.vaktija) return false;
  try {
    const id = await vaktijaLocationId(city);
    if (id == null) return false;
    const today = dayKey(new Date());
    let changed = false;
    for (let i = -1; i < days; i++) {
      const day = addDays(today, i);
      const k = `${cityId}|${day}`;
      if (raw[k]) continue;
      const [y, m, d] = day.split('-').map(Number);
      const json = await fetchJson(`${API}/${id}/${y}/${m}/${d}`);
      if (!parseVaktija(json, day)) continue;
      raw[k] = json;
      parsed.delete(k);
      changed = true;
    }
    if (changed) await kv.set(CACHE_KEY, raw);
    return changed;
  } catch {
    return false;
  }
}
