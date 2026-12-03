import type { Person } from './types';

/**
 * Free push for both phones without Apple/Firebase accounts: the partner's phone has the
 * free ntfy app (App Store / Play Store) subscribed to a private topic, and we POST to it.
 * The topic is derived from the secret couple id, so both phones compute the same name
 * and nobody else can guess it.
 */
export const NTFY_SERVER = 'https://ntfy.sh';

function fnv1a(s: string, seed: number): number {
  let h = seed >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function ntfyTopic(coupleId: string, person: Person): string {
  const base = `nas-namaz:${coupleId}:${person}`;
  const parts = [0x811c9dc5, 0x2f6b1a3d, 0x9e3779b9, 0x5bd1e995].map((seed) =>
    fnv1a(base, seed).toString(36).padStart(7, '0'),
  );
  return `nn-${person}-${parts.join('')}`;
}

export function ntfyUrl(topic: string): string {
  return `${NTFY_SERVER}/${topic}`;
}

export interface NtfyMessage {
  topic: string;
  title: string;
  message: string;
  /** 1..5, 5 = urgent (long vibration, pops over everything on Android) */
  priority?: 1 | 2 | 3 | 4 | 5;
  tags?: string[];
}

export function ntfyPayload(m: NtfyMessage) {
  return {
    topic: m.topic,
    title: m.title,
    message: m.message,
    priority: m.priority ?? 4,
    tags: m.tags ?? [],
    click: 'nasnamaz://',
  };
}
