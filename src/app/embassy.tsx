import { Ionicons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { ListingRow } from '../components/listing';
import { Blob, Button, Card, Chip, ChipRow, Gradient, Notice, Row, Screen, SectionHeader, Txt } from '../components/ui';
import { COUNTRIES, city, country } from '../data/locations';
import { useStore } from '../state/AppStore';
import { LIVE_SUPPORTED, useLive } from '../state/useLive';
import { useAppTheme } from '../theme/ThemeContext';
import { F } from '../theme/fonts';

export default function Embassy() {
  const { c, isDark } = useAppTheme();
  const { profile, location, origin, groups } = useStore();
  const [of, setOf] = useState(profile?.homeCountryId ?? 'IN');
  const here = country(location.countryId);
  const mine = country(of);
  const live = useLive('embassy', origin, 25);
  const matching = live.items.filter((l) => l.communityOf?.includes(of));
  const others = live.items.filter((l) => !l.communityOf?.includes(of));
  const help = groups.filter((g) => g.forCountry === of && g.countryId === location.countryId).slice(0, 3);
  const search = (q: string) => WebBrowser.openBrowserAsync(`https://www.google.com/search?q=${encodeURIComponent(q)}`).catch(() => {});

  return (
    <>
      <Stack.Screen options={{ title: 'Embassy & help' }} />
      <Screen edges={[]}>
        <Gradient colors={isDark ? ['#0B4F80', '#17124A'] : ['#0B84D6', '#1E2A78']} style={{ borderRadius: 22, padding: 16, gap: 6 }}>
          <Text style={{ fontSize: 34 }}>{mine?.flag}</Text>
          <Txt v="title" style={{ color: '#fff' }}>
            {mine?.name} in {here?.name}
          </Txt>
          <Txt style={{ color: 'rgba(255,255,255,0.9)' }}>Embassy and consulate locations, official links and emergency help.</Txt>
        </Gradient>

        <Txt v="label">Show embassy of</Txt>
        <ChipRow>
          {COUNTRIES.filter((x) => x.id !== location.countryId).map((x) => (
            <Chip key={x.id} label={`${x.flag} ${x.name}`} selected={of === x.id} onPress={() => setOf(x.id)} />
          ))}
        </ChipRow>

        {here?.emergency ? (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: c.danger, borderWidth: 1.5 }}>
            <Blob icon="call" color={c.danger} size={44} />
            <View style={{ flex: 1 }}>
              <Txt v="label" style={{ fontSize: 15 }}>Emergency in {here.name}</Txt>
              <Text style={{ color: c.danger, fontFamily: F.w800, fontSize: 18 }}>{here.emergency}</Text>
            </View>
            <Button small variant="danger" title="Call" icon="call" onPress={() => Linking.openURL(`tel:${here.emergency!.split(' ')[0]}`).catch(() => {})} />
          </Card>
        ) : null}

        <SectionHeader title={`${mine?.name} missions nearby`} />
        {!LIVE_SUPPORTED ? (
          <Notice icon="phone-portrait-outline">In the phone app, real embassy and consulate locations from OpenStreetMap appear here, with their official websites where mapped.</Notice>
        ) : live.loading ? (
          <Txt v="muted">Looking up embassies…</Txt>
        ) : matching.length ? (
          matching.map((l) => <ListingRow key={l.id} l={l} />)
        ) : (
          <Notice icon="search-outline">{live.errors[0] ?? `No ${mine?.name} mission is mapped within 25 km. Try the official search below.`}</Notice>
        )}

        <Card style={{ gap: 10 }}>
          <Txt v="h2">Official updates</Txt>
          <Txt v="muted">
            Passport, visa, attestation and appointment rules change often. TribeMate never posts official notices itself — always confirm on the embassy’s own website.
          </Txt>
          <Button title={`Find the official ${mine?.name} embassy website`} icon="open-outline" variant="secondary" onPress={() => search(`Embassy of ${mine?.name} in ${here?.name} official website`)} />
          <Button title="Consulate services and appointments" icon="calendar-outline" variant="secondary" onPress={() => search(`${mine?.name} consulate ${city(location.cityId)?.name ?? here?.name} appointment official`)} />
        </Card>

        {help.length ? (
          <>
            <SectionHeader title="Community help desks" />
            {help.map((g) => (
              <Card key={g.id} onPress={() => router.push(`/group/${g.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Blob icon="people" color="#4C6EF5" size={40} />
                <View style={{ flex: 1 }}>
                  <Txt v="label">{g.name}</Txt>
                  <Txt v="small">Members share their experience — not official advice</Txt>
                </View>
              </Card>
            ))}
          </>
        ) : null}

        <Pressable onPress={() => router.push({ pathname: '/ask', params: { cat: 'Embassy & papers', title: `Question about ${mine?.name} embassy services` } })}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name="megaphone" size={22} color={c.magic} />
            <Txt style={{ flex: 1, fontFamily: F.w600 }}>Ask people who’ve done it recently</Txt>
            <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
          </Card>
        </Pressable>

        {others.length ? (
          <>
            <SectionHeader title="Other embassies nearby" />
            {others.slice(0, 8).map((l) => (
              <ListingRow key={l.id} l={l} />
            ))}
          </>
        ) : null}
        <Txt v="small">Map data © OpenStreetMap contributors.</Txt>
      </Screen>
    </>
  );
}
