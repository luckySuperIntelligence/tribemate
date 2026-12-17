# HomeCircle — prototype v0.2

**Your Community. Your Place. Your World.**

This is an Expo (React Native) app. The same code runs on Android, iOS and the web. It's free and open source.

## What's new in v0.3 — TribeMate brand & design

- **New name: TribeMate.** The app name, app ID (`com.tribemate.app`), deep-link scheme and every screen use it.
- **Own logo**: three friends in a rounded tile, with a sunset dot (`src/components/brand.tsx`). The app icon, Android adaptive icon, splash screen and a **512×512 Play Store icon** (`assets/store/store-icon-512.png`) are all included.
- **Professional travel-app look** (inspired by clean booking apps, not copied):
  - one strong brand colour with lots of white space
  - a city-skyline illustration and a search card that overlaps the top band
  - tinted icon tiles, rounded cards and outline chips
  - a raised “+” button in the tab bar
  - the **Plus Jakarta Sans** font throughout
- **3 colour themes**: **Oasis** (teal + sunset, the default), **Ocean** (blue + amber) and **Royal** (violet + gold). Each has light and dark versions. Pick one on the welcome screen or in Profile → Appearance. The palettes live in `src/theme/ThemeContext.tsx`.
- **Mobile-first**: checked on 360 px (small Android) and 390 px (standard) phone widths in light and dark.

## What came in v0.2

- **Vibrant design**: a gradient hero, a bright colour for each category, photo-ready cards, and light, dark and System themes on every screen
- **HomeCircle Assistant**: rotating, highlighted prompt ideas. Type "I want to buy a jacket" and it immediately shows:
  - clothing shops and malls nearby, with distances
  - a price guide built from marketplace listings in the app
  - second-hand items for sale
  - Ask the Community, with the question already written

  It also handles rides ("ride to Dammam this weekend"), health ("24 hour pharmacy", "women gym"), services, embassy questions, events, groups and selling. It runs **on the phone with no paid AI** (`src/lib/assistant.ts`).
- **Picked for you**: Home is personalised by home country, mother tongue and city. You get a greeting in your language, places loved by people from your country, groups in your language, and events from home.
- **Live places from the real world**, with a **source on every card**:
  - **OpenStreetMap** (free, worldwide): restaurants, groceries, malls, clothing shops, gyms, pharmacies, clinics, hotels, embassies and more, within a few km of you or of the city you chose. Cached on the phone for 24 hours.
  - **Google** (optional): turns on when you add a Places key. It adds Google ratings, photos and up to 5 Google reviews, credited to Google with a link to Google Maps. Google data is never stored.
  - **Airbnb / Booking.com**: they have no open listings feed and forbid scraping, so Stays links out to them instead.
- **GPS with consent** ("Use my current location"), distances on cards, a "Nearest" sort and a distance filter. GPS is never required.
- **New sections**:
  - **Rides & carpool** between cities: offer or request seats, with filters for women only, luggage, language and dates
  - **Events**: from home, festivals, cultural, sports, health, seasonal, family, free
  - **Embassy & help**: embassy and consulate locations from OpenStreetMap, emergency numbers, links to official sources. It never shows invented notices.
  - **Seasonal**: winter warmers, holidays, Sankranti and Pongal, Ramadan and Eid prep, summer, back to school
  - **Shopping & malls** and **Health & fitness** categories
- **Lots of filters**: each category has its own set, for example food has cuisine, veg, halal, delivery, family section and open late, and health has women-only, 24h, insurance and staff language. Every category also gets distance, rating, price, verified, open now, new this month and source.
- **Verified sign-up**:
  - mobile number with an SMS code (**test mode** until Firebase is connected; code `123456`)
  - a one-time **location check** that confirms the phone is in the country of residence. Only yes or no and the date are saved, never coordinates.
  - profiles say exactly what was checked, for example "Resident · local phone & location checked"

All businesses, people, rides, events and reviews in `src/data/sample.ts` are **fictional sample data** and are labelled "Sample data" in the app.

## What still needs a backend (next phase)

These are not connected yet: real accounts and syncing between users, messaging, push notifications, photo uploads, document verification, the in-app map with pins, and the admin dashboard. The plan is the **Supabase free tier** (PostgreSQL + PostGIS).

For a public launch, load **OpenStreetMap country extracts** (free, for example from Geofabrik) into that database instead of calling the shared public Overpass server from every phone. The public servers are overloaded and limit heavy use.

## Optional keys

Copy `.env.example` to `.env`. Every key is optional:
- `EXPO_PUBLIC_GOOGLE_PLACES_KEY`: Google ratings, reviews and photos. It needs a Google Cloud billing account, and usage is free up to monthly caps. Restrict the key to your app.
- `EXPO_PUBLIC_CONTACT_EMAIL`: sent to OpenStreetMap's servers, as their usage policy asks.
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`: switches phone codes from test mode to real SMS once Firebase phone sign-in is added. Firebase sends the first 10 SMS per day free and bills per SMS after that.

## Test on your phone without installing anything on your computer

1. Create free accounts at github.com and expo.dev.
2. On GitHub, make a new repository called `tribemate`, choose "uploading an existing file", and drag in everything inside this folder.
3. In the repository, click **Code → Codespaces → Create codespace**. A full coding environment opens in your browser, with Node.js already installed.
4. In its terminal, run:
   ```bash
   npm install
   npx eas-cli@latest login
   npx eas-cli@latest build -p android --profile preview
   ```
   Answer **Yes** to the questions. Expo's free cloud builds the app in about 15–30 minutes.
5. Open the link it prints on your Android phone, download the `.apk` and install it (allow "Install unknown apps" when asked).
6. Stop the codespace afterwards (Codespaces page → ⋯ → Stop) so it doesn't use up your free hours.

Quicker loop for repeated testing: in the codespace run `npx expo start --tunnel` and scan the QR code with the **Expo Go** app.

## Try it on your Android phone (with Node.js on your own computer)

1. Install **Node.js LTS** on a computer and **Expo Go** from the Play Store on your phone.
2. Unzip, then:
   ```bash
   npm install
   npx expo start
   ```
3. Scan the QR code with Expo Go. The phone and the computer must be on the same Wi-Fi. Live places and GPS work in the phone app, not in the web preview.

## Build for Google Play

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile production
```

Then upload the `.aab` in the Google Play Console (US$25 one-time). Change the app ID `com.homecircle.app` in `app.json` to your own before the first upload.

## Project layout

```
src/app/              screens (Expo Router)
  (tabs)/             Home, Explore, Community, Post, Profile
  assistant.tsx       HomeCircle Assistant
  rides.tsx           rides & carpool
  embassy.tsx         embassy & help
  seasonal.tsx        seasonal collections
  verify.tsx          phone code + location check
  listing/[id].tsx    listing details (HomeCircle, OpenStreetMap and Google places)
src/lib/assistant.ts  on-device intent engine
src/services/         places (OpenStreetMap + Google), location, auth (test mode)
src/data/             categories & filters, countries & cities, seasons, sample data
src/theme/            light and dark palettes + theme switch
```
