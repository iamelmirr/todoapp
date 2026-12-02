import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { Icon } from './Icon';
import { PressableScale } from './Pressable';
import { Text } from './Text';
import { CITIES, normalizeName } from '@/lib/cities';
import { useTheme } from '@/theme/ThemeProvider';
import { font, radius, space } from '@/theme/tokens';

export function CityList({ value, onSelect, maxHeight }: {
  value: string; onSelect: (id: string) => void; maxHeight?: number;
}) {
  const { c } = useTheme();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const n = normalizeName(q);
    return n ? CITIES.filter((x) => normalizeName(x.name).includes(n) || normalizeName(x.country).includes(n)) : CITIES;
  }, [q]);
  return (
    <View style={{ maxHeight, flexShrink: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: c.surfaceSunken, borderRadius: radius.md, paddingHorizontal: space.md, marginBottom: space.md }}>
        <Icon name="pin" size={18} color={c.inkMuted} />
        <TextInput
          testID="city-search"
          value={q}
          onChangeText={setQ}
          placeholder="Traži grad…"
          placeholderTextColor={c.inkFaint}
          autoCorrect={false}
          style={{ flex: 1, height: 46, color: c.ink, fontFamily: font.body, fontSize: 15 }}
        />
      </View>
      <FlatList
        data={list}
        keyExtractor={(x) => x.id}
        keyboardShouldPersistTaps="handled"
        style={{ flexShrink: 1 }}
        ItemSeparatorComponent={() => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.line, marginLeft: space.xs }} />}
        renderItem={({ item }) => {
          const selected = item.id === value;
          return (
            <PressableScale
              testID={`city-${item.id}`}
              hapticKind="select"
              scale={0.99}
              accessibilityState={{ selected }}
              onPress={() => onSelect(item.id)}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: space.xs }}
            >
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{item.name}</Text>
                <Text variant="caption" tone="muted">
                  {item.country}{item.vaktija ? ' · zvanična vaktija IZ' : ' · računato'}
                </Text>
              </View>
              {selected && (
                <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="check" size={16} color={c.primaryInk} strokeWidth={2.4} />
                </View>
              )}
            </PressableScale>
          );
        }}
      />
    </View>
  );
}
