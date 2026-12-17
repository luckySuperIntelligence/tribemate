import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EventCard, ListingTile, LocationSheet, RequestCard, RideCard } from '../../components/listing';
import { Logo, Skyline } from '../../components/brand';
import { Blob, Card, EmptyState, Gradient, Notice, Row, SectionHeader, Txt, shade } from '../../components/ui';
import { TILES } from '../../data/categories';
import { GREETING, city, country } from '../../data/locations';
import { seasonsNow } from '../../data/seasonal';
import type { Category, Listing } from '../../data/types';
import { promptIdeas } from '../../lib/assistant';
import { googleEnabled } from '../../services/places';
import { useStore } from '../../state/AppStore';
import { LIVE_SUPPORTED, useLive } from '../../state/useLive';
import { tint, useAppTheme } from '../../theme/ThemeContext';
import { F } from '../../theme/fonts';

function timeGreeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function Home() {
  const { c, isDark, toggle } = useAppTheme();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const { profile, location, setLocation, listings, ratingFor, groups, requests, events, rides, effectiveStatus, favorites, useGps, origin } = store;
  const [locOpen, setLocOpen] = useState(false);
  const ideas = useMemo(() => promptIdeas(profile, location.cityId), [profile, location.cityId]);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 2800);
    return () => clearInterval(t);
  }, []);

  const inArea = (l: { countryId: string; cityId?: string }) => l.countryId === location.countryId && (!location.cityId || l.cityId === location.cityId);
  const local = useMemo(() => listings.filter((l) => inArea(l) && !l.sold), [listings, location]); // eslint-disable-line react-hooks/exhaustive-deps
  const score = (l: Listing) => {
    const r = ratingFor(l.id);
    return r.avg * Math.log2(r.count + 2) + l.popularity / 40;
  };
  const top = (cat?: Category) => [...local].filter((l) => !cat || l.category === cat).filter((l) => l.category !== 'market').sort((a, b) => score(b) - score(a)).slice(0, 8);

  const home = country(profile?.homeCountryId);
  const lang = profile?.language ?? 'English';
  const placeName = city(location.cityId)?.name ?? country(location.countryId)?.name ?? 'Anywhere';

  // ---- Picked for you: home cuisine, own community, own language, close by
  const forYou = useMemo(() => {
    const picks: { l: Listing; why: string; s: number }[] = [];
    for (const l of local) {
      if (l.category === 'market') continue;
      let s = 0;
      let why = '';
      if (home && l.communityOf?.includes(home.id)) {
        s += 3;
        why = `Loved by ${home.people} here`;
      }
      if (l.languages?.includes(lang) && lang !== 'English') {
        s += 2.5;
        why = why || `${lang} spoken`;
      }
      if (home && (l.cuisine ?? '').includes(home.cuisine)) {
        s += 2;
        why = why || `Taste of ${home.name}`;
      }
      if (profile?.interests.some((i) => (l.tags ?? []).includes(i.toLowerCase()) || l.subcategory.toLowerCase().includes(i.toLowerCase()))) {
        s += 1;
        why = why || 'Matches your interests';
      }
      if (s > 0) picks.push({ l, why, s: s + score(l) / 10 });
    }
    return picks.sort((a, b) => b.s - a.s).slice(0, 8);
  }, [local, home, lang, profile]); // eslint-disable-line react-hooks/exhaustive-deps

  const myGroups = groups
    .filter((g) => g.countryId === location.countryId && (!location.cityId || !g.cityId || g.cityId === location.cityId))
    .map((g) => ({ g, s: (g.forLanguage === lang ? 3 : 0) + (g.forCountry === home?.id ? 2 : 0) + (g.tags.includes('newcomers') ? 0.5 : 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 6);
  const todayIso = new Date().toISOString().slice(0, 10);
  const upcoming = events.filter((e) => inArea(e) && e.date >= todayIso).sort((a, b) => a.date.localeCompare(b.date));
  const fromHome = upcoming.filter((e) => e.homeCountryId === home?.id || (e.language && e.language === lang));
  const localRides = rides.filter((r) => r.countryId === location.countryId && (!location.cityId || r.fromCityId === location.cityId) && r.date >= todayIso).slice(0, 2);
  const localRequests = requests.filter((q) => inArea(q) && !['closed', 'fulfilled'].includes(effectiveStatus(q))).slice(0, 3);
  const seasons = seasonsNow();

  // ---- Live places around (phone app only)
  const liveFood = useLive('food', origin, 2);
  const liveShop = useLive('shopping', origin, 3);
  const live = [...liveFood.items.slice(0, 6), ...liveShop.items.slice(0, 4)];
  const liveLoading = liveFood.loading || liveShop.loading;

  const Rail = ({ items }: { items: { l: Listing; why?: string }[] }) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 16, paddingLeft: 16, paddingVertical: 4 }} style={{ marginHorizontal: -16 }}>
      {items.map(({ l, why }) => (
        <ListingTile key={l.id} l={l} why={why} />
      ))}
    </ScrollView>
  );

  const prompt = ideas[tick % ideas.length];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {/* ---------- Hero ---------- */}
        <Gradient colors={c.hero} style={{ paddingTop: insets.top + 10, paddingBottom: 64, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
            <Skyline height={86} opacity={isDark ? 0.18 : 0.16} />
          </View>
          <View style={{ maxWidth: 720, width: '100%', alignSelf: 'center', gap: 16, paddingHorizontal: 16 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Logo primary={isDark ? c.hero[0] : c.primary} accent={c.accent} size={34} />
              <Row>
                <HeroIcon icon={isDark ? 'sunny' : 'moon'} label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onPress={toggle} />
                <HeroIcon icon="heart" label="Saved" onPress={() => router.push('/saved')} dot={favorites.length > 0} />
              </Row>
            </Row>
            <View style={{ gap: 2 }}>
              <Text style={{ color: 'rgba(255,255,255,0.82)', fontSize: 14, fontFamily: F.w600 }}>
                {timeGreeting()} · {GREETING[lang] ?? 'Hello'}
              </Text>
              <Text style={{ color: c.heroText, fontSize: 27, fontFamily: F.w800, letterSpacing: -0.6 }} numberOfLines={2}>
                Where to today, {profile?.name.split(' ')[0]}?
              </Text>
            </View>
            <Pressable onPress={() => setLocOpen(true)} accessibilityRole="button" accessibilityLabel="Change location" style={{ alignSelf: 'flex-start' }}>
              <Row gap={6} style={{ backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' }}>
                <Ionicons name={useGps ? 'navigate' : 'location'} size={15} color="#fff" />
                <Text style={{ color: '#fff', fontFamily: F.w700, fontSize: 14 }}>
                  {useGps ? `Near you · ${placeName}` : `${country(location.countryId)?.flag} ${placeName}${location.cityId ? `, ${country(location.countryId)?.name}` : ''}`}
                </Text>
                <Ionicons name="chevron-down" size={14} color="rgba(255,255,255,0.85)" />
              </Row>
            </Pressable>
          </View>
        </Gradient>

        <View style={{ paddingHorizontal: 16, marginTop: -44, maxWidth: 720, width: '100%', alignSelf: 'center', gap: 12 }}>
          <Card style={{ padding: 10, gap: 10, borderRadius: 22 }}>
            <Pressable onPress={() => router.push('/assistant')} accessibilityRole="search" accessibilityLabel="Ask the TribeMate assistant">
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surfaceAlt, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 12 }}>
                <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: c.magicBg, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="sparkles" size={18} color={c.magic} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.textMuted, fontSize: 11, fontFamily: F.w700, letterSpacing: 0.3 }}>Ask TribeMate</Text>
                  <Text style={{ color: c.text, fontSize: 15, fontFamily: F.w600 }} numberOfLines={1}>“{prompt}”</Text>
                </View>
                <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="search" size={18} color={c.onPrimary} />
                </View>
              </View>
            </Pressable>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {ideas.slice(0, 6).map((p) => (
                <Pressable key={p} onPress={() => router.push({ pathname: '/assistant', params: { q: p } })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.primarySoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 }}>
                    <Ionicons name="sparkles-outline" size={12} color={c.primary} />
                    <Text style={{ color: c.primary, fontSize: 12.5, fontFamily: F.w700 }}>{p}</Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </Card>

          <Card style={{ paddingHorizontal: 6, paddingVertical: 14, borderRadius: 22 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
              {TILES.map((t) => (
                <Pressable key={t.key} style={({ pressed }) => ({ width: '25%', alignItems: 'center', gap: 6, opacity: pressed ? 0.7 : 1 })} onPress={() => router.push(t.to as '/explore')}>
                  <Blob icon={t.icon} color={isDark ? t.colorDark : t.color} size={52} />
                  <Text style={{ color: c.text, fontSize: 12, fontFamily: F.w600 }} numberOfLines={1}>{t.label}</Text>
                </Pressable>
              ))}
            </View>
          </Card>
        </View>

        <View style={{ padding: 16, gap: 18, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
          {/* ---------- Seasonal ---------- */}
          {seasons.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }} style={{ marginHorizontal: -16 }}>
              {seasons.map((s) => (
                <Pressable key={s.id} onPress={() => router.push({ pathname: '/seasonal', params: { id: s.id } })}>
                  <View style={{ width: 286, borderRadius: 22, padding: 16, gap: 8, minHeight: 124, backgroundColor: tint(s.colors[0], isDark ? 0.2 : 0.11), borderWidth: 1, borderColor: tint(s.colors[0], isDark ? 0.35 : 0.22), overflow: 'hidden' }}>
                    <View style={{ position: 'absolute', right: -26, top: -26, width: 110, height: 110, borderRadius: 55, backgroundColor: tint(s.colors[1], 0.14) }} />
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text style={{ color: isDark ? shade(s.colors[0], 0.45) : shade(s.colors[0], -0.2), fontSize: 11, fontFamily: F.w800, letterSpacing: 0.6 }}>THIS SEASON</Text>
                      <Blob icon={s.icon} color={s.colors[0]} size={36} solid />
                    </Row>
                    <Text style={{ color: c.text, fontSize: 18, fontFamily: F.w800 }}>{s.title}</Text>
                    <Text style={{ color: c.textMuted, fontSize: 13, fontFamily: F.w500 }}>{s.subtitle}</Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}

          {/* ---------- Picked for you ---------- */}
          {forYou.length ? (
            <>
              <View>
                <SectionHeader title="Picked for you ✦" action="More" onAction={() => router.push('/explore')} />
                <Txt v="small">
                  {home ? `${home.flag} From ${home.name}` : ''} · speaks {lang} · in {placeName}
                </Txt>
              </View>
              <Rail items={forYou} />
            </>
          ) : null}

          {myGroups.length ? (
            <>
              <SectionHeader title="Your people here" action="All groups" onAction={() => router.push('/community')} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }} style={{ marginHorizontal: -16 }}>
                {myGroups.map(({ g }) => (
                  <Card key={g.id} onPress={() => router.push(`/group/${g.id}`)} style={{ width: 210, gap: 6 }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Blob icon="people" color={isDark ? '#8299FF' : '#4C6EF5'} size={38} />
                      <Text style={{ fontSize: 20 }}>{country(g.forCountry)?.flag ?? ''}</Text>
                    </Row>
                    <Txt v="label" numberOfLines={2}>{g.name}</Txt>
                    <Txt v="small">{g.members.toLocaleString()} members{g.forLanguage === lang ? ` · speaks ${lang}` : ''}</Txt>
                  </Card>
                ))}
              </ScrollView>
            </>
          ) : null}

          {fromHome.length ? (
            <>
              <SectionHeader title={`Celebrate home ${home?.flag ?? ''}`} action="All events" onAction={() => router.push('/community?tab=events')} />
              {fromHome.slice(0, 2).map((e) => (
                <EventCard key={e.id} e={e} compact />
              ))}
            </>
          ) : null}

          {/* ---------- Ask the community ---------- */}
          <Pressable onPress={() => router.push('/ask')}>
            <Gradient colors={[c.accent, shade(c.accent, -0.18)]} style={{ borderRadius: 22, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="megaphone" size={24} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontFamily: F.w800, fontSize: 17 }}>Ask the Community</Text>
                <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>Can’t find it? Locals who know will answer.</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#fff" />
            </Gradient>
          </Pressable>

          {/* ---------- Live around you ---------- */}
          <View>
            <SectionHeader title="Live around you" action="Explore map data" onAction={() => router.push('/explore?cat=food')} />
            <Txt v="small">Real places from OpenStreetMap{googleEnabled() ? ' and Google' : ''}, within a few km</Txt>
          </View>
          {!LIVE_SUPPORTED ? (
            <Notice icon="phone-portrait-outline">Live places load in the phone app — this browser preview can’t reach outside data. Below are TribeMate listings.</Notice>
          ) : liveLoading ? (
            <Txt v="muted">Finding places near you…</Txt>
          ) : live.length ? (
            <Rail items={live.map((l) => ({ l }))} />
          ) : (
            <Notice icon="cloud-offline-outline">
              {liveFood.errors[0] ?? 'No mapped places found close by.'} Showing TribeMate listings instead.
            </Notice>
          )}

          {local.length === 0 ? (
            <Card>
              <EmptyState icon="map-outline" title={`Nothing listed in ${placeName} yet`} body="Be the first to add a place, or ask locals for help." action="Add a listing" onAction={() => router.push('/post')} />
            </Card>
          ) : (
            <>
              <SectionHeader title={`Top rated in ${placeName}`} action="See all" onAction={() => router.push({ pathname: '/explore', params: { sort: 'rating' } })} />
              <Rail items={top().map((l) => ({ l }))} />
            </>
          )}

          {upcoming.length ? (
            <>
              <SectionHeader title="This week & coming up" action="All" onAction={() => router.push('/community?tab=events')} />
              {upcoming
                .filter((e) => !fromHome.slice(0, 2).includes(e))
                .slice(0, 3)
                .map((e) => (
                  <EventCard key={e.id} e={e} compact />
                ))}
            </>
          ) : null}

          {localRides.length ? (
            <>
              <SectionHeader title="Rides between cities" action="All rides" onAction={() => router.push('/rides')} />
              {localRides.map((r) => (
                <RideCard key={r.id} r={r} />
              ))}
            </>
          ) : null}

          {home && home.id !== location.countryId ? (
            <Card onPress={() => router.push('/embassy')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Blob icon="flag" color={isDark ? '#4DB3FF' : '#0B84D6'} size={44} />
              <View style={{ flex: 1 }}>
                <Txt v="label" style={{ fontSize: 15 }}>
                  {home.flag} {home.name} embassy & help
                </Txt>
                <Txt v="small">Embassy and consulate locations, official links, emergency numbers</Txt>
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
            </Card>
          ) : null}

          {localRequests.length ? (
            <>
              <SectionHeader title="People are asking" action="All" onAction={() => router.push('/community?tab=requests')} />
              {localRequests.map((q) => (
                <RequestCard key={q.id} q={q} />
              ))}
            </>
          ) : null}

          <Txt v="small" style={{ textAlign: 'center' }}>Items marked “Sample data” are fictional examples for this prototype.</Txt>
        </View>
      </ScrollView>

      <LocationSheet visible={locOpen} onClose={() => setLocOpen(false)} onPick={setLocation} initialCountry={location.countryId} />
    </View>
  );
}

function HeroIcon({ icon, label, onPress, dot }: { icon: 'sunny' | 'moon' | 'heart'; label: string; onPress: () => void; dot?: boolean }) {
  return (
    <Pressable accessibilityLabel={label} onPress={onPress} hitSlop={6} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={19} color="#fff" />
      {dot ? <View style={{ position: 'absolute', top: 8, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFC24D' }} /> : null}
    </Pressable>
  );
}
