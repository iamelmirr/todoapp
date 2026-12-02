import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Card, SectionHeader, Segmented } from '@/components/ui';
import { useApp, useTimesGetter } from '@/data/store';
import { addDays, dayKey, parseDay, weekStart } from '@/lib/dates';
import { MONTH_SHORT, PERSON_NAME, daysWord, PRAYER_NAME, partnerOf, verb } from '@/lib/people';
import { hasStarted, vakatState } from '@/lib/prayerTimes';
import { heatmap, personalStreak, prayerStats, scoreRange } from '@/lib/scoring';
import type { Person } from '@/lib/types';
import { PRAYERS } from '@/lib/types';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const ease = Easing.out(Easing.cubic);
const WEEKS = 17;

export default function Stats() {
  const { c } = useTheme();
  const now = useNow(60_000);
  const getTimes = useTimesGetter();
  const today = useMemo(() => vakatState(now, dayKey(now), getTimes).prayerDay, [now, getTimes]);
  const me = useApp((s) => s.settings.me)!;
  const logs = useApp((s) => s.logs);
  const qada = useApp((s) => s.qada);
  const adjustQada = useApp((s) => s.adjustQada);
  const [who, setWho] = useState<Person>(me);
  const isMe = who === me;

  const from30 = addDays(today, -29);
  const sum = scoreRange(logs, who, from30, today);
  const stats = useMemo(() => prayerStats(logs, who, today, 30), [logs, who, today]);
  const streak = personalStreak(logs, who, today);
  // denominator: every prayer whose vakat has started in the last 30 days
  const possible = 29 * 5 + PRAYERS.filter((p) => hasStarted(p, today, now, getTimes)).length;
  const prayedPct = possible ? Math.round((sum.prayed / possible) * 100) : 0;
  const onTimePct = sum.prayed ? Math.round((sum.onTime / sum.prayed) * 100) : 0;

  return (
    <Screen title="Statistika" subtitle="Zadnjih 30 dana" testID="stats">
      <Segmented
        testID="who"
        options={[{ value: me, label: `${PERSON_NAME[me]} (ti)` }, { value: partnerOf(me), label: PERSON_NAME[partnerOf(me)] }]}
        value={who}
        onChange={setWho}
      />

      <Animated.View key={who} entering={FadeInDown.duration(380).easing(ease)}>
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg }}>
          <Tile label="Klanjano" value={`${prayedPct}%`} sub={`${sum.prayed} namaza`} />
          <Tile label="U vaktu" value={`${onTimePct}%`} sub="od klanjanih" />
          <Tile label="Niz" value={String(streak)} sub={daysWord(streak)} accent />
        </View>

        <View style={{ marginTop: space.xxl }}>
          <SectionHeader title={`${WEEKS} sedmica`} action={<Legend />} />
          <Card>
            <Heatmap who={who} today={today} />
          </Card>
        </View>

        <View style={{ marginTop: space.xxl }}>
          <SectionHeader title="Po namazima · u vaktu" />
          <Card style={{ gap: space.lg }}>
            {stats.map((st) => {
              const weakest = stats.reduce((m, x) => (x.onTimeRate < m.onTimeRate ? x : m), stats[0]);
              const isWeak = sum.prayed > 10 && st.prayer === weakest.prayer && st.onTimeRate < 0.8;
              return (
                <View key={st.prayer} testID={`stat-${st.prayer}`}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text variant="label">
                      {PRAYER_NAME[st.prayer]}
                      {isWeak ? <Text variant="caption" tone="gold">  · najčešće kasni</Text> : null}
                    </Text>
                    <Text variant="label" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>{Math.round(st.onTimeRate * 100)}%</Text>
                  </View>
                  <View style={{ height: 8, borderRadius: 4, backgroundColor: c.surfaceSunken, overflow: 'hidden' }}>
                    <View style={{ position: 'absolute', height: '100%', width: `${st.prayedRate * 100}%`, backgroundColor: c.primarySoft, borderRadius: 4 }} />
                    <View style={{ height: '100%', width: `${st.onTimeRate * 100}%`, backgroundColor: isWeak ? c.gold : c.primary, borderRadius: 4 }} />
                  </View>
                </View>
              );
            })}
            <Text variant="caption" tone="faint">Svijetli dio trake = klanjano, ali ne u vaktu.</Text>
          </Card>
        </View>

        <View style={{ marginTop: space.xxl }}>
          <SectionHeader title="Kaza namazi" />
          <Card testID="qada">
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text variant="hero" testID="qada-count" style={{ fontSize: 48, lineHeight: 54, fontVariant: ['tabular-nums'] }} color={qada[who] ? c.qada : c.success}>
                  {qada[who] ?? 0}
                </Text>
                <Text tone="muted" variant="caption">
                  {qada[who]
                    ? `${isMe ? 'Ostalo ti je' : `${PERSON_NAME[who]} ima`} za naklanjati`
                    : `${isMe ? 'Nemaš' : `${PERSON_NAME[who]} nema`} dugovanja. ElhamduliLLah!`}
                </Text>
              </View>
              {isMe && (
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <Stepper testID="qada-minus" icon="minus" label={verb(me, 'Naklanjao sam jedan', 'Naklanjala sam jedan')} onPress={() => void adjustQada(-1)} disabled={!qada[who]} />
                  <Stepper testID="qada-plus" icon="plus" label="Dodaj kaza namaz" onPress={() => void adjustQada(1)} />
                </View>
              )}
            </View>
            {isMe && (
              <Text variant="caption" tone="faint" style={{ marginTop: space.md }}>
                Propušteni namazi se dodaju sami. Kad naklanjaš jedan, smanji sa −.
              </Text>
            )}
          </Card>
        </View>
      </Animated.View>
    </Screen>
  );
}

