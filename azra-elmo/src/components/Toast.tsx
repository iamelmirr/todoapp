import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeInUp, FadeOutDown } from 'react-native-reanimated';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export interface ToastMsg { text: string; icon?: IconName }

export function useToast() {
  const [msg, setMsg] = useState<ToastMsg | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((m: ToastMsg) => {
    if (timer.current) clearTimeout(timer.current);
    setMsg(m);
    timer.current = setTimeout(() => setMsg(null), 2600);
  }, []);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return { msg, show };
}

export function Toast({ msg, bottom = space.lg }: { msg: ToastMsg | null; bottom?: number }) {
  const { c } = useTheme();
  if (!msg) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom, alignItems: 'center' }}>
      <Animated.View
        key={msg.text}
        testID="toast"
        accessibilityLiveRegion="polite"
        entering={FadeInUp.duration(240).easing(Easing.out(Easing.cubic))}
        exiting={FadeOutDown.duration(160)}
        style={{
          flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: c.ink, borderRadius: radius.pill,
          paddingHorizontal: space.lg, paddingVertical: space.md, maxWidth: '90%',
          shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 6,
        }}
      >
        {msg.icon && <Icon name={msg.icon} size={18} color={c.bg} />}
        <Text variant="label" color={c.bg}>{msg.text}</Text>
      </Animated.View>
    </View>
  );
}
