import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Text } from '../Text';
import { StarPattern } from '../ui';
import { BEADS, beadState } from '@/lib/tespih';
import type { DhikrKind } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { font, motion } from '@/theme/tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const easeOut = Easing.out(Easing.cubic);

const STROKE = 7;
const DISK_INSET = 14;

/**
 * The big tap target: deep-green disk with a star lattice, 33 beads that light up,
 * and a progress ring that fills toward today's goal. The whole circle is the button.
 */
export function TespihCircle({ size, kind, count, goal, onTap, accessibilityLabel }: {
  size: number;
  kind: DhikrKind;
  count: number;
  goal: number;
  onTap: () => void;
  accessibilityLabel: string;
}) {
  const { c, isDark } = useTheme();
  const reduced = useReducedMotion();
  const done = count >= goal;
  const { lit, rounds } = beadState(count);
  const showRounds = goal > BEADS + 1 && rounds > 0;

  // ring progress
  const progress = useSharedValue(Math.min(1, count / goal));
  useEffect(() => {
    const target = Math.min(1, count / goal);
    progress.set(reduced ? target : withTiming(target, { duration: motion.base, easing: easeOut }));
  }, [count, goal, reduced, progress]);

  // count number: tiny upward slide + fade on change (not when switching kind)
  const numY = useSharedValue(0);
  const numO = useSharedValue(1);
  const prev = useRef({ kind, count });
  useEffect(() => {
    const p = prev.current;
    prev.current = { kind, count };
    if (reduced || p.kind !== kind || p.count === count) return;
    const from = count > p.count ? 7 : -7;
    numY.set(withSequence(withTiming(from, { duration: 0 }), withTiming(0, { duration: 170, easing: easeOut })));
    numO.set(withSequence(withTiming(0.35, { duration: 0 }), withTiming(1, { duration: 170, easing: easeOut })));
  }, [kind, count, reduced, numY, numO]);

  // press pulse
  const scale = useSharedValue(1);
  const pulse = () => {
    if (reduced) return;
    scale.set(withSequence(
      withTiming(0.96, { duration: 45, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: motion.fast, easing: easeOut }),
    ));
  };

  const r = (size - STROKE) / 2;
  const circ = 2 * Math.PI * r;
  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: circ * (1 - progress.value) }));
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const numStyle = useAnimatedStyle(() => ({ opacity: numO.value, transform: [{ translateY: numY.value }] }));

  const disk = size - DISK_INSET * 2;
  const beadRing = disk / 2 - Math.max(12, disk * 0.06);
  const beadR = Math.min(4.6, ((2 * Math.PI * beadRing) / BEADS) * 0.19);
  const mid = size / 2;
  const ringColor = done ? c.gold : c.primary;
  const countSize = Math.round(size * (count >= 1000 ? 0.2 : 0.27));

  return (
    <Animated.View style={pulseStyle}>
      <Pressable
        testID="tespih-tap"
        onPress={() => {
          pulse();
          onTap();
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint="Dodirni za +1"
        style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, opacity: pressed && reduced ? 0.9 : 1 })}
      >
        <View
          style={{
            position: 'absolute', left: DISK_INSET, top: DISK_INSET, width: disk, height: disk, borderRadius: disk / 2,
            shadowColor: done ? c.gold : c.shadow, shadowOpacity: done ? 0.5 : isDark ? 0.4 : 0.18,
            shadowRadius: done ? 26 : 20, shadowOffset: { width: 0, height: done ? 0 : 10 }, elevation: 6,
            backgroundColor: c.hero[1],
          }}
        >
          <LinearGradient
            colors={c.hero}
            start={{ x: 0.15, y: 0 }}
            end={{ x: 0.85, y: 1 }}
            style={{ flex: 1, borderRadius: disk / 2, overflow: 'hidden' }}
          >
            <StarPattern width={disk} height={disk} color="rgba(217,174,98,0.11)" cell={38} />
          </LinearGradient>
        </View>

        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={size} height={size}>
            <Circle cx={mid} cy={mid} r={r} stroke={c.line} strokeWidth={STROKE} fill="none" />
            <AnimatedCircle
              cx={mid} cy={mid} r={r} stroke={ringColor} strokeWidth={STROKE} fill="none"
              strokeLinecap="round" strokeDasharray={`${circ} ${circ}`} animatedProps={ringProps}
              transform={`rotate(-90 ${mid} ${mid})`}
            />
            {Array.from({ length: BEADS }, (_, i) => {
              const a = (i / BEADS) * Math.PI * 2 - Math.PI / 2;
              const on = i < lit;
              const latest = on && i === lit - 1 && !done;
              return (
                <Circle
                  key={i}
                  cx={mid + beadRing * Math.cos(a)}
                  cy={mid + beadRing * Math.sin(a)}
                  r={latest ? beadR * 1.35 : beadR}
                  fill={on ? c.gold : 'rgba(247,240,225,0.16)'}
                />
              );
            })}
          </Svg>
        </View>

        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <View style={{ height: 22, justifyContent: 'center' }}>
            {showRounds && (
              <View style={{ paddingHorizontal: 9, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(217,174,98,0.22)' }}>
                <Text variant="label" color={c.gold} style={{ fontSize: 12, fontVariant: ['tabular-nums'] }}>×{rounds}</Text>
              </View>
            )}
          </View>
          <Animated.View style={numStyle}>
            <Text
              testID="tespih-count"
              style={{
                fontFamily: font.display, fontSize: countSize, lineHeight: Math.round(countSize * 1.12),
                letterSpacing: -1.5, color: c.heroInk, fontVariant: ['tabular-nums'], textAlign: 'center',
              }}
            >
              {count}
            </Text>
          </Animated.View>
          <Text style={{ fontFamily: font.displayRegular, fontSize: 17, lineHeight: 22, color: done ? c.gold : c.heroInkSoft, fontVariant: ['tabular-nums'] }}>
            / {goal}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}
