import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Icon } from '../Icon';
import { PressableScale } from '../Pressable';
import { Text } from '../Text';
import { statusMeta } from '../status';
import { Avatar } from '../ui';
import { formatCountdown, formatTime } from '@/lib/dates';
import { PERSON_NAME, PRAYER_NAME } from '@/lib/people';
import type { PrayerSlot } from '@/lib/prayerTimes';
import type { Person, PrayerLog } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export function PrayerRow({ slot, mine, theirs, partner, isCurrent, started, now, onPress }: {
  slot: PrayerSlot; mine?: PrayerLog; theirs?: PrayerLog; partner: Person;
  isCurrent: boolean; started: boolean; now: Date; onPress: () => void;
}) {
  const { c } = useTheme();
  const meta = statusMeta(c);
  const m = mine ? meta[mine.status] : null;
  const t = theirs ? meta[theirs.status] : null;

  // a small "pop" when my status changes — confirms the tap without fanfare
  const pop = useSharedValue(1);
  const st = mine?.status;
  const jm = mine?.jamaah;
  useEffect(() => {
    if (st) pop.set(withSequence(withTiming(1.12, { duration: 110, easing: Easing.out(Easing.quad) }), withTiming(1, { duration: 200, easing: Easing.out(Easing.cubic) })));
  }, [st, jm, pop]);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  const label = `${PRAYER_NAME[slot.prayer]}, ${formatTime(slot.start)}. ${m ? `Ti: ${m.label}.` : started ? 'Nije označeno.' : 'Još nije nastupio.'} ${PERSON_NAME[partner]}: ${t ? t.label : 'nije označeno'}.`;

  return (
    <PressableScale
      testID={`prayer-${slot.prayer}`}
      accessibilityLabel={label}
      accessibilityHint={started ? 'Otvori za označavanje' : undefined}
      disabled={!started}
      scale={0.985}
      hapticKind="light"
      onPress={onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', paddingVertical: space.md, paddingHorizontal: space.lg,
        borderRadius: radius.lg, gap: space.md,
        backgroundColor: isCurrent ? c.surface : 'transparent',
        borderWidth: isCurrent ? 1 : 0, borderColor: c.goldSoft,
        opacity: started ? 1 : 0.62,
      }}
    >
      <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: isCurrent ? c.gold : 'transparent', marginLeft: -6 }} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Text variant="subheading" style={{ fontSize: 18 }}>{PRAYER_NAME[slot.prayer]}</Text>
          {isCurrent && (
            <View style={{ backgroundColor: c.goldSoft, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}>
              <Text variant="overline" color={c.gold} style={{ fontSize: 9.5, letterSpacing: 1 }}>Sada</Text>
            </View>
          )}
        </View>
        <Text variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'], marginTop: 1 }}>
          {formatTime(slot.start)} – {formatTime(slot.end)}
          {!started ? ` · ${formatCountdown(slot.start.getTime() - now.getTime())}` : ''}
          {mine?.jamaah ? ' · u džematu' : ''}
        </Text>
      </View>

      {/* partner */}
      <View style={{ alignItems: 'center', justifyContent: 'center' }} testID={`partner-${slot.prayer}`}>
        <View style={{ opacity: t ? 1 : 0.35 }}>
          <Avatar person={partner} size={28} />
        </View>
        {t && (
          <View style={{ position: 'absolute', right: -4, bottom: -4, width: 16, height: 16, borderRadius: 8, backgroundColor: t.color, borderWidth: 2, borderColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={t.icon} size={9} color="#fff" strokeWidth={3.2} />
          </View>
        )}
      </View>

      {/* me */}
      <Animated.View style={popStyle}>
        {m ? (
          <View testID={`mine-${slot.prayer}`} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: m.soft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={m.icon} size={22} color={m.color} strokeWidth={2.4} />
          </View>
        ) : (
          <View
            testID={`mine-${slot.prayer}`}
            style={{
              width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderStyle: started ? 'solid' : 'dashed',
              borderColor: isCurrent ? c.primary : c.lineStrong, alignItems: 'center', justifyContent: 'center',
            }}
          >
            {started && <Icon name="plus" size={18} color={isCurrent ? c.primary : c.inkFaint} strokeWidth={2.2} />}
          </View>
        )}
      </Animated.View>
    </PressableScale>
  );
}

export function SunriseRow({ at }: { at: Date }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: 6 }}>
      <Icon name="sunrise" size={16} color={c.inkFaint} />
      <Text variant="caption" tone="faint">Izlazak sunca · {formatTime(at)}</Text>
    </View>
  );
}
