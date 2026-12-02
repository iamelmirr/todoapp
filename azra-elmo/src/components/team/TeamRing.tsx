import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Icon, type IconName } from '../Icon';
import { Text } from '../Text';
import { Avatar, StarPattern } from '../ui';
import { daysWord, pointsWord } from '@/lib/people';
import type { TeamWeek } from '@/lib/team';
import { teamMessage } from '@/lib/teamUi';
import type { Person } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { font, radius, space } from '@/theme/tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const ease = Easing.out(Easing.cubic);
const HERO_LINE = 'rgba(247,240,225,0.12)';
const RING_TRACK = 'rgba(247,240,225,0.13)';

function Ring({ size, stroke, progress, color }: { size: number; stroke: number; progress: number; color: string }) {
  const reduced = useReducedMotion();
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const p = useSharedValue(0);
  useEffect(() => {
    const target = Math.max(0, Math.min(1, progress));
    p.set(reduced ? target : withTiming(target, { duration: 1100, easing: ease }));
  }, [progress, reduced, p]);
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: circ * (1 - p.value) }));
  return (
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={RING_TRACK} strokeWidth={stroke} fill="none" />
      <AnimatedCircle
        cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
        strokeLinecap="round" strokeDasharray={`${circ} ${circ}`}
        animatedProps={animatedProps}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </Svg>
  );
}

function Stat({ icon, value, label }: { icon: IconName; value: number; label: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(247,240,225,0.09)', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={15} color={c.gold} strokeWidth={2} />
      </View>
      <View style={{ flexShrink: 1 }}>
        <Text style={{ fontFamily: font.display, fontSize: 20, lineHeight: 23, fontVariant: ['tabular-nums'] }} tone="heroInk">{value}</Text>
        <Text variant="caption" tone="heroSoft" numberOfLines={1} style={{ fontSize: 11.5, lineHeight: 14 }}>{label}</Text>
      </View>
    </View>
  );
}

/** Deep-green hero: this week's shared progress toward 70 prayers. */
export function TeamRing({ week, streak, me, partner, range }: {
  week: TeamWeek; streak: number; me: Person; partner: Person; range: string;
}) {
  const { c } = useTheme();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const progress = week.goal ? week.prayed / week.goal : 0;
  const full = week.prayed >= week.goal;
  const RING = 136;

  return (
    <View
      testID="team-ring"
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={{ borderRadius: radius.xl, overflow: 'hidden' }}
    >
      <LinearGradient colors={c.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: space.xxl }}>
        <StarPattern width={size.w} height={size.h} color="rgba(217,174,98,0.13)" cell={40} />

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexShrink: 1 }}>
            <Text variant="overline" tone="heroSoft">Naš cilj ove sedmice</Text>
            <Text variant="caption" tone="heroSoft" style={{ marginTop: 2 }}>{range}</Text>
          </View>
          <View style={{ flexDirection: 'row' }}>
            <Avatar person={me} size={28} />
            <View style={{ marginLeft: -8, borderRadius: 16, borderWidth: 2, borderColor: c.hero[0] }}>
              <Avatar person={partner} size={28} />
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.lg, gap: space.lg }}>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={`${week.prayed} od ${week.goal} namaza zajedno`}
            accessibilityValue={{ min: 0, max: week.goal, now: week.prayed }}
            style={{ width: RING, height: RING, alignItems: 'center', justifyContent: 'center' }}
          >
            <View style={{ position: 'absolute' }}>
              <Ring size={RING} stroke={11} progress={progress} color={c.gold} />
            </View>
            <Text testID="team-prayed" variant="hero" tone="heroInk" style={{ fontSize: 44, lineHeight: 48, fontVariant: ['tabular-nums'] }}>
              {week.prayed}
            </Text>
            <Text variant="caption" tone="heroSoft" style={{ marginTop: -2 }}>od {week.goal}</Text>
          </View>
          <View style={{ flex: 1, gap: space.md }}>
            <Stat icon="star" value={week.points} label={`${pointsWord(week.points)} tima`} />
            <Stat icon="clock" value={week.onTime} label="u vaktu" />
            <Stat icon="mosque" value={week.jamaah} label="u džematu" />
          </View>
        </View>

        <Text variant="label" tone="heroSoft" style={{ marginTop: space.md }}>namaza zajedno ove sedmice</Text>
        <Text style={{ fontFamily: font.displayItalic, fontSize: 19, lineHeight: 25, marginTop: space.xs }} color={full ? c.gold : c.heroInk}>
          {teamMessage(week.prayed, week.goal)}
        </Text>

        <View style={{ height: 1, backgroundColor: HERO_LINE, marginVertical: space.lg }} />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }} accessible accessibilityLabel={streak > 0 ? `Zajednički niz: ${streak} ${daysWord(streak)}` : 'Zajednički niz još nije počeo'}>
          <Icon name="flame" size={18} color={streak > 0 ? c.gold : c.heroInkSoft} strokeWidth={2} />
          {streak > 0 ? (
            <Text variant="label" tone="heroInk" style={{ flexShrink: 1 }}>
              <Text variant="label" color={c.gold}>{streak} {daysWord(streak)}</Text> zaredom oboje svih pet
            </Text>
          ) : (
            <Text variant="label" tone="heroSoft" style={{ flexShrink: 1 }}>Niz počinje prvim danom kad oboje klanjate svih pet</Text>
          )}
        </View>
      </LinearGradient>
    </View>
  );
}
