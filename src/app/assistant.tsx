import { Ionicons } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EventCard, ListingRow, ListingTile, RideCard } from '../components/listing';
import { Blob, Button, Card, Gradient, Notice, Row, SectionHeader, Txt, webNoOutline } from '../components/ui';
import { city, distanceKm, fmtKm } from '../data/locations';
import { assist, promptIdeas } from '../lib/assistant';
import { formatPrice } from '../lib/search';
import { googleEnabled } from '../services/places';
import { useStore } from '../state/AppStore';
import { LIVE_SUPPORTED, useLive } from '../state/useLive';
import { useAppTheme } from '../theme/ThemeContext';
import { F } from '../theme/fonts';

export default function Assistant() {
  const params = useLocalSearchParams<{ q?: string }>();
  const { c } = useAppTheme();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const { profile, location, listings, groups, events, rides, origin, ratingFor, addRecentSearch, recentSearches } = store;
  const [q, setQ] = useState(params.q ?? '');
  const [debounced, setDebounced] = useState(q);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 140);
    return () => clearTimeout(t);
  }, [q]);

  const ideas = useMemo(() => promptIdeas(profile, location.cityId), [profile, location.cityId]);
  const res = useMemo(
    () =>
      debounced.trim().length >= 2
        ? assist(debounced, { listings, groups, events, rides, profile, origin, countryId: location.countryId, cityId: location.cityId, ratingFor })
        : null,
    [debounced, listings, groups, events, rides, profile, origin, location, ratingFor],
  );
  const live = useLive(res?.liveCat, origin, 4);
  const liveItems = live.items.slice(0, 8);
  const nothing = res && !res.places.length && !res.market.length && !res.groups.length && !res.events.length && !res.rides.length && !liveItems.length;

  const goAsk = () => {
    if (q.trim()) addRecentSearch(q);
    router.push({ pathname: '/ask', params: { title: res?.ask ?? q, cat: res?.intent?.label ?? '' } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Gradient colors={c.hero} style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 16, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
        <View style={{ maxWidth: 900, width: '100%', alignSelf: 'center', gap: 10 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityLabel="Close" hitSlop={8}>
              <Ionicons name="close" size={26} color="#fff" />
            </Pressable>
            <Row gap={6}>
              <Ionicons name="sparkles" size={16} color="#FFE29A" />
              <Text style={{ color: '#fff', fontFamily: F.w800, fontSize: 16 }}>TribeMate Assistant</Text>
            </Row>
            <View style={{ width: 26 }} />
          </Row>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 18, paddingHorizontal: 14 }}>
            <Ionicons name="search" size={20} color={c.magic} />
            <TextInput
              autoFocus
              value={q}
              onChangeText={setQ}
              onSubmitEditing={() => addRecentSearch(q)}
              placeholder="What do you need? e.g. I want to buy a jacket"
              placeholderTextColor={c.textMuted}
              returnKeyType="search"
              style={[{ flex: 1, color: c.text, fontSize: 16, paddingVertical: 14 }, webNoOutline]}
            />
            {q ? (
              <Pressable onPress={() => setQ('')} hitSlop={8} accessibilityLabel="Clear">
                <Ionicons name="close-circle" size={20} color={c.textMuted} />
              </Pressable>
            ) : null}
          </View>
          {res ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {res.chips.map((ch) => (
                <Row key={ch.label} gap={5} style={{ backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
                  <Ionicons name={ch.icon as 'star'} size={12} color="#FFE29A" />
                  <Text style={{ color: '#fff', fontSize: 12, fontFamily: F.w700 }}>{ch.label}</Text>
                </Row>
              ))}
            </ScrollView>
          ) : null}
        </View>
      </Gradient>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 48, maxWidth: 900, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        {!res ? (
          <>
            <Txt v="h2">Try asking</Txt>
            {ideas.map((p) => (
              <Pressable key={p} onPress={() => setQ(p)}>
                <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: c.magicBg, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="sparkles" size={16} color={c.magic} />
                  </View>
                  <Txt style={{ flex: 1, fontFamily: F.w600 }}>{p}</Txt>
                  <Ionicons name="arrow-up-circle-outline" size={20} color={c.textMuted} style={{ transform: [{ rotate: '45deg' }] }} />
                </Card>
              </Pressable>
            ))}
            {recentSearches.length ? (
              <>
                <Txt v="h2">Recent</Txt>
                <Row style={{ flexWrap: 'wrap' }}>
                  {recentSearches.map((r) => (
                    <Pressable key={r} onPress={() => setQ(r)}>
                      <Row gap={6} style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 }}>
                        <Ionicons name="time-outline" size={14} color={c.textMuted} />
                        <Txt v="small" style={{ color: c.text }}>{r}</Txt>
                      </Row>
                    </Pressable>
                  ))}
                </Row>
              </>
            ) : null}
            <Txt v="small">The assistant runs on your phone and answers from TribeMate’s listings, live map places, marketplace prices, groups, events and rides.</Txt>
          </>
        ) : (
          <>
            {res.intent?.to ? (
              <Card onPress={() => router.push(res.intent!.to as '/rides')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.magicBg, borderColor: c.magicBg }}>
                <Blob icon={res.intent.icon} color={c.magic} size={40} />
                <View style={{ flex: 1 }}>
                  <Txt v="label" style={{ fontSize: 15 }}>Open {res.intent.label}</Txt>
                  <Txt v="small">Everything for this in one place{res.destination ? ` · to ${city(res.destination)?.name}` : ''}</Txt>
                </View>
                <Ionicons name="chevron-forward" size={18} color={c.magic} />
              </Card>
            ) : null}

            {res.places.length ? (
              <>
                <SectionHeader title={res.intent?.id === 'clothes' ? 'Where to buy it' : 'Best matches'} />
                {res.places.slice(0, 5).map(({ l }) => (
                  <ListingRow key={l.id} l={l} />
                ))}
              </>
            ) : null}

            {(res.price || res.priceLevels) && (
              <Card style={{ gap: 8 }}>
                <Row gap={8}>
                  <Ionicons name="pricetag" size={18} color={c.accent} />
                  <Txt v="h2">Price guide</Txt>
                </Row>
                {res.price ? (
                  <Txt>
                    Second-hand in {city(res.cityId)?.name ?? 'this area'}:{' '}
                    <Text style={{ fontFamily: F.w800, color: c.text }}>
                      {res.price.currency} {res.price.min.toLocaleString()}
                      {res.price.max !== res.price.min ? ` – ${res.price.max.toLocaleString()}` : ''}
                    </Text>{' '}
                    ({res.price.n} listing{res.price.n > 1 ? 's' : ''} in TribeMate)
                  </Txt>
                ) : null}
                {res.priceLevels ? (
                  <Row style={{ flexWrap: 'wrap' }} gap={8}>
                    <PriceBar label="$ Budget" n={res.priceLevels.budget} color={c.verified} />
                    <PriceBar label="$$ Mid" n={res.priceLevels.mid} color={c.accent} />
                    <PriceBar label="$$$ Premium" n={res.priceLevels.premium} color={c.magic} />
                  </Row>
                ) : null}
                <Txt v="small">Based only on listings in the app; prices in shops vary.</Txt>
              </Card>
            )}

            {res.liveCat ? (
              <>
                <SectionHeader title="On the map near you" />
                {!LIVE_SUPPORTED ? (
                  <Notice icon="phone-portrait-outline">In the phone app, real nearby shops and places from OpenStreetMap{googleEnabled() ? ' and Google' : ''} appear here with distances.</Notice>
                ) : live.loading ? (
                  <Txt v="muted">Looking around you…</Txt>
                ) : liveItems.length ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }} style={{ marginHorizontal: -16 }}>
                    {liveItems.map((l) => (
                      <ListingTile key={l.id} l={l} />
                    ))}
                  </ScrollView>
                ) : (
                  <Notice icon="cloud-offline-outline">{live.errors[0] ?? 'No mapped places close by.'}</Notice>
                )}
              </>
            ) : null}

            {res.market.length ? (
              <>
                <SectionHeader title="Second-hand on Marketplace" action="More" onAction={() => router.push({ pathname: '/explore', params: { cat: 'market', q: debounced } })} />
                {res.market.slice(0, 3).map((l) => (
                  <Card key={l.id} onPress={() => router.push(`/listing/${l.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10 }}>
                    <Blob icon="pricetags" color="#0FA3A3" size={40} />
                    <View style={{ flex: 1 }}>
                      <Txt v="label">{l.title}</Txt>
                      <Txt v="small">{l.condition} · {l.area}{l.lat !== undefined ? ` · ${fmtKm(distanceKm(origin, { lat: l.lat, lng: l.lng! }))}` : ''}</Txt>
                    </View>
                    <Txt v="label">{formatPrice(l)}</Txt>
                  </Card>
                ))}
              </>
            ) : null}

            {res.rides.length ? (
              <>
                <SectionHeader title="Rides" action="All rides" onAction={() => router.push('/rides')} />
                {res.rides.map((r) => (
                  <RideCard key={r.id} r={r} />
                ))}
              </>
            ) : null}

            {res.events.length ? (
              <>
                <SectionHeader title="Events" />
                {res.events.map((e) => (
                  <EventCard key={e.id} e={e} compact />
                ))}
              </>
            ) : null}

            {res.groups.length ? (
              <>
                <SectionHeader title="People who can help" />
                {res.groups.map((g) => (
                  <Card key={g.id} onPress={() => router.push(`/group/${g.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Blob icon="people" color="#4C6EF5" size={40} />
                    <View style={{ flex: 1 }}>
                      <Txt v="label">{g.name}</Txt>
                      <Txt v="small">{g.members.toLocaleString()} members</Txt>
                    </View>
                  </Card>
                ))}
              </>
            ) : null}

            {nothing ? <Notice icon="search-outline">No exact matches in TribeMate yet — locals can help.</Notice> : null}

            <Card style={{ gap: 10, borderColor: c.magic, borderWidth: 1.5 }}>
              <Row gap={8}>
                <Ionicons name="megaphone" size={18} color={c.magic} />
                <Txt v="h2">Ask the Community</Txt>
              </Row>
              <Txt v="muted">“{res.ask}”</Txt>
              <Button title="Post this question" icon="send" onPress={goAsk} />
            </Card>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function PriceBar({ label, n, color }: { label: string; n: number; color: string }) {
  const { c } = useAppTheme();
  return (
    <View style={{ flexGrow: 1, minWidth: 90, backgroundColor: c.surfaceAlt, borderRadius: 12, padding: 8, gap: 2 }}>
      <Text style={{ color, fontFamily: F.w800, fontSize: 13 }}>{label}</Text>
      <Txt v="small">{n} place{n === 1 ? '' : 's'}</Txt>
    </View>
  );
}
