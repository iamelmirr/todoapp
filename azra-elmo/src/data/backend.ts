import type { DayKey, Person, PrayerKey, PrayerLog, Wager } from '@/lib/types';

export interface Snapshot {
  logs: PrayerLog[];
  qada: Partial<Record<Person, number>>;
  wagers: Wager[];
  members: { person: Person; pushToken: string | null }[];
}

export interface ChangeHandlers {
  onLog: (log: PrayerLog) => void;
  onLogDeleted: (person: Person, day: DayKey, prayer: PrayerKey) => void;
  onQada: (person: Person, remaining: number) => void;
  onWager: (wager: Wager) => void;
  onMember: (person: Person, pushToken: string | null) => void;
}

/** Storage + sync. Local mode keeps everything on the phone; cloud mode syncs through Supabase. */
export interface Backend {
  kind: 'local' | 'cloud';
  load(sinceDay: DayKey): Promise<Snapshot>;
  saveLog(log: PrayerLog): Promise<void>;
  deleteLog(person: Person, day: DayKey, prayer: PrayerKey): Promise<void>;
  saveQada(person: Person, remaining: number): Promise<void>;
  saveWager(wager: Wager): Promise<void>;
  savePushToken(person: Person, token: string | null): Promise<void>;
  subscribe(handlers: ChangeHandlers): () => void;
}
