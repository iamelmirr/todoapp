import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { PressableScale, haptic } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Toast, useToast } from '@/components/Toast';
import { CoupleCard } from '@/components/today/CoupleCard';
import { HeroCard } from '@/components/today/HeroCard';
import { PrayerRow, SunriseRow } from '@/components/today/PrayerRow';
import { PrayerSheet } from '@/components/today/PrayerSheet';
import { Card, SectionHeader } from '@/components/ui';
import { Celebration, useCelebration } from '@/components/Celebration';
import { TespihCard } from '@/components/tespih/TespihCard';
import { ActivityFeed } from '@/components/today/ActivityFeed';
import { DailyInspiration } from '@/components/today/DailyInspiration';
import { NudgeBanner } from '@/components/today/NudgeBanner';
import { SpecialDayCard } from '@/components/today/SpecialDayCard';
import { useApp, useTimesGetter } from '@/data/store';
import { addDays, dayKey, formatLongDate, parseDay } from '@/lib/dates';
import { formatHijri } from '@/lib/hijri';
import { PERSON_DATIVE, PERSON_NAME, partnerOf, verb } from '@/lib/people';
import { prayerSlots, vakatState, type PrayerSlot } from '@/lib/prayerTimes';
import { dayComplete, logKey, sharedStreak } from '@/lib/scoring';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const ease = Easing.out(Easing.cubic);

