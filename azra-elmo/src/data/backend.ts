import type { ActivityEvent, DayKey, DhikrEntry, Person, PrayerKey, PrayerLog, Wager } from '@/lib/types';

export interface Snapshot {
  logs: PrayerLog[];
  qada: Partial<Record<Person, number>>;
  wagers: Wager[];
  members: { person: Person; pushToken: string | null }[];
  dhikr: DhikrEntry[];
  /** newest first, at most ~60 */
  events: ActivityEvent[];
}

export interface ChangeHandlers {
  onLog: (log: PrayerLog) => void;
  onLogDeleted: (person: Person, day: DayKey, prayer: PrayerKey) => void;
  onQada: (person: Person, remaining: number) => void;
  onWager: (wager: Wager) => void;
  onMember: (person: Person, pushToken: string | null) => void;
  onDhikr: (entry: DhikrEntry) => void;
  onEvent: (event: ActivityEvent) => void;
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
  /** absolute count for (person, day, kind) */
  saveDhikr(entry: DhikrEntry): Promise<void>;
  addEvent(event: ActivityEvent): Promise<void>;
  subscribe(handlers: ChangeHandlers): () => void;
}
