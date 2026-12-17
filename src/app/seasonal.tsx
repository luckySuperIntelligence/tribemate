import { Ionicons } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { EventCard, ListingRow } from '../components/listing';
import { Card, Chip, ChipRow, EmptyState, Gradient, Row, Screen, SectionHeader, Txt, shade } from '../components/ui';
import { SEASONS, seasonsNow } from '../data/seasonal';
import { useStore } from '../state/AppStore';
import { useAppTheme } from '../theme/ThemeContext';
import { F } from '../theme/fonts';

export default function Seasonal() {
  const params = useLocalSearchParams<{ id?: string }>();
  const { c, isDark } = useAppTheme();
  const { listings, events, location } = useStore();
  const now = seasonsNow();
  const [id, setId] = useState(params.id ?? now[0]?.id ?? SEASONS[0].id);
  const s = SEASONS.find((x) => x.id === id) ?? SEASONS[0];
  const inArea = (x: { countryId: string; cityId?: string }) => x.countryId === location.countryId && (!location.cityId || x.cityId === location.cityId);
  const today = new Date().toISOString().slice(0, 10);
  const items = listings.filter((l) => inArea(l) && !l.sold && s.tags?.some((t) => l.tags?.includes(t)));
  const evs = events.filter((e) => inArea(e) && e.date >= today && s.eventKinds?.includes(e.kind));

  return (
    <>
      <Stack.Screen options={{ title: 'Seasonal' }} />
      <Screen edges={[]}>
        <ChipRow>
          {SEASONS.map((x) => (
            <Chip key={x.id} label={`${now.includes(x) ? '● ' : ''}${x.title}`} selected={x.id === id} onPress={() => setId(x.id)} />
          ))}
        </ChipRow>
        <Gradient colors={isDark ? [shade(s.colors[0], -0.35), shade(s.colors[1], -0.35)] : s.colors} style={{ borderRadius: 24, padding: 18, gap: 6 }}>
          <Ionicons name={s.icon as 'snow'} size={30} color="#fff" />
          <Text style={{ color: '#fff', fontSize: 24, fontFamily: F.w800 }}>{s.title}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.92)', fontSize: 14 }}>{s.subtitle}</Text>
        </Gradient>

        <SectionHeader title="Ask the assistant" />
        {s.prompts.map((p) => (
          <Pressable key={p} onPress={() => router.push({ pathname: '/assistant', params: { q: p } })}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 }}>
              <Ionicons name="sparkles" size={18} color={c.magic} />
              <Txt style={{ flex: 1, fontFamily: F.w600 }}>{p}</Txt>
              <Ionicons name="chevron-forward" size={16} color={c.textMuted} />
            </Card>
          </Pressable>
        ))}

        {evs.length ? (
          <>
            <SectionHeader title="Events" />
            {evs.map((e) => (
              <EventCard key={e.id} e={e} compact />
            ))}
          </>
        ) : null}

        <SectionHeader title="Places & items" />
        {items.length ? (
          items.map((l) => <ListingRow key={l.id} l={l} />)
        ) : (
          <Card>
            <EmptyState icon="leaf-outline" title="Nothing tagged for this season here yet" body="Businesses can tag their listings for seasons. Try the assistant prompts above." />
          </Card>
        )}
        <Row gap={6}>
          <Ionicons name="information-circle-outline" size={14} color={c.textMuted} />
          <Txt v="small" style={{ flex: 1 }}>Festival and religious dates vary by country and calendar; check local announcements.</Txt>
        </Row>
        <View style={{ height: 8 }} />
      </Screen>
    </>
  );
}
