import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing, cancelAnimation, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';

const PIECES = 30;
const DURATION = 1250;
const GRAVITY = 1100; // px per (duration)^2
const GLOW = 120;

type Shape = 'square' | 'strip' | 'dot' | 'star';
interface Piece {
  shape: Shape;
  color: string;
  size: number;
  vx: number;
  vy: number;
  rot0: number;
  spin: number;
  delay: number; // 0..0.12 of the timeline
}

/** Deterministic hash → [0, 1). */
function rand(i: number, salt: number): number {
  const s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** 8-point star (rub el hizb) as a filled path in a 24×24 box. */
const STAR = (() => {
  const pts: string[] = [];
  for (let k = 0; k < 16; k++) {
    const r = k % 2 === 0 ? 11.5 : 6;
    const a = (Math.PI / 8) * k - Math.PI / 2;
    pts.push(`${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
})();

function PieceView({ piece, t, x, y }: { piece: Piece; t: SharedValue<number>; x: number; y: number }) {
  const style = useAnimatedStyle(() => {
    const raw = (t.value - piece.delay) / (1 - piece.delay);
    const p = Math.max(0, Math.min(1, raw));
    // a little drag on the horizontal so the burst blooms then drifts
    const dx = piece.vx * p * (1 - 0.45 * p);
    const dy = piece.vy * p + 0.5 * GRAVITY * p * p;
    const pop = p < 0.1 ? 0.35 + (p / 0.1) * 0.65 : 1;
    const opacity = raw <= 0 || t.value >= 1 ? 0 : p < 0.55 ? 1 : 1 - (p - 0.55) / 0.45;
    return {
      opacity,
      transform: [
        { translateX: dx },
        { translateY: dy },
        { rotate: `${piece.rot0 + piece.spin * p}deg` },
        { scale: pop },
      ],
    };
  });
  const { shape, size, color } = piece;
  const w = shape === 'strip' ? size * 0.45 : size;
  const h = shape === 'strip' ? size * 1.3 : size;
  return (
    <Animated.View
      style={[
        {
          position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h,
          borderRadius: shape === 'dot' ? size / 2 : shape === 'star' ? 0 : 1.5,
          backgroundColor: shape === 'star' ? 'transparent' : color,
        },
        style,
      ]}
    >
      {shape === 'star' && (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d={STAR} fill={color} />
        </Svg>
      )}
    </Animated.View>
  );
}

/**
 * A short confetti burst (gold, green and both of your colours, with a few little 8-point stars).
 * Absolute-fills its parent and never blocks touches. Bump `trigger` to fire it again.
 * With reduced motion it shows a single soft glow instead.
 */
export function Celebration({ trigger, origin, onDone }: {
  /** bump to fire; 0 renders nothing */
  trigger: number;
  /** burst centre, in the parent's coordinates (default: top-centre of the parent) */
  origin?: { x: number; y: number };
  onDone?: () => void;
}) {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const t = useSharedValue(1);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  const pieces = useMemo<Piece[]>(() => {
    const colors = [c.gold, c.primary, c.person.azra.main, c.person.elmo.main, c.gold];
    return Array.from({ length: PIECES }, (_, i) => {
      const r = (k: number) => rand(i + 1, trigger * 7 + k);
      const shape: Shape = i % 6 === 0 ? 'star' : i % 3 === 0 ? 'dot' : i % 2 === 0 ? 'strip' : 'square';
      // mostly upward fan, a few sideways
      const angle = -Math.PI / 2 + (r(1) - 0.5) * Math.PI * 1.25;
      const speed = 170 + r(2) * 260;
      return {
        shape,
        color: shape === 'star' ? c.gold : colors[Math.floor(r(3) * colors.length)],
        size: shape === 'star' ? 11 + r(4) * 5 : shape === 'dot' ? 5 + r(4) * 3 : 7 + r(4) * 4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        rot0: r(5) * 360,
        spin: (r(6) - 0.5) * 900,
        delay: r(7) * 0.12,
      };
    });
  }, [trigger, c]);

  useEffect(() => {
    if (trigger <= 0) return;
    const finish = () => doneRef.current?.();
    cancelAnimation(t);
    t.set(0);
    t.set(
      withTiming(1, { duration: reduced ? 900 : DURATION, easing: Easing.linear }, (fin) => {
        if (fin) runOnJS(finish)();
      }),
    );
  }, [trigger, reduced, t]);

  const glow = useAnimatedStyle(() => ({
    opacity: t.value >= 1 ? 0 : t.value < 0.3 ? (t.value / 0.3) * 0.55 : 0.55 * (1 - (t.value - 0.3) / 0.7),
    transform: [{ scale: 0.8 + t.value * 0.4 }],
  }));

  if (trigger <= 0) return null;
  const o = origin ?? { x: width / 2, y: 0 };
  const ready = origin || width > 0;

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={origin ? undefined : (e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {ready && reduced && (
        <Animated.View
          style={[
            {
              position: 'absolute', left: o.x - GLOW / 2, top: o.y - GLOW / 2, width: GLOW, height: GLOW,
              borderRadius: GLOW / 2, backgroundColor: c.goldSoft,
              shadowColor: c.gold, shadowOpacity: 0.6, shadowRadius: 30, shadowOffset: { width: 0, height: 0 },
            },
            glow,
          ]}
        />
      )}
      {ready && !reduced && pieces.map((p, i) => <PieceView key={`${trigger}-${i}`} piece={p} t={t} x={o.x} y={o.y} />)}
    </View>
  );
}

/** `const { trigger, fire } = useCelebration(); … <Celebration trigger={trigger} />` */
export function useCelebration() {
  const [trigger, setTrigger] = useState(0);
  const fire = useCallback(() => setTrigger((n) => n + 1), []);
  return { trigger, fire };
}

