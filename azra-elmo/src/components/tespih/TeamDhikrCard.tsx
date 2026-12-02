import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Text } from '../Text';
import { Avatar, Card } from '../ui';
import { PERSON_NAME, partnerOf } from '@/lib/people';
import { teamRemainingText } from '@/lib/tespih';
import type { Person } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { motion, space } from '@/theme/tokens';

function Segment({ fraction, color }: { fraction: number; color: string }) {
  const reduced = useReducedMotion();
  const w = useSharedValue(fraction);
  useEffect(() => {
    w.set(reduced ? fraction : withTiming(fraction, { duration: motion.base, easing: Easing.out(Easing.cubic) }));
  }, [fraction, reduced, w]);
  const style = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return <Animated.View style={[{ height: '100%', backgroundColor: color }, style]} />;
}

/** "Zajedno danas": both of your counts as one shared bar toward the doubled goal. */
export function TeamDhikrCard({ me, byPerson, total, goal, partnerJoined }: {
  me: Person; byPerson: Record<Person, number>; total: number; goal: number; partnerJoined: boolean;
}) {
  const { c } = useTheme();
  const partner = partnerOf(me);
  const cap = Math.max(goal, total);
  const done = total >= goal;
  return (
    <Card testID="tespih-team" style={{ padding: space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md }}>
        <Text variant="overline" tone="muted">Zajedno danas</Text>
        <Text variant="label" tone={done ? 'gold' : 'soft'} style={{ fontVariant: ['tabular-nums'] }}>
          {total} / {goal}
        </Text>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={`Zajedno ${total} od ${goal}`}
        style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: c.surfaceSunken, gap: 2 }}
      >
        <Segment fraction={byPerson[me] / cap} color={c.person[me].main} />
        <Segment fraction={byPerson[partner] / cap} color={c.person[partner].main} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.md, gap: space.sm }}>
        <View style={{ flexDirection: 'row' }}>
          <Avatar person={me} size={24} ring />
          <View style={{ marginLeft: -7 }}>
            <Avatar person={partner} size={24} ring />
          </View>
        </View>
        <Text variant="label" tone="soft" style={{ fontVariant: ['tabular-nums'], flexShrink: 1 }}>
          Ti {byPerson[me]} · {PERSON_NAME[partner]} {byPerson[partner]}
        </Text>
      </View>
      <Text variant="caption" tone={done ? 'gold' : 'muted'} style={{ marginTop: space.sm }}>
        {partnerJoined || done
          ? teamRemainingText(total, goal)
          : `${teamRemainingText(total, goal)} · kad se ${PERSON_NAME[partner]} pridruži, brojite zajedno`}
      </Text>
    </Card>
  );
}
