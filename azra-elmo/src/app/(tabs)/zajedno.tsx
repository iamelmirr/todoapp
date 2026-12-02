import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Avatar, Card, ProgressRing, SectionHeader, Segmented } from '@/components/ui';
import { useApp, useTimesGetter } from '@/data/store';
import { addDays, dayKey, monthStart, parseDay, weekStart } from '@/lib/dates';
import { MONTH_SHORT, PERSON_NAME, partnerOf } from '@/lib/people';
import { vakatState } from '@/lib/prayerTimes';
import { badges, pastWeeks, scoreRange, type ScoreSummary } from '@/lib/scoring';
import type { Person } from '@/lib/types';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme/ThemeProvider';
import { font, radius, space } from '@/theme/tokens';

const ease = Easing.out(Easing.cubic);
type Period = 'week' | 'month';

const WAGER_IDEAS = ['Gubitnik časti kafom ☕', 'Gubitnik kuha večeru 🍲', 'Gubitnik bira film 🎬', 'Gubitnik kupuje baklavu 🍯'];

function fmtRange(from: string, to: string) {
  const a = parseDay(from);
  const b = parseDay(to);
  return `${a.getDate()}. ${MONTH_SHORT[a.getMonth()]} – ${b.getDate()}. ${MONTH_SHORT[b.getMonth()]}`;
}

export default function Competition() {
  const { c } = useTheme();
  const now = useNow(60_000);
  const getTimes = useTimesGetter();
  const today = useMemo(() => vakatState(now, dayKey(now), getTimes).prayerDay, [now, getTimes]);
  const me = useApp((s) => s.settings.me)!;
  const logs = useApp((s) => s.logs);
  const wagers = useApp((s) => s.wagers);
  const setWager = useApp((s) => s.setWager);
  const partner = partnerOf(me);
  const [period, setPeriod] = useState<Period>('week');

  const from = period === 'week' ? weekStart(today) : monthStart(today);
  const to = period === 'week' ? addDays(from, 6) : addDays(monthStart(addDays(monthStart(today), 32)), -1);
  const s: Record<Person, ScoreSummary> = {
    azra: scoreRange(logs, 'azra', from, today),
    elmo: scoreRange(logs, 'elmo', from, today),
  };
  const ws = weekStart(today);
  const history = useMemo(() => pastWeeks(logs, today, 6), [logs, today]);
  const myBadges = useMemo(() => badges(logs, me, today), [logs, me, today]);
  const wins: Record<Person, number> = { azra: 0, elmo: 0 };
  for (const w of history) if (w.winner !== 'tie') wins[w.winner]++;

  return (
    <Screen title="Takmičenje" subtitle="Natječite se u dobru" testID="competition">
      <Segmented
        testID="period"
        options={[{ value: 'week', label: 'Ova sedmica' }, { value: 'month', label: 'Ovaj mjesec' }]}
        value={period}
        onChange={setPeriod}
      />
      <Text variant="caption" tone="muted" style={{ textAlign: 'center', marginTop: space.sm }}>{fmtRange(from, to)}</Text>

      <Animated.View key={period} entering={FadeInDown.duration(380).easing(ease)} style={{ marginTop: space.lg }}>
        <Scoreboard me={me} partner={partner} scores={s} />
      </Animated.View>

      {period === 'week' && (
        <Animated.View entering={FadeInDown.delay(60).duration(380).easing(ease)} style={{ marginTop: space.lg }}>
          <WagerCard value={wagers[ws] ?? ''} onChange={(t) => void setWager(ws, t)} />
        </Animated.View>
      )}

      <View style={{ marginTop: space.xxl }}>
        <SectionHeader title="Detalji" />
        <Card style={{ padding: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.xs }}>
            <View style={{ width: 48, alignItems: 'flex-end' }}><Avatar person={me} size={22} /></View>
            <View style={{ width: 48, alignItems: 'flex-end' }}><Avatar person={partner} size={22} /></View>
          </View>
          {([
            ['U vaktu', 'onTime', c.success],
            ['Kasnije', 'late', c.warn],
            ['U džematu', 'jamaah', c.primary],
            ['Naklanjano', 'qada', c.qada],
            ['Propušteno', 'missed', c.danger],
          ] as const).map(([label, k, col], i) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: col, marginRight: space.md }} />
              <Text style={{ flex: 1 }}>{label}</Text>
              <Text variant="bodyStrong" style={{ width: 48, textAlign: 'right', fontVariant: ['tabular-nums'] }} color={c.person[me].main}>{s[me][k]}</Text>
              <Text variant="bodyStrong" style={{ width: 48, textAlign: 'right', fontVariant: ['tabular-nums'] }} color={c.person[partner].main}>{s[partner][k]}</Text>
            </View>
          ))}
        </Card>
        <Text variant="caption" tone="faint" style={{ marginTop: space.sm, textAlign: 'center' }}>
          U vaktu 3 · kasnije 2 · naklanjano 1 · džemat +1
        </Text>
      </View>

      <View style={{ marginTop: space.xxl }}>
        <SectionHeader title="Bedževi" action={<Text variant="caption" tone="muted">{myBadges.filter((b) => b.earned).length}/{myBadges.length}</Text>} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {myBadges.map((b) => (
            <Card key={b.id} testID={`badge-${b.id}`} style={{ width: '48.6%', flexGrow: 1, padding: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md, opacity: b.earned ? 1 : 0.85 }}>
              <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ position: 'absolute' }}>
                  <ProgressRing size={44} stroke={3} progress={b.progress} color={b.earned ? c.gold : c.primary} track={c.line} />
                </View>
                <Icon name={b.earned ? 'sparkle' : 'trophy'} size={18} color={b.earned ? c.gold : c.inkFaint} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="label" numberOfLines={1}>{b.title}</Text>
                <Text variant="caption" tone="muted" numberOfLines={2} style={{ fontSize: 11.5, lineHeight: 15 }}>{b.description}</Text>
              </View>
            </Card>
          ))}
        </View>
      </View>

      <View style={{ marginTop: space.xxl }}>
        <SectionHeader
          title="Prethodne sedmice"
          action={
            history.length > 0 ? (
              <Text variant="caption" tone="muted">
                {PERSON_NAME[me]} {wins[me]} : {wins[partner]} {PERSON_NAME[partner]}
              </Text>
            ) : undefined
          }
        />
        {history.length === 0 ? (
          <Card sunken><Text tone="muted" style={{ textAlign: 'center' }}>Prva sedmica je u toku. Sretno oboma!</Text></Card>
        ) : (
          <Card style={{ padding: 0 }}>
            {history.map((w, i) => (
              <View key={w.weekStart} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.md, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: c.line }}>
                <View style={{ flex: 1 }}>
                  <Text variant="label">{fmtRange(w.weekStart, addDays(w.weekStart, 6))}</Text>
                  {wagers[w.weekStart] ? <Text variant="caption" tone="muted" numberOfLines={1}>{wagers[w.weekStart]}</Text> : null}
                </View>
                <Text variant="label" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>{w.scores[me]} : {w.scores[partner]}</Text>
                {w.winner === 'tie' ? (
                  <Text variant="caption" tone="muted" style={{ width: 28, textAlign: 'center' }}>=</Text>
                ) : (
                  <Avatar person={w.winner} size={28} />
                )}
              </View>
            ))}
          </Card>
        )}
      </View>
    </Screen>
  );
}

