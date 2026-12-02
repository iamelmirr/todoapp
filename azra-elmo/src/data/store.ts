import { useMemo } from 'react';
import { create } from 'zustand';
import type { Backend } from './backend';
import { createCloudBackend, createCouple, joinCouple } from './cloudBackend';
import { kv } from './kv';
import { clearLocalData, createLocalBackend } from './localBackend';
import { applySchedule, getPushToken, sendPush } from './notifications';
import { cloudConfigured } from './supabase';
import { getTimes, loadTimesCache, prefetchVaktija } from './times';
import { DEFAULT_CITY } from '@/lib/cities';
import { addDays, dayKey } from '@/lib/dates';
import { demoHistory } from '@/lib/demo';
import { planNotifications } from '@/lib/notificationPlan';
import { PERSON_NAME, PRAYER_ACC, PRAYER_NAME, partnerOf, verb } from '@/lib/people';
import { hasStarted } from '@/lib/prayerTimes';
import { logKey, type LogMap } from '@/lib/scoring';
import type {
  DayKey, NotificationPrefs, Person, PrayerKey, PrayerLog, PrayerStatus, ThemePref,
} from '@/lib/types';

const SETTINGS_KEY = 'ae.settings.v1';
const HISTORY_DAYS = 180;

export interface Settings {
  onboarded: boolean;
  me: Person | null;
  cityId: string;
  theme: ThemePref;
  notif: NotificationPrefs;
  mode: 'local' | 'cloud';
  coupleId: string | null;
  coupleCode: string | null;
  /** local mode: show a generated partner history so screens aren't empty */
  demoPartner: boolean;
}

export const defaultSettings: Settings = {
  onboarded: false,
  me: null,
  cityId: DEFAULT_CITY.id,
  theme: 'system',
  notif: {
    adhan: { sabah: true, podne: true, ikindija: true, aksam: true, jacija: true },
    reminderBefore: 30,
    partnerActivity: true,
  },
  mode: 'local',
  coupleId: null,
  coupleCode: null,
  demoPartner: true,
};

type SyncState = 'idle' | 'syncing' | 'error';

interface AppState {
  hydrated: boolean;
  settings: Settings;
  logs: LogMap;
  qada: Record<Person, number>;
  wagers: Record<DayKey, string>;
  pushTokens: Record<Person, string | null>;
  partnerJoined: boolean;
  sync: SyncState;
  /** bumps when vaktija.ba data arrives so time-derived UI re-renders */
  timesVersion: number;

  hydrate(): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  setPrayer(day: DayKey, prayer: PrayerKey, status: PrayerStatus | null, jamaah?: boolean): Promise<void>;
  adjustQada(delta: number): Promise<void>;
  setWager(weekStart: DayKey, text: string): Promise<void>;
  nudge(prayer: PrayerKey): Promise<'sent' | 'no-token' | 'failed'>;
  createCouple(): Promise<string>;
  joinCouple(code: string): Promise<void>;
  reschedule(): Promise<void>;
  resetAll(): Promise<void>;
}

let backend: Backend = createLocalBackend();
let unsubscribe: (() => void) | null = null;

const emptyPeople = <T,>(v: T): Record<Person, T> => ({ azra: v, elmo: v });

