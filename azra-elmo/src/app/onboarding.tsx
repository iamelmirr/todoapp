import { router } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CityList } from '@/components/CityList';
import { Icon } from '@/components/Icon';
import { PressableScale, haptic } from '@/components/Pressable';
import { Text } from '@/components/Text';
import { Avatar, Button, Card, StarPattern } from '@/components/ui';
import { requestNotificationPermission } from '@/data/notifications';
import { useApp } from '@/data/store';
import { cloudConfigured } from '@/data/supabase';
import { PERSON_NAME, partnerOf } from '@/lib/people';
import type { Person } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { font, radius, space } from '@/theme/tokens';

type Step = 'welcome' | 'who' | 'city' | 'connect' | 'notify';
const STEPS: Step[] = ['welcome', 'who', 'city', 'connect', 'notify'];
const ease = Easing.out(Easing.cubic);

export default function Onboarding() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('welcome');
  const settings = useApp((s) => s.settings);
  const update = useApp((s) => s.updateSettings);
  const go = (s: Step) => setStep(s);
  const idx = STEPS.indexOf(step);

  const finish = async () => {
    await update({ onboarded: true });
    await requestNotificationPermission().catch(() => false);
    void useApp.getState().reschedule();
    haptic('success');
    router.replace('/(tabs)');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flex: 1, paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.lg, paddingHorizontal: space.xl, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        {step !== 'welcome' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space.xl, gap: space.md }}>
            <PressableScale accessibilityLabel="Nazad" onPress={() => go(STEPS[idx - 1])} hitSlop={12} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surfaceSunken }}>
              <Icon name="chevronLeft" size={20} color={c.ink} />
            </PressableScale>
            <View style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
              {STEPS.slice(1).map((s, i) => (
                <View key={s} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < idx ? c.primary : c.line }} />
              ))}
            </View>
          </View>
        )}
        <Animated.View key={step} entering={FadeIn.duration(260).easing(ease)} exiting={FadeOut.duration(120)} style={{ flex: 1 }}>
          {step === 'welcome' && <Welcome onNext={() => go('who')} />}
          {step === 'who' && (
            <Who
              value={settings.me}
              onPick={(p) => {
                void update({ me: p });
                setTimeout(() => go('city'), 220);
              }}
            />
          )}
          {step === 'city' && (
            <View style={{ flex: 1 }}>
              <StepTitle overline="Korak 2 od 4" title="Gdje klanjate?" sub="Za vaktove koristimo zvaničnu vaktiju Islamske zajednice kad je dostupna." />
              <View style={{ flex: 1 }}>
                <CityList value={settings.cityId} onSelect={(id) => void update({ cityId: id })} />
              </View>
              <Button testID="city-next" label="Dalje" onPress={() => go('connect')} style={{ marginTop: space.md }} />
            </View>
          )}
          {step === 'connect' && <Connect onNext={() => go('notify')} />}
          {step === 'notify' && <Notify onFinish={finish} />}
        </Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
}

function StepTitle({ overline, title, sub }: { overline: string; title: string; sub?: string }) {
  return (
    <View style={{ marginBottom: space.xxl }}>
      <Text variant="overline" tone="gold" style={{ marginBottom: space.sm }}>{overline}</Text>
      <Text variant="title">{title}</Text>
      {sub && <Text tone="muted" style={{ marginTop: space.sm }}>{sub}</Text>}
    </View>
  );
}

