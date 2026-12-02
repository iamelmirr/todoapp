import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet, TextInput, View } from 'react-native';
import { CityList } from '@/components/CityList';
import { Icon, type IconName } from '@/components/Icon';
import { PressableScale, haptic } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { Avatar, Button, Card, SectionHeader, Segmented, Toggle } from '@/components/ui';
import { notificationPermission, requestNotificationPermission } from '@/data/notifications';
import { useApp, useTimesGetter } from '@/data/store';
import { cloudConfigured } from '@/data/supabase';
import { findCity } from '@/lib/cities';
import { dayKey } from '@/lib/dates';
import { PERSON_ACCUSATIVE, PERSON_NAME, PRAYER_NAME, partnerOf } from '@/lib/people';
import type { PrayerKey, ThemePref } from '@/lib/types';
import { PRAYERS } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { font, radius, space } from '@/theme/tokens';

export default function SettingsScreen() {
  const { c } = useTheme();
  const settings = useApp((s) => s.settings);
  const update = useApp((s) => s.updateSettings);
  const partnerJoined = useApp((s) => s.partnerJoined);
  const sync = useApp((s) => s.sync);
  const getTimes = useTimesGetter();
  const me = settings.me!;
  const partner = partnerOf(me);
  const city = findCity(settings.cityId);
  const source = getTimes(dayKey(new Date())).source;
  const [citySheet, setCitySheet] = useState(false);
  const [connectSheet, setConnectSheet] = useState(false);
  const [perm, setPerm] = useState<string>('undetermined');

  useEffect(() => {
    void notificationPermission().then(setPerm);
  }, []);

  const setAdhan = (p: PrayerKey, v: boolean) =>
    void update({ notif: { ...settings.notif, adhan: { ...settings.notif.adhan, [p]: v } } });

  const reset = () => {
    const go = async () => {
      await useApp.getState().resetAll();
      router.replace('/onboarding');
    };
    const msg = 'Ovo briše sve podatke na ovom telefonu. Podaci u oblaku ostaju.';
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(msg)) void go();
    } else {
      Alert.alert('Početi ispočetka?', msg, [
        { text: 'Odustani', style: 'cancel' },
        { text: 'Obriši', style: 'destructive', onPress: () => void go() },
      ]);
    }
  };

  return (
    <Screen title="Postavke" testID="settings">
      {/* profile / pairing */}
      <Card style={{ gap: space.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flexDirection: 'row' }}>
            <Avatar person={me} size={44} ring />
            <View style={{ marginLeft: -10, opacity: partnerJoined ? 1 : 0.35 }}><Avatar person={partner} size={44} ring /></View>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="heading" style={{ fontSize: 20 }}>{PERSON_NAME[me]} & {PERSON_NAME[partner]}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: settings.mode === 'cloud' ? (sync === 'error' ? c.danger : c.success) : c.gold }} />
              <Text variant="caption" tone="muted" testID="mode-label">
                {settings.mode === 'cloud'
                  ? sync === 'error' ? 'Greška u sinhronizaciji' : partnerJoined ? 'Povezani · sinhronizacija uživo' : 'Čeka se partner'
                  : 'Lokalni režim'}
              </Text>
            </View>
          </View>
        </View>
        {settings.mode === 'cloud' && settings.coupleCode ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.surfaceSunken, borderRadius: radius.md, padding: space.md }}>
            <Text variant="caption" tone="muted">Kod para</Text>
            <Text selectable style={{ fontFamily: font.display, fontSize: 22, letterSpacing: 4, color: c.ink }}>{settings.coupleCode}</Text>
          </View>
        ) : cloudConfigured ? (
          <Button label="Poveži se" icon="link" onPress={() => setConnectSheet(true)} />
        ) : (
          <View style={{ gap: space.md }}>
            <Text variant="caption" tone="muted">
              Za sinhronizaciju između telefona treba podesiti Supabase (upute u README.md). Do tada sve ostaje na ovom telefonu.
            </Text>
            <Row icon="users" title={`Primjer-podaci za ${PERSON_ACCUSATIVE[partner]}`} sub="Prikaži kako izgleda sa partnerom">
              <Toggle testID="demo-toggle" label="Primjer-podaci" value={settings.demoPartner} onChange={(v) => void update({ demoPartner: v })} />
            </Row>
          </View>
        )}
      </Card>

      <View style={{ marginTop: space.xxl }}>
        <SectionHeader title="Vaktija" />
        <Card style={{ padding: 0 }}>
          <PressableScale testID="city-row" scale={0.99} hapticKind="select" onPress={() => setCitySheet(true)} style={{ padding: space.lg }}>
            <Row icon="pin" title={city.name} sub={source === 'vaktija' ? 'Zvanična vaktija IZ BiH (vaktija.ba)' : city.vaktija ? 'Računato · vaktija.ba nije dostupna' : 'Računato astronomski'}>
              <Icon name="chevronRight" size={18} color={c.inkFaint} />
            </Row>
          </PressableScale>
        </Card>
      </View>

      <View style={{ marginTop: space.xxl }}>
        <SectionHeader title="Obavijesti" />
        {perm !== 'granted' && Platform.OS !== 'web' && (
          <Card style={{ marginBottom: space.md, backgroundColor: c.warnSoft, borderColor: c.warnSoft, gap: space.md }}>
            <Text variant="bodyStrong">Obavijesti su isključene</Text>
            <Text variant="caption" tone="soft">Bez njih nema podsjetnika za vaktove.</Text>
            <Button label="Uključi" variant="secondary" icon="bell" onPress={async () => {
              const ok = await requestNotificationPermission();
              setPerm(ok ? 'granted' : 'denied');
              if (ok) void useApp.getState().reschedule();
            }} />
          </Card>
        )}
        <Card style={{ padding: 0 }}>
          {PRAYERS.map((p, i) => (
            <View key={p} style={[styles.row, { borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: c.line }]}>
              <Text style={{ flex: 1 }} variant="bodyStrong">{PRAYER_NAME[p]}</Text>
              <Text variant="caption" tone="muted" style={{ marginRight: space.md }}>kad nastupi</Text>
              <Toggle testID={`adhan-${p}`} label={`Obavijest za ${PRAYER_NAME[p]}`} value={settings.notif.adhan[p]} onChange={(v) => setAdhan(p, v)} />
            </View>
          ))}
        </Card>
        <Card style={{ marginTop: space.md, gap: space.md }}>
          <Row icon="clock" title="Podsjetnik prije isteka vakta" sub="Samo ako namaz još nije označen" />
          <Segmented
            testID="reminder"
            options={[{ value: '0', label: 'Isklj.' }, { value: '15', label: '15 min' }, { value: '30', label: '30 min' }, { value: '45', label: '45 min' }]}
            value={String(settings.notif.reminderBefore)}
            onChange={(v) => void update({ notif: { ...settings.notif, reminderBefore: Number(v) } })}
          />
        </Card>
        <Card style={{ marginTop: space.md }}>
          <Row icon="heart" title={`Obavijesti od ${PERSON_NAME[partner] === 'Elmo' ? 'Elme' : 'Azre'}`} sub="Kad klanja ili te podsjeti (u oblak režimu)">
            <Toggle label="Obavijest od partnera" value={settings.notif.partnerActivity} onChange={(v) => void update({ notif: { ...settings.notif, partnerActivity: v } })} />
          </Row>
        </Card>
      </View>

      <View style={{ marginTop: space.xxl }}>
        <SectionHeader title="Izgled" />
        <Segmented<ThemePref>
          testID="theme"
          options={[{ value: 'system', label: 'Sistem' }, { value: 'light', label: 'Svijetla' }, { value: 'dark', label: 'Tamna' }]}
          value={settings.theme}
          onChange={(v) => void update({ theme: v })}
        />
      </View>

      <View style={{ marginTop: space.huge, alignItems: 'center', gap: space.md }}>
        <Text variant="caption" tone="faint" style={{ textAlign: 'center' }}>
          „Natječite se u dobru.“ — Kur’an, 2:148
        </Text>
        <Button label="Počni ispočetka" variant="ghost" onPress={reset} testID="reset" />
      </View>

      <Sheet open={citySheet} onClose={() => setCitySheet(false)}>
        <Text variant="heading" style={{ marginBottom: space.md }}>Grad</Text>
        <CityList
          value={settings.cityId}
          maxHeight={420}
          onSelect={(id) => {
            void update({ cityId: id });
            haptic('success');
            setCitySheet(false);
          }}
        />
      </Sheet>
      <ConnectSheet open={connectSheet} onClose={() => setConnectSheet(false)} />
    </Screen>
  );
}

