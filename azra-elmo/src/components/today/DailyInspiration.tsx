import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn } from 'react-native-reanimated';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { Card } from '../ui';
import { dayKey } from '@/lib/dates';
import { inspirationLabel, pickForDay } from '@/lib/inspiration';
import type { DayKey } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { font, space } from '@/theme/tokens';

/** "Ajet dana" / "Hadis dana" — the same short text on both phones each day. */
export function DailyInspiration({ day }: { day?: DayKey }) {
  const { c } = useTheme();
  const key = day ?? dayKey(new Date());
  const item = useMemo(() => pickForDay(key), [key]);
  const label = inspirationLabel(item.kind);
  return (
    <Animated.View key={key} entering={FadeIn.duration(500).easing(Easing.out(Easing.cubic))}>
      <Card testID="daily-inspiration" style={{ paddingTop: space.lg, paddingBottom: space.xl, overflow: 'hidden' }}>
        <View
          accessible
          accessibilityLabel={`${label}: ${item.text} ${item.ref}`}
        >
          <View style={styles.top}>
            <Text variant="overline" tone="muted">{label}</Text>
            <Icon name="quote" size={30} color={c.gold} strokeWidth={1.6} />
          </View>
          <Text
            selectable
            style={{
              fontFamily: item.kind === 'ayah' ? font.displayRegular : font.displayItalic,
              fontSize: 19,
              lineHeight: 27,
              letterSpacing: -0.2,
              color: c.ink,
              marginTop: space.xs,
            }}
          >
            {item.kind === 'ayah' ? `„${item.text}“` : item.text}
          </Text>
          <View style={styles.refRow}>
            <View style={[styles.rule, { backgroundColor: c.gold }]} />
            <Text variant="caption" tone="muted">{item.ref}</Text>
          </View>
        </View>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.xs },
  refRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md },
  rule: { width: 18, height: 1.5, borderRadius: 1, opacity: 0.8 },
});
