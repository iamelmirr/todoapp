import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { Icon } from '../Icon';
import { PressableScale } from '../Pressable';
import { Text } from '../Text';
import { Card } from '../ui';
import { useApp } from '@/data/store';
import { dayKey } from '@/lib/dates';
import { PERSON_NAME, partnerOf } from '@/lib/people';
import { DHIKR_META, teamDhikr } from '@/lib/team';
import { featuredKind } from '@/lib/tespih';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** Compact entry to the tespih: today's busiest dhikr (or salavat) as a shared mini bar. */
export function TespihCard() {
  const { c } = useTheme();
  const me = useApp((s) => s.settings.me) ?? 'azra';
  const dhikr = useApp((s) => s.dhikr);
  const today = dayKey(useNow(60_000));
  const kind = featuredKind(dhikr, today);
  const { total, goal, byPerson } = teamDhikr(dhikr, today, kind);
  const partner = partnerOf(me);
  const done = total >= goal;
  const cap = Math.max(goal, total);
  const label = DHIKR_META[kind].label;

  return (
    <PressableScale
      testID="tespih-card"
      onPress={() => router.push(`/tespih?kind=${kind}`)}
      accessibilityLabel={`Tespih. ${label}: zajedno ${total} od ${goal}`}
      accessibilityHint="Otvara tespih"
      scale={0.98}
    >
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="beads" size={21} color={c.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Text variant="subheading">Tespih</Text>
            <Text variant="label" tone={done ? 'gold' : 'muted'} style={{ fontVariant: ['tabular-nums'] }}>
              {label} {total}/{goal}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: c.surfaceSunken, marginTop: 7, gap: 2 }}>
            <View style={{ width: `${(byPerson[me] / cap) * 100}%`, backgroundColor: done ? c.gold : c.person[me].main }} />
            <View style={{ width: `${(byPerson[partner] / cap) * 100}%`, backgroundColor: done ? c.gold : c.person[partner].main }} />
          </View>
          <Text variant="caption" tone="muted" style={{ marginTop: 5, fontVariant: ['tabular-nums'] }}>
            Ti {byPerson[me]} · {PERSON_NAME[partner]} {byPerson[partner]}
          </Text>
        </View>
        <Icon name="chevronRight" size={18} color={c.inkFaint} />
      </Card>
    </PressableScale>
  );
}
