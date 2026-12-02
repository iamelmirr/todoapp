import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { PressableScale } from '@/components/Pressable';
import { Text } from '@/components/Text';
import { useApp } from '@/data/store';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Danas', icon: 'home' },
  takmicenje: { label: 'Takmičenje', icon: 'trophy' },
  statistika: { label: 'Statistika', icon: 'chart' },
  postavke: { label: 'Postavke', icon: 'settings' },
};

// expo-router's JS tabs hand the bar an `emitter` + `navigateToTab` (not react-navigation's `navigation`)
interface BarProps {
  state: { index: number; routes: { key: string; name: string }[] };
  emitter: { emit: (e: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean } };
  navigateToTab: (routeKey: string) => void;
}

function TabBar({ state, emitter, navigateToTab }: BarProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row', backgroundColor: c.bgElevated, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line,
        paddingBottom: Math.max(insets.bottom, space.sm), paddingTop: space.sm, paddingHorizontal: space.sm,
      }}
    >
      {state.routes.map((route, i) => {
        const meta = TABS[route.name];
        if (!meta) return null;
        const focused = state.index === i;
        const color = focused ? c.primary : c.inkFaint;
        return (
          <PressableScale
            key={route.key}
            testID={`tab-${route.name}`}
            accessibilityRole="tab"
            accessibilityLabel={meta.label}
            accessibilityState={{ selected: focused }}
            hapticKind="select"
            scale={0.92}
            onPress={() => {
              const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !e.defaultPrevented) navigateToTab(route.key);
            }}
            style={{ flex: 1, alignItems: 'center', paddingVertical: 4, gap: 3 }}
          >
            <View style={{ paddingHorizontal: 16, paddingVertical: 4, borderRadius: 14, backgroundColor: focused ? c.primarySoft : 'transparent' }}>
              <Icon name={meta.icon} size={22} color={color} strokeWidth={focused ? 2.1 : 1.8} />
            </View>
            <Text variant="caption" color={focused ? c.ink : c.inkMuted} style={{ fontSize: 11.5, fontFamily: focused ? 'Manrope_700Bold' : 'Manrope_500Medium' }}>
              {meta.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { c } = useTheme();
  const onboarded = useApp((s) => s.settings.onboarded);
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      tabBar={(props) => <TabBar {...(props as unknown as BarProps)} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg }, animation: 'fade' }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="takmicenje" />
      <Tabs.Screen name="statistika" />
      <Tabs.Screen name="postavke" />
    </Tabs>
  );
}
