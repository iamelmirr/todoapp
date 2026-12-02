import React from 'react';
import { ScrollView, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export function Screen({ title, subtitle, right, children, testID, ...rest }: ScrollViewProps & {
  title?: string; subtitle?: string; right?: React.ReactNode; children: React.ReactNode;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      testID={testID}
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + space.lg, paddingBottom: space.huge, paddingHorizontal: space.xl,
        maxWidth: 640, width: '100%', alignSelf: 'center',
      }}
      showsVerticalScrollIndicator={false}
      {...rest}
    >
      {title && (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: space.xl }}>
          <View style={{ flex: 1 }}>
            {subtitle && <Text variant="overline" tone="gold" style={{ marginBottom: space.xs }}>{subtitle}</Text>}
            <Text variant="title" accessibilityRole="header">{title}</Text>
          </View>
          {right}
        </View>
      )}
      {children}
    </ScrollView>
  );
}
