import React from 'react';
import { View } from 'react-native';
import { Icon } from '../Icon';
import { PressableScale } from '../Pressable';
import { Sheet } from '../Sheet';
import { Text } from '../Text';
import { STATUS_ORDER, statusMeta } from '../status';
import { Avatar, Button, Toggle } from '../ui';
import { formatTime } from '@/lib/dates';
import { PERSON_ACCUSATIVE, PERSON_NAME, PRAYER_NAME } from '@/lib/people';
import { suggestStatus, type PrayerSlot } from '@/lib/prayerTimes';
import type { Person, PrayerLog, PrayerStatus } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';


export function PrayerSheet({ slot, mine, theirs, partner, now, onClose, onSave, onClear, onNudge }: {
  slot: PrayerSlot | null; mine?: PrayerLog; theirs?: PrayerLog; partner: Person; now: Date;
  onClose: () => void;
  onSave: (status: PrayerStatus, jamaah: boolean) => void;
  onClear: () => void;
  onNudge?: () => void;
}) {
  const { c } = useTheme();
  const meta = statusMeta(c);
  const [jamaah, setJamaah] = React.useState(false);
  const [last, setLast] = React.useState<PrayerSlot | null>(slot);
  // keep the last slot so content stays visible while the sheet animates out
  if (slot && slot !== last) {
    setLast(slot);
    setJamaah(mine?.jamaah ?? false);
  }
  const s = slot ?? last; // keep content while the sheet animates out
  if (!s) return null;
  const suggested = suggestStatus(s, now);
  const t = theirs ? meta[theirs.status] : null;

  return (
    <Sheet open={!!slot} onClose={onClose} testID="prayer-sheet">
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: space.lg }}>
        <View>
          <Text variant="title">{PRAYER_NAME[s.prayer]}</Text>
          <Text tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
            {formatTime(s.start)} – {formatTime(s.end)}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: c.surfaceSunken, borderRadius: radius.pill, paddingLeft: 4, paddingRight: space.md, paddingVertical: 4 }}>
          <Avatar person={partner} size={26} />
          <Text variant="label" tone={t ? 'ink' : 'muted'}>{t ? t.label : 'još ne'}</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {STATUS_ORDER.map((st) => {
          const m = meta[st];
          const selected = mine?.status === st;
          return (
            <PressableScale
              key={st}
              testID={`status-${st}`}
              accessibilityLabel={`${m.label}, ${m.hint}`}
              accessibilityState={{ selected }}
              hapticKind={st === 'on_time' ? 'success' : 'medium'}
              onPress={() => onSave(st, st === 'on_time' || st === 'late' ? jamaah : false)}
              style={{
                width: '48.8%', flexGrow: 1, padding: space.lg, borderRadius: radius.lg, gap: space.sm,
                backgroundColor: selected ? m.soft : c.surface,
                borderWidth: 1.5, borderColor: selected ? m.color : c.line,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: m.soft, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={m.icon} size={18} color={m.color} strokeWidth={2.4} />
                </View>
                {st === suggested && !mine && (
                  <Text variant="overline" tone="faint" style={{ fontSize: 9.5 }}>preporuka</Text>
                )}
              </View>
              <View>
                <Text variant="bodyStrong">{m.label}</Text>
                <Text variant="caption" tone="muted">{m.hint}</Text>
              </View>
            </PressableScale>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.lg, padding: space.lg, borderRadius: radius.lg, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }}>
        <Icon name="mosque" size={22} color={c.primary} />
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">U džematu</Text>
          <Text variant="caption" tone="muted">+1 bod · vrijedi 27 puta više</Text>
        </View>
        <Toggle
          testID="jamaah-toggle"
          label="U džematu"
          value={jamaah}
          onChange={(v) => {
            setJamaah(v);
            if (mine && (mine.status === 'on_time' || mine.status === 'late')) onSave(mine.status, v);
          }}
        />
      </View>

      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg }}>
        {onNudge && !theirs && (
          <Button
            testID="nudge"
            label={`Podsjeti ${PERSON_ACCUSATIVE[partner]}`}
            icon="heart"
            variant="secondary"
            onPress={onNudge}
            style={{ flex: 1 }}
          />
        )}
        {mine && (
          <Button testID="clear-status" label="Poništi" variant="ghost" onPress={onClear} style={{ flex: 1 }} />
        )}
      </View>
      {!mine && !onNudge && (
        <Text variant="caption" tone="faint" style={{ textAlign: 'center', marginTop: space.sm }}>
          {PERSON_NAME[partner]} će vidjeti čim označiš 🤍
        </Text>
      )}
    </Sheet>
  );
}