export default function Today() {
  const { c } = useTheme();
  const now = useNow();
  const getTimes = useTimesGetter();
  const me = useApp((s) => s.settings.me)!;
  const mode = useApp((s) => s.settings.mode);
  const logs = useApp((s) => s.logs);
  const partnerJoined = useApp((s) => s.partnerJoined);
  const setPrayer = useApp((s) => s.setPrayer);
  const nudge = useApp((s) => s.nudge);
  const partner = partnerOf(me);
  const toast = useToast();
  const celebration = useCelebration();

  const state = useMemo(() => vakatState(now, dayKey(now), getTimes), [now, getTimes]);
  const [offset, setOffset] = useState(0); // 0 = current prayer day, -1 = day before, …
  const viewDay = addDays(state.prayerDay, offset);
  const times = getTimes(viewDay);
  const slots = useMemo(() => prayerSlots(times, getTimes(addDays(viewDay, 1))), [times, getTimes, viewDay]);
  const streak = sharedStreak(logs, state.prayerDay);
  const [open, setOpen] = useState<PrayerSlot | null>(null);
  const bothDone = dayComplete(logs, me, viewDay) && dayComplete(logs, partner, viewDay);

  const currentLog = state.current ? logs[logKey(me, state.current.day, state.current.prayer)] : undefined;
  const currentStatus = currentLog && currentLog.status !== 'missed'
    ? { text: verb(me, 'Klanjao si', 'Klanjala si'), done: true }
    : { text: verb(me, 'Nisi još označio', 'Nisi još označila'), done: false };

  const hour = now.getHours();
  const greeting = hour >= 4 && hour < 11 ? 'Sabah hajrolsun' : hour >= 18 ? 'Akšam hajrolsun' : 'Es-selamu alejkum';

  const openSlot = open ? slots.find((s) => s.prayer === open.prayer && s.day === open.day) ?? open : null;
  const canNudge = openSlot && offset === 0 && state.current?.prayer === openSlot.prayer && partnerJoined;

  return (
    <View style={{ flex: 1 }}>
      <Screen testID="today">
        <Animated.View entering={FadeIn.duration(300)} style={{ marginBottom: space.xl }}>
          <Text variant="caption" tone="muted">{greeting}, {PERSON_NAME[me]}</Text>
          <Text variant="title" accessibilityRole="header" style={{ marginTop: 2 }}>
            {offset === 0 ? 'Danas' : offset === -1 ? 'Jučer' : formatLongDate(viewDay).split(',')[0]}
          </Text>
          <Text variant="label" tone="soft" style={{ marginTop: 4 }}>
            {formatLongDate(viewDay)} <Text variant="label" tone="gold">· {times.hijri ?? formatHijri(parseDay(viewDay))}</Text>
          </Text>
        </Animated.View>

        {offset === 0 && (
          <View style={{ gap: space.md, marginBottom: space.lg }}>
            <SpecialDayCard now={now} />
            <NudgeBanner me={me} current={state.current} onOpen={(slot) => setOpen(slot)} />
          </View>
        )}

        {offset === 0 && (
          <Animated.View entering={FadeInDown.duration(420).easing(ease)}>
            <HeroCard state={state} now={now} approx={times.source === 'calc'} myStatus={currentStatus} />
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(60).duration(420).easing(ease)} style={{ marginTop: space.lg }}>
          <CoupleCard
            logs={logs}
            day={viewDay}
            me={me}
            partner={partner}
            streak={streak}
            partnerLabel={mode === 'local' && partnerJoined ? 'primjer' : !partnerJoined ? 'nije povezan' : undefined}
          />
        </Animated.View>

        {bothDone && (
          <Animated.View entering={FadeInDown.duration(420).easing(ease)} style={{ marginTop: space.lg }}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: c.goldSoft, borderColor: c.goldSoft }} testID="both-done">
              <Icon name="sparkle" size={24} color={c.gold} />
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">MašaAllah, svih pet. Oboje.</Text>
                <Text variant="caption" tone="soft">Neka Allah primi. Niz raste 🤍</Text>
              </View>
            </Card>
          </Animated.View>
        )}

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xxl, marginBottom: space.sm }}>
          <Text variant="overline" tone="muted">Namazi</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <PressableScale
              testID="day-prev"
              accessibilityLabel="Prethodni dan"
              disabled={offset <= -6}
              hapticKind="select"
              onPress={() => setOffset((o) => o - 1)}
              hitSlop={8}
              style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surfaceSunken }}
            >
              <Icon name="chevronLeft" size={18} color={c.ink} />
            </PressableScale>
            {offset !== 0 && (
              <PressableScale testID="day-today" hapticKind="select" onPress={() => setOffset(0)} style={{ paddingHorizontal: space.md, height: 32, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: c.primarySoft }}>
                <Text variant="label" tone="primary">Danas</Text>
              </PressableScale>
            )}
            <PressableScale
              testID="day-next"
              accessibilityLabel="Sljedeći dan"
              disabled={offset >= 0}
              hapticKind="select"
              onPress={() => setOffset((o) => Math.min(0, o + 1))}
              hitSlop={8}
              style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surfaceSunken }}
            >
              <Icon name="chevronRight" size={18} color={c.ink} />
            </PressableScale>
          </View>
        </View>

        <Animated.View key={viewDay} entering={FadeIn.duration(220)} style={{ gap: 2 }}>
          {slots.map((slot, i) => (
            <React.Fragment key={slot.prayer}>
              <PrayerRow
                slot={slot}
                mine={logs[logKey(me, viewDay, slot.prayer)]}
                theirs={logs[logKey(partner, viewDay, slot.prayer)]}
                partner={partner}
                isCurrent={offset === 0 && state.current?.prayer === slot.prayer && state.current.day === slot.day}
                started={now >= slot.start}
                now={now}
                onPress={() => setOpen(slot)}
              />
              {i === 0 && <SunriseRow at={times.sunrise} />}
            </React.Fragment>
          ))}
        </Animated.View>

        {offset === 0 && (
          <>
            <View style={{ marginTop: space.xxl }}>
              <SectionHeader title="Zikr" />
              <TespihCard />
            </View>
            <View style={{ marginTop: space.xxl }}>
              <ActivityFeed me={me} />
            </View>
            <View style={{ marginTop: space.xxl }}>
              <DailyInspiration day={state.prayerDay} />
            </View>
          </>
        )}
      </Screen>
      <Celebration trigger={celebration.trigger} />

      <PrayerSheet
        slot={openSlot}
        mine={openSlot ? logs[logKey(me, openSlot.day, openSlot.prayer)] : undefined}
        theirs={openSlot ? logs[logKey(partner, openSlot.day, openSlot.prayer)] : undefined}
        partner={partner}
        now={now}
        onClose={() => setOpen(null)}
        onSave={(status, jamaah) => {
          if (!openSlot) return;
          const existing = logs[logKey(me, openSlot.day, openSlot.prayer)];
          void setPrayer(openSlot.day, openSlot.prayer, status, jamaah);
          // keep the sheet open when only džemat changed; close on a status pick
          if (!existing || existing.status !== status) {
            setOpen(null);
            const after = useApp.getState().logs;
            const meDone = dayComplete(after, me, openSlot.day);
            if (meDone && dayComplete(after, partner, openSlot.day)) {
              celebration.fire();
              toast.show({ text: 'MašaAllah! Svih pet, oboje 🤍', icon: 'sparkle' });
            } else if (meDone && !existing) {
              celebration.fire();
              toast.show({ text: 'Svih pet danas. Svaka čast! ✨', icon: 'sparkle' });
            } else if (status === 'on_time') toast.show({ text: 'Neka je primljeno 🤍', icon: 'check' });
          }
        }}
        onClear={() => {
          if (!openSlot) return;
          void setPrayer(openSlot.day, openSlot.prayer, null);
          setOpen(null);
        }}
        onNudge={
          canNudge
            ? async () => {
                const r = await nudge(openSlot!.prayer);
                setOpen(null);
                haptic(r === 'sent' ? 'success' : 'light');
                toast.show(
                  r === 'sent'
                    ? { text: `Podsjetnik poslan ${PERSON_DATIVE[partner]} 💚`, icon: 'heart' }
                    : { text: 'Podsjetnik radi kad se povežete preko oblaka', icon: 'cloud' },
                );
              }
            : undefined
        }
      />
      <Toast msg={toast.msg} />
    </View>
  );
}
