import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing, FadeInDown, FadeOut, LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { BadgeRow } from '@/components/team/BadgeRow';
import { ChallengeCard } from '@/components/team/ChallengeCard';
import { RewardCard } from '@/components/team/RewardCard';
import { DetailsTable, Scoreboard, WeekHistory } from '@/components/team/Scoreboard';
import { TeamRing } from '@/components/team/TeamRing';
import { WeekStrip } from '@/components/team/WeekStrip';
import { Text } from '@/components/Text';
import { SectionHeader, Segmented } from '@/components/ui';
import { useApp, useTimesGetter } from '@/data/store';
import { addDays, dayKey, monthStart, weekStart } from '@/lib/dates';
import { PERSON_NAME, partnerOf, verb } from '@/lib/people';
import { vakatState } from '@/lib/prayerTimes';
import { badges, pastWeeks, scoreRange, sharedStreak, type ScoreSummary } from '@/lib/scoring';
import { teamWeek, weeklyChallenges } from '@/lib/team';
import { fmtRange, weekStripData } from '@/lib/teamUi';
import type { Person } from '@/lib/types';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme/ThemeProvider';
import { motion, space } from '@/theme/tokens';

const ease = Easing.out(Easing.cubic);
type Period = 'week' | 'month';

/** Staggered entrance for each section. */
const enter = (i: number) => FadeInDown.delay(i * 60).duration(380).easing(ease);