function Welcome({ onNext }: { onNext: () => void }) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const w = Math.min(width, 560) - space.xl * 2;
  return (
    <View style={{ flex: 1, justifyContent: 'space-between' }}>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Animated.View entering={FadeInDown.duration(600).easing(ease)} accessibilityLabel="Naš namaz — Azra i Elmo" style={{ height: 260, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: c.hero[1], marginBottom: space.xxxl, justifyContent: 'flex-end', padding: space.xxl }}>
          <StarPattern width={w} height={260} color="rgba(217,174,98,0.16)" />
          <View style={{ flexDirection: 'row', marginBottom: space.lg }}>
            <Avatar person="azra" size={48} ring />
            <View style={{ marginLeft: -12 }}><Avatar person="elmo" size={48} ring /></View>
          </View>
          <Text variant="hero" tone="heroInk" style={{ fontSize: 46, lineHeight: 50 }}>
            Azra <Text variant="hero" style={{ fontFamily: font.displayItalic, fontSize: 46, lineHeight: 50 }} color={c.gold}>&</Text> Elmo
          </Text>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(120).duration(600).easing(ease)}>
          <Text variant="overline" tone="muted" style={{ marginBottom: space.sm }}>Naš namaz</Text>
          <Text variant="caption" tone="gold" style={{ fontFamily: font.displayItalic, fontSize: 17, lineHeight: 24, marginBottom: space.sm }}>
            Bismillahir-rahmanir-rahim
          </Text>
          <Text variant="heading" style={{ fontSize: 26, lineHeight: 33 }}>Jedan tim. Pet namaza. Svaki dan.</Text>
          <Text tone="muted" style={{ marginTop: space.md }}>
            Vaktovi za Banoviće, podsjetnici i zajednički ciljevi samo za vas dvoje. Da se podsjećate na dobro, i da dobro postane navika.
          </Text>
        </Animated.View>
      </View>
      <Animated.View entering={FadeInDown.delay(240).duration(600).easing(ease)}>
        <Button testID="welcome-start" label="Počnimo" icon="sparkle" onPress={onNext} />
      </Animated.View>
    </View>
  );
}

