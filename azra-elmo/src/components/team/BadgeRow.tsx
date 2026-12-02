import React from 'react';
import { ScrollView, View } from 'react-native';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { Card, ProgressRing } from '../ui';
import type { Badge } from '@/lib/scoring';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** Horizontal, edge-to-edge row of badge rings. */
export function BadgeRow({ badges }: { badges: Badge[] }) {
  const { c } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -space.xl }}
      contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.sm }}
    >
      {badges.map((b) => (
        <Card key={b.id} testID={`badge-${b.id}`} style={{ width: 132, padding: space.md, alignItems: 'center', opacity: b.earned ? 1 : 0.88 }}>
          <View
            accessible
            accessibilityLabel={`${b.title}: ${b.description}. ${b.earned ? 'Osvojeno' : `${Math.round(b.progress * 100)} posto`}`}
            style={{ alignItems: 'center' }}
          >
            <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ position: 'absolute' }}>
                <ProgressRing size={52} stroke={3.5} progress={b.progress} color={b.earned ? c.gold : c.primary} track={c.line} />
              </View>
              <Icon name={b.earned ? 'sparkle' : 'trophy'} size={20} color={b.earned ? c.gold : c.inkFaint} />
            </View>
            <Text variant="label" numberOfLines={1} style={{ marginTop: space.sm, textAlign: 'center' }}>{b.title}</Text>
            <Text variant="caption" tone="muted" numberOfLines={2} style={{ fontSize: 11.5, lineHeight: 15, minHeight: 30, textAlign: 'center' }}>{b.description}</Text>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
