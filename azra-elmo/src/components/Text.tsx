import React from 'react';
import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';

type Variant =
  | 'hero' // big display numbers
  | 'title' // screen titles
  | 'heading'
  | 'subheading'
  | 'body'
  | 'bodyStrong'
  | 'label'
  | 'caption'
  | 'overline'
  | 'number';

const variants: Record<Variant, TextStyle> = {
  hero: { fontFamily: font.display, fontSize: 56, lineHeight: 60, letterSpacing: -1.5 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
  heading: { fontFamily: font.display, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  subheading: { fontFamily: font.bodySemi, fontSize: 17, lineHeight: 22, letterSpacing: -0.1 },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: font.bodySemi, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: font.bodySemi, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: font.body, fontSize: 12.5, lineHeight: 17 },
  overline: { fontFamily: font.bodyBold, fontSize: 11, lineHeight: 14, letterSpacing: 1.2, textTransform: 'uppercase' },
  number: { fontFamily: font.display, fontSize: 28, lineHeight: 32, letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
};

export type Tone = 'ink' | 'soft' | 'muted' | 'faint' | 'primary' | 'gold' | 'heroInk' | 'heroSoft' | 'danger' | 'success';

export function Text({
  variant = 'body', tone = 'ink', color, style, ...rest
}: TextProps & { variant?: Variant; tone?: Tone; color?: string }) {
  const { c } = useTheme();
  const tones: Record<Tone, string> = {
    ink: c.ink, soft: c.inkSoft, muted: c.inkMuted, faint: c.inkFaint, primary: c.primary, gold: c.gold,
    heroInk: c.heroInk, heroSoft: c.heroInkSoft, danger: c.danger, success: c.success,
  };
  return <RNText {...rest} style={[variants[variant], { color: color ?? tones[tone] }, style]} />;
}