export const useApp = create<AppState>((set, get) => {
  const saveSettings = () => kv.set(SETTINGS_KEY, get().settings);

  const timesFor = (day: DayKey) => getTimes(get().settings.cityId, day);

  async function loadFromBackend() {
    const since = addDays(dayKey(new Date()), -HISTORY_DAYS);
    set({ sync: 'syncing' });
    try {
      const snap = await backend.load(since);
      const logs: LogMap = {};
      for (const l of snap.logs) logs[logKey(l.person, l.day, l.prayer)] = l;
      const pushTokens = emptyPeople<string | null>(null);
      for (const m of snap.members) pushTokens[m.person] = m.pushToken;
      const me = get().settings.me;
      set({
        logs,
        qada: { ...emptyPeople(0), ...snap.qada },
        wagers: Object.fromEntries(snap.wagers.map((w) => [w.weekStart, w.text])),
        pushTokens,
        partnerJoined: backend.kind === 'local' ? get().settings.demoPartner : snap.members.some((m) => m.person !== me),
        sync: 'idle',
      });
    } catch {
      set({ sync: 'error' });
    }
  }

  function attachRealtime() {
    unsubscribe?.();
    unsubscribe = backend.subscribe({
      onLog: (log) => set((s) => ({ logs: { ...s.logs, [logKey(log.person, log.day, log.prayer)]: log } })),
      onLogDeleted: (person, day, prayer) =>
        set((s) => {
          const logs = { ...s.logs };
          delete logs[logKey(person, day, prayer)];
          return { logs };
        }),
      onQada: (person, n) => set((s) => ({ qada: { ...s.qada, [person]: n } })),
      onWager: (w) => set((s) => ({ wagers: { ...s.wagers, [w.weekStart]: w.text } })),
      onMember: (person, token) =>
        set((s) => ({
          pushTokens: { ...s.pushTokens, [person]: token },
          partnerJoined: s.partnerJoined || person !== s.settings.me,
        })),
    });
  }

  async function seedDemoIfNeeded() {
    const { settings } = get();
    if (backend.kind !== 'local' || !settings.demoPartner || !settings.me) return;
    const today = dayKey(new Date());
    const now = new Date();
    const partner = partnerOf(settings.me);
    const local = backend as ReturnType<typeof createLocalBackend>;
    await local.seed(demoHistory(partner, today, (p, d) => hasStarted(p, d, now, timesFor)));
  }

  async function registerPushToken() {
    const { settings } = get();
    if (settings.mode !== 'cloud' || !settings.me) return;
    // turning partner notifications off removes our token, so nothing can be pushed to us
    const token = settings.notif.partnerActivity ? await getPushToken() : null;
    if (token !== get().pushTokens[settings.me]) {
      set((s) => ({ pushTokens: { ...s.pushTokens, [settings.me!]: token } }));
      await backend.savePushToken(settings.me, token).catch(() => {});
    }
  }

  async function switchBackend() {
    const { settings } = get();
    backend =
      settings.mode === 'cloud' && settings.coupleId && cloudConfigured
        ? createCloudBackend(settings.coupleId)
        : createLocalBackend();
    await seedDemoIfNeeded();
    await loadFromBackend();
    attachRealtime();
  }

  async function notifyPartner(title: string, body: string) {
    const { settings, pushTokens } = get();
    if (!settings.me) return 'no-token' as const;
    const token = pushTokens[partnerOf(settings.me)];
    if (!token) return 'no-token' as const;
    return (await sendPush(token, title, body)) ? ('sent' as const) : ('failed' as const);
  }

  return {
    hydrated: false,
    settings: defaultSettings,
    logs: {},
    qada: emptyPeople(0),
    wagers: {},
    pushTokens: emptyPeople<string | null>(null),
    partnerJoined: false,
    sync: 'idle',
    timesVersion: 0,

    async hydrate() {
      const stored = await kv.get<Partial<Settings>>(SETTINGS_KEY, {});
      const settings: Settings = {
        ...defaultSettings,
        ...stored,
        notif: { ...defaultSettings.notif, ...stored.notif, adhan: { ...defaultSettings.notif.adhan, ...stored.notif?.adhan } },
      };
      if (settings.mode === 'cloud' && !cloudConfigured) settings.mode = 'local';
      set({ settings });
      await loadTimesCache();
      if (settings.onboarded) await switchBackend();
      set({ hydrated: true });
      // official times in the background
      void prefetchVaktija(settings.cityId).then((changed) => {
        if (changed) {
          set((s) => ({ timesVersion: s.timesVersion + 1 }));
          void get().reschedule();
        }
      });
      void registerPushToken();
      void get().reschedule();
    },

    async updateSettings(patch) {
      const prev = get().settings;
      set({ settings: { ...prev, ...patch } });
      await saveSettings();
      const next = get().settings;
      const backendChanged =
        prev.mode !== next.mode || prev.coupleId !== next.coupleId || prev.me !== next.me ||
        prev.demoPartner !== next.demoPartner || (!prev.onboarded && next.onboarded);
      if (backendChanged && next.onboarded) await switchBackend();
      if (prev.cityId !== next.cityId) {
        set((s) => ({ timesVersion: s.timesVersion + 1 }));
        void prefetchVaktija(next.cityId).then((changed) => {
          if (changed) set((s) => ({ timesVersion: s.timesVersion + 1 }));
          void get().reschedule();
        });
      }
      if (prev.notif.partnerActivity !== next.notif.partnerActivity) void registerPushToken();
      if (prev.notif !== next.notif || prev.cityId !== next.cityId || prev.me !== next.me) void get().reschedule();
    },

    async setPrayer(day, prayer, status, jamaah = false) {
      const me = get().settings.me;
      if (!me) return;
      const key = logKey(me, day, prayer);
      const prev = get().logs[key];
      const qadaDelta = (status === 'missed' ? 1 : 0) - (prev?.status === 'missed' ? 1 : 0);
      const logs = { ...get().logs };
      let log: PrayerLog | null = null;
      if (status) {
        log = { person: me, day, prayer, status, jamaah, updatedAt: new Date().toISOString() };
        logs[key] = log;
      } else delete logs[key];
      set({ logs });
      if (qadaDelta) void get().adjustQada(qadaDelta);
      try {
        if (log) await backend.saveLog(log);
        else await backend.deleteLog(me, day, prayer);
      } catch {
        // roll back so the UI never lies about what's saved
        set((s) => {
          const l = { ...s.logs };
          if (prev) l[key] = prev;
          else delete l[key];
          return { logs: l, sync: 'error' };
        });
        return;
      }
      void get().reschedule();
      const isNewPrayed = log && (log.status === 'on_time' || log.status === 'late') && !prev;
      if (isNewPrayed && day === dayKey(new Date())) {
        void notifyPartner(
          `${PERSON_NAME[me]} je ${verb(me, 'klanjao', 'klanjala')} ${PRAYER_ACC[prayer]} ${log!.jamaah ? 'u džematu 🕌' : '🤍'}`,
          'Tvoj red, inšallah.',
        );
      }
    },

    async adjustQada(delta) {
      const me = get().settings.me;
      if (!me) return;
      const next = Math.max(0, (get().qada[me] ?? 0) + delta);
      set((s) => ({ qada: { ...s.qada, [me]: next } }));
      await backend.saveQada(me, next).catch(() => set({ sync: 'error' }));
    },

    async setWager(weekStart, text) {
      set((s) => ({ wagers: { ...s.wagers, [weekStart]: text } }));
      await backend.saveWager({ weekStart, text }).catch(() => set({ sync: 'error' }));
    },

    async nudge(prayer) {
      const me = get().settings.me;
      if (!me) return 'failed';
      return notifyPartner(
        `${PERSON_NAME[me]} te podsjeća 💚`,
        `${PRAYER_NAME[prayer]} još čeka. Hajde, stigneš!`,
      );
    },

    async createCouple() {
      const me = get().settings.me;
      if (!me) throw new Error('Prvo izaberi ko si.');
      const { code, coupleId } = await createCouple(me);
      const localLogs = Object.values(get().logs).filter((l) => l.person === me);
      await get().updateSettings({ mode: 'cloud', coupleId, coupleCode: code });
      await Promise.all(localLogs.map((l) => backend.saveLog(l).catch(() => {})));
      await loadFromBackend();
      void registerPushToken();
      return code;
    },

    async joinCouple(code) {
      const me = get().settings.me;
      if (!me) throw new Error('Prvo izaberi ko si.');
      const coupleId = await joinCouple(code, me);
      const localLogs = Object.values(get().logs).filter((l) => l.person === me);
      await get().updateSettings({ mode: 'cloud', coupleId, coupleCode: code.trim().toUpperCase() });
      await Promise.all(localLogs.map((l) => backend.saveLog(l).catch(() => {})));
      await loadFromBackend();
      void registerPushToken();
    },

    async reschedule() {
      const { settings, logs } = get();
      if (!settings.onboarded || !settings.me) return;
      const plan = planNotifications({
        now: new Date(),
        today: dayKey(new Date()),
        days: 6,
        getTimes: timesFor,
        prefs: settings.notif,
        logs,
        me: settings.me,
      });
      await applySchedule(plan).catch(() => {});
    },

    async resetAll() {
      unsubscribe?.();
      unsubscribe = null;
      await clearLocalData();
      await kv.remove([SETTINGS_KEY]);
      await applySchedule([]).catch(() => {});
      backend = createLocalBackend();
      set({
        settings: defaultSettings,
        logs: {},
        qada: emptyPeople(0),
        wagers: {},
        pushTokens: emptyPeople<string | null>(null),
        partnerJoined: false,
      });
    },
  };
});

/** Times for the selected city (re-renders when vaktija.ba data arrives). */
export function useTimesGetter() {
  const cityId = useApp((s) => s.settings.cityId);
  const version = useApp((s) => s.timesVersion);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => (day: DayKey) => getTimes(cityId, day), [cityId, version]);
}
