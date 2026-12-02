import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { statusMeta } from '../status';
import { Avatar, Card } from '../ui';
import { PERSON_NAME, daysWord } from '@/lib/people';
import { logKey, prayedCount, type LogMap } from '@/lib/scoring';
import type { DayKey, Person } from '@/lib/types';
import { PRAYERS } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export function CoupleCard({ logs, day, me, partner, streak, partnerLabel }: {
  logs: LogMap; day: DayKey; me: Person; partner: Person; streak: number; partnerLabel?: string;
}) {
  const { c } = useTheme();
  const meta = statusMeta(c);
  const row = (p: Person, label?: string) => {
    const n = prayedCount(logs, p, day);
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }} testID={`couple-${p}`}>
        <Avatar person={p} size={34} />
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Text variant="bodyStrong">{PERSON_NAME[p]}</Text>
            {label && <Text variant="caption" tone="faint">{label}</Text>}
          </View>
          <View style={{ flexDirection: 'row', gap: 5 }}>
            {PRAYERS.map((pr) => {
              const st = logs[logKey(p, day, pr)]?.status;
              return (
                <View
                  key={pr}
                  style={{
                    flex: 1, maxWidth: 30, height: 6, borderRadius: 3,
                    backgroundColor: st ? meta[st].color : c.line,
                  }}
                />
              );
            })}
          </View>
        </View>
        <Text variant="label" tone={n === 5 ? 'success' : 'muted'} style={{ width: 30, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
          {n}/5
        </Text>
      </View>
    );
  };
  return (
    <Card style={{ flexDirection: 'row', padding: 0 }}>
      <View style={{ flex: 1, padding: space.lg, gap: space.lg }}>
        {row(me)}
        {row(partner, partnerLabel)}
      </View>
      <View style={{ width: StyleSheet.hairlineWidth, backgroundColor: c.line }} />
      <View testID="streak" accessibilityLabel={`Zajednički niz: ${streak} ${daysWord(streak)}`} style={{ width: 92, alignItems: 'center', justifyContent: 'center', padding: space.md }}>
        <Icon name="flame" size={22} color={streak > 0 ? c.gold : c.inkFaint} />
        <Text variant="number" style={{ marginTop: 4 }}>{streak}</Text>
        <Text variant="caption" tone="muted" style={{ textAlign: 'center', fontSize: 11 }}>
          {daysWord(streak)} zajedno
        </Text>
      </View>
    </Card>
  );
}
