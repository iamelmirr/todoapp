import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInDown, FadeOut } from 'react-native-reanimated';
import { Icon } from '../Icon';
import { PressableScale } from '../Pressable';
import { Text } from '../Text';
import { Card } from '../ui';
import { kv } from '@/data/kv';
import { dayKey, parseDay } from '@/lib/dates';
import { specialDayFor } from '@/lib/specialDays';
import type { DayKey } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const KEY = 'ae.special.dismissed';

interface Dismissed {
  day: DayKey;
  ids: string[];
}

/** Ramazan, Bajram, Džuma, Bijeli dani… — one slim card, dismissible for the day. */
export function SpecialDayCard({ now }: { now: Date }) {
  const { c } = useTheme();
  const key = dayKey(now);
  const special = useMemo(() => specialDayFor(parseDay(key)), [key]);
  const [dismissed, setDismissed] = useState<Dismissed | null>(null); // null while loading

  useEffect(() => {
    let alive = true;
    void kv.get<Dismissed>(KEY, { day: '', ids: [] }).then((v) => {
      if (alive) setDismissed(v);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!special || !dismissed) return null;
  if (dismissed.day === key && dismissed.ids.includes(special.id)) return null;

  const gold = special.tone === 'gold';
  const accent = gold ? c.gold : c.primary;

  const dismiss = () => {
    const next: Dismissed = { day: key, ids: dismissed.day === key ? [...dismissed.ids, special.id] : [special.id] };
    setDismissed(next);
    void kv.set(KEY, next);
  };

  return (
    <Animated.View entering={FadeInDown.duration(380).easing(Easing.out(Easing.cubic))} exiting={FadeOut.duration(200)}>
      <Card
        testID="special-day"
        style={[
          styles.card,
          gold && { backgroundColor: c.goldSoft, borderColor: c.goldSoft },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: gold ? c.surface : c.primarySoft }]}>
          <Icon name={special.icon} size={20} color={accent} />
        </View>
        <View style={{ flex: 1 }} accessible accessibilityLabel={`${special.title}. ${special.body}`}>
          <Text variant="bodyStrong">{special.title}</Text>
          <Text variant="caption" tone="soft" style={{ marginTop: 2 }}>{special.body}</Text>
        </View>
        <PressableScale
          testID="special-day-dismiss"
          accessibilityLabel="Sakrij za danas"
          hapticKind="select"
          hitSlop={10}
          onPress={dismiss}
          style={styles.close}
        >
          <Icon name="x" size={16} color={c.inkMuted} strokeWidth={2} />
        </PressableScale>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, paddingRight: space.sm },
  iconWrap: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  close: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
});
