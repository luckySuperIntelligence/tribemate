import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ListingRow, LocationSheet, RequestCard } from '../../components/listing';
import { Blob, Button, Card, Chip, ChipRow, EmptyState, Row, Segmented, Sheet, Toggle, Txt, webNoOutline } from '../../components/ui';
import { CATEGORIES, CATEGORY_LIST, type FilterDef } from '../../data/categories';
import { city, country, distanceKm, placeLabel } from '../../data/locations';
import type { Category, CommunityRequest, Group, Listing, Source } from '../../data/types';
import { haystack, isOpenNow, listingWords, matchesTokens, parseQuery } from '../../lib/search';
import { googleEnabled, linkOuts } from '../../services/places';
import { useStore } from '../../state/AppStore';
import { LIVE_SUPPORTED, useLive } from '../../state/useLive';
import { useAppTheme } from '../../theme/ThemeContext';
import { F } from '../../theme/fonts';

type Scope = 'all' | Category | 'groups' | 'requests';
type Sort = 'relevance' | 'nearest' | 'rating' | 'reviews' | 'price_low' | 'price_high' | 'recent';

const SORTS: { id: Sort; label: string }[] = [
  { id: 'relevance', label: 'Best match' },
  { id: 'nearest', label: 'Nearest' },
  { id: 'rating', label: 'Highest rated' },
  { id: 'reviews', label: 'Most reviewed' },
  { id: 'price_low', label: 'Lowest price' },
  { id: 'price_high', label: 'Highest price' },
  { id: 'recent', label: 'Recently added' },
];

type Common = {
  sub: string | null;
  minRating: number;
  verified: boolean;
  openNow: boolean;
  price: 0 | 1 | 2 | 3;
  withinKm: number;
  sources: Source[];
  recent: boolean;
};
const NO_COMMON: Common = { sub: null, minRating: 0, verified: false, openNow: false, price: 0, withinKm: 0, sources: [], recent: false };
const SOURCE_LABEL: Record<Source, string> = { homecircle: 'TribeMate users', sample: 'Sample data', osm: 'OpenStreetMap', google: 'Google' };

type Item = { kind: 'listing'; l: Listing } | { kind: 'group'; g: Group } | { kind: 'request'; q: CommunityRequest };