export default function Zajedno() {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const now = useNow(60_000);
  const getTimes = useTimesGetter();
  const today = useMemo(() => vakatState(now, dayKey(now), getTimes).prayerDay, [now, getTimes]);
  const me = useApp((s) => s.settings.me)!;
  const logs = useApp((s) => s.logs);
  const dhikr = useApp((s) => s.dhikr);
  const wagers = useApp((s) => s.wagers);
  const setWager = useApp((s) => s.setWager);
  const partner = partnerOf(me);
  const [period, setPeriod] = useState<Period>('week');
  const [open, setOpen] = useState(false);

  const ws = weekStart(today);
  const week = useMemo(() => teamWeek(logs, ws), [logs, ws]);
  const strip = useMemo(() => weekStripData(logs, ws, today), [logs, ws, today]);
  const challenges = useMemo(() => weeklyChallenges(logs, dhikr, ws, today), [logs, dhikr, ws, today]);
  const streak = useMemo(() => sharedStreak(logs, today), [logs, today]);
  const history = useMemo(() => pastWeeks(logs, today, 6), [logs, today]);
  const myBadges = useMemo(() => badges(logs, me, today), [logs, me, today]);
  const goalMet = week.prayed >= week.goal;
  const challengesDone = challenges.filter((ch) => ch.done).length;

  const from = period === 'week' ? ws : monthStart(today);
  const to = period === 'week' ? addDays(from, 6) : addDays(monthStart(addDays(monthStart(today), 32)), -1);
  const scores: Record<Person, ScoreSummary> = {
    azra: scoreRange(logs, 'azra', from, today),
    elmo: scoreRange(logs, 'elmo', from, today),
  };
  const wins: Record<Person, number> = { azra: 0, elmo: 0 };
  for (const w of history) if (w.winner !== 'tie') wins[w.winner]++;
  const behind = scores[me].total < scores[partner].total;

  const chevron = useSharedValue(0);
  useEffect(() => {
    chevron.set(reduced ? (open ? 1 : 0) : withTiming(open ? 1 : 0, { duration: motion.base, easing: ease }));
  }, [open, reduced, chevron]);
  const chevronStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${chevron.value * 90}deg` }] }));
  const layout = reduced ? undefined : LinearTransition.duration(motion.slow).easing(ease);

  return (
    <Screen title="Zajedno" subtitle={`Tim ${PERSON_NAME[me]} & ${PERSON_NAME[partner]}`} testID="zajedno">
      <Animated.View entering={enter(0)}>
        <TeamRing week={week} streak={streak} me={me} partner={partner} range={fmtRange(ws, addDays(ws, 6))} />
      </Animated.View>

      <Animated.View entering={enter(1)} style={{ marginTop: space.xxl }}>
        <SectionHeader title="Naša sedmica" />
        <WeekStrip days={strip} me={me} partner={partner} />
      </Animated.View>

      <Animated.View entering={enter(2)} style={{ marginTop: space.xxl }}>
        <SectionHeader
          title="Izazovi sedmice"
          action={<Text variant="caption" tone={challengesDone ? 'gold' : 'muted'}>{challengesDone}/{challenges.length} ispunjeno</Text>}
        />
        <View style={{ gap: space.sm }}>
          {challenges.map((ch) => <ChallengeCard key={ch.id} challenge={ch} />)}
        </View>
      </Animated.View>

      <Animated.View entering={enter(3)} style={{ marginTop: space.xxl }}>
        <SectionHeader title="Nagrada za tim" />
        <RewardCard
          value={wagers[ws] ?? ''}
          onChange={(t) => void setWager(ws, t)}
          goalMet={goalMet}
          left={Math.max(0, week.goal - week.prayed)}
        />
      </Animated.View>

      <Animated.View entering={enter(4)} style={{ marginTop: space.huge }}>
        <SectionHeader
          title="Ko vodi? (prijateljski)"
          action={history.length > 0 ? (
            <Text variant="caption" tone="muted">{PERSON_NAME[me]} {wins[me]} : {wins[partner]} {PERSON_NAME[partner]}</Text>
          ) : undefined}
        />
        <Segmented
          testID="period"
          options={[{ value: 'week', label: 'Ova sedmica' }, { value: 'month', label: 'Ovaj mjesec' }]}
          value={period}
          onChange={setPeriod}
        />
        <Text variant="caption" tone="muted" style={{ textAlign: 'center', marginTop: space.sm }}>{fmtRange(from, to)}</Text>
        <Animated.View key={period} entering={FadeInDown.duration(380).easing(ease)} style={{ marginTop: space.md }}>
          <Scoreboard me={me} partner={partner} scores={scores} />
        </Animated.View>
        {behind && (
          <Text variant="caption" tone="muted" style={{ textAlign: 'center', marginTop: space.sm }}>
            {verb(me, 'Spreman', 'Spremna')} si za uzvrat? Svaki namaz u vaktu donosi 3 boda.
          </Text>
        )}

        <PressableScale
          testID="details-toggle"
          hapticKind="select"
          scale={0.98}
          accessibilityLabel={open ? 'Sakrij detalje' : 'Prikaži detalje'}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((o) => !o)}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, paddingVertical: space.md, marginTop: space.xs }}
        >
          <Text variant="label" tone="primary">{open ? 'Sakrij detalje' : 'Prikaži detalje'}</Text>
          <Animated.View style={chevronStyle}>
            <Icon name="chevronRight" size={16} color={c.primary} strokeWidth={2.2} />
          </Animated.View>
        </PressableScale>

        {open && (
          <Animated.View
            entering={reduced ? undefined : FadeInDown.duration(320).easing(ease)}
            exiting={reduced ? undefined : FadeOut.duration(180)}
            style={{ gap: space.xxl, marginTop: space.xs }}
          >
            <View>
              <SectionHeader title="Detalji" />
              <DetailsTable me={me} partner={partner} scores={scores} />
            </View>
            <View>
              <SectionHeader title="Prethodne sedmice" />
              <WeekHistory me={me} partner={partner} history={history} wagers={wagers} />
            </View>
          </Animated.View>
        )}
      </Animated.View>

      <Animated.View layout={layout} style={{ marginTop: space.xxl }}>
        <SectionHeader
          title="Bedževi"
          action={<Text variant="caption" tone="muted">{myBadges.filter((b) => b.earned).length}/{myBadges.length}</Text>}
        />
        <BadgeRow badges={myBadges} />
      </Animated.View>
    </Screen>
  );
}
