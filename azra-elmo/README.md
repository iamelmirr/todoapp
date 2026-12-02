# Naš namaz 🤍

Aplikacija samo za Azru i Elmu: vaktovi za Banoviće, podsjetnici, zajednički ciljevi i blago takmičenje u dobru.
Radi na **iPhoneu** (Azra) i na **Androidu / Xiaomi** (Elmo) iz istog koda (Expo / React Native). **Sve je besplatno.**

| Dobrodošlica | Danas | Označavanje | Zajedno |
|---|---|---|---|
| ![](docs/screenshots/01-welcome.png) | ![](docs/screenshots/04-today.png) | ![](docs/screenshots/05-sheet.png) | ![](docs/screenshots/06-zajedno.png) |

| Tespih | Statistika | Tamna tema | Mali ekran |
|---|---|---|---|
| ![](docs/screenshots/11-tespih.png) | ![](docs/screenshots/07-stats.png) | ![](docs/screenshots/09-today-dark.png) | ![](docs/screenshots/10-today-azra-dark-small.png) |

## Šta sve ima

**Danas**
- Kartica sa sljedećim namazom: odbrojavanje, trenutni vakat i traka koliko je vakta prošlo.
- Vas dvoje jedno do drugog i **zajednički niz** 🔥 (dani kad ste oboje klanjali svih 5).
- Označavanje jednim dodirom: **U vaktu** (+3), **Kasnije** (+2), **Naklanjano** (+1), **Propušteno** (ide u kaza), plus **u džematu** (+1). Aplikacija sama predloži status.
- **Aktivnost uživo**: „Azra je klanjala podne u džematu 🕌“, „Elmo te podsjeća: ikindija još čeka 💚“.
- Ajet ili hadis dana, Džuma, Ramazan, bijeli dani i bajrami.
- Ulaz u tespih i do 6 dana unazad za zaboravljene oznake.

**Zajedno** (najviše o timu, malo i o takmičenju)
- Zajednički cilj sedmice: **70 namaza** (vas dvoje, svih pet, svaki dan) s animiranim prstenom.
- Pregled sedmice po danima i **3 timska izazova** koja se mijenjaju svake sedmice (Sabah zajedno, Puni dani, Džematlije, Salavati…).
- **Nagrada za tim**: „Kad ispunimo cilj, idemo na baklavu 🍯“.
- „Ko vodi?“: prijateljski rezultat za sedmicu ili mjesec, detalji, historija i bedževi.

**Tespih**: veliki brojač sa zrnima, haptikom i konfetama kad ispuniš cilj. Pet zikrova, a cilj je **zajednički** (tvoji + njeni).

**Statistika**: procenti, mapa 17 sedmica, statistika po namazima i kaza brojač.

**Obavijesti**: kad nastupi vakat, podsjetnik prije isteka vakta (samo ako namaz nije označen) i obavijesti od partnera.

**Vaktovi**: zvanična vaktija IZ BiH (vaktija.ba) za Banoviće i još 29 gradova, keširana 14 dana unaprijed (radi i offline). Bez interneta vaktovi se računaju i označeni su kao „približno“.

---

## 1. Povezivanje vas dvoje (Supabase, besplatno)

Bez ovoga aplikacija radi u **lokalnom režimu**: sve je samo na jednom telefonu, a partner je prikazan s primjer-podacima.

