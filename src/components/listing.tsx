import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { COUNTRIES, RESIDENCE_COUNTRIES, citiesOf, country, distanceKm, fmtKm, placeLabel } from '../data/locations';
import type { CommunityEvent, CommunityRequest, Listing, RequestStatus, Ride } from '../data/types';
import { fmtDate, formatPrice, isOpenNow, timeAgo } from '../lib/search';
import { getCurrentCoords } from '../services/location';
import { useStore } from '../state/AppStore';
import { useAppTheme } from '../theme/ThemeContext';
import { Blob, Button, Card, Chip, Field, ListingArt, Notice, RatingInline, Row, Sheet, SourceBadge, Txt, VerifyBadge, primaryBadge, useToast } from './ui';
import { F } from '../theme/fonts';

export function FavButton({ id, size = 20, onDark }: { id: string; size?: number; onDark?: boolean }) {
  const { favorites, toggleFavorite } = useStore();
  const { c } = useAppTheme();
  const toast = useToast();
  const on = favorites.includes(id);
  return (
    <Pressable
      accessibilityLabel={on ? 'Remove from saved' : 'Save'}
      hitSlop={10}
      onPress={() => {
        toggleFavorite(id);
        toast(on ? 'Removed from saved' : 'Saved to your favourites');
      }}
      style={onDark ? { backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 16, padding: 5 } : undefined}
    >
      <Ionicons name={on ? 'heart' : 'heart-outline'} size={size} color={on ? '#FF4D6D' : onDark ? '#fff' : c.textMuted} />
    </Pressable>
  );
}

const useKm = (l: Listing) => {
  const { origin } = useStore();
  return l.lat !== undefined && l.lng !== undefined ? distanceKm(origin, { lat: l.lat, lng: l.lng }) : undefined;
};

/** Compact card for horizontal rails. */
export function ListingTile({ l, why }: { l: Listing; why?: string }) {
  const { ratingFor } = useStore();
  const { c } = useAppTheme();
  const r = ratingFor(l.id);
  const price = formatPrice(l);
  const km = useKm(l);
  return (
    <Card onPress={() => router.push(`/listing/${encodeURIComponent(l.id)}`)} style={{ width: 236, padding: 10, gap: 7 }}>
      <View>
        <ListingArt category={l.category} height={112} photo={l.photoUrls?.[0]} />
        <View style={{ position: 'absolute', top: 8, right: 8 }}>
          <FavButton id={l.id} onDark />
        </View>
        {km !== undefined ? (
          <View style={{ position: 'absolute', left: 8, bottom: 8, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, flexDirection: 'row', gap: 4, alignItems: 'center' }}>
            <Ionicons name="navigate" size={11} color="#fff" />
            <Text style={{ color: '#fff', fontSize: 11, fontFamily: F.w700 }}>{fmtKm(km)}</Text>
          </View>
        ) : null}
      </View>
      {why ? <Text style={{ color: c.magic, fontSize: 11, fontFamily: F.w800 }} numberOfLines={1}>✦ {why}</Text> : null}
      <Txt v="label" numberOfLines={1} style={{ fontSize: 15 }}>{l.title}</Txt>
      <Txt v="small" numberOfLines={1}>{l.subcategory} · {placeLabel(undefined, l.cityId, l.area)}</Txt>
      <RatingInline avg={r.avg} count={r.count} ext={l.extRating} />
      <Row style={{ justifyContent: 'space-between' }}>
        <SourceBadge source={l.source} />
        {price ? <Txt v="label" numberOfLines={1} style={{ fontSize: 13 }}>{price}</Txt> : null}
      </Row>
    </Card>
  );
}

