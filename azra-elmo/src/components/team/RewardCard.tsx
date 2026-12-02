import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { Easing, FadeIn } from 'react-native-reanimated';
import { Icon } from '../Icon';
import { PressableScale } from '../Pressable';
import { Text } from '../Text';
import { Card } from '../ui';
import { prayersWord, REWARD_IDEAS } from '@/lib/teamUi';
import { useTheme } from '@/theme/ThemeProvider';
import { font, radius, space } from '@/theme/tokens';

/** Shared weekly reward — stored in the same per-week slot the old wager used. */
export function RewardCard({ value, onChange, goalMet, left }: {
  value: string; onChange: (t: string) => void; goalMet: boolean;
  /** prayers still missing to the week's goal */
  left: number;
}) {
  const { c } = useTheme();
  const [draft, setDraft] = useState(value);
  const [editing, setEditing] = useState(false);
  if (!editing && draft !== value) setDraft(value); // follow the partner's edits while not typing
  const commit = () => {
    setEditing(false);
    if (draft.trim() !== value) onChange(draft.trim());
  };

  return (
    <Card style={{ backgroundColor: c.goldSoft, borderColor: goalMet ? c.gold : c.goldSoft }} testID="wager">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.sm }}>
        <Icon name={goalMet ? 'sparkle' : 'gift'} size={18} color={c.gold} strokeWidth={2} />
        <Text variant="overline" color={c.gold} style={{ flex: 1 }}>{goalMet ? 'Zaslužili ste!' : 'Nagrada za tim'}</Text>
      </View>

      {goalMet && (
        <Animated.View entering={FadeIn.duration(360).easing(Easing.out(Easing.cubic))}>
          <Text variant="bodyStrong" style={{ marginBottom: space.xs }}>
            Cilj je ispunjen — vrijeme je za nagradu. 🤍
          </Text>
        </Animated.View>
      )}

      <Text variant="caption" tone="soft">{goalMet ? 'Dogovorili smo:' : 'Kad ispunimo cilj, …'}</Text>
      <TextInput
        testID="wager-input"
        accessibilityLabel="Nagrada kad ispunimo sedmični cilj"
        value={draft}
        onChangeText={setDraft}
        onFocus={() => setEditing(true)}
        onBlur={commit}
        onSubmitEditing={commit}
        placeholder="…čime ćemo se počastiti?"
        placeholderTextColor={c.inkMuted}
        returnKeyType="done"
        maxLength={80}
        style={{ fontFamily: font.display, fontSize: 20, color: c.ink, paddingVertical: 4 }}
      />

      {!value && !editing && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: space.sm }}>
          {REWARD_IDEAS.map((idea) => (
            <PressableScale
              key={idea}
              hapticKind="select"
              accessibilityLabel={`Prijedlog: ${idea}`}
              onPress={() => onChange(idea)}
              style={{ paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: c.surface }}
            >
              <Text variant="caption">{idea}</Text>
            </PressableScale>
          ))}
        </View>
      )}

      {!goalMet && value !== '' && (
        <Text variant="caption" tone="muted" style={{ marginTop: space.sm }}>
          Još {left} {prayersWord(left)} do nagrade.
        </Text>
      )}
    </Card>
  );
}
