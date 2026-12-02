import React from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { Icon } from '../Icon';
import { PressableScale } from '../Pressable';
import { Text } from '../Text';
import { Avatar } from '../ui';
import { useApp } from '@/data/store';
import { dayKey } from '@/lib/dates';
import { PERSON_NAME, PRAYER_NAME, partnerOf } from '@/lib/people';
import type { PrayerSlot } from '@/lib/prayerTimes';
import { isPrayed, logKey } from '@/lib/scoring';
import type { Person } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * Prominent in-app version of a partner's nudge for the current prayer.
 * Shown until you mark that prayer — so it works even without push notifications.
 */
export function NudgeBanner({ me, current, onOpen }: { me: Person; current: PrayerSlot | null; onOpen: (slot: PrayerSlot) => void }) {
  const { c } = useTheme();
  const events = useApp((s) => s.events);
  const logs = useApp((s) => s.logs);
  const partner = partnerOf(me);
  if (!current) return null;
  const done = isPrayed(logs[logKey(me, current.day, current.prayer)]?.status);
  const nudge = events.find(
    (e) => e.kind === 'nudge' && e.person === partner && e.prayer === current.prayer &&
      new Date(e.at) >= current.start && dayKey(new Date(e.at)) >= current.day,
  );
  if (!nudge || done) return null;
  return (
    <Animated.View entering={FadeInDown.duration(380).easing(Easing.out(Easing.cubic))} exiting={FadeOutUp.duration(200)}>
      <PressableScale
        testID="nudge-banner"
        accessibilityLabel={`${PERSON_NAME[partner]} te podsjeća na ${PRAYER_NAME[current.prayer]}. Otvori za označavanje.`}
        hapticKind="medium"
        onPress={() => onOpen(current)}
        style={{
          flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg,
          backgroundColor: c.person[partner].soft, borderWidth: 1, borderColor: c.person[partner].main,
        }}
      >
        <Avatar person={partner} size={40} />
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{PERSON_NAME[partner]} te podsjeća 💚</Text>
          <Text variant="caption" tone="soft">{PRAYER_NAME[current.prayer]} još čeka. Dodirni kad klanjaš.</Text>
        </View>
        <Icon name="chevronRight" size={20} color={c.person[partner].main} />
      </PressableScale>
    </Animated.View>
  );
}
