import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { Card } from '../ui';
import { PERSON_NAME } from '@/lib/people';
import type { StripDay } from '@/lib/teamUi';
import type { Person } from '@/lib/types';
import { PRAYERS } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { font, radius, space } from '@/theme/tokens';

const BAR_H = 58;
const ease = Easing.out(Easing.cubic);

function Bar({ value, color, delay }: { value: number; color: string; delay: number }) {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const h = useSharedValue(0);
  useEffect(() => {
    const target = value / PRAYERS.length;
    h.set(reduced ? target : withDelay(delay, withTiming(target, { duration: 600, easing: ease })));
  }, [value, delay, reduced, h]);
  const fill = useAnimatedStyle(() => ({ height: `${h.value * 100}%` }));
  return (
    <View style={{ width: 7, height: BAR_H, borderRadius: 4, backgroundColor: c.surfaceSunken, overflow: 'hidden', justifyContent: 'flex-end' }}>
      <Animated.View style={[{ width: '100%', borderRadius: 4, backgroundColor: color }, fill]} />
    </View>
  );
}

/** Mon..Sun: two slim bars per day (one per partner), today in gold, finished days sparkle. */
export function WeekStrip({ days, me, partner }: { days: StripDay[]; me: Person; partner: Person }) {
  const { c } = useTheme();
  const full = days.filter((d) => d.complete).length;
  const totals = days.reduce((acc, d) => ({ me: acc.me + d.byPerson[me], partner: acc.partner + d.byPerson[partner] }), { me: 0, partner: 0 });

  return (
    <Card testID="team-week" style={{ paddingHorizontal: space.sm, paddingVertical: space.md }}>
      <View style={{ flexDirection: 'row' }}>
        {days.map((d, i) => {
          const isToday = d.phase === 'today';
          const future = d.phase === 'future';
          return (
            <View
              key={d.day}
              testID={`team-day-${i}`}
              accessible
              accessibilityLabel={`${d.label}: ${d.total} od 10 namaza${d.complete ? ', pun dan' : ''}${isToday ? ', danas' : ''}`}
              style={{
                flex: 1, alignItems: 'center', paddingVertical: space.sm, marginHorizontal: 1, borderRadius: radius.md,
                backgroundColor: isToday ? c.goldSoft : 'transparent', opacity: future ? 0.45 : 1,
              }}
            >
              <Text variant="caption" color={isToday ? c.gold : c.inkMuted} style={{ fontSize: 11.5, fontFamily: isToday ? font.bodyBold : font.bodySemi }}>
                {d.label}
              </Text>
              <View style={{ flexDirection: 'row', gap: 3, marginTop: space.sm }}>
                <Bar value={d.byPerson[me]} color={c.person[me].main} delay={i * 50} />
                <Bar value={d.byPerson[partner]} color={c.person[partner].main} delay={i * 50 + 25} />
              </View>
              <View style={{ height: 20, marginTop: space.xs, alignItems: 'center', justifyContent: 'center' }}>
                {d.complete ? (
                  <Icon name="sparkle" size={15} color={c.gold} strokeWidth={2.2} />
                ) : (
                  <Text variant="caption" color={isToday ? c.gold : c.inkFaint} style={{ fontSize: 11, fontVariant: ['tabular-nums'] }}>
                    {future ? d.date : `${d.total}/10`}
                  </Text>
                )}
              </View>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, marginTop: space.sm, paddingHorizontal: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          {([me, partner] as const).map((p) => (
            <View key={p} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.person[p].main }} />
              <Text variant="caption" tone="muted">
                {p === me ? 'Ti' : PERSON_NAME[p]} {p === me ? totals.me : totals.partner}
              </Text>
            </View>
          ))}
        </View>
        <Text variant="caption" tone={full > 0 ? 'gold' : 'muted'}>{full}/7 punih dana</Text>
      </View>
    </Card>
  );
}