/** Full-width card for lists. */
export function ListingRow({ l }: { l: Listing }) {
  const { ratingFor } = useStore();
  const { c } = useAppTheme();
  const r = ratingFor(l.id);
  const price = formatPrice(l);
  const open = isOpenNow(l);
  const km = useKm(l);
  return (
    <Card onPress={() => router.push(`/listing/${encodeURIComponent(l.id)}`)} style={{ flexDirection: 'row', gap: 12, padding: 10 }}>
      <View style={{ width: 98 }}>
        <ListingArt category={l.category} height={104} iconSize={30} photo={l.photoUrls?.[0]} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Txt v="label" numberOfLines={1} style={{ fontSize: 15, flex: 1 }}>{l.title}</Txt>
          <FavButton id={l.id} />
        </Row>
        <Txt v="small" numberOfLines={1}>
          {l.subcategory}
          {l.cuisine && l.cuisine !== l.subcategory ? ` · ${l.cuisine}` : ''} · {placeLabel(undefined, l.cityId, l.area)}
        </Txt>
        <Row style={{ flexWrap: 'wrap' }} gap={10}>
          <RatingInline avg={r.avg} count={r.count} ext={l.extRating} />
          {km !== undefined ? (
            <Row gap={3}>
              <Ionicons name="navigate" size={12} color={c.link} />
              <Text style={{ fontSize: 12, fontFamily: F.w700, color: c.link }}>{fmtKm(km)}</Text>
            </Row>
          ) : null}
          {open !== undefined ? <Text style={{ fontSize: 12, fontFamily: F.w700, color: open ? c.verified : c.textMuted }}>{open ? 'Open now' : 'Closed'}</Text> : null}
          {l.sold ? <Text style={{ fontSize: 12, fontFamily: F.w700, color: c.danger }}>Sold</Text> : null}
        </Row>
        {price ? <Txt v="label" style={{ color: c.text }}>{price}</Txt> : null}
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {l.source !== 'osm' && l.source !== 'google' ? <VerifyBadge kind={primaryBadge(l)} compact /> : null}
          <SourceBadge source={l.source} />
        </Row>
      </View>
    </Card>
  );
}

const STATUS_LABEL: Record<RequestStatus, string> = {
  open: 'Open',
  responses: 'Responses received',
  in_progress: 'In progress',
  fulfilled: 'Fulfilled',
  closed: 'Closed',
};

