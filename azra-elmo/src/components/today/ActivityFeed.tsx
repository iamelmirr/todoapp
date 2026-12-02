import { useIsFocused } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, LayoutAnimationConfig, LinearTransition } from 'react-native-reanimated';
import { Icon } from '../Icon';
import { PressableScale } from '../Pressable';
import { Text } from '../Text';
import { Avatar, Card } from '../ui';
import { useApp } from '@/data/store';
import { describeEvent, eventA11y, isUnread, recentEvents, relativeTime } from '@/lib/activity';
import type { ActivityEvent, Person } from '@/lib/types';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const ease = Easing.out(Easing.cubic);
const layout = LinearTransition.duration(260).easing(ease);

/** "Aktivnost" — what the two of you did today and yesterday, newest first. */
export function ActivityFeed({ me, limit = 5 }: { me: Person; limit?: number }) {
  const { c } = useTheme();
  const now = useNow(30_000);
  const events = useApp((s) => s.events);
  const seenAt = useApp((s) => s.settings.seenEventsAt);
  const markEventsSeen = useApp((s) => s.markEventsSeen);
  const focused = useIsFocused();
  const [expanded, setExpanded] = useState(false);

  const recent = useMemo(() => recentEvents(events, now), [events, now]);
  const shown = expanded ? recent : recent.slice(0, limit);
  const unreadCount = recent.filter((e) => isUnread(e, me, seenAt)).length;
  const newestAt = events[0]?.at ?? null;

  // Once the feed has been on screen for a moment, everything in it counts as seen.
  useEffect(() => {
    if (!focused || unreadCount === 0) return;
    const t = setTimeout(() => markEventsSeen(), 1500);
    return () => clearTimeout(t);
  }, [focused, unreadCount, newestAt, markEventsSeen]);

  return (
    <Animated.View testID="activity-feed" layout={layout}>
      <View style={styles.header}>
        <Text variant="overline" tone="muted" accessibilityRole="header">Aktivnost</Text>
        {unreadCount > 0 && (
          <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(400)} style={[styles.newPill, { backgroundColor: c.primarySoft }]}>
            <Text variant="label" tone="primary" style={{ fontSize: 11.5 }}>
              {unreadCount === 1 ? '1 novo' : `${unreadCount} novih`}
            </Text>
          </Animated.View>
        )}
      </View>

      <Animated.View layout={layout}>
        <Card style={{ paddingVertical: space.xs }}>
          {recent.length === 0 ? (
            <View style={styles.empty} accessible accessibilityLabel="Još ništa danas. Prvi namaz počinje priču.">
              <Icon name="heart" size={20} color={c.inkFaint} />
              <Text variant="body" tone="muted" style={{ flex: 1 }}>
                Još ništa danas. Prvi namaz počinje priču 🤍
              </Text>
            </View>
          ) : (
            <LayoutAnimationConfig skipEntering>
              {shown.map((ev, i) => (
                <Row key={ev.id} ev={ev} me={me} now={now} first={i === 0} unread={isUnread(ev, me, seenAt)} />
              ))}
            </LayoutAnimationConfig>
          )}

          {recent.length > limit && (
            <Animated.View layout={layout} style={[styles.moreWrap, { borderTopColor: c.line }]}>
              <PressableScale
                testID="activity-more"
                hapticKind="select"
                accessibilityLabel={expanded ? 'Prikaži manje aktivnosti' : `Prikaži sve aktivnosti, ukupno ${recent.length}`}
                accessibilityState={{ expanded }}
                onPress={() => setExpanded((x) => !x)}
                hitSlop={6}
                style={styles.more}
              >
                <Text variant="label" tone="primary">
                  {expanded ? 'Prikaži manje' : `Prikaži sve (${recent.length})`}
                </Text>
                <View style={{ transform: [{ rotate: expanded ? '-90deg' : '90deg' }] }}>
                  <Icon name="chevronRight" size={15} color={c.primary} strokeWidth={2.2} />
                </View>
              </PressableScale>
            </Animated.View>
          )}
        </Card>
      </Animated.View>
    </Animated.View>
  );
}

function Row({ ev, me, now, first, unread }: {
  ev: ActivityEvent; me: Person; now: Date; first: boolean; unread: boolean;
}) {
  const { c } = useTheme();
  const highlight = ev.kind === 'day_complete' || (ev.kind === 'nudge' && ev.person !== me);
  return (
    <Animated.View
      testID="activity-row"
      entering={FadeInDown.duration(380).easing(ease)}
      exiting={FadeOut.duration(180)}
      layout={layout}
      accessible
      accessibilityLabel={eventA11y(ev, me, now) + (unread ? ', novo' : '')}
      style={[styles.row, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}
    >
      <Avatar person={ev.person} size={28} />
      <Text
        variant={highlight ? 'bodyStrong' : 'body'}
        tone={ev.person === me ? 'soft' : 'ink'}
        style={{ flex: 1, fontSize: 14.5, lineHeight: 20 }}
      >
        {describeEvent(ev, me, now)}
      </Text>
      <View style={styles.meta}>
        {unread && (
          <Animated.View
            exiting={FadeOut.duration(600)}
            style={[styles.dot, { backgroundColor: c.person[ev.person].main }]}
          />
        )}
        <Text variant="caption" tone="faint" style={{ fontVariant: ['tabular-nums'] }}>
          {relativeTime(ev.at, now)}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.sm },
  newPill: { borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3 },
  empty: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: space.xs },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  moreWrap: { borderTopWidth: StyleSheet.hairlineWidth, alignItems: 'center' },
  more: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: space.md, paddingHorizontal: space.lg },
});