function Who({ value, onPick }: { value: Person | null; onPick: (p: Person) => void }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1 }}>
      <StepTitle overline="Korak 1 od 4" title="Ko si ti?" sub="Svako koristi aplikaciju na svom telefonu." />
      <View style={{ gap: space.md }}>
        {(['azra', 'elmo'] as Person[]).map((p, i) => {
          const selected = value === p;
          const col = c.person[p];
          return (
            <Animated.View key={p} entering={FadeInDown.delay(i * 80).duration(420).easing(ease)}>
              <PressableScale
                testID={`who-${p}`}
                hapticKind="medium"
                accessibilityState={{ selected }}
                onPress={() => onPick(p)}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: space.lg, padding: space.xl, borderRadius: radius.lg,
                  backgroundColor: selected ? col.soft : c.surface, borderWidth: 1.5, borderColor: selected ? col.main : c.line,
                }}
              >
                <Avatar person={p} size={56} />
                <View style={{ flex: 1 }}>
                  <Text variant="heading">{PERSON_NAME[p]}</Text>
                  <Text tone="muted" variant="caption">{p === 'azra' ? 'iPhone' : 'Xiaomi'} · par sa {PERSON_NAME[partnerOf(p)] === 'Elmo' ? 'Elmom' : 'Azrom'}</Text>
                </View>
                <Icon name="chevronRight" size={20} color={selected ? col.main : c.inkFaint} />
              </PressableScale>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

function Connect({ onNext }: { onNext: () => void }) {
  const { c } = useTheme();
  const me = useApp((s) => s.settings.me)!;
  const code = useApp((s) => s.settings.coupleCode);
  const createCouple = useApp((s) => s.createCouple);
  const joinCouple = useApp((s) => s.joinCouple);
  const [mode, setMode] = useState<'choose' | 'join'>('choose');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const partner = PERSON_NAME[partnerOf(me)];

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      haptic('success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Nešto nije u redu.');
    } finally {
      setBusy(false);
    }
  };

  if (!cloudConfigured) {
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}>
        <StepTitle overline="Korak 3 od 4" title={`Povezivanje sa ${partner === 'Elmo' ? 'Elmom' : 'Azrom'}`} />
        <Card sunken style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Icon name="cloud" size={20} color={c.gold} />
            <Text variant="bodyStrong">Lokalni režim</Text>
          </View>
          <Text tone="soft">
            Sinhronizacija još nije podešena (Supabase). Sve radi na ovom telefonu, a {partner} je zasad prikazan s primjer-podacima da vidiš kako izgleda.
          </Text>
          <Text tone="muted" variant="caption">Kad podesite oblak, povezujete se kodom u Postavkama, i tvoja historija ide sa tobom.</Text>
        </Card>
        <View style={{ flex: 1 }} />
        <Button testID="connect-next" label="Nastavi" onPress={onNext} style={{ marginTop: space.xl }} />
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <StepTitle overline="Korak 3 od 4" title="Povežite se" sub={`Jedno napravi par, drugo upiše kod. Tada vidite namaze jedno drugog uživo.`} />
      {code ? (
        <Card style={{ alignItems: 'center', gap: space.sm }}>
          <Text variant="overline" tone="muted">Vaš kod</Text>
          <Text testID="couple-code" variant="hero" style={{ letterSpacing: 6 }}>{code}</Text>
          <Text tone="muted" style={{ textAlign: 'center' }}>Pošalji ovaj kod {partner === 'Elmo' ? 'Elmi' : 'Azri'}. Može ga upisati u svakom trenutku.</Text>
        </Card>
      ) : mode === 'choose' ? (
        <View style={{ gap: space.md }}>
          <Button label="Napravi naš par" icon="heart" onPress={() => run(createCouple)} loading={busy} />
          <Button label="Imam kod" icon="link" variant="secondary" onPress={() => setMode('join')} />
        </View>
      ) : (
        <View style={{ gap: space.md }}>
          <TextInput
            value={input}
            onChangeText={(t) => setInput(t.toUpperCase())}
            placeholder="KOD"
            placeholderTextColor={c.inkFaint}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
            style={{ height: 64, borderRadius: radius.md, backgroundColor: c.surface, borderWidth: 1, borderColor: c.lineStrong, textAlign: 'center', fontFamily: font.display, fontSize: 30, letterSpacing: 8, color: c.ink }}
          />
          <Button label="Poveži" onPress={() => run(() => joinCouple(input))} disabled={input.length < 6} loading={busy} />
          <Button label="Nazad" variant="ghost" onPress={() => setMode('choose')} />
        </View>
      )}
      {error && <Text tone="danger" style={{ marginTop: space.md, textAlign: 'center' }}>{error}</Text>}
      <View style={{ flex: 1 }} />
      <Button label={code ? 'Dalje' : 'Preskoči zasad'} variant={code ? 'primary' : 'ghost'} onPress={onNext} style={{ marginTop: space.xl }} />
    </ScrollView>
  );
}

function Notify({ onFinish }: { onFinish: () => void }) {
  const { c } = useTheme();
  const [busy, setBusy] = useState(false);
  const items: { icon: 'bell' | 'clock' | 'heart'; title: string; sub: string }[] = [
    { icon: 'bell', title: 'Kad nastupi vakat', sub: 'Tiha obavijest za svaki namaz' },
    { icon: 'clock', title: 'Prije isteka vakta', sub: '30 min prije, samo ako nisi označio/la' },
    { icon: 'heart', title: 'Od partnera', sub: 'Kad klanja ili te podsjeti' },
  ];
  return (
    <View style={{ flex: 1 }}>
      <StepTitle overline="Korak 4 od 4" title="Podsjetnici" sub="Da nijedan namaz ne prođe neprimijećeno." />
      <View style={{ gap: space.md }}>
        {items.map((it, i) => (
          <Animated.View key={it.title} entering={FadeInDown.delay(i * 70).duration(400).easing(ease)}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={it.icon} size={21} color={c.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{it.title}</Text>
                <Text variant="caption" tone="muted">{it.sub}</Text>
              </View>
            </Card>
          </Animated.View>
        ))}
      </View>
      <View style={{ flex: 1 }} />
      <Button
        testID="notify-finish"
        label="Uključi i počni"
        icon="bell"
        loading={busy}
        onPress={async () => {
          setBusy(true);
          await onFinish();
        }}
      />
    </View>
  );
}