function Tile({ label, value, sub, accent }: { label: string; value: string; sub: string; accent?: boolean }) {
  const { c } = useTheme();
  return (
    <Card style={{ flex: 1, padding: space.md, gap: 2 }}>
      <Text variant="overline" tone="muted" style={{ fontSize: 10 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {accent && <Icon name="flame" size={18} color={c.gold} />}
        <Text variant="number">{value}</Text>
      </View>
      <Text variant="caption" tone="faint" style={{ fontSize: 11 }}>{sub}</Text>
    </Card>
  );
}

function Stepper({ icon, onPress, label, disabled, testID }: { icon: 'plus' | 'minus'; onPress: () => void; label: string; disabled?: boolean; testID?: string }) {
  const { c } = useTheme();
  return (
    <PressableScale testID={testID} accessibilityLabel={label} onPress={onPress} disabled={disabled} hapticKind="select" scale={0.9}
      style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surfaceSunken }}>
      <Icon name={icon} size={20} color={c.ink} strokeWidth={2.2} />
    </PressableScale>
  );
}

function Legend() {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
      <Text variant="caption" tone="faint" style={{ fontSize: 10.5, marginRight: 3 }}>0</Text>
      {c.heat.map((h) => <View key={h} style={{ width: 9, height: 9, borderRadius: 2.5, backgroundColor: h }} />)}
      <Text variant="caption" tone="faint" style={{ fontSize: 10.5, marginLeft: 3 }}>5</Text>
    </View>
  );
}

function Heatmap({ who, today }: { who: Person; today: string }) {
  const { c } = useTheme();
  const logs = useApp((s) => s.logs);
  const [w, setW] = useState(0);
  const start = addDays(weekStart(today), -(WEEKS - 1) * 7);
  const cells = useMemo(() => heatmap(logs, who, start, addDays(weekStart(today), 6)), [logs, who, start, today]);
  const gap = 3;
  const labelW = 22;
  const size = w ? Math.floor((w - labelW - gap * (WEEKS - 1)) / WEEKS) : 0;
  const days = ['P', '', 'S', '', 'P', '', 'N'];
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} testID="heatmap" accessibilityLabel="Mapa klanjanih namaza po danima">
      {size > 0 && (
        <>
          <View style={{ flexDirection: 'row', marginLeft: labelW, marginBottom: 4 }}>
            {Array.from({ length: WEEKS }).map((_, wi) => {
              const d = parseDay(addDays(start, wi * 7));
              const showMonth = d.getDate() <= 7;
              return (
                <View key={wi} style={{ width: size + gap }}>
                  {showMonth && <Text variant="caption" tone="faint" style={{ fontSize: 10, width: 40 }}>{MONTH_SHORT[d.getMonth()]}</Text>}
                </View>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row' }}>
            <View style={{ width: labelW, gap }}>
              {days.map((d, i) => (
                <View key={i} style={{ height: size, justifyContent: 'center' }}>
                  <Text variant="caption" tone="faint" style={{ fontSize: 10 }}>{d}</Text>
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap }}>
              {Array.from({ length: WEEKS }).map((_, wi) => (
                <View key={wi} style={{ gap }}>
                  {cells.slice(wi * 7, wi * 7 + 7).map((cell) => {
                    const future = cell.day > today;
                    return (
                      <View
                        key={cell.day}
                        style={{
                          width: size, height: size, borderRadius: Math.max(2, size / 4),
                          backgroundColor: future ? 'transparent' : c.heat[cell.count],
                          borderWidth: cell.day === today ? 1.5 : 0, borderColor: c.gold,
                        }}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        </>
      )}
      {size === 0 && <View style={{ height: 7 * 16 }} />}
    </View>
  );
}

