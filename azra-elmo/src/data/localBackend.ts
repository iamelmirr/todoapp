import type { Backend, Snapshot } from './backend';
import { kv } from './kv';
import { logKey } from '@/lib/scoring';
import type { Person, PrayerLog, Wager } from '@/lib/types';

const KEY = 'ae.local.v1';

interface Stored {
  logs: Record<string, PrayerLog>;
  qada: Partial<Record<Person, number>>;
  wagers: Record<string, string>;
}

const empty = (): Stored => ({ logs: {}, qada: {}, wagers: {} });

export function createLocalBackend(): Backend & { seed(logs: PrayerLog[]): Promise<void> } {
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
      };
    },
    saveLog: (log) => mutate((s) => void (s.logs[logKey(log.person, log.day, log.prayer)] = log)),
    deleteLog: (person, day, prayer) => mutate((s) => void delete s.logs[logKey(person, day, prayer)]),
    saveQada: (person, n) => mutate((s) => void (s.qada[person] = n)),
    saveWager: (w) => mutate((s) => void (s.wagers[w.weekStart] = w.text)),
    savePushToken: async () => {},
    subscribe: () => () => {},
    seed: (logs) =>
      mutate((s) => {
        for (const l of logs) s.logs[logKey(l.person, l.day, l.prayer)] ??= l;
      }),
  };
}

export async function clearLocalData() {
  await kv.remove([KEY]);
}