export function StatusPill({ status }: { status: RequestStatus }) {
  const { c } = useAppTheme();
  const tone =
    status === 'fulfilled'
      ? { fg: c.verified, bg: c.verifiedBg }
      : status === 'closed'
        ? { fg: c.textMuted, bg: c.surfaceAlt }
        : status === 'open'
          ? { fg: c.link, bg: c.surfaceAlt }
          : { fg: c.accent, bg: c.accentBg };
  return (
    <View style={{ backgroundColor: tone.bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={{ color: tone.fg, fontSize: 11, fontFamily: F.w800 }}>{STATUS_LABEL[status]}</Text>
    </View>
  );
}

export function RequestCard({ q }: { q: CommunityRequest }) {
  const { effectiveStatus } = useStore();
  const { c } = useAppTheme();
  return (
    <Card onPress={() => router.push(`/request/${q.id}`)} style={{ gap: 6 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <StatusPill status={effectiveStatus(q)} />
        <Txt v="small">{timeAgo(q.createdAt)}</Txt>
      </Row>
      <Txt v="label" style={{ fontSize: 15 }}>{q.title}</Txt>
      <Txt v="muted" numberOfLines={2} style={{ fontSize: 13 }}>{q.description}</Txt>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={4}>
          <Ionicons name="location-outline" size={13} color={c.textMuted} />
          <Txt v="small">{placeLabel(q.countryId, q.cityId, q.area)}</Txt>
        </Row>
        <Row gap={4}>
          <Ionicons name="chatbubble-outline" size={13} color={c.textMuted} />
          <Txt v="small">{q.responses.length}</Txt>
        </Row>
      </Row>
    </Card>
  );
}

const EVENT_COLOR: Record<string, string> = { sports: '#2FB344', festival: '#F03E3E', cultural: '#E8458B', community: '#4C6EF5', embassy: '#0B84D6', seasonal: '#FF8A00', health: '#12B886' };
const EVENT_ICON: Record<string, string> = { sports: 'football', festival: 'sparkles', cultural: 'musical-notes', community: 'people', embassy: 'flag', seasonal: 'snow', health: 'medkit' };

export function EventCard({ e, compact }: { e: CommunityEvent; compact?: boolean }) {
  const { c } = useAppTheme();
  const { joinedEvents, toggleEvent } = useStore();
  const toast = useToast();
  const joined = joinedEvents.includes(e.id);
  const slots = e.slots ?? 0;
  const taken = (e.taken ?? 0) + (joined ? 1 : 0);
  const full = slots > 0 && (e.taken ?? 0) >= slots;
  const d = new Date(e.date);
  return (
    <Card style={{ gap: 8, padding: 12 }}>
      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        <View style={{ width: 54, alignItems: 'center', borderRadius: 14, overflow: 'hidden', backgroundColor: c.surfaceAlt }}>
          <View style={{ backgroundColor: EVENT_COLOR[e.kind], width: '100%', alignItems: 'center', paddingVertical: 2 }}>
            <Text style={{ color: '#fff', fontSize: 10, fontFamily: F.w800 }}>{d.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase()}</Text>
          </View>
          <Text style={{ color: c.text, fontFamily: F.w800, fontSize: 20, paddingVertical: 4 }}>{d.getDate()}</Text>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            <Ionicons name={EVENT_ICON[e.kind] as 'sparkles'} size={13} color={EVENT_COLOR[e.kind]} />
            <Text style={{ color: EVENT_COLOR[e.kind], fontSize: 11, fontFamily: F.w800 }}>{(e.sport ?? e.kind).toUpperCase()}</Text>
            {e.homeCountryId ? <Txt v="small">{country(e.homeCountryId)?.flag} From home</Txt> : null}
            {e.familyFriendly ? <Txt v="small">· Family</Txt> : null}
          </Row>
          <Txt v="label" style={{ fontSize: 15 }}>{e.title}</Txt>
          <Txt v="small">{fmtDate(e.date)} · {e.time} · {e.venue}</Txt>
          {!compact && e.description ? <Txt v="muted" style={{ fontSize: 13 }}>{e.description}</Txt> : null}
          <Txt v="small">By {e.organizer} · {e.free ? 'Free' : e.price ?? 'Paid'}{e.level ? ` · ${e.level}` : ''}</Txt>
        </View>
      </Row>
      {slots ? (
        <View style={{ height: 6, borderRadius: 3, backgroundColor: c.surfaceAlt }}>
          <View style={{ width: `${Math.min(100, (taken / slots) * 100)}%`, height: 6, borderRadius: 3, backgroundColor: full ? c.danger : EVENT_COLOR[e.kind] }} />
        </View>
      ) : null}
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={6}>
          {e.isSample ? <SourceBadge source="sample" /> : null}
          {slots ? <Txt v="small">{Math.min(taken, slots)}/{slots} going{full && joined ? ' · waiting list' : ''}</Txt> : null}
        </Row>
        <Button
          small
          variant={joined ? 'secondary' : 'primary'}
          title={joined ? (full ? 'Leave waiting list' : 'Going ✓') : full ? 'Join waiting list' : 'Join'}
          onPress={() => {
            toggleEvent(e.id);
            toast(joined ? 'You left this event' : full ? 'Added to the waiting list' : 'You’re going! Added to your plans.');
          }}
        />
      </Row>
    </Card>
  );
}

export function RideCard({ r }: { r: Ride }) {
  const { c } = useAppTheme();
  const toast = useToast();
  const cur = country(r.countryId)?.currency;
  return (
    <Card style={{ gap: 8, padding: 12 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={8}>
          <Blob icon={r.kind === 'offer' ? 'car-sport' : 'hand-right'} color={r.kind === 'offer' ? '#7C4DFF' : '#F59F00'} size={34} />
          <View>
            <Txt v="label" style={{ fontSize: 15 }}>
              {placeLabel(undefined, r.fromCityId)} → {placeLabel(undefined, r.toCityId)}
            </Txt>
            <Txt v="small">{r.kind === 'offer' ? `${r.driver} is driving` : `${r.driver} needs a ride`} · {fmtDate(r.date)} {r.time}</Txt>
          </View>
        </Row>
        {r.costShare ? <Txt v="label">{cur} {r.costShare}</Txt> : null}
      </Row>
      <Row style={{ flexWrap: 'wrap' }} gap={6}>
        <Chip label={`${r.seats} seat${r.seats > 1 ? 's' : ''}`} icon="person" />
        {r.car ? <Chip label={r.car} icon="car" /> : null}
        {r.womenOnly ? <Chip label="Women only" icon="woman" /> : null}
        {r.luggage ? <Chip label="Luggage ok" icon="briefcase" /> : null}
        <Chip label={r.languages.join(', ')} icon="language" />
      </Row>
      {r.note ? <Txt v="muted" style={{ fontSize: 13 }}>{r.note}</Txt> : null}
      <Row style={{ justifyContent: 'space-between' }}>
        {r.isSample ? <SourceBadge source="sample" /> : <SourceBadge source="homecircle" />}
        {!r.mine ? (
          <Button small title={r.kind === 'offer' ? 'Request seat' : 'Offer ride'} icon="chatbubble-ellipses" onPress={() => toast(r.isSample ? 'Sample ride — there is no real driver to contact.' : 'Messaging starts once the backend is connected.')} />
        ) : (
          <Txt v="small" style={{ color: c.verified, fontFamily: F.w700 }}>Your ride</Txt>
        )}
      </Row>
    </Card>
  );
}

/** Global country + city selector, with "use my location" (asked only when tapped). */
export function LocationSheet({
  visible,
  onClose,
  onPick,
  allowAnyCity = true,
  initialCountry,
  allowGps = true,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (countryId: string, cityId: string | null) => void;
  allowAnyCity?: boolean;
  initialCountry?: string;
  allowGps?: boolean;
}) {
  const { setHere } = useStore();
  const toast = useToast();
  const [cty, setCty] = useState<string>(initialCountry ?? 'SA');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const countries = RESIDENCE_COUNTRIES.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <Sheet visible={visible} onClose={onClose} title="Choose a location">
      {allowGps ? (
        <Button
          title={busy ? 'Finding you…' : 'Use my current location'}
          icon="navigate"
          loading={busy}
          onPress={async () => {
            setBusy(true);
            const r = await getCurrentCoords();
            setBusy(false);
            if ('error' in r) {
              toast(
                r.error === 'denied'
                  ? 'Location permission was not given — pick a city instead.'
                  : Platform.OS === 'web'
                    ? 'Location isn’t available in this preview. It works in the phone app.'
                    : 'Couldn’t get your location. Pick a city instead.',
              );
              return;
            }
            setHere(r);
            toast('Showing places near you');
            onClose();
          }}
        />
      ) : null}
      <Txt v="muted">Or explore any city — you don’t need to be there. Location access is never required.</Txt>
      <Field label="Search countries" value={q} onChangeText={setQ} placeholder="e.g. Canada" />
      <Row style={{ flexWrap: 'wrap' }}>
        {countries.map((c) => (
          <Chip key={c.id} label={`${c.flag} ${c.name}`} selected={cty === c.id} onPress={() => setCty(c.id)} />
        ))}
      </Row>
      <Txt v="h2">Cities in {country(cty)?.name}</Txt>
      <Row style={{ flexWrap: 'wrap' }}>
        {allowAnyCity ? <Chip label="All cities" icon="globe-outline" onPress={() => { onPick(cty, null); onClose(); }} /> : null}
        {citiesOf(cty).map((ci) => (
          <Chip key={ci.id} label={ci.name} icon="location-outline" onPress={() => { onPick(cty, ci.id); onClose(); }} />
        ))}
      </Row>
      <Notice>More countries and cities can be added without changing the app — the list lives in one data file.</Notice>
    </Sheet>
  );
}

export const ALL_COUNTRIES = COUNTRIES;

const REASONS = ['Spam or scam', 'Fake or misleading', 'Offensive content', 'Prohibited item or service', 'Wrong details', 'Other'];

export function ReportSheet({ visible, onClose, targetId, targetType }: { visible: boolean; onClose: () => void; targetId: string; targetType: string }) {
  const { report } = useStore();
  const toast = useToast();
  const [reason, setReason] = useState<string | null>(null);
  return (
    <Sheet visible={visible} onClose={onClose} title={`Report ${targetType}`}>
      <Txt v="muted">Reports go to the moderation queue. Nothing is removed automatically — a person reviews it first.</Txt>
      <Row style={{ flexWrap: 'wrap' }}>
        {REASONS.map((r) => (
          <Chip key={r} label={r} selected={reason === r} onPress={() => setReason(r)} />
        ))}
      </Row>
      <Button
        title="Submit report"
        icon="flag"
        disabled={!reason}
        onPress={() => {
          report(targetId, targetType, reason!);
          toast('Report saved. Thank you for keeping TribeMate safe.');
          setReason(null);
          onClose();
        }}
      />
      <Txt v="small">Prototype: reports are stored on this phone until the moderation backend is connected.</Txt>
    </Sheet>
  );
}
