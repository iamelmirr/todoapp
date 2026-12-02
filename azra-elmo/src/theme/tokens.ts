import type { Person } from '@/lib/types';

/**
 * "Nur" palette — warm parchment by day, deep pine-night by dark.
 * One accent (gold) is reserved for moments that matter: the next vakat, wins, streaks.
 * Each person gets their own hue so the shared screens read at a glance.
 */
export interface Palette {
  bg: string;
  bgElevated: string;
  surface: string;
  surfaceSunken: string;
  line: string;
  lineStrong: string;
  ink: string;
  inkSoft: string;
  inkMuted: string;
  inkFaint: string;
  primary: string;
  primaryInk: string; // text on primary
  primarySoft: string;
  gold: string;
  goldSoft: string;
  hero: [string, string]; // gradient for the hero card
  heroInk: string;
  heroInkSoft: string;
  success: string;
  successSoft: string;
  warn: string;
  warnSoft: string;
  danger: string;
  dangerSoft: string;
  qada: string;
  qadaSoft: string;
  person: Record<Person, { main: string; soft: string; ink: string }>;
  heat: [string, string, string, string, string, string];
  overlay: string;
  shadow: string;
}

export const light: Palette = {
  bg: '#F5EFE3',
  bgElevated: '#FBF7EF',
  surface: '#FFFCF6',
  surfaceSunken: '#EEE6D7',
  line: '#E6DCCA',
  lineStrong: '#D3C6AF',
  ink: '#1B2620',
  inkSoft: '#3A4840',
  inkMuted: '#6F7A71',
  inkFaint: '#A3A99F',
  primary: '#1F5C4A',
  primaryInk: '#FBF7EF',
  primarySoft: '#DCE8E1',
  gold: '#B8873A',
  goldSoft: '#F2E4C8',
  hero: ['#1D4B3D', '#12342A'],
  heroInk: '#F7F0E1',
  heroInkSoft: 'rgba(247,240,225,0.66)',
  success: '#2F7A57',
  successSoft: '#DAEDE2',
  warn: '#B7791F',
  warnSoft: '#F6E7C9',
  danger: '#B4533F',
  dangerSoft: '#F4DDD5',
  qada: '#5E6BA8',
  qadaSoft: '#E1E4F3',
  person: {
    azra: { main: '#C0685A', soft: '#F5DFD8', ink: '#FFF8F5' },
    elmo: { main: '#2F7487', soft: '#D6E8EC', ink: '#F4FBFC' },
  },
  heat: ['#ECE4D4', '#D7E3D6', '#B4CFBC', '#87B399', '#4F8D70', '#1F5C4A'],
  overlay: 'rgba(20,28,24,0.42)',
  shadow: '#4A3A1A',
};

export const dark: Palette = {
  bg: '#0D1411',
  bgElevated: '#121B17',
  surface: '#16211C',
  surfaceSunken: '#0A100D',
  line: '#22302A',
  lineStrong: '#31433A',
  ink: '#EEE7D8',
  inkSoft: '#CFC8B8',
  inkMuted: '#8E978D',
  inkFaint: '#5D665E',
  primary: '#7CC4A4',
  primaryInk: '#0D1411',
  primarySoft: '#1C3329',
  gold: '#D9AE62',
  goldSoft: '#3A2F1C',
  hero: ['#1B3D32', '#0F241D'],
  heroInk: '#F3EBDA',
  heroInkSoft: 'rgba(243,235,218,0.62)',
  success: '#6CC59A',
  successSoft: '#18322A',
  warn: '#E2A84B',
  warnSoft: '#3A2E19',
  danger: '#E38A76',
  dangerSoft: '#3A221D',
  qada: '#9BA6E0',
  qadaSoft: '#232843',
  person: {
    azra: { main: '#E3907F', soft: '#3A2522', ink: '#1A0F0C' },
    elmo: { main: '#6DB6C9', soft: '#19323A', ink: '#0B1A1F' },
  },
  heat: ['#18231E', '#1C3A2E', '#245039', '#2F6B4D', '#45906A', '#7CC4A4'],
  overlay: 'rgba(0,0,0,0.6)',
  shadow: '#000000',
};

export const font = {
  display: 'Fraunces_600SemiBold',
  displayRegular: 'Fraunces_400Regular',
  displayItalic: 'Fraunces_400Regular_Italic',
  body: 'Manrope_500Medium',
  bodyRegular: 'Manrope_400Regular',
  bodySemi: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
} as const;

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 48 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

/** Motion: short, ease-out, never bouncy for UI chrome. Springs only for direct manipulation. */
export const motion = {
  fast: 140,
  base: 220,
  slow: 360,
  pressScale: 0.97,
  spring: { damping: 22, stiffness: 260, mass: 0.9 },
  sheetSpring: { damping: 28, stiffness: 300, mass: 1 },
} as const;