export default function Explore() {
  const params = useLocalSearchParams<{ cat?: string; sub?: string; sort?: string; q?: string }>();
  const { c, isDark } = useAppTheme();
  const { listings, groups, requests, location, setLocation, ratingFor, recentSearches, addRecentSearch, effectiveStatus, origin, useGps } = useStore();

  const [q, setQ] = useState('');
  const [scope, setScope] = useState<Scope>('all');
  const [sort, setSort] = useState<Sort>('relevance');
  const [f, setF] = useState<Common>(NO_COMMON);
  const [cf, setCf] = useState<Record<string, string | boolean>>({});
  const [view, setView] = useState<'list' | 'map'>('list');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [locOpen, setLocOpen] = useState(false);

  useEffect(() => {
    if (params.cat && params.cat in CATEGORIES) setScope(params.cat as Category);
    if (params.sub !== undefined) setF((x) => ({ ...x, sub: params.sub || null }));
    if (params.sort) setSort(params.sort as Sort);
    if (params.q) setQ(params.q);
  }, [params.cat, params.sub, params.sort, params.q]);

  const isCat = scope in CATEGORIES;
  const cat = isCat ? (scope as Category) : undefined;
  const live = useLive(cat, origin, f.withinKm && f.withinKm <= 10 ? Math.max(1, f.withinKm) : 4);

  const parsed = useMemo(() => parseQuery(q), [q]);
  const effCountry = parsed.countryId ?? location.countryId;
  const effCity = parsed.cityId ?? (parsed.countryId ? null : location.cityId);
  const inWhere = (x: { countryId: string; cityId?: string }) => x.countryId === effCountry && (!effCity || !x.cityId || x.cityId === effCity);
  const km = (l: Listing) => (l.lat !== undefined && l.lng !== undefined ? distanceKm(origin, { lat: l.lat, lng: l.lng }) : undefined);
  const catFilters: FilterDef[] = cat ? CATEGORIES[cat].filters : [];

  const results: Item[] = useMemo(() => {
    const out: Item[] = [];
    if (scope === 'all' || isCat) {
      const pool = [...listings, ...(parsed.cityId || parsed.countryId ? [] : live.items)];
      let ls = pool.filter((l) => {
        if (cat && l.category !== cat) return false;
        if (scope === 'all' && l.category === 'embassy') return false;
        if (!inWhere(l)) return false;
        if (parsed.tokens.length && !matchesTokens(parsed.tokens, listingWords(l))) return false;
        if (f.sub && l.subcategory !== f.sub) return false;
        const r = ratingFor(l.id);
        const avg = r.count ? r.avg : l.extRating?.avg ?? 0;
        if (f.minRating && avg < f.minRating) return false;
        if (f.verified && (!l.verifications.some((v) => ['business', 'listing', 'identity'].includes(v.kind)) || l.verifications.some((v) => v.kind === 'under_review'))) return false;
        if (f.openNow && isOpenNow(l) !== true) return false;
        if (f.price && (l.priceLevel ?? (l.tags?.includes('budget') ? 1 : 0)) !== f.price && !(f.price === 3 && (l.priceLevel ?? 0) >= 3)) return false;
        if (f.withinKm) {
          const d = km(l);
          if (d === undefined || d > f.withinKm) return false;
        }
        if (f.sources.length && !f.sources.includes(l.source)) return false;
        if (f.recent && (Date.now() - new Date(l.createdAt).getTime()) / 86400000 > 30) return false;
        for (const def of catFilters) {
          const v = cf[def.key];
          if (!v) continue;
          if (def.kind === 'toggle' && !def.test(l)) return false;
          if (def.kind === 'choice' && typeof v === 'string' && !def.test(l, v)) return false;
        }
        return true;
      });
      const priceOf = (l: Listing) => l.price?.amount ?? (l.priceLevel ? l.priceLevel * 1000 : Number.MAX_SAFE_INTEGER);
      ls = ls.sort((a, b) => {
        const ra = ratingFor(a.id);
        const rb = ratingFor(b.id);
        const avgA = ra.count ? ra.avg : a.extRating?.avg ?? 0;
        const avgB = rb.count ? rb.avg : b.extRating?.avg ?? 0;
        switch (sort) {
          case 'nearest':
            return (km(a) ?? 999) - (km(b) ?? 999);
          case 'rating':
            return avgB - avgA || rb.count - ra.count;
          case 'reviews':
            return rb.count + (b.extRating?.count ?? 0) / 100 - (ra.count + (a.extRating?.count ?? 0) / 100);
          case 'price_low':
            return priceOf(a) - priceOf(b);
          case 'price_high':
            return (b.price?.amount ?? b.priceLevel ?? -1) - (a.price?.amount ?? a.priceLevel ?? -1);
          case 'recent':
            return b.createdAt.localeCompare(a.createdAt);
          default:
            return b.popularity / 20 + avgB * 2 - (km(b) ?? 5) * 0.3 - (a.popularity / 20 + avgA * 2 - (km(a) ?? 5) * 0.3);
        }
      });
      ls.forEach((l) => out.push({ kind: 'listing', l }));
    }
    if (scope === 'all' || scope === 'groups') {
      groups
        .filter((g) => g.countryId === effCountry && (!effCity || !g.cityId || g.cityId === effCity))
        .filter((g) => !parsed.tokens.length || matchesTokens(parsed.tokens, haystack([g.name, g.description, ...g.tags, city(g.cityId)?.name, country(g.countryId)?.name, 'community group'])))
        .forEach((g) => out.push({ kind: 'group', g }));
    }
    if (scope === 'all' || scope === 'requests') {
      requests
        .filter((r) => inWhere(r))
        .filter((r) => !parsed.tokens.length || matchesTokens(parsed.tokens, haystack([r.title, r.description, r.category, r.area, 'request'])))
        .filter((r) => scope === 'requests' || effectiveStatus(r) !== 'closed')
        .forEach((r) => out.push({ kind: 'request', q: r }));
    }
    return out;
  }, [listings, live.items, groups, requests, scope, sort, f, cf, parsed, effCountry, effCity, ratingFor, origin]); // eslint-disable-line react-hooks/exhaustive-deps

  const active: { label: string; clear: () => void }[] = [];
  if (f.sub) active.push({ label: f.sub, clear: () => setF({ ...f, sub: null }) });
  if (f.minRating) active.push({ label: `${f.minRating}+ ★`, clear: () => setF({ ...f, minRating: 0 }) });
  if (f.verified) active.push({ label: 'Verified only', clear: () => setF({ ...f, verified: false }) });
  if (f.openNow) active.push({ label: 'Open now', clear: () => setF({ ...f, openNow: false }) });
  if (f.price) active.push({ label: ['', '$ Budget', '$$ Mid', '$$$ Premium'][f.price], clear: () => setF({ ...f, price: 0 }) });
  if (f.withinKm) active.push({ label: `Within ${f.withinKm} km`, clear: () => setF({ ...f, withinKm: 0 }) });
  if (f.recent) active.push({ label: 'New this month', clear: () => setF({ ...f, recent: false }) });
  f.sources.forEach((s) => active.push({ label: SOURCE_LABEL[s], clear: () => setF({ ...f, sources: f.sources.filter((x) => x !== s) }) }));
  for (const def of catFilters) {
    const v = cf[def.key];
    if (v) active.push({ label: typeof v === 'string' ? `${def.label}: ${v}` : def.label, clear: () => setCf({ ...cf, [def.key]: false }) });
  }
  if (sort !== 'relevance') active.push({ label: SORTS.find((s) => s.id === sort)!.label, clear: () => setSort('relevance') });
  const resetAll = () => {
    setF(NO_COMMON);
    setCf({});
    setSort('relevance');
  };

  const whereLabel = useGps && !parsed.cityId ? `Near you · ${city(effCity)?.name ?? ''}` : effCity ? `${city(effCity)?.name}` : `${country(effCountry)?.flag} ${country(effCountry)?.name}`;
  const scopes: { id: Scope; label: string; icon: string; color: string }[] = [
    { id: 'all', label: 'All', icon: 'apps', color: isDark ? '#A99BFF' : '#5B3FD6' },
    ...CATEGORY_LIST.filter((m) => m.id !== 'embassy').map((m) => ({ id: m.id as Scope, label: m.short, icon: m.icon, color: isDark ? m.colorDark : m.color })),
    { id: 'groups', label: 'Groups', icon: 'people', color: isDark ? '#8299FF' : '#4C6EF5' },
    { id: 'requests', label: 'Requests', icon: 'megaphone', color: isDark ? '#FFAB4D' : '#FF8A00' },
  ];

  const liveLine = !cat
    ? null
    : !LIVE_SUPPORTED
      ? 'Live OpenStreetMap places load in the phone app.'
      : live.loading
        ? 'Loading live places…'
        : live.errors.length && !live.items.length
          ? `Live places unavailable (${live.errors[0]}).`
          : live.items.length
            ? `Includes ${live.items.length} live places from OpenStreetMap${googleEnabled() ? ' and Google' : ''}${live.fromCache ? ' (saved today)' : ''}.`
            : CATEGORIES[cat].osm.length
              ? 'No mapped places close by.'
              : null;

  const header = (
    <View style={{ gap: 12, paddingBottom: 4 }}>
      <Txt v="display">Explore</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 16, borderWidth: 1, borderColor: c.border, paddingHorizontal: 14 }}>
        <Ionicons name="search" size={20} color={c.textMuted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          onSubmitEditing={() => addRecentSearch(q)}
          placeholder="Try “Indian restaurants in Riyadh”"
          placeholderTextColor={c.textMuted}
          returnKeyType="search"
          style={[{ flex: 1, color: c.text, fontSize: 15, paddingVertical: 13 }, webNoOutline]}
        />
        {q ? (
          <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={18} color={c.textMuted} />
          </Pressable>
        ) : (
          <Pressable onPress={() => router.push('/assistant')} hitSlop={10} accessibilityLabel="Open assistant">
            <Ionicons name="sparkles" size={19} color={c.magic} />
          </Pressable>
        )}
      </View>
      {!q && recentSearches.length ? (
        <ChipRow>
          {recentSearches.map((r) => (
            <Chip key={r} label={r} icon="time-outline" onPress={() => setQ(r)} />
          ))}
        </ChipRow>
      ) : null}

      <FlatList
        horizontal
        data={scopes}
        keyExtractor={(s) => s.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 10, paddingRight: 8 }}
        renderItem={({ item: s }) => {
          const sel = scope === s.id;
          return (
            <Pressable
              onPress={() => {
                setScope(s.id);
                setF({ ...f, sub: null });
                setCf({});
              }}
              style={{ alignItems: 'center', gap: 5, width: 70, paddingVertical: 8, borderRadius: 16, backgroundColor: sel ? c.surface : 'transparent', borderWidth: sel ? 2 : 0, borderColor: s.color }}
            >
              <Blob icon={s.icon} color={s.color} size={40} />
              <Text style={{ color: sel ? c.text : c.textMuted, fontSize: 11, fontFamily: F.w800 }} numberOfLines={1}>{s.label}</Text>
            </Pressable>
          );
        }}
      />

      {cat ? (
        <ChipRow>
          {CATEGORIES[cat].subcats.map((s) => (
            <Chip key={s} label={s} selected={f.sub === s} onPress={() => setF({ ...f, sub: f.sub === s ? null : s })} />
          ))}
        </ChipRow>
      ) : null}

      <Row style={{ flexWrap: 'wrap' }}>
        <Chip icon={useGps ? 'navigate' : 'location-outline'} label={whereLabel} onPress={() => setLocOpen(true)} />
        <Chip icon="options-outline" label={`Filters${active.length ? ` (${active.length})` : ''}`} onPress={() => setFiltersOpen(true)} />
        <Chip icon="swap-vertical" label="Sort" onPress={() => setSortOpen(true)} />
      </Row>
      {active.length ? (
        <Row style={{ flexWrap: 'wrap' }}>
          {active.map((a) => (
            <Chip key={a.label} label={a.label} selected onRemove={a.clear} />
          ))}
          {active.length > 1 ? <Chip label="Reset all" icon="refresh" onPress={resetAll} /> : null}
        </Row>
      ) : null}
      {parsed.cityId || parsed.countryId ? <Txt v="small">Showing {placeLabel(parsed.countryId, parsed.cityId)} from your search.</Txt> : null}

      {cat === 'stay' ? (
        <Card style={{ gap: 8 }}>
          <Txt v="label">Also look on</Txt>
          <Row style={{ flexWrap: 'wrap' }}>
            {linkOuts(city(effCity)?.name ?? country(effCountry)?.name ?? '').map((o) => (
              <Chip key={o.label} label={o.label} icon="open-outline" onPress={() => WebBrowser.openBrowserAsync(o.url).catch(() => {})} />
            ))}
          </Row>
          <Txt v="small">These open the other site. Airbnb and Booking don’t offer an open listings feed, so TribeMate links to them instead of copying their listings.</Txt>
        </Card>
      ) : null}

      <Segmented<'list' | 'map'>
        value={view}
        onChange={setView}
        options={[
          { value: 'list', label: 'List', icon: 'list' },
          { value: 'map', label: 'Map', icon: 'map-outline' },
        ]}
      />
      <Txt v="small">
        {results.length} result{results.length === 1 ? '' : 's'}
        {liveLine ? ` · ${liveLine}` : ''}
      </Txt>
    </View>
  );

  const catSheet = cat ? CATEGORIES[cat] : null;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.bg }}>
      {view === 'map' ? (
        <View style={{ padding: 16, gap: 16, maxWidth: 900, width: '100%', alignSelf: 'center' }}>
          {header}
          <Card style={{ gap: 10 }}>
            <EmptyState
              icon="map-outline"
              title="In-app map comes next"
              body="Every result already carries real coordinates. Open the area in OpenStreetMap now; the in-app map with pins arrives with the next build."
            />
            <Button
              title="Open this area in OpenStreetMap"
              icon="open-outline"
              onPress={() => WebBrowser.openBrowserAsync(`https://www.openstreetmap.org/#map=14/${origin.lat.toFixed(4)}/${origin.lng.toFixed(4)}`).catch(() => {})}
            />
            <Button title="Back to list" variant="secondary" icon="list" onPress={() => setView('list')} />
          </Card>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(it) => (it.kind === 'listing' ? it.l.id : it.kind === 'group' ? it.g.id : it.q.id)}
          ListHeaderComponent={header}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40, maxWidth: 900, width: '100%', alignSelf: 'center' }}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={12}
          renderItem={({ item }) =>
            item.kind === 'listing' ? (
              <ListingRow l={item.l} />
            ) : item.kind === 'group' ? (
              <Card onPress={() => router.push(`/group/${item.g.id}`)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <Blob icon="people" color={isDark ? '#8299FF' : '#4C6EF5'} size={44} />
                <View style={{ flex: 1 }}>
                  <Txt v="label">{item.g.name}</Txt>
                  <Txt v="small">Community · {item.g.members.toLocaleString()} members · {placeLabel(item.g.countryId, item.g.cityId)}</Txt>
                </View>
              </Card>
            ) : (
              <RequestCard q={item.q} />
            )
          }
          ListEmptyComponent={
            <Card>
              <EmptyState icon="search-outline" title="No matches" body="Try fewer filters, another city, or ask locals directly." action="Ask the Community" onAction={() => router.push('/ask')} />
            </Card>
          }
        />
      )}

      <Sheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} title={catSheet ? `${catSheet.label} filters` : 'Filters'}>
        <Txt v="label">Distance from {useGps ? 'you' : `${city(location.cityId)?.name ?? 'city'} centre`}</Txt>
        <Row style={{ flexWrap: 'wrap' }}>
          {[0, 1, 3, 5, 10, 25].map((k) => (
            <Chip key={k} label={k ? `${k} km` : 'Any'} selected={f.withinKm === k} onPress={() => setF({ ...f, withinKm: k })} />
          ))}
        </Row>
        <Txt v="label">Minimum rating</Txt>
        <Row style={{ flexWrap: 'wrap' }}>
          {[0, 3, 4, 4.5].map((r) => (
            <Chip key={r} label={r ? `${r}+ ★` : 'Any'} selected={f.minRating === r} onPress={() => setF({ ...f, minRating: r })} />
          ))}
        </Row>
        <Txt v="label">Price</Txt>
        <Row style={{ flexWrap: 'wrap' }}>
          {(['Any', '$ Budget', '$$ Mid', '$$$ Premium'] as const).map((p, i) => (
            <Chip key={p} label={p} selected={f.price === i} onPress={() => setF({ ...f, price: i as Common['price'] })} />
          ))}
        </Row>
        <Toggle label="Verified only" hint="Business, listing or identity checks completed — not the same as a high rating." value={f.verified} onChange={(v) => setF({ ...f, verified: v })} />
        <Toggle label="Open now" hint="Uses each city’s local time." value={f.openNow} onChange={(v) => setF({ ...f, openNow: v })} />
        <Toggle label="New this month" value={f.recent} onChange={(v) => setF({ ...f, recent: v })} />

        {catFilters.length ? <Txt v="h2">{catSheet?.short} options</Txt> : null}
        {catFilters.map((def) =>
          def.kind === 'toggle' ? (
            <Toggle key={def.key} label={def.label} value={!!cf[def.key]} onChange={(v) => setCf({ ...cf, [def.key]: v })} />
          ) : (
            <View key={def.key} style={{ gap: 6 }}>
              <Txt v="label">{def.label}</Txt>
              <Row style={{ flexWrap: 'wrap' }}>
                <Chip label="Any" selected={!cf[def.key]} onPress={() => setCf({ ...cf, [def.key]: false })} />
                {def.options.map((o) => (
                  <Chip key={o} label={o} selected={cf[def.key] === o} onPress={() => setCf({ ...cf, [def.key]: o })} />
                ))}
              </Row>
            </View>
          ),
        )}

        <Txt v="label">Source</Txt>
        <Row style={{ flexWrap: 'wrap' }}>
          {(['homecircle', 'sample', 'osm', 'google'] as Source[]).map((s) => (
            <Chip
              key={s}
              label={SOURCE_LABEL[s]}
              selected={f.sources.includes(s)}
              onPress={() => setF({ ...f, sources: f.sources.includes(s) ? f.sources.filter((x) => x !== s) : [...f.sources, s] })}
            />
          ))}
        </Row>
        {!googleEnabled() ? <Txt v="small">Google results appear once a Google Places key is added to the app.</Txt> : null}
        <Row>
          <Button title="Reset" variant="secondary" style={{ flex: 1 }} onPress={resetAll} />
          <Button title={`Show ${results.length}`} style={{ flex: 2 }} onPress={() => setFiltersOpen(false)} />
        </Row>
      </Sheet>

      <Sheet visible={sortOpen} onClose={() => setSortOpen(false)} title="Sort by">
        {SORTS.map((s) => (
          <Pressable key={s.id} onPress={() => { setSort(s.id); setSortOpen(false); }}>
            <Row style={{ justifyContent: 'space-between', paddingVertical: 10 }}>
              <Txt>{s.label}</Txt>
              {sort === s.id ? <Ionicons name="checkmark" size={20} color={c.link} /> : null}
            </Row>
          </Pressable>
        ))}
      </Sheet>

      <LocationSheet visible={locOpen} onClose={() => setLocOpen(false)} onPick={setLocation} initialCountry={location.countryId} />
    </SafeAreaView>
  );
}
