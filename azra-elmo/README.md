# Azra & Elmo 🤍

Aplikacija samo za vas dvoje: vaktovi, podsjetnici, praćenje namaza i blago takmičenje u dobru.
Radi na **iPhoneu** (Azra) i **Androidu / Xiaomi** (Elmo) iz istog koda (Expo / React Native).

| Dobrodošlica | Danas | Označavanje | Takmičenje |
|---|---|---|---|
| ![](docs/screenshots/01-welcome.png) | ![](docs/screenshots/04-today.png) | ![](docs/screenshots/05-sheet.png) | ![](docs/screenshots/06-competition.png) |

| Statistika | Postavke | Tamna tema | Mali ekran |
|---|---|---|---|
| ![](docs/screenshots/07-stats.png) | ![](docs/screenshots/08-settings.png) | ![](docs/screenshots/09-today-dark.png) | ![](docs/screenshots/10-today-azra-dark-small.png) |

## Šta sve ima

**Danas**
- Kartica sa sljedećim namazom: odbrojavanje, trenutni vakat i traka koliko je vakta prošlo.
- Vas dvoje jedno do drugog: 5 crtica za svakog i **zajednički niz** 🔥 (dani kad ste OBOJE klanjali svih 5).
- Označavanje jednim dodirom: **U vaktu** (+3), **Kasnije** (pred kraj vakta, +2), **Naklanjano** (nakon isteka, +1), **Propušteno** (ide u kaza). Uz to **u džematu** (+1).
- Aplikacija sama predloži status prema tome kad označavaš.
- Ne može se označiti namaz čiji vakat još nije nastupio.
- Možeš se vratiti do 6 dana unazad ako si zaboravio/la označiti.
- **Podsjeti partnera** 💚: kad drugi nije klanjao trenutni namaz, pošalješ mu push obavijest.
- Kad oboje klanjate svih 5: „MašaAllah, svih pet. Oboje.“

**Takmičenje**
- Rezultat za sedmicu ili mjesec, s animiranom trakom ko vodi.
- **Okladica sedmice** (kafa, večera, film…), zajednička za oboje.
- Detalji po kategorijama, 7 bedževa (Sabahlija, Puna sedmica, Ruku pod ruku, Džematlija…) i historija prethodnih sedmica s pobjednicima.

**Statistika**
- Procenat klanjanih i namaza u vaktu, lični niz, mapa 17 sedmica i statistika po namazima („najčešće kasni“).
- **Kaza brojač**: propušteni namazi se dodaju sami, a ti ih smanjuješ kad naklanjaš.

**Obavijesti**
- Kad nastupi vakat (može se uključiti ili isključiti za svaki namaz posebno).
- Podsjetnik 15, 30 ili 45 min prije isteka vakta, **samo ako još nisi označio/la**.
- Kad partner klanja ili te podsjeti.

**Vaktovi**
- Zvanična vaktija IZ BiH (vaktija.ba) za 29 gradova u BiH i Sandžaku. Keširaju se 14 dana unaprijed, pa rade i offline.
- Za ostale gradove, ili kad nema interneta, vaktovi se računaju astronomski i označeni su kao „približno“.
- Hidžretski datum.

**Dizajn**
- Fraunces + Manrope fontovi, topla „pergament“ paleta po danu i duboka zelena po noći, zlato samo za ono što je bitno, i diskretni geometrijski uzorak (rub el hizb).
- Animacije su kratke i ease-out, bez pretjerivanja: blago smanjenje na dodir, bottom sheet koji se povuče prstom, haptika.
- Poštuje „Reduce motion“, svijetlu i tamnu temu i accessibility labele.

---

## Pokretanje (za razvoj)

```bash
cd azra-elmo
npm install
npx expo start
```

Skeniraj QR kod aplikacijom **Expo Go** (iPhone: App Store, Android: Play Store). Telefon i računar moraju biti na istoj mreži (ili koristi `npx expo start --tunnel`).

## Povezivanje dva telefona (Supabase, besplatno)

Bez ovoga aplikacija radi u **lokalnom režimu**: sve ostaje na telefonu, a partner je prikazan s primjer-podacima.

1. Napravi besplatan projekat na [supabase.com](https://supabase.com).
2. **SQL Editor** → zalijepi i pokreni [`supabase/schema.sql`](supabase/schema.sql).
3. **Authentication → Sign In / Providers** → uključi **Allow anonymous sign-ins**.
4. **Project Settings → API**: kopiraj URL i `anon` ključ u fajl `.env` (vidi `.env.example`):
   ```
   EXPO_PUBLIC_SUPABASE_URL=...
   EXPO_PUBLIC_SUPABASE_ANON_KEY=...
   ```
5. U aplikaciji: jedno od vas klikne **Napravi naš par** i dobije kod od 6 znakova. Drugo upiše taj kod.

Kod služi i za vraćanje: na novom telefonu ili nakon reinstalacije upišeš isti kod, izabereš sebe i sva historija se vrati.
Svako može mijenjati samo svoje namaze (Row Level Security), a okladica je zajednička.

## Push obavijesti od partnera

„Podsjeti Azru“ i „Elmo je klanjao podne“ koriste Expo push servis. Za to treba EAS projekat:

```bash
npm i -g eas-cli
eas login
eas init          # upiše projectId u app.json
```

## Instalacija na telefone

**Elmo (Xiaomi / Android):** besplatno
```bash
eas build -p android --profile preview
```
Dobiješ link za `.apk`, otvoriš ga na telefonu i instaliraš.
> Xiaomi/MIUI: Postavke → Aplikacije → Azra & Elmo → **Ušteda baterije: Bez ograničenja** i uključi **Autostart**, inače MIUI zna zakasniti s obavijestima.

**Azra (iPhone):** Apple ne dozvoljava instalaciju bez potpisa, pa su opcije:
1. **Apple Developer račun (99 $/god)** → `eas build -p ios --profile preview` (ad-hoc), ili `--profile production` pa `eas submit` na **TestFlight**. Najstabilnije: prava aplikacija sa svim obavijestima.
2. **Besplatno, Expo Go:** dok Elmo drži `npx expo start --tunnel` upaljenim, Azra otvori aplikaciju kroz Expo Go. Dobro za probu, ali ne radi bez računara.

## Testovi

```bash
npm run typecheck       # TypeScript
npx expo lint           # ESLint
npm test                # unit testovi (vaktovi, bodovanje, nizovi, obavijesti, hidžra…)
npm run export:web && npm run test:e2e        # E2E u browseru (iPhone veličina) kroz cijelu aplikaciju
SHOTS=1 npm run test:e2e                        # + screenshotovi u docs/screenshots
```

## Struktura

```
src/app/            ekrani (Expo Router): onboarding, (tabs)/index|takmicenje|statistika|postavke
src/components/     UI: Sheet, PressableScale, Segmented, Toggle, ikone, kartice za „Danas“
src/lib/            čista logika (testirana): vaktovi, bodovi, nizovi, bedževi, plan obavijesti, hidžra
src/data/           store (zustand), lokalni i Supabase backend, vaktija.ba keš, obavijesti
src/theme/          dizajn tokeni (boje, fontovi, razmaci, animacije)
supabase/schema.sql baza + RLS + funkcije za uparivanje
scripts/            generator ikone
```

> „I natječite se u dobru.“ (Kur’an, 2:148)