function Scoreboard({ me, partner, scores }: { me: Person; partner: Person; scores: Record<Person, ScoreSummary> }) {
  const { c } = useTheme();
  const a = scores[me].total;
  const b = scores[partner].total;
  const total = a + b;
  const share = total === 0 ? 0.5 : a / total;
  const w = useSharedValue(0.5);
  useEffect(() => {
    w.set(withTiming(share, { duration: 700, easing: ease }));
  }, [share, w]);
  const bar = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  const diff = Math.abs(a - b);
  const leader: Person | null = a === b ? null : a > b ? me : partner;
  const verdict =
    total === 0
      ? 'Prvi namaz donosi prve bodove.'
      : leader === null
        ? 'Izjednačeno — savršen par 🤝'
        : `${PERSON_NAME[leader]} vodi sa ${diff} ${diff % 10 === 1 && diff % 100 !== 11 ? 'bodom' : 'bodova'}`;

  const side = (p: Person, score: number, align: 'left' | 'right') => (
    <View style={{ flex: 1, alignItems: align === 'left' ? 'flex-start' : 'flex-end', gap: space.sm }}>
      <View style={{ flexDirection: align === 'left' ? 'row' : 'row-reverse', alignItems: 'center', gap: space.sm }}>
        <Avatar person={p} size={30} />
        <Text variant="bodyStrong">{PERSON_NAME[p]}</Text>
        {leader === p && <Icon name="trophy" size={16} color={c.gold} />}
      </View>
      <Text testID={`score-${p}`} variant="hero" style={{ fontVariant: ['tabular-nums'] }} color={c.person[p].main}>{score}</Text>
    </View>
  );

  return (
    <Card style={{ padding: space.xl }}>
      <View style={{ flexDirection: 'row' }}>
        {side(me, a, 'left')}
        <View style={{ justifyContent: 'flex-end', paddingHorizontal: space.sm, paddingBottom: 18 }}>
          <Text style={{ fontFamily: font.displayItalic, fontSize: 18 }} tone="faint">vs</Text>
        </View>
        {side(partner, b, 'right')}
      </View>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: c.person[partner].main, overflow: 'hidden', marginTop: space.lg, flexDirection: 'row' }}>
        <Animated.View style={[{ height: '100%', backgroundColor: c.person[me].main, borderRightWidth: 2, borderRightColor: c.surface }, bar]} />
      </View>
      <Text variant="label" tone="soft" style={{ textAlign: 'center', marginTop: space.md }} testID="verdict">{verdict}</Text>
    </Card>
  );
}

function WagerCard({ value, onChange }: { value: string; onChange: (t: string) => void }) {
  const { c } = useTheme();
  const [draft, setDraft] = useState(value);
  const [editing, setEditing] = useState(false);
  if (!editing && draft !== value) setDraft(value); // follow partner's edits when not typing
  const commit = () => {
    setEditing(false);
    if (draft.trim() !== value) onChange(draft.trim());
  };
  return (
    <Card style={{ backgroundColor: c.goldSoft, borderColor: c.goldSoft }} testID="wager">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.sm }}>
        <Icon name="heart" size={18} color={c.gold} />
        <Text variant="overline" color={c.gold}>Okladica sedmice</Text>
      </View>
      <TextInput
        testID="wager-input"
        value={draft}
        onChangeText={setDraft}
        onFocus={() => setEditing(true)}
        onBlur={commit}
        onSubmitEditing={commit}
        placeholder="Šta dobija pobjednik?"
        placeholderTextColor={c.inkMuted}
        returnKeyType="done"
        maxLength={80}
        style={{ fontFamily: font.display, fontSize: 20, color: c.ink, paddingVertical: 4 }}
      />
      {!value && !editing && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: space.sm }}>
          {WAGER_IDEAS.map((idea) => (
            <PressableScale
              key={idea}
              hapticKind="select"
              onPress={() => onChange(idea)}
              style={{ paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: c.surface }}
            >
              <Text variant="caption">{idea}</Text>
            </PressableScale>
          ))}
        </View>
      )}
    </Card>
  );
}
