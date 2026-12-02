import type { Backend, Snapshot } from './backend';
import { ensureSignedIn, supabase } from './supabase';
import type { ActivityEvent, DhikrEntry, DhikrKind, Person, PrayerKey, PrayerLog, PrayerStatus } from '@/lib/types';

interface LogRow {
  couple_id: string;
  person: Person;
  day: string;
  prayer: PrayerKey;
  status: PrayerStatus;
  jamaah: boolean;
  updated_at: string;
}

const toLog = (r: LogRow): PrayerLog => ({
  person: r.person,
  day: r.day,
  prayer: r.prayer,
  status: r.status,
  jamaah: r.jamaah,
  updatedAt: r.updated_at,
});

interface EventRow {
  id: string;
  couple_id: string;
  person: Person;
  kind: ActivityEvent['kind'];
  prayer: PrayerKey | null;
  status: PrayerStatus | null;
  jamaah: boolean | null;
  dhikr: DhikrKind | null;
  at: string;
}

const toEvent = (r: EventRow): ActivityEvent => ({
  id: r.id,
  person: r.person,
  kind: r.kind,
  prayer: r.prayer ?? undefined,
  status: r.status ?? undefined,
  jamaah: r.jamaah ?? undefined,
  dhikr: r.dhikr ?? undefined,
  at: r.at,
});

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export async function createCouple(person: Person): Promise<{ code: string; coupleId: string }> {
  await ensureSignedIn();
  const sb = supabase();
  const code = check(await sb.rpc('create_couple', { p_person: person })) as string;
  const row = check(await sb.from('couples').select('id').eq('code', code).single()) as { id: string };
  return { code, coupleId: row.id };
}

export async function joinCouple(code: string, person: Person): Promise<string> {
  await ensureSignedIn();
  const res = await supabase().rpc('join_couple', { p_code: code.trim().toUpperCase(), p_person: person });
  if (res.error) throw new Error(res.error.message.includes('invalid code') ? 'Kod nije ispravan.' : res.error.message);
  return res.data as string;
}

export function createCloudBackend(coupleId: string): Backend {
  const sb = supabase();
  return {
    kind: 'cloud',
    async load(sinceDay): Promise<Snapshot> {
      await ensureSignedIn();
      const [logs, qada, wagers, members, dhikr, events] = await Promise.all([
        sb.from('prayer_logs').select('*').eq('couple_id', coupleId).gte('day', sinceDay),
        sb.from('qada').select('person,remaining').eq('couple_id', coupleId),
        sb.from('wagers').select('week_start,text').eq('couple_id', coupleId),
        sb.from('members').select('person,push_token').eq('couple_id', coupleId),
        sb.from('dhikr').select('person,day,kind,count').eq('couple_id', coupleId).gte('day', sinceDay),
        sb.from('events').select('*').eq('couple_id', coupleId).order('at', { ascending: false }).limit(60),
      ]);
      return {
        logs: (check(logs) as LogRow[]).map(toLog),
        qada: Object.fromEntries((check(qada) as { person: Person; remaining: number }[]).map((r) => [r.person, r.remaining])),
        wagers: (check(wagers) as { week_start: string; text: string }[]).map((w) => ({ weekStart: w.week_start, text: w.text })),
        members: (check(members) as { person: Person; push_token: string | null }[]).map((m) => ({
          person: m.person,
          pushToken: m.push_token,
        })),
        dhikr: check(dhikr) as DhikrEntry[],
        events: (check(events) as EventRow[]).map(toEvent),
      };
    },
    async saveLog(log) {
      check(
        await sb.from('prayer_logs').upsert({
          couple_id: coupleId,
          person: log.person,
          day: log.day,
          prayer: log.prayer,
          status: log.status,
          jamaah: log.jamaah,
          updated_at: log.updatedAt,
        }),
      );
    },
    async deleteLog(person, day, prayer) {
      check(
        await sb.from('prayer_logs').delete().match({ couple_id: coupleId, person, day, prayer }),
      );
    },
    async saveQada(person, remaining) {
      check(await sb.from('qada').upsert({ couple_id: coupleId, person, remaining }));
    },
    async saveWager(w) {
      check(await sb.from('wagers').upsert({ couple_id: coupleId, week_start: w.weekStart, text: w.text }));
    },
    async savePushToken(person, token) {
      const { data } = await sb.auth.getSession();
      const uid = data.session?.user.id;
      if (!uid) return;
      check(await sb.from('members').update({ push_token: token, updated_at: new Date().toISOString() }).eq('user_id', uid));
    },
    async saveDhikr(e) {
      check(await sb.from('dhikr').upsert({ couple_id: coupleId, person: e.person, day: e.day, kind: e.kind, count: e.count }));
    },
    async addEvent(ev) {
      check(
        await sb.from('events').insert({
          id: ev.id, couple_id: coupleId, person: ev.person, kind: ev.kind, prayer: ev.prayer ?? null,
          status: ev.status ?? null, jamaah: ev.jamaah ?? null, dhikr: ev.dhikr ?? null, at: ev.at,
        }),
      );
    },
    subscribe(h) {
      const filter = `couple_id=eq.${coupleId}`;
      const channel = sb
        .channel(`couple-${coupleId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'prayer_logs', filter }, (p) => {
          if (p.eventType === 'DELETE') {
            const o = p.old as Partial<LogRow>;
            if (o.couple_id === coupleId && o.person && o.day && o.prayer) h.onLogDeleted(o.person, o.day, o.prayer);
          } else h.onLog(toLog(p.new as LogRow));
        })
        // DELETE events can't be filtered server-side; check the couple in the handler above.
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'prayer_logs' }, (p) => {
          const o = p.old as Partial<LogRow>;
          if (o.couple_id === coupleId && o.person && o.day && o.prayer) h.onLogDeleted(o.person, o.day, o.prayer);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'qada', filter }, (p) => {
          const n = p.new as { person?: Person; remaining?: number };
          if (n.person != null && n.remaining != null) h.onQada(n.person, n.remaining);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'wagers', filter }, (p) => {
          const n = p.new as { week_start?: string; text?: string };
          if (n.week_start) h.onWager({ weekStart: n.week_start, text: n.text ?? '' });
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter }, (p) => {
          const n = p.new as { person?: Person; push_token?: string | null };
          if (n.person) h.onMember(n.person, n.push_token ?? null);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'dhikr', filter }, (p) => {
          const n = p.new as Partial<DhikrEntry>;
          if (n.person && n.day && n.kind && n.count != null) h.onDhikr({ person: n.person, day: n.day, kind: n.kind, count: n.count });
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'events', filter }, (p) => {
          h.onEvent(toEvent(p.new as EventRow));
        })
        .subscribe();
      return () => {
        void sb.removeChannel(channel);
      };
    },
  };
}
