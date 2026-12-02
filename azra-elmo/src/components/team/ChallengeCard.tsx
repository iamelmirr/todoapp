import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Icon, type IconName } from '../Icon';
import { Text } from '../Text';
import { Card } from '../ui';
import type { Challenge } from '@/lib/team';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const ICONS: Record<string, IconName> = {
  'sabah-together': 'sunrise',
  'full-days': 'calendar',
  jamaah: 'mosque',
  'no-missed': 'target',
  salavat: 'heart',
  'on-time': 'clock',
  zikr: 'beads',
};

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const { id, title, description, value, goal, done } = challenge;
  const ratio = goal ? Math.min(1, value / goal) : 0;
  const w = useSharedValue(0);
  useEffect(() => {
    w.set(reduced ? ratio : withTiming(ratio, { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [ratio, reduced, w]);
  const bar = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  const accent = done ? c.gold : c.primary;

  return (
    <Card
      testID={`challenge-${id}`}
      style={done ? { borderColor: c.gold, backgroundColor: c.goldSoft } : undefined}
    >
      <View
        accessible
        accessibilityLabel={`${title}. ${description}. ${value} od ${goal}${done ? ', ispunjeno' : ''}`}
        style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}
      >
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: done ? c.surface : c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={ICONS[id] ?? 'target'} size={20} color={accent} strokeWidth={2} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
            <Text variant="subheading" style={{ flexShrink: 1 }}>{title}</Text>
            {done ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Icon name="check" size={15} color={c.gold} strokeWidth={2.6} />
                <Text variant="label" color={c.gold}>Ispunjeno</Text>
              </View>
            ) : (
              <Text variant="label" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>{value}/{goal}</Text>
            )}
          </View>
          <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>{description}</Text>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: done ? c.surface : c.surfaceSunken, overflow: 'hidden', marginTop: space.md }}>
            <Animated.View style={[{ height: '100%', borderRadius: 4, backgroundColor: accent }, bar]} />
          </View>
          {done && (
            <Text variant="caption" tone="muted" style={{ marginTop: space.xs, fontVariant: ['tabular-nums'] }}>{value}/{goal}</Text>
          )}
        </View>
      </View>
    </Card>
  );
}
