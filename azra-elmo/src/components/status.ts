import type { IconName } from './Icon';
import type { PrayerStatus } from '@/lib/types';
import type { Palette } from '@/theme/tokens';

export interface StatusMeta {
  label: string;
  hint: string;
  icon: IconName;
  color: string;
  soft: string;
}

export function statusMeta(c: Palette): Record<PrayerStatus, StatusMeta> {
  return {
    on_time: { label: 'U vaktu', hint: 'na vrijeme · +3', icon: 'check', color: c.success, soft: c.successSoft },
    late: { label: 'Kasnije', hint: 'pred kraj vakta · +2', icon: 'clock', color: c.warn, soft: c.warnSoft },
    qada: { label: 'Naklanjano', hint: 'nakon isteka · +1', icon: 'repeat', color: c.qada, soft: c.qadaSoft },
    missed: { label: 'Propušteno', hint: 'dodaje se u kaza', icon: 'x', color: c.danger, soft: c.dangerSoft },
  };
}

export const STATUS_ORDER: PrayerStatus[] = ['on_time', 'late', 'qada', 'missed'];