1. Napravi račun i projekat na [supabase.com](https://supabase.com). Besplatni plan je i više nego dovoljan.
2. **SQL Editor** → zalijepi cijeli [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
3. **Authentication → Sign In / Providers** → uključi **Allow anonymous sign-ins**.
4. **Project Settings → API** → kopiraj `Project URL` i `anon public` ključ u novi fajl `azra-elmo/.env`:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://....supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
5. U aplikaciji: Elmo klikne **Napravi naš par** i dobije kod od 6 znakova, a Azra na svom telefonu upiše taj kod. Gotovo, sve se sinhronizuje uživo.

Kod je i ključ za vraćanje: na novom telefonu ili nakon reinstalacije upišeš isti kod i izabereš sebe, i sva historija se vrati.

> Napomena: besplatni Supabase projekat se pauzira ako se 7 dana uopšte ne koristi. Ako svaki dan klanjate i označavate, to se neće desiti 🙂

## 2. Priprema na Macu (jednom)

```bash
# Node 20+ (https://nodejs.org) i Git, pa:
git clone https://github.com/iamelmirr/todoapp.git
cd todoapp/azra-elmo
npm install
```

## 3. Elmo: Xiaomi / Android (besplatno)

**Varijanta A: EAS (najlakše, bez Android Studija)**
```bash
npm i -g eas-cli
eas login            # besplatan Expo račun
eas init             # poveže projekat
eas build -p android --profile preview
```
Dobiješ link za `.apk`, otvoriš ga na Xiaomiju i instaliraš (dozvoli „Instaliraj nepoznate aplikacije“).

**Varijanta B: lokalno** (Android Studio na Macu, telefon na USB-u s uključenim USB debuggingom):
```bash
npx expo run:android --variant release
```

**Xiaomi/MIUI/HyperOS** inače zna kasniti s obavijestima. Podesi ovo:
Postavke → Aplikacije → Naš namaz → **Ušteda baterije: Bez ograničenja**, uključi **Autostart** i dozvoli sve obavijesti.

## 4. Azra: iPhone (besplatno, preko Maca)

Za ovo treba **Xcode** (besplatan, iz App Storea) i obični Apple ID. Plaćeni developer račun nije potreban.

```bash
npm run ios:free     # IOS_FREE=1 expo prebuild -p ios --clean  → otvori Xcode
```
U Xcodeu:
1. Lijevo klikni plavu ikonu projekta (prvi red) → target aplikacije → **Signing & Capabilities** → **Team: dodaj svoj Apple ID (Personal Team)**.
2. Ako Xcode javi grešku za Bundle Identifier, promijeni ga u nešto svoje, npr. `ba.nasnamaz.azra`.
3. Spoji iPhone kablom, izaberi ga gore kao uređaj, pa klikni **▶ Run**.
4. Na iPhoneu uključi: Postavke → Privatnost i sigurnost → **Developer Mode**. Zatim Postavke → Općenito → VPN i upravljanje uređajem → **vjeruj svom Apple ID-u**.

⚠️ **Ograničenja besplatnog Apple ID-a:**
- Aplikacija radi **7 dana**, a onda je treba ponovo pokrenuti iz Xcodea (spoji iPhone i klikni ▶ Run, traje minutu). **Podaci ostaju.**
- Apple ne dozvoljava **push** obavijesti bez plaćenog računa, pa Azra „Podsjeti“ i „Elmo je klanjao“ vidi **u aplikaciji** (Aktivnost, uživo čim je otvori). **Vaktovi i podsjetnici prije isteka vakta rade normalno**, jer su to lokalne obavijesti.

**Alternativa za probu:** Expo Go iz App Storea + `npx expo start --tunnel` na Macu. Radi samo dok je Mac upaljen.

## 5. Push od Azre do Elme (opcionalno, besplatno)

Da Elmo dobije push kad Azra klanja ili ga podsjeti (Android), treba besplatni Firebase:
1. [console.firebase.google.com](https://console.firebase.google.com) → novi projekat → dodaj Android aplikaciju s package nazivom `ba.nasnamaz.app` → preuzmi `google-services.json` u `azra-elmo/`.
2. U `app.json` pod `"android"` dodaj `"googleServicesFile": "./google-services.json"`.
3. Firebase → Project settings → Service accounts → **Generate new private key**, pa `eas credentials` → Android → **FCM V1** → upload tog JSON-a.
4. Napravi novi APK (korak 3).

---

## Za razvoj

```bash
npx expo start           # QR → Expo Go
npm run typecheck        # TypeScript
npx expo lint            # ESLint
npm test                 # unit testovi
npm run export:web && npm run test:e2e   # E2E kroz cijelu aplikaciju (iPhone veličina)
SHOTS=1 npm run test:e2e                 # + screenshotovi u docs/screenshots
```

```
src/app/            ekrani: onboarding, tespih, (tabs)/index | zajedno | statistika | postavke
src/components/     UI (Sheet, Celebration, ikone…), today/, team/, tespih/
src/lib/            čista, testirana logika: vaktovi, bodovi, tim, izazovi, aktivnost, posebni dani, hidžra
src/data/           store (zustand), lokalni i Supabase backend, vaktija.ba keš, obavijesti
supabase/schema.sql baza + sigurnost (RLS) + uparivanje kodom
plugins/            config plugin za besplatni iOS build
```

> „I natječite se u dobru.“ (El-Bekare, 2:148)
