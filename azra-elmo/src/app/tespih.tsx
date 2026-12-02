import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Celebration, useCelebration } from '@/components/Celebration';
import { Icon } from '@/components/Icon';
import { PressableScale, haptic } from '@/components/Pressable';
import { Text } from '@/components/Text';
import { TeamDhikrCard } from '@/components/tespih/TeamDhikrCard';
import { TespihCircle } from '@/components/tespih/TespihCircle';
import { useApp } from '@/data/store';
import { dayKey } from '@/lib/dates';
import { DHIKR_KINDS, DHIKR_META, dhikrCount, teamDhikr } from '@/lib/team';
import { isDhikrKind, tapFeedback, tespihA11yLabel } from '@/lib/tespih';
import type { DhikrKind } from '@/lib/types';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme/ThemeProvider';
import { font, radius, space } from '@/theme/tokens';

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/(tabs)');
}

export default function TespihScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const params = useLocalSearchParams<{ kind?: string }>();
  const [kind, setKind] = useState<DhikrKind>(isDhikrKind(params.kind) ? params.kind : 'subhanallah');
  const [circleAt, setCircleAt] = useState({ x: 0, y: 0 });
  const { trigger, fire } = useCelebration();

  const me = useApp((s) => s.settings.me) ?? 'azra';
  const dhikr = useApp((s) => s.dhikr);
  const addDhikr = useApp((s) => s.addDhikr);
  const resetDhikr = useApp((s) => s.resetDhikr);
  const partnerJoined = useApp((s) => s.partnerJoined);
  const today = dayKey(useNow(60_000));

  const meta = DHIKR_META[kind];
  const count = dhikrCount(dhikr, me, today, kind);
  const team = teamDhikr(dhikr, today, kind);
  const done = count >= meta.goal;

  const contentW = Math.min(width, 640) - space.xl * 2;
  const size = Math.round(Math.max(200, Math.min(contentW * 0.74, 320, height * 0.4)));

  const tap = () => {
    const next = addDhikr(kind, 1, today);
    const fb = tapFeedback(next - 1, next, meta.goal); // next-1, not `count`: taps can outrun re-renders
    if (fb === 'goal') {
      haptic('success');
      fire();
    } else haptic(fb === 'round' ? 'medium' : 'light');
  };

  const undo = () => {
    if (count > 0) addDhikr(kind, -1, today);
  };

  const reset = () => {
    if (count === 0) return;
    const title = 'Resetovati brojač?';
    const msg = `Današnji broj za ${meta.label} (${count}) vraća se na 0.`;
    const go = () => resetDhikr(kind, today);
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${msg}`)) go();
      return;
    }
    Alert.alert(title, msg, [
      { text: 'Odustani', style: 'cancel' },
      { text: 'Resetuj', style: 'destructive', onPress: go },
    ]);
  };

  return (
    <View testID="tespih-screen" style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.xl,
          maxWidth: 640, width: '100%', alignSelf: 'center', flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, height: 48 }}>
          <PressableScale
            testID="tespih-close"
            onPress={close}
            hapticKind="select"
            accessibilityLabel="Zatvori"
            hitSlop={8}
            style={{
              width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
              backgroundColor: c.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: c.line,
            }}
          >
            <Icon name="x" size={20} color={c.ink} />
          </PressableScale>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text variant="overline" tone="gold">Zikr</Text>
            <Text variant="subheading" accessibilityRole="header">Tespih</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        {/* kind selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, marginTop: space.md }}
          contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.sm }}
          accessibilityRole="tablist"
        >
          {DHIKR_KINDS.map((k) => {
            const sel = k === kind;
            const kDone = dhikrCount(dhikr, me, today, k) >= DHIKR_META[k].goal;
            return (
              <PressableScale
                key={k}
                testID={`tespih-kind-${k}`}
                hapticKind="select"
                scale={0.96}
                accessibilityRole="tab"
                accessibilityLabel={DHIKR_META[k].label}
                accessibilityState={{ selected: sel }}
                onPress={() => setKind(k)}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: 6,
                  paddingHorizontal: 14, height: 36, borderRadius: radius.pill,
                  backgroundColor: sel ? c.primary : c.surface,
                  borderWidth: StyleSheet.hairlineWidth, borderColor: sel ? c.primary : c.line,
                }}
              >
                <Text variant="label" color={sel ? c.primaryInk : c.inkSoft}>{DHIKR_META[k].label}</Text>
                {kDone && <Icon name="check" size={13} strokeWidth={2.6} color={sel ? c.primaryInk : c.gold} />}
              </PressableScale>
            );
          })}
        </ScrollView>

        <View style={{ alignItems: 'center', marginTop: space.lg, paddingHorizontal: space.xl }}>
          <Text variant="title" style={{ textAlign: 'center' }}>{meta.label}</Text>
          <Text
            tone="muted"
            style={{ fontFamily: font.displayItalic, fontSize: 16, lineHeight: 22, textAlign: 'center', marginTop: 2 }}
          >
            {meta.meaning}
          </Text>
        </View>

        {/* the tespih */}
        <View
          onLayout={(e) => setCircleAt({ x: e.nativeEvent.layout.x + e.nativeEvent.layout.width / 2, y: e.nativeEvent.layout.y + e.nativeEvent.layout.height / 2 })}
          style={{ alignSelf: 'center', marginTop: space.lg }}
        >
          <TespihCircle
            size={size}
            kind={kind}
            count={count}
            goal={meta.goal}
            onTap={tap}
            accessibilityLabel={tespihA11yLabel(kind, count)}
          />
        </View>
        <View style={{ height: 24, alignItems: 'center', justifyContent: 'center', marginTop: space.sm }}>
          {done ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityLiveRegion="polite">
              <Icon name="sparkle" size={15} color={c.gold} />
              <Text variant="bodyStrong" tone="gold">MašaAllah! Cilj ispunjen</Text>
            </View>
          ) : (
            <Text variant="caption" tone="faint">Dodirni krug za +1</Text>
          )}
        </View>

        <View style={{ flexGrow: 1, minHeight: space.md }} />

        {/* actions */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.sm, paddingHorizontal: space.xl, marginBottom: space.md }}>
          <SmallAction testID="tespih-undo" label="−1" a11y="Poništi jedan" onPress={undo} disabled={count === 0} />
          <SmallAction testID="tespih-reset" icon="reset" label="Resetuj" a11y="Resetuj brojač" onPress={reset} disabled={count === 0} />
        </View>

        <View style={{ paddingHorizontal: space.xl }}>
          <TeamDhikrCard me={me} byPerson={team.byPerson} total={team.total} goal={team.goal} partnerJoined={partnerJoined} />
        </View>

        <Celebration trigger={trigger} origin={circleAt} />
      </ScrollView>
    </View>
  );
}

function SmallAction({ testID, icon, label, a11y, onPress, disabled }: {
  testID: string; icon?: 'reset'; label: string; a11y: string; onPress: () => void; disabled?: boolean;
}) {
  const { c } = useTheme();
  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      hapticKind="select"
      accessibilityLabel={a11y}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 16,
        borderRadius: radius.pill, backgroundColor: c.surface,
        borderWidth: StyleSheet.hairlineWidth, borderColor: c.lineStrong,
      }}
    >
      {icon && <Icon name={icon} size={15} color={c.inkSoft} strokeWidth={2.2} />}
      <Text variant="label" tone="soft" style={{ fontVariant: ['tabular-nums'] }}>{label}</Text>
    </PressableScale>
  );
}
