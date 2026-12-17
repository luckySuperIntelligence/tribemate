import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BrandPicker } from '../../components/BrandPicker';
import { LocationSheet } from '../../components/listing';
import { Card, Chip, ConfirmDialog, Divider, Row, Screen, Segmented, Sheet, Toggle, Txt, useToast } from '../../components/ui';
import { CITIES, GREETING, LANGUAGES, country, placeLabel } from '../../data/locations';
import { residentStatus } from '../../lib/trust';
import { useStore } from '../../state/AppStore';
import { ThemeMode, useAppTheme } from '../../theme/ThemeContext';
import { F } from '../../theme/fonts';

function MenuRow({ icon, label, value, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value?: string; onPress: () => void }) {
  const { c } = useAppTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
      <Row gap={12} style={{ paddingVertical: 10 }}>
        <Ionicons name={icon} size={20} color={c.link} />
        <Txt style={{ flex: 1 }}>{label}</Txt>
        {value ? <Txt v="small">{value}</Txt> : null}
        <Ionicons name="chevron-forward" size={16} color={c.textMuted} />
      </Row>
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { c, mode, setMode, isDark } = useAppTheme();
  const toast = useToast();
  const { profile, updateProfile, myListings, myReviews, requests, favorites, resetAll, setLocation } = useStore();
  const [langOpen, setLangOpen] = useState(false);
  const [locOpen, setLocOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [showInDiscovery, setShowInDiscovery] = useState(true);
  const [showCity, setShowCity] = useState(true);
  if (!profile) return null;
  const trust = residentStatus(profile);

  const typeLabel = profile.accountType === 'resident' ? 'Resident' : profile.accountType === 'non-resident' ? 'Non-Resident' : 'Business';
  const myReqCount = requests.filter((r) => r.mine).length;

  return (
    <Screen>
      <Row gap={14}>
        <View style={{ width: 64, height: 64, borderRadius: 22, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: c.onPrimary, fontSize: 26, fontFamily: F.w800 }}>{profile.name[0]?.toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt v="title">{profile.name}</Txt>
          {profile.businessName ? <Txt v="muted">{profile.businessName}</Txt> : null}
          <Row style={{ flexWrap: 'wrap' }} gap={6}>
            <Chip label={typeLabel} selected />
            <Txt v="small">{GREETING[profile.language] ?? 'Hello'} · {profile.language}</Txt>
          </Row>
        </View>
      </Row>

      <Card onPress={() => router.push('/verify')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name={trust.icon} size={30} color={trust.level === 2 ? c.verified : trust.level === 1 ? c.accent : c.textMuted} />
        <View style={{ flex: 1 }}>
          <Txt v="label" style={{ fontSize: 15 }}>{trust.label}</Txt>
          <Txt v="small">{trust.level === 2 ? trust.detail : trust.level === 1 ? `${trust.detail} Tap to finish.` : 'Verify your phone' + (profile.accountType !== 'non-resident' ? ' and location' : '') + ' so people can trust you.'}</Txt>
        </View>
        <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
      </Card>

      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt v="h2">Appearance</Txt>
          <Ionicons name={isDark ? 'moon' : 'sunny'} size={20} color={c.star} />
        </Row>
        <Segmented<ThemeMode>
          value={mode}
          onChange={(m) => {
            setMode(m);
            toast(m === 'system' ? 'Following your phone’s setting' : m === 'dark' ? 'Dark mode on' : 'Light mode on');
          }}
          options={[
            { value: 'system', label: 'System', icon: 'phone-portrait-outline' },
            { value: 'light', label: 'Light', icon: 'sunny-outline' },
            { value: 'dark', label: 'Dark', icon: 'moon-outline' },
          ]}
        />
        <Toggle label="Dark mode" hint="Quick switch — applies to every screen" value={isDark} onChange={(v) => setMode(v ? 'dark' : 'light')} />
        <Txt v="label">Colour theme</Txt>
        <BrandPicker />
      </Card>

      {profile.accountType !== 'business' ? (
        <Card style={{ gap: 10 }}>
          <Txt v="h2">Residency status</Txt>
          <Segmented<'resident' | 'non-resident'>
            value={profile.accountType as 'resident' | 'non-resident'}
            onChange={(v) => {
              updateProfile({ accountType: v });
              toast(`You’re now a ${v === 'resident' ? 'Resident' : 'Non-Resident'}`);
            }}
            options={[
              { value: 'resident', label: 'Resident', icon: 'home-outline' },
              { value: 'non-resident', label: 'Non-Resident', icon: 'airplane-outline' },
            ]}
          />
          <Txt v="small">Same account, same saved items — only your status changes.</Txt>
        </Card>
      ) : null}

      <Card style={{ gap: 2 }}>
        <Txt v="h2" style={{ marginBottom: 4 }}>About me</Txt>
        <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
          <Txt v="muted">Nationality</Txt>
          <Txt>{profile.nationality || '—'}</Txt>
        </Row>
        <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
          <Txt v="muted">Home country</Txt>
          <Txt>{country(profile.homeCountryId)?.flag} {country(profile.homeCountryId)?.name}</Txt>
        </Row>
        <MenuRow icon="location-outline" label={profile.accountType === 'non-resident' ? 'Main destination' : 'Current location'} value={placeLabel(profile.currentCountryId, profile.currentCityId) || 'Not set'} onPress={() => setLocOpen(true)} />
        {profile.citiesOfInterest.length ? (
          <Txt v="small">Exploring: {profile.citiesOfInterest.map((id) => CITIES.find((x) => x.id === id)?.name).join(', ')}</Txt>
        ) : null}
        {profile.interests.length ? <Txt v="small">Interests: {profile.interests.join(', ')}</Txt> : null}
      </Card>

      <Card style={{ gap: 0 }}>
        <MenuRow icon="heart-outline" label="Saved places" value={String(favorites.length)} onPress={() => router.push('/saved')} />
        <Divider />
        <MenuRow icon="albums-outline" label="My listings" value={String(myListings.length)} onPress={() => router.push({ pathname: '/mine', params: { tab: 'listings' } })} />
        <Divider />
        <MenuRow icon="star-outline" label="My reviews" value={String(myReviews.length)} onPress={() => router.push({ pathname: '/mine', params: { tab: 'reviews' } })} />
        <Divider />
        <MenuRow icon="megaphone-outline" label="My requests" value={String(myReqCount)} onPress={() => router.push({ pathname: '/mine', params: { tab: 'requests' } })} />
        <Divider />
        <MenuRow icon="chatbubbles-outline" label="Messages" value="Needs backend" onPress={() => toast('Messaging starts working once the backend is connected.')} />
      </Card>

      <Card style={{ gap: 0 }}>
        <MenuRow icon="language-outline" label="Language" value={profile.language} onPress={() => setLangOpen(true)} />
        <Divider />
        <MenuRow icon="shield-outline" label="Privacy" onPress={() => setPrivacyOpen(true)} />
        <Divider />
        <MenuRow icon="ribbon-outline" label="Phone & location checks" value={trust.level === 2 ? 'Done' : 'Open'} onPress={() => router.push('/verify')} />
        <Divider />
        <MenuRow icon="refresh-outline" label="Reset prototype data" onPress={() => setResetOpen(true)} />
      </Card>

      <Txt v="small" style={{ textAlign: 'center' }}>TribeMate prototype v0.1 · data saved on this device only</Txt>

      <Sheet visible={langOpen} onClose={() => setLangOpen(false)} title="Preferred language">
        <Row style={{ flexWrap: 'wrap' }}>
          {LANGUAGES.map((l) => (
            <Chip key={l} label={l} selected={profile.language === l} onPress={() => { updateProfile({ language: l }); setLangOpen(false); }} />
          ))}
        </Row>
        <Txt v="small">Screens are English in this prototype. Translations are planned for Phase 3.</Txt>
      </Sheet>

      <Sheet visible={privacyOpen} onClose={() => setPrivacyOpen(false)} title="Privacy">
        <Toggle label="Show me in people discovery" hint="Others can find you by nationality, language or city." value={showInDiscovery} onChange={setShowInDiscovery} />
        <Toggle label="Show my city on my profile" hint="Your exact address is never shown." value={showCity} onChange={setShowCity} />
        <Txt v="small">These preferences take effect when people discovery launches with the backend.</Txt>
      </Sheet>

      <LocationSheet
        visible={locOpen}
        onClose={() => setLocOpen(false)}
        allowAnyCity={false}
        initialCountry={profile.currentCountryId}
        onPick={(co, ci) => {
          updateProfile({ currentCountryId: co, currentCityId: ci ?? undefined });
          setLocation(co, ci);
          toast('Location updated');
        }}
      />
      <ConfirmDialog
        visible={resetOpen}
        title="Reset prototype data?"
        body="This deletes your profile, listings, reviews, requests and saved places from this phone, and takes you back to sign-up. Your theme choice is kept."
        confirm="Reset"
        danger
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          setResetOpen(false);
          resetAll();
          router.replace('/onboarding');
        }}
      />
    </Screen>
  );
}
