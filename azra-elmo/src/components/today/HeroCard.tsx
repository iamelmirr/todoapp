import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { StarPattern } from '../ui';
import { formatCountdown, formatTime } from '@/lib/dates';
import { PRAYER_NAME } from '@/lib/people';
import type { VakatState } from '@/lib/prayerTimes';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export function HeroCard({ state, now, approx, myStatus }: {
  state: VakatState; now: Date; approx: boolean;
  /** e.g. "Klanjao si ✓" / "Nisi označio" for the current prayer */
  myStatus: { text: string; done: boolean };
}) {
  const { c } = useTheme();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const { current, next } = state;
  const progress = current
    ? (now.getTime() - current.start.getTime()) / (current.end.getTime() - current.start.getTime())
    : 0;
  const leftMs = current ? current.end.getTime() - now.getTime() : 0;
  const urgent = current && leftMs < 30 * 60_000 && !myStatus.done;
  // when the current vakat simply runs into the next one, the countdown above already says when it ends
  const endsAtNext = current && current.end.getTime() === next.start.getTime();

  return (
    <View
      testID="hero"
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={{ borderRadius: radius.xl, overflow: 'hidden' }}
    >
      <LinearGradient colors={c.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: space.xxl }}>
        <StarPattern width={size.w} height={size.h} color="rgba(217,174,98,0.13)" cell={40} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text variant="overline" tone="heroSoft">Sljedeći namaz</Text>
          {approx && <Text variant="caption" tone="heroSoft" style={{ fontSize: 11 }}>približno</Text>}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: space.sm }}>
          <View>
            <Text variant="hero" tone="heroInk" testID="hero-next-name" style={{ fontSize: 44, lineHeight: 50 }}>
              {PRAYER_NAME[next.prayer]}
            </Text>
            <Text variant="bodyStrong" color={c.gold} style={{ marginTop: 2 }}>
              {formatCountdown(next.start.getTime() - now.getTime())}
            </Text>
          </View>
          <Text variant="hero" tone="heroInk" style={{ fontSize: 40, lineHeight: 48, fontVariant: ['tabular-nums'], opacity: 0.92 }}>
            {formatTime(next.start)}
          </Text>
        </View>

        <View style={{ height: 1, backgroundColor: 'rgba(247,240,225,0.12)', marginVertical: space.xl }} />

        {current ? (
          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.sm }}>
              <Text variant="label" tone="heroInk">
                Sada: {PRAYER_NAME[current.prayer]}
              </Text>
              {endsAtNext ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }} testID="hero-status">
                  {myStatus.done && <Icon name="check" size={14} color={c.gold} strokeWidth={2.6} />}
                  <Text variant="label" color={myStatus.done || urgent ? c.gold : c.heroInkSoft}>{myStatus.text}</Text>
                </View>
              ) : (
                <Text variant="label" color={urgent ? c.gold : c.heroInkSoft}>
                  ističe {formatCountdown(leftMs)}
                </Text>
              )}
            </View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(247,240,225,0.14)', overflow: 'hidden' }}>
              <View style={{ width: `${Math.round(progress * 100)}%`, height: '100%', borderRadius: 3, backgroundColor: urgent || myStatus.done ? c.gold : 'rgba(247,240,225,0.75)' }} />
            </View>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Icon name="sun" size={16} color={c.heroInkSoft} />
            <Text variant="label" tone="heroSoft">Vrijeme između izlaska sunca i podne</Text>
          </View>
        )}
      </LinearGradient>
    </View>
  );
}
