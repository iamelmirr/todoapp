import type { Backend, Snapshot } from './backend';
import { kv } from './kv';
import { logKey } from '@/lib/scoring';
import type { ActivityEvent, DhikrEntry, Person, PrayerLog, Wager } from '@/lib/types';

const KEY = 'ae.local.v1';

interface Stored {
  logs: Record<string, PrayerLog>;
  qada: Partial<Record<Person, number>>;
  wagers: Record<string, string>;
  dhikr?: Record<string, DhikrEntry>;
  events?: ActivityEvent[];
}

const empty = (): Stored => ({ logs: {}, qada: {}, wagers: {}, dhikr: {}, events: [] });
const MAX_EVENTS = 60;

export function createLocalBackend(): Backend & { seed(logs: PrayerLog[], events?: ActivityEvent[]): Promise<void> } {
  let cache: Stored | null = null;
  let writing = Promise.resolve();

  const read = async () => (cache ??= await kv.get<Stored>(KEY, empty()));
  const mutate = (fn: (s: Stored) => void) => {
    writing = writing.then(async () => {
      const s = await read();
      fn(s);
      await kv.set(KEY, s);
    });
    return writing;
  };

  return {
    kind: 'local',
    async load(sinceDay): Promise<Snapshot> {
      const s = await read();
      return {
        logs: Object.values(s.logs).filter((l) => l.day >= sinceDay),
        qada: s.qada,
        wagers: Object.entries(s.wagers).map(([weekStart, text]): Wager => ({ weekStart, text })),
        members: [],
        dhikr: Object.values(s.dhikr ?? {}).filter((d) => d.day >= sinceDay),
        events: s.events ?? [],
      };
    },
    saveLog: (log) => mutate((s) => void (s.logs[logKey(log.person, log.day, log.prayer)] = log)),
    deleteLog: (person, day, prayer) => mutate((s) => void delete s.logs[logKey(person, day, prayer)]),
    saveQada: (person, n) => mutate((s) => void (s.qada[person] = n)),
    saveWager: (w) => mutate((s) => void (s.wagers[w.weekStart] = w.text)),
    savePushToken: async () => {},
    saveDhikr: (e) => mutate((s) => void ((s.dhikr ??= {})[`${e.person}|${e.day}|${e.kind}`] = e)),
    addEvent: (ev) =>
      mutate((s) => {
        s.events = [ev, ...(s.events ?? []).filter((x) => x.id !== ev.id)].slice(0, MAX_EVENTS);
      }),
    subscribe: () => () => {},
    seed: (logs, events = []) =>
      mutate((s) => {
        for (const l of logs) s.logs[logKey(l.person, l.day, l.prayer)] ??= l;
        const ids = new Set((s.events ?? []).map((e) => e.id));
        s.events = [...(s.events ?? []), ...events.filter((e) => !ids.has(e.id))]
          .sort((a, b) => b.at.localeCompare(a.at))
          .slice(0, MAX_EVENTS);
      }),
  };
}

export async function clearLocalData() {
  await kv.remove([KEY]);
}
