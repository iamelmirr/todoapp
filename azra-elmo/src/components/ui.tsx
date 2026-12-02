import React, { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, interpolateColor } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './Pressable';
import { Text } from './Text';
import { PERSON_NAME } from '@/lib/people';
import type { Person } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { font, motion, radius, space } from '@/theme/tokens';

export function Card({ style, children, sunken, testID }: {
  style?: StyleProp<ViewStyle>; children: React.ReactNode; sunken?: boolean; testID?: string;
}) {
  const { c, isDark } = useTheme();
  return (
    <View
      testID={testID}
      style={[
        {
          backgroundColor: sunken ? c.surfaceSunken : c.surface,
          borderRadius: radius.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: c.line,
          padding: space.lg,
        },
        !sunken && !isDark && {
          shadowColor: c.shadow,
          shadowOpacity: 0.06,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 6 },
          elevation: 1,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Button({
  label, onPress, variant = 'primary', icon, disabled, loading, testID, style,
}: {
  label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName; disabled?: boolean; loading?: boolean; testID?: string; style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const bg = { primary: c.primary, secondary: c.surface, ghost: 'transparent', danger: c.dangerSoft }[variant];
  const fg = { primary: c.primaryInk, secondary: c.ink, ghost: c.primary, danger: c.danger }[variant];
  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      hapticKind="medium"
      accessibilityLabel={label}
      style={[
        {
          height: 54,
          borderRadius: radius.pill,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: space.sm,
          paddingHorizontal: space.xl,
          borderWidth: variant === 'secondary' ? StyleSheet.hairlineWidth : 0,
          borderColor: c.lineStrong,
        },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={19} color={fg} />}
      <Text variant="bodyStrong" color={fg} style={{ fontSize: 16 }}>{loading ? 'Trenutak…' : label}</Text>
    </PressableScale>
  );
}

export function Avatar({ person, size = 36, ring }: { person: Person; size?: number; ring?: boolean }) {
  const { c } = useTheme();
  const col = c.person[person];
  return (
    <View
      accessibilityLabel={PERSON_NAME[person]}
      style={{
        width: size, height: size, borderRadius: size / 2, backgroundColor: col.main,
        alignItems: 'center', justifyContent: 'center',
        borderWidth: ring ? 2 : 0, borderColor: c.surface,
      }}
    >
      <Text style={{ fontFamily: font.display, fontSize: size * 0.46, lineHeight: size * 0.56, color: col.ink }}>
        {PERSON_NAME[person][0]}
      </Text>
    </View>
  );
}

/** iOS-style segmented control with a sliding thumb. */
export function Segmented<T extends string>({ options, value, onChange, testID }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; testID?: string;
}) {
  const { c } = useTheme();
  const [w, setW] = React.useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const x = useSharedValue(0);
  const segW = w > 0 ? (w - 6) / options.length : 0;
  useEffect(() => {
    x.set(withTiming(idx * segW, { duration: motion.base, easing: Easing.out(Easing.cubic) }));
  }, [idx, segW, x]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View
      testID={testID}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', backgroundColor: c.surfaceSunken, borderRadius: radius.pill, padding: 3 }}
    >
      {segW > 0 && (
        <Animated.View
          style={[
            {
              position: 'absolute', top: 3, left: 3, bottom: 3, width: segW, borderRadius: radius.pill,
              backgroundColor: c.surface, shadowColor: c.shadow, shadowOpacity: 0.08, shadowRadius: 6,
              shadowOffset: { width: 0, height: 2 }, elevation: 1,
            },
            thumb,
          ]}
        />
      )}
      {options.map((o) => (
        <PressableScale
          key={o.value}
          testID={testID ? `${testID}-${o.value}` : undefined}
          hapticKind="select"
          scale={0.98}
          accessibilityRole="tab"
          accessibilityState={{ selected: o.value === value }}
          onPress={() => onChange(o.value)}
          style={{ flex: 1, paddingVertical: 9, alignItems: 'center' }}
        >
          <Text variant="label" tone={o.value === value ? 'ink' : 'muted'}>{o.label}</Text>
        </PressableScale>
      ))}
    </View>
  );
}

export function Toggle({ value, onChange, label, testID }: {
  value: boolean; onChange: (v: boolean) => void; label: string; testID?: string;
}) {
  const { c } = useTheme();
  const p = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    p.set(withTiming(value ? 1 : 0, { duration: motion.base, easing: Easing.out(Easing.cubic) }));
  }, [value, p]);
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(p.value, [0, 1], [c.lineStrong, c.primary]) }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: p.value * 20 }] }));
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      hapticKind="select"
      scale={0.95}
      onPress={() => onChange(!value)}
      hitSlop={8}
    >
      <Animated.View style={[{ width: 50, height: 30, borderRadius: 15, padding: 3 }, track]}>
        <Animated.View
          style={[
            { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
            knob,
          ]}
        />
      </Animated.View>
    </PressableScale>
  );
}

export function ProgressRing({ size, stroke, progress, color, track }: {
  size: number; stroke: number; progress: number; color: string; track: string;
}) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
      <Circle
        cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
        strokeLinecap="round" strokeDasharray={`${circ} ${circ}`} strokeDashoffset={circ * (1 - p)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </Svg>
  );
}

/** Rub el hizb (8-point star) lattice — quiet texture for hero surfaces. */
export function StarPattern({ width, height, color, cell = 44 }: {
  width: number; height: number; color: string; cell?: number;
}) {
  if (width <= 0 || height <= 0) return null;
  const a = cell * 0.3;
  const b = a * Math.SQRT2;
  const star = (x: number, y: number) =>
    `M${x - a} ${y - a}H${x + a}V${y + a}H${x - a}Z M${x} ${y - b}L${x + b} ${y}L${x} ${y + b}L${x - b} ${y}Z`;
  let d = '';
  for (let y = 0; y <= height + cell; y += cell) {
    for (let x = (y / cell) % 2 ? cell / 2 : 0; x <= width + cell; x += cell) d += star(x, y);
  }
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Path d={d} stroke={color} strokeWidth={1} fill="none" />
    </Svg>
  );
}

export function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md, marginTop: space.xs }}>
      <Text variant="overline" tone="muted">{title}</Text>
      {action}
    </View>
  );
}

export function Pill({ label, color, bg, icon }: { label: string; color: string; bg: string; icon?: IconName }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 }}>
      {icon && <Icon name={icon} size={14} color={color} strokeWidth={2.2} />}
      <Text variant="label" color={color} style={{ fontSize: 12.5 }}>{label}</Text>
    </View>
  );
}
