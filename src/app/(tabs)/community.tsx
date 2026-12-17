import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { EventCard, RequestCard } from '../../components/listing';
import { Blob, Button, Card, Chip, ChipRow, EmptyState, Row, Screen, SectionHeader, Segmented, SourceBadge, Txt, useToast } from '../../components/ui';
import { city, country, placeLabel } from '../../data/locations';
import type { Group } from '../../data/types';
import { useStore } from '../../state/AppStore';
import { useAppTheme } from '../../theme/ThemeContext';
import { F } from '../../theme/fonts';

type Tab = 'groups' | 'events' | 'requests';
type EvFilter = 'all' | 'home' | 'festival' | 'cultural' | 'sports' | 'health' | 'seasonal' | 'family' | 'free' | 'mine';

export default function Community() {
  const params = useLocalSearchParams<{ tab?: string; kind?: string }>();
  const { c, isDark } = useAppTheme();
  const toast = useToast();
  const { groups, joinedGroups, toggleGroup, requests, effectiveStatus, events, joinedEvents, location, profile } = useStore();
  const [tab, setTab] = useState<Tab>('groups');
  const [scopeHere, setScopeHere] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'active' | 'mine' | 'all'>('active');
  const [ev, setEv] = useState<EvFilter>('all');
  const [langOnly, setLangOnly] = useState(false);

  useEffect(() => {
    if (params.tab === 'requests' || params.tab === 'events' || params.tab === 'groups') setTab(params.tab);
    if (params.tab === 'activities') setTab('events');
    if (params.kind) setEv(params.kind as EvFilter);
  }, [params.tab, params.kind]);

  const here = (x: { countryId: string; cityId?: string }) =>
    !scopeHere || (x.countryId === location.countryId && (!location.cityId || !x.cityId || x.cityId === location.cityId));

  const lang = profile?.language;
  const home = profile?.homeCountryId;
  const mine = groups.filter((g) => joinedGroups.includes(g.id));
  const discover = groups
    .filter((g) => !joinedGroups.includes(g.id) && here(g))
    .filter((g) => !langOnly || g.forLanguage === lang || g.forCountry === home)
    .sort((a, b) => Number(b.forLanguage === lang) * 2 + Number(b.forCountry === home) - (Number(a.forLanguage === lang) * 2 + Number(a.forCountry === home)));
  const reqs = requests.filter((q) => {
    if (statusFilter === 'mine') return q.mine;
    if (!here(q)) return false;
    if (statusFilter === 'active') return !['closed', 'fulfilled'].includes(effectiveStatus(q));
    return true;
  });
  const todayIso = new Date().toISOString().slice(0, 10);
  const evs = events
    .filter((e) => here(e) && e.date >= todayIso)
    .filter((e) => {
      switch (ev) {
        case 'home':
          return e.homeCountryId === home || (!!lang && e.language === lang);
        case 'family':
          return !!e.familyFriendly;
        case 'free':
          return e.free;
        case 'mine':
          return joinedEvents.includes(e.id);
        case 'all':
          return true;
        default:
          return e.kind === ev;
      }
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  const placeName = city(location.cityId)?.name ?? country(location.countryId)?.name;

  const GroupCard = ({ g }: { g: Group }) => {
    const joined = joinedGroups.includes(g.id);
    const yours = g.forLanguage === lang || g.forCountry === home;
    return (
      <Card onPress={() => router.push(`/group/${g.id}`)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Blob icon={g.privacy === 'private' ? 'lock-closed' : 'people'} color={isDark ? '#8299FF' : '#4C6EF5'} size={46} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="label" style={{ fontSize: 15 }}>{g.name} {country(g.forCountry)?.flag ?? ''}</Txt>
          <Txt v="small">{g.members.toLocaleString()} members · {placeLabel(g.countryId, g.cityId)}</Txt>
          {yours ? <Txt v="small" style={{ color: c.magic, fontFamily: F.w700 }}>✦ {g.forLanguage === lang ? `Speaks ${lang}` : 'From your home country'}</Txt> : null}
        </View>
        <Button
          small
          variant={joined ? 'secondary' : 'primary'}
          title={joined ? 'Joined' : g.privacy === 'private' ? 'Request' : 'Join'}
          onPress={() => {
            if (g.privacy === 'private' && !joined) return toast('Join requests for private groups need the backend — coming soon.');
            toggleGroup(g.id);
            toast(joined ? `Left ${g.name}` : `Joined ${g.name}`);
          }}
        />
      </Card>
    );
  };

  const EV_CHIPS: { id: EvFilter; label: string; icon: string }[] = [
    { id: 'all', label: 'All', icon: 'apps' },
    { id: 'home', label: `From home ${country(home)?.flag ?? ''}`, icon: 'heart' },
    { id: 'festival', label: 'Festivals', icon: 'sparkles' },
    { id: 'cultural', label: 'Cultural', icon: 'musical-notes' },
    { id: 'sports', label: 'Sports', icon: 'football' },
    { id: 'health', label: 'Health', icon: 'medkit' },
    { id: 'seasonal', label: 'Seasonal', icon: 'snow' },
    { id: 'family', label: 'Family', icon: 'people' },
    { id: 'free', label: 'Free', icon: 'pricetag' },
    { id: 'mine', label: 'Going', icon: 'checkmark-circle' },
  ];

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt v="display">Community</Txt>
        <Button small title="Ask" icon="megaphone" onPress={() => router.push('/ask')} />
      </Row>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'groups', label: 'Groups', icon: 'people-outline' },
          { value: 'events', label: 'Events', icon: 'calendar-outline' },
          { value: 'requests', label: 'Requests', icon: 'megaphone-outline' },
        ]}
      />
      <ChipRow>
        <Chip icon="location-outline" label={`In ${placeName}`} selected={scopeHere} onPress={() => setScopeHere(true)} />
        <Chip icon="globe-outline" label="Worldwide" selected={!scopeHere} onPress={() => setScopeHere(false)} />
        {tab === 'groups' ? <Chip icon="language-outline" label={`My language & country`} selected={langOnly} onPress={() => setLangOnly(!langOnly)} /> : null}
      </ChipRow>

      {tab === 'groups' ? (
        <>
          <SectionHeader title="My groups" />
          {mine.length ? mine.map((g) => <GroupCard key={g.id} g={g} />) : <Txt v="muted">You haven’t joined any groups yet — your language and country groups are first below.</Txt>}
          <SectionHeader title="Discover groups" />
          {discover.length ? (
            discover.map((g) => <GroupCard key={g.id} g={g} />)
          ) : (
            <Card>
              <EmptyState icon="people-outline" title="No groups here yet" body="Try Worldwide, or check back as the community grows." />
            </Card>
          )}
          <Row gap={6}>
            <SourceBadge source="sample" />
            <Txt v="small">Groups shown are sample communities. Creating groups opens in Phase 2.</Txt>
          </Row>
        </>
      ) : null}

      {tab === 'events' ? (
        <>
          <ChipRow>
            {EV_CHIPS.map((x) => (
              <Chip key={x.id} label={x.label} icon={x.icon as 'apps'} selected={ev === x.id} onPress={() => setEv(x.id)} />
            ))}
          </ChipRow>
          {evs.length ? (
            evs.map((e) => <EventCard key={e.id} e={e} />)
          ) : (
            <Card>
              <EmptyState icon="calendar-outline" title="No events match" body="Try another filter or Worldwide." />
            </Card>
          )}
          <Row gap={6}>
            <Ionicons name="information-circle-outline" size={14} color={c.textMuted} />
            <Txt v="small" style={{ flex: 1 }}>Embassy events are never invented here — check your embassy’s official site from the Embassy page.</Txt>
          </Row>
        </>
      ) : null}

      {tab === 'requests' ? (
        <>
          <ChipRow>
            <Chip label="Active" selected={statusFilter === 'active'} onPress={() => setStatusFilter('active')} />
            <Chip label="My requests" selected={statusFilter === 'mine'} onPress={() => setStatusFilter('mine')} />
            <Chip label="All incl. closed" selected={statusFilter === 'all'} onPress={() => setStatusFilter('all')} />
          </ChipRow>
          {reqs.length ? (
            reqs.map((q) => <RequestCard key={q.id} q={q} />)
          ) : (
            <Card>
              <EmptyState icon="megaphone-outline" title="No requests yet" body="Need something? Ask and locals can respond." action="Ask the Community" onAction={() => router.push('/ask')} />
            </Card>
          )}
        </>
      ) : null}
    </Screen>
  );
}
