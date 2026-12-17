import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { LogoMark, Skyline, Wordmark } from '../components/brand';
import { BrandPicker } from '../components/BrandPicker';
import { Button, Card, Chip, Field, Notice, Row, Screen, Segmented, Txt } from '../components/ui';
import { CITIES, COUNTRIES, LANGUAGES, RESIDENCE_COUNTRIES, citiesOf, country } from '../data/locations';
import { Gradient } from '../components/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AccountType } from '../data/types';
import { useStore } from '../state/AppStore';
import { ThemeMode, useAppTheme } from '../theme/ThemeContext';

const INTERESTS = ['Food', 'Cricket', 'Football', 'Badminton', 'Running', 'Hiking', 'Music', 'Tech', 'Volunteering', 'Family', 'Students', 'Business'];

const TYPES: { id: AccountType; title: string; body: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { id: 'resident', title: 'Resident', body: 'I live in a country or city and want to discover, connect and share.', icon: 'home' },
  { id: 'non-resident', title: 'Non-Resident', body: 'I want to explore a place I don’t live in — for travel or relocation.', icon: 'airplane' },
  { id: 'business', title: 'Business / Service Provider', body: 'I run a restaurant, property, shop or service and want to list it.', icon: 'storefront' },
];

export default function Onboarding() {
  const { c, mode, setMode, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { completeOnboarding } = useStore();
  const [step, setStep] = useState(0);
  const [type, setType] = useState<AccountType>('resident');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [nationality, setNationality] = useState('');
  const [hometown, setHometown] = useState('');
  const [home, setHome] = useState('IN');
  const [cur, setCur] = useState('SA');
  const [curCity, setCurCity] = useState<string | null>('riyadh');
  const [interestCities, setInterestCities] = useState<string[]>([]);
  const [lang, setLang] = useState('English');
  const [interests, setInterests] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const toggle = (arr: string[], v: string, set: (a: string[]) => void) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const finish = () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = 'Please enter your name.';
    if (email && !/^\S+@\S+\.\S+$/.test(email)) e.email = 'That email doesn’t look right.';
    if (type === 'business' && businessName.trim().length < 2) e.business = 'Please enter your business name.';
    if (type !== 'non-resident' && !curCity) e.city = 'Please choose the city you live or operate in.';
    if (type === 'non-resident' && interestCities.length === 0) e.interest = 'Choose at least one city you want to explore.';
    setErrors(e);
    if (Object.keys(e).length) return;
    const firstInterest = CITIES.find((x) => x.id === interestCities[0]);
    completeOnboarding({
      name: name.trim(),
      accountType: type,
      nationality: nationality.trim() || (country(home)?.people.replace(/s$/, '') ?? ''),
      homeCountryId: home,
      hometown: hometown.trim() || undefined,
      currentCountryId: type === 'non-resident' ? firstInterest?.countryId : cur,
      currentCityId: type === 'non-resident' ? firstInterest?.id : curCity ?? undefined,
      language: lang,
      interests,
      citiesOfInterest: interestCities,
      businessName: type === 'business' ? businessName.trim() : undefined,
    });
    router.replace({ pathname: '/verify', params: { first: '1' } });
  };

  if (step === 0)
    return (
      <Gradient colors={c.hero} style={{ flex: 1 }}>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
          <Skyline height={120} opacity={0.12} />
        </View>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ flex: 1, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, paddingHorizontal: 20, gap: 18, justifyContent: 'center', maxWidth: 560, width: '100%', alignSelf: 'center' }}>
          <View style={{ alignItems: 'center', gap: 12 }}>
            <LogoMark size={88} bg="#FFFFFF" fg={isDark ? c.hero[0] : c.primary} accent={c.accent} />
            <Wordmark size={36} color="#FFFFFF" accent={c.accent} />
            <Txt style={{ textAlign: 'center', fontSize: 16, color: 'rgba(255,255,255,0.9)' }}>Your Community. Your Place. Your World.</Txt>
          </View>
          <View style={{ gap: 10 }}>
            {[
              ['sparkles', 'Ask anything — “I want to buy a jacket” — and get places, prices and people instantly'],
              ['location', 'Real places near you, in any city in the world'],
              ['people', 'Your language, your home country, your community'],
              ['shield-checkmark', 'Clear labels for what has and hasn’t been verified'],
            ].map(([i, t]) => (
              <Row key={t} gap={12} style={{ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, padding: 12 }}>
                <Ionicons name={i as 'people'} size={22} color="#FFE29A" />
                <Txt style={{ flex: 1, color: '#fff' }}>{t}</Txt>
              </Row>
            ))}
          </View>
          <View style={{ gap: 8 }}>
            <Txt v="label" style={{ color: '#fff' }}>Colour theme</Txt>
            <BrandPicker onDark />
            <Txt v="label" style={{ color: '#fff', marginTop: 4 }}>Appearance</Txt>
            <Segmented<ThemeMode>
              value={mode}
              onChange={setMode}
              options={[
                { value: 'system', label: 'System', icon: 'phone-portrait-outline' },
                { value: 'light', label: 'Light', icon: 'sunny-outline' },
                { value: 'dark', label: 'Dark', icon: 'moon-outline' },
              ]}
            />
          </View>
          <Button title="Get started" icon="arrow-forward" onPress={() => setStep(1)} variant="accent" />
        </View>
        </ScrollView>
      </Gradient>
    );

  if (step === 1)
    return (
      <Screen>
        <Txt v="display" style={{ marginTop: 12 }}>How will you use TribeMate?</Txt>
        <Txt v="muted">You can switch between Resident and Non-Resident later without a new account.</Txt>
        {TYPES.map((t) => {
          const sel = type === t.id;
          return (
            <Pressable key={t.id} onPress={() => setType(t.id)} accessibilityRole="radio" accessibilityState={{ selected: sel }}>
              <Card style={{ flexDirection: 'row', gap: 14, alignItems: 'center', borderWidth: 2, borderColor: sel ? c.link : c.border }}>
                <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: sel ? c.link : c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={t.icon} size={22} color={sel ? c.onPrimary : c.textMuted} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt v="h2">{t.title}</Txt>
                  <Txt v="muted">{t.body}</Txt>
                </View>
                <Ionicons name={sel ? 'radio-button-on' : 'radio-button-off'} size={22} color={sel ? c.link : c.textMuted} />
              </Card>
            </Pressable>
          );
        })}
        <Row>
          <Button title="Back" variant="secondary" onPress={() => setStep(0)} style={{ flex: 1 }} />
          <Button title="Continue" onPress={() => setStep(2)} style={{ flex: 2 }} />
        </Row>
      </Screen>
    );

  return (
    <Screen>
      <Txt v="display" style={{ marginTop: 12 }}>About you</Txt>
      <Notice icon="lock-closed-outline">
        Next you’ll verify your mobile number{type !== 'non-resident' ? ' and do a one-time location check' : ''}, so people can trust who they’re talking to.
      </Notice>
      <Field label="Full name *" value={name} onChangeText={setName} placeholder="Your name" error={errors.name} />
      <Field label="Email (optional)" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" error={errors.email} />
      {type === 'business' ? (
        <Field label="Business name *" value={businessName} onChangeText={setBusinessName} placeholder="e.g. Spice Route Kitchen" error={errors.business} />
      ) : null}
      <Field label="Nationality" value={nationality} onChangeText={setNationality} placeholder="e.g. Indian" />
      <Field label="Hometown (optional)" value={hometown} onChangeText={setHometown} placeholder="e.g. Hyderabad" />

      <Txt v="label">Home country</Txt>
      <Row style={{ flexWrap: 'wrap' }}>
        {COUNTRIES.map((x) => (
          <Chip key={x.id} label={`${x.flag} ${x.name}`} selected={home === x.id} onPress={() => { setHome(x.id); if (!nationality) setNationality(country(x.id)?.people.replace(/s$/, '') ?? ''); }} />
        ))}
      </Row>

      {type !== 'non-resident' ? (
        <>
          <Txt v="label">{type === 'business' ? 'Where is your business?' : 'Where do you live now?'}</Txt>
          <Row style={{ flexWrap: 'wrap' }}>
            {RESIDENCE_COUNTRIES.map((x) => (
              <Chip key={x.id} label={`${x.flag} ${x.name}`} selected={cur === x.id} onPress={() => { setCur(x.id); setCurCity(null); }} />
            ))}
          </Row>
          <Row style={{ flexWrap: 'wrap' }}>
            {citiesOf(cur).map((x) => (
              <Chip key={x.id} icon="location-outline" label={x.name} selected={curCity === x.id} onPress={() => setCurCity(x.id)} />
            ))}
          </Row>
          {errors.city ? <Txt v="small" style={{ color: c.danger }}>{errors.city}</Txt> : null}
        </>
      ) : (
        <>
          <Txt v="label">Cities you want to explore *</Txt>
          <Row style={{ flexWrap: 'wrap' }}>
            {CITIES.map((x) => (
              <Chip key={x.id} icon="location-outline" label={x.name} selected={interestCities.includes(x.id)} onPress={() => toggle(interestCities, x.id, setInterestCities)} />
            ))}
          </Row>
          {errors.interest ? <Txt v="small" style={{ color: c.danger }}>{errors.interest}</Txt> : null}
        </>
      )}

      <Txt v="label">Mother tongue / preferred language</Txt>
      <Row style={{ flexWrap: 'wrap' }}>
        {LANGUAGES.map((l) => (
          <Chip key={l} label={l} selected={lang === l} onPress={() => setLang(l)} />
        ))}
      </Row>
      <Txt v="small">Used to greet you, match your language communities and suggest people who speak it. Screens are in English for now.</Txt>

      <Txt v="label">Interests</Txt>
      <Row style={{ flexWrap: 'wrap' }}>
        {INTERESTS.map((i) => (
          <Chip key={i} label={i} selected={interests.includes(i)} onPress={() => toggle(interests, i, setInterests)} />
        ))}
      </Row>

      <Row style={{ marginTop: 8 }}>
        <Button title="Back" variant="secondary" onPress={() => setStep(1)} style={{ flex: 1 }} />
        <Button title="Create profile" icon="checkmark" onPress={finish} style={{ flex: 2 }} />
      </Row>
    </Screen>
  );
}
