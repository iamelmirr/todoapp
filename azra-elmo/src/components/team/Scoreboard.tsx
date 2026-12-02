import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { Avatar, Card } from '../ui';
import { addDays } from '@/lib/dates';
import { PERSON_NAME } from '@/lib/people';
import type { ScoreSummary, WeekResult } from '@/lib/scoring';
import { fmtRange, scoreShare, verdictText } from '@/lib/teamUi';
import type { Person } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { font, space } from '@/theme/tokens';

const ease = Easing.out(Easing.cubic);

/** Compact head-to-head: both scores, animated split bar, verdict. */
export function Scoreboard({ me, partner, scores }: { me: Person; partner: Person; scores: Record<Person, ScoreSummary> }) {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const a = scores[me].total;
  const b = scores[partner].total;
  const share = scoreShare(a, b);
  const w = useSharedValue(0.5);
  useEffect(() => {
    w.set(reduced ? share : withTiming(share, { duration: 700, easing: ease }));
  }, [share, reduced, w]);
  const bar = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  const leader: Person | null = a === b ? null : a > b ? me : partner;
  const verdict = verdictText({ [me]: a, [partner]: b } as Record<Person, number>);

  const side = (p: Person, score: number, align: 'left' | 'right') => (
    <View style={{ flex: 1, flexDirection: align === 'left' ? 'row' : 'row-reverse', alignItems: 'center', gap: space.sm }}>
      <Avatar person={p} size={30} />
      <View style={{ alignItems: align === 'left' ? 'flex-start' : 'flex-end', flexShrink: 1 }}>
        <View style={{ flexDirection: align === 'left' ? 'row' : 'row-reverse', alignItems: 'center', gap: 4 }}>
          <Text variant="label" tone="soft" numberOfLines={1}>{PERSON_NAME[p]}</Text>
          {leader === p && <Icon name="trophy" size={14} color={c.gold} />}
        </View>
        <Text
          testID={`score-${p}`}
          variant="number"
          style={{ fontSize: 32, lineHeight: 36 }}
          color={c.person[p].main}
          accessibilityLabel={`${PERSON_NAME[p]}: ${score}`}
        >
          {score}
        </Text>
      </View>
    </View>
  );

  return (
    <Card style={{ padding: space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {side(me, a, 'left')}
        <Text style={{ fontFamily: font.displayItalic, fontSize: 16, paddingHorizontal: space.sm }} tone="faint">vs</Text>
        {side(partner, b, 'right')}
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: c.person[partner].main, overflow: 'hidden', marginTop: space.md, flexDirection: 'row' }}>
        <Animated.View style={[{ height: '100%', backgroundColor: c.person[me].main, borderRightWidth: 2, borderRightColor: c.surface }, bar]} />
      </View>
      <Text variant="label" tone="soft" style={{ textAlign: 'center', marginTop: space.md }} testID="verdict">{verdict}</Text>
    </Card>
  );
}

const ROWS = [
  ['U vaktu', 'onTime', 'success'],
  ['Kasnije', 'late', 'warn'],
  ['U džematu', 'jamaah', 'primary'],
  ['Naklanjano', 'qada', 'qada'],
  ['Propušteno', 'missed', 'danger'],
] as const;

export function DetailsTable({ me, partner, scores }: { me: Person; partner: Person; scores: Record<Person, ScoreSummary> }) {
  const { c } = useTheme();
  return (
    <View>
      <Card style={{ padding: 0 }} testID="details">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.xs }}>
          <View style={{ width: 48, alignItems: 'flex-end' }}><Avatar person={me} size={22} /></View>
          <View style={{ width: 48, alignItems: 'flex-end' }}><Avatar person={partner} size={22} /></View>
        </View>
        {ROWS.map(([label, k, col]) => (
          <View
            key={k}
            accessible
            accessibilityLabel={`${label}: ${PERSON_NAME[me]} ${scores[me][k]}, ${PERSON_NAME[partner]} ${scores[partner][k]}`}
            style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }}
          >
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c[col], marginRight: space.md }} />
            <Text style={{ flex: 1 }}>{label}</Text>
            <Text variant="bodyStrong" style={{ width: 48, textAlign: 'right', fontVariant: ['tabular-nums'] }} color={c.person[me].main}>{scores[me][k]}</Text>
            <Text variant="bodyStrong" style={{ width: 48, textAlign: 'right', fontVariant: ['tabular-nums'] }} color={c.person[partner].main}>{scores[partner][k]}</Text>
          </View>
        ))}
      </Card>
      <Text variant="caption" tone="faint" style={{ marginTop: space.sm, textAlign: 'center' }}>
        U vaktu 3 · kasnije 2 · naklanjano 1 · džemat +1
      </Text>
    </View>
  );
}

export function WeekHistory({ me, partner, history, wagers }: {
  me: Person; partner: Person; history: WeekResult[]; wagers: Record<string, string>;
}) {
  const { c } = useTheme();
  if (history.length === 0) {
    return <Card sunken><Text tone="muted" style={{ textAlign: 'center' }}>Prva sedmica je u toku. Sretno oboma!</Text></Card>;
  }
  return (
    <Card style={{ padding: 0 }}>
      {history.map((w, i) => (
        <View
          key={w.weekStart}
          style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.md, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: c.line }}
        >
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
  );
}
