import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { motion, radius, space } from '@/theme/tokens';

/**
 * Bottom sheet: slides up with a critically-damped spring, backdrop fades,
 * drag down (or tap outside) to dismiss. Velocity-aware so a flick closes it.
 */
export function Sheet({ open, onClose, children, testID }: {
  open: boolean; onClose: () => void; children: React.ReactNode; testID?: string;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(open);
  const y = useSharedValue(height);
  const fade = useSharedValue(0);

  const unmount = useCallback(() => setMounted(false), []);
  if (open && !mounted) setMounted(true); // mount immediately when opened

  useEffect(() => {
    if (open) {
      fade.set(withTiming(1, { duration: motion.base }));
      y.set(reduced ? withTiming(0, { duration: motion.fast }) : withSpring(0, motion.sheetSpring));
    } else if (mounted) {
      fade.set(withTiming(0, { duration: motion.fast }));
      y.set(
        withTiming(height, { duration: motion.base, easing: Easing.in(Easing.cubic) }, (done) => {
          if (done) runOnJS(unmount)();
        }),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((e) => {
      y.set(e.translationY > 0 ? e.translationY : e.translationY * 0.15); // rubber-band upward
    })
    .onEnd((e) => {
      if (e.translationY > 120 || e.velocityY > 900) runOnJS(onClose)();
      else y.set(withSpring(0, motion.sheetSpring));
    });

  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const backdrop = useAnimatedStyle(() => ({ opacity: fade.value }));

  if (!mounted) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.overlay }, backdrop]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Zatvori" accessibilityRole="button" />
        </Animated.View>
        <Animated.View
          testID={testID}
          style={[
            {
              position: 'absolute', left: 0, right: 0, bottom: 0, maxWidth: 560, alignSelf: 'center', width: '100%',
              backgroundColor: c.bgElevated, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
              paddingBottom: insets.bottom + space.lg, paddingHorizontal: space.xl,
              shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 30, shadowOffset: { width: 0, height: -6 }, elevation: 12,
            },
            panel,
          ]}
        >
          <GestureDetector gesture={pan}>
            <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: space.md }}>
              <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: c.lineStrong }} />
            </View>
          </GestureDetector>
          {children}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}
