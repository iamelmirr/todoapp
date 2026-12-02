import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

export type IconName =
  | 'home' | 'trophy' | 'chart' | 'settings' | 'check' | 'clock' | 'repeat' | 'x' | 'flame'
  | 'bell' | 'bellOff' | 'users' | 'mosque' | 'chevronRight' | 'chevronLeft' | 'sun' | 'moon'
  | 'sunrise' | 'sparkle' | 'minus' | 'plus' | 'edit' | 'pin' | 'link' | 'copy' | 'cloud' | 'heart'
  | 'beads' | 'gift' | 'book' | 'target' | 'bolt' | 'quote' | 'reset' | 'calendar' | 'activity' | 'star';

const paths: Record<IconName, (c: string) => React.ReactNode> = {
  home: (c) => <Path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1v-8.5Z" stroke={c} />,
  trophy: (c) => (
    <>
      <Path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" stroke={c} />
      <Path d="M8 6H5.5a.5.5 0 0 0-.5.5V7a3 3 0 0 0 3 3M16 6h2.5a.5.5 0 0 1 .5.5V7a3 3 0 0 1-3 3M12 13v3.5M8.5 20h7M9.5 20c0-2 1-3.5 2.5-3.5s2.5 1.5 2.5 3.5" stroke={c} />
    </>
  ),
  chart: (c) => <Path d="M5 20V11M12 20V5M19 20v-6" stroke={c} />,
  settings: (c) => (
    <>
      <Path d="M4 7h9M17 7h3M4 17h3M11 17h9" stroke={c} />
      <Circle cx="15" cy="7" r="2" stroke={c} />
      <Circle cx="9" cy="17" r="2" stroke={c} />
    </>
  ),
  check: (c) => <Path d="m5 12.5 4.5 4.5L19 7.5" stroke={c} />,
  clock: (c) => (
    <>
      <Circle cx="12" cy="12" r="8" stroke={c} />
      <Path d="M12 7.5V12l3 2" stroke={c} />
    </>
  ),
  repeat: (c) => <Path d="M5 11a6 6 0 0 1 10.5-4L18 9.5M18 5v4.5h-4.5M19 13a6 6 0 0 1-10.5 4L6 14.5M6 19v-4.5h4.5" stroke={c} />,
  x: (c) => <Path d="M7 7l10 10M17 7 7 17" stroke={c} />,
  flame: (c) => (
    <Path d="M12 21c3.6 0 6-2.4 6-5.7 0-3.6-2.6-5.5-3.6-8.8-.2-.7-1-.9-1.4-.3C11.8 8 11.5 9.6 11.6 11c-1-.8-1.6-1.9-1.8-3-.1-.6-.9-.8-1.2-.2C7.3 9.9 6 12.4 6 15.3 6 18.6 8.4 21 12 21Z" stroke={c} />
  ),
  bell: (c) => <Path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16ZM10 20.5a2.2 2.2 0 0 0 4 0" stroke={c} />,
  bellOff: (c) => <Path d="M8.2 5.7A6 6 0 0 1 18 11v4M6 11v5l-1.5 2H16M10 20.5a2.2 2.2 0 0 0 4 0M4 4l16 16" stroke={c} />,
  users: (c) => (
    <>
      <Circle cx="9" cy="8.5" r="3.2" stroke={c} />
      <Path d="M3.5 19.5c.6-3 2.8-5 5.5-5s4.9 2 5.5 5M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 14.8c1.6.7 2.7 2.4 3 4.7" stroke={c} />
    </>
  ),
  mosque: (c) => (
    <Path d="M12 3.5v1.5M7 11c0-2.8 2.2-4.5 5-6 2.8 1.5 5 3.2 5 6M5.5 20.5V11h13v9.5M3.5 20.5h17M10.5 20.5v-3a1.5 1.5 0 0 1 3 0v3M3 20.5V9.5l1-1.5 1 1.5" stroke={c} />
  ),
  chevronRight: (c) => <Path d="m10 6 6 6-6 6" stroke={c} />,
  chevronLeft: (c) => <Path d="m14 6-6 6 6 6" stroke={c} />,
  sun: (c) => (
    <>
      <Circle cx="12" cy="12" r="3.8" stroke={c} />
      <Path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" stroke={c} />
    </>
  ),
  moon: (c) => <Path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z" stroke={c} />,
  sunrise: (c) => <Path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v5M9.5 6.5 12 4l2.5 2.5M4.5 13.5 6 14.5M19.5 13.5 18 14.5M3 21h18" stroke={c} />,
  sparkle: (c) => <Path d="M12 3.5c.6 4.4 2.4 6.6 7.5 8.5-5.1 1.9-6.9 4.1-7.5 8.5-.6-4.4-2.4-6.6-7.5-8.5 5.1-1.9 6.9-4.1 7.5-8.5Z" stroke={c} />,
  minus: (c) => <Path d="M6 12h12" stroke={c} />,
  plus: (c) => <Path d="M12 6v12M6 12h12" stroke={c} />,
  edit: (c) => <Path d="M14.5 5.5 18.5 9.5M4.5 19.5l1-4.5L15.8 4.7a1.4 1.4 0 0 1 2 0l1.5 1.5a1.4 1.4 0 0 1 0 2L9 18.5l-4.5 1Z" stroke={c} />,
  pin: (c) => (
    <>
      <Path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11Z" stroke={c} />
      <Circle cx="12" cy="10" r="2.3" stroke={c} />
    </>
  ),
  link: (c) => <Path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" stroke={c} />,
  copy: (c) => <Path d="M9 9h10v11H9zM15 9V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h4" stroke={c} />,
  cloud: (c) => <Path d="M7.5 18.5a4.5 4.5 0 0 1-.4-9 6 6 0 0 1 11.4 1.6 3.8 3.8 0 0 1-.5 7.4H7.5Z" stroke={c} />,
  beads: (c) => (
    <>
      <Circle cx="12" cy="4.5" r="1.6" stroke={c} />
      <Circle cx="17.3" cy="6.7" r="1.6" stroke={c} />
      <Circle cx="19.5" cy="12" r="1.6" stroke={c} />
      <Circle cx="17.3" cy="17.3" r="1.6" stroke={c} />
      <Circle cx="6.7" cy="6.7" r="1.6" stroke={c} />
      <Circle cx="4.5" cy="12" r="1.6" stroke={c} />
      <Circle cx="6.7" cy="17.3" r="1.6" stroke={c} />
      <Path d="M12 17v4.5M10.5 21.5h3" stroke={c} />
    </>
  ),
  gift: (c) => <Path d="M4 9.5h16V13H4zM5.5 13v7h13v-7M12 9.5V20M12 9.5S10.8 5 8.4 5a2 2 0 0 0 0 4.5H12Zm0 0S13.2 5 15.6 5a2 2 0 0 1 0 4.5H12Z" stroke={c} />,
  book: (c) => <Path d="M12 6.5C10 5 7.5 4.5 4.5 4.8v13.5c3-.3 5.5.2 7.5 1.7 2-1.5 4.5-2 7.5-1.7V4.8c-3-.3-5.5.2-7.5 1.7ZM12 6.5V20" stroke={c} />,
  target: (c) => (
    <>
      <Circle cx="12" cy="12" r="8" stroke={c} />
      <Circle cx="12" cy="12" r="4.5" stroke={c} />
      <Circle cx="12" cy="12" r="1.2" stroke={c} />
    </>
  ),
  bolt: (c) => <Path d="M13 3.5 5.5 13.5H12l-1 7 7.5-10H12l1-7Z" stroke={c} />,
  quote: (c) => <Path d="M5 17.5c0-4 1.3-7.5 4.5-9.5M5 13h3.5v4.5H5zM13.5 17.5c0-4 1.3-7.5 4.5-9.5M13.5 13H17v4.5h-3.5z" stroke={c} />,
  reset: (c) => <Path d="M5 12a7 7 0 1 0 2.1-5M5 4.5V9h4.5" stroke={c} />,
  calendar: (c) => <Path d="M5 6.5h14v13H5zM5 10.5h14M9 4v4M15 4v4" stroke={c} />,
  activity: (c) => <Path d="M3.5 12h3.5l2.5-6 5 12 2.5-6h3.5" stroke={c} />,
  star: (c) => <Path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6L12 4Z" stroke={c} />,
  heart: (c) => <Path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20Z" stroke={c} />,
};

export function Icon({ name, size = 22, color, strokeWidth = 1.8 }: {
  name: IconName; size?: number; color: string; strokeWidth?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {paths[name](color)}
    </Svg>
  );
}