function Row({ icon, title, sub, children }: { icon: IconName; title: string; sub?: string; children?: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={18} color={c.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{title}</Text>
        {sub && <Text variant="caption" tone="muted">{sub}</Text>}
      </View>
      {children}
    </View>
  );
}

function ConnectSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const createCouple = useApp((s) => s.createCouple);
  const joinCouple = useApp((s) => s.joinCouple);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      haptic('success');
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Nešto nije u redu.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet open={open} onClose={onClose}>
      <Text variant="heading">Povežite se</Text>
      <Text tone="muted" style={{ marginTop: space.xs, marginBottom: space.lg }}>Jedno napravi par, drugo upiše kod. Tvoja historija ide sa tobom.</Text>
      <Button label="Napravi naš par" icon="heart" onPress={() => run(createCouple)} loading={busy} />
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
        <TextInput
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase())}
          placeholder="KOD"
          placeholderTextColor={c.inkFaint}
          autoCapitalize="characters"
          maxLength={6}
          style={{ flex: 1, height: 54, borderRadius: radius.pill, backgroundColor: c.surface, borderWidth: 1, borderColor: c.lineStrong, textAlign: 'center', fontFamily: font.display, fontSize: 22, letterSpacing: 6, color: c.ink }}
        />
        <Button label="Poveži" variant="secondary" onPress={() => run(() => joinCouple(code))} disabled={code.length < 6 || busy} />
      </View>
      {error && <Text tone="danger" style={{ marginTop: space.md, textAlign: 'center' }}>{error}</Text>}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.md },
});
