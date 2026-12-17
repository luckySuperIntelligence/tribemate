import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import * as WebBrowser from 'expo-web-browser';
import { Linking, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { FavButton, ListingTile, ReportSheet } from '../../components/listing';
import {
  Button,
  Card,
  ConfirmDialog,
  Divider,
  EmptyState,
  Field,
  ListingArt,
  Notice,
  Row,
  Chip,
  SourceBadge,
  Screen,
  SectionHeader,
  Sheet,
  Stars,
  Txt,
  VERIFY_LABEL,
  VerifyBadge,
  primaryBadge,
  useToast,
} from '../../components/ui';
import { distanceKm, fmtKm, placeLabel } from '../../data/locations';
import type { Listing } from '../../data/types';
import { googleDetails } from '../../services/places';
import { CATEGORY_META, fmtDate, formatPrice, isOpenNow } from '../../lib/search';
import { useStore } from '../../state/AppStore';
import { useAppTheme } from '../../theme/ThemeContext';
import { F } from '../../theme/fonts';

export default function ListingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useAppTheme();
  const toast = useToast();
  const { listings, reviews, ratingFor, viewListing, addReview, deleteListing, setSold, profile, findListing, origin } = useStore();
  const base = findListing(decodeURIComponent(id ?? ''));
  const [extra, setExtra] = useState<Partial<Listing>>({});
  const l = base ? { ...base, ...extra } : undefined;
  useEffect(() => {
    if (base?.source !== 'google') return;
    googleDetails(base.id)
      .then((d) => d && setExtra(d))
      .catch(() => {});
  }, [base?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReview, setReportReview] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [stars, setStars] = useState(0);
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | undefined>();

  useEffect(() => {
    if (l) viewListing(l.id);
  }, [l?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!l)
    return (
      <Screen edges={[]}>
        <EmptyState icon="alert-circle-outline" title="Listing not found" body="It may have been removed." action="Go home" onAction={() => router.replace('/')} />
      </Screen>
    );

  const r = ratingFor(l.id);
  const rs = reviews.filter((x) => x.listingId === l.id).sort((a, b) => b.date.localeCompare(a.date));
  const open = isOpenNow(l);
  const price = formatPrice(l);
  const km = l.lat !== undefined && l.lng !== undefined ? distanceKm(origin, { lat: l.lat, lng: l.lng }) : undefined;
  const external = l.source === 'osm' || l.source === 'google';
  const open_ = (u: string) => WebBrowser.openBrowserAsync(u).catch(() => {});
  const directions = l.lat !== undefined ? `https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}` : undefined;
  const similar = listings
    .filter((x) => x.id !== l.id && x.category === l.category && x.countryId === l.countryId && !x.sold)
    .sort((a, b) => Number(b.cityId === l.cityId) - Number(a.cityId === l.cityId) || b.popularity - a.popularity)
    .slice(0, 6);
  const checks = l.verifications;

  const details: [string, string][] = [];
  if (l.cuisine) details.push(['Cuisine', l.cuisine]);
  if (l.diet) details.push(['Food', l.diet === 'veg' ? 'Vegetarian' : l.diet === 'non-veg' ? 'Non-vegetarian' : 'Veg & non-veg']);
  if (l.halal !== undefined && l.category === 'food') details.push(['Halal', l.halal ? 'Yes (as stated by owner)' : 'Not stated']);
  if (l.delivery !== undefined) details.push(['Delivery', l.delivery ? 'Available' : 'No']);
  if (l.bedrooms) details.push(['Bedrooms', String(l.bedrooms)]);
  if (l.bathrooms) details.push(['Bathrooms', String(l.bathrooms)]);
  if (l.furnished !== undefined) details.push(['Furnished', l.furnished ? 'Yes' : 'No']);
  if (l.shared !== undefined) details.push(['Type', l.shared ? 'Shared' : 'Private']);
  if (l.term) details.push(['Stay length', l.term === 'short' ? 'Short-term' : l.term === 'long' ? 'Long-term' : 'Short or long']);
  if (l.availableFrom) details.push(['Available from', fmtDate(l.availableFrom)]);
  if (l.deposit) details.push(['Deposit', l.deposit]);
  if (l.facilities?.length) details.push(['Facilities', l.facilities.join(', ')]);
  if (l.languages?.length) details.push(['Languages', l.languages.join(', ')]);
  if (l.condition) details.push(['Condition', l.condition[0].toUpperCase() + l.condition.slice(1)]);

  const submitReview = () => {
    const res = addReview(l.id, stars, text);
    if (!res.ok) return setErr(res.error);
    setReviewOpen(false);
    setStars(0);
    setText('');
    setErr(undefined);
    toast('Review posted as a community review (unverified)');
  };

  return (
    <>
      <Stack.Screen options={{ title: CATEGORY_META[l.category].label }} />
      <Screen edges={[]}>
        {l.photoUrls?.length ? (
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {l.photoUrls.map((u) => (
              <View key={u} style={{ width: 320 }}>
                <ListingArt category={l.category} height={210} radius={20} photo={u} />
              </View>
            ))}
          </ScrollView>
        ) : (
          <ListingArt category={l.category} height={200} radius={22} iconSize={64} />
        )}
        {l.source === 'google' && l.photoUrls?.length ? <Txt v="small">Photos from Google Maps</Txt> : null}

        <View style={{ gap: 8 }}>
          <Row style={{ flexWrap: 'wrap' }}>
            {!external ? <VerifyBadge kind={primaryBadge(l)} /> : null}
            <SourceBadge source={l.source} />
            {km !== undefined ? <Txt v="small" style={{ color: c.link, fontFamily: F.w700 }}>{fmtKm(km)} away</Txt> : null}
            {l.sold ? <Text style={{ color: c.danger, fontFamily: F.w800 }}>SOLD</Text> : null}
          </Row>
          <Txt v="display">{l.title}</Txt>
          <Txt v="muted">{l.subcategory} · {placeLabel(l.countryId, l.cityId, l.area)}</Txt>
          <Row style={{ flexWrap: 'wrap' }} gap={12}>
            {r.count ? (
              <Row gap={6}>
                <Stars value={r.avg} />
                <Txt v="label">{r.avg.toFixed(1)}</Txt>
                <Txt v="small">({r.count})</Txt>
              </Row>
            ) : l.extRating ? (
              <Row gap={6}>
                <Stars value={l.extRating.avg} />
                <Txt v="label">{l.extRating.avg.toFixed(1)}</Txt>
                <Txt v="small">on Google ({l.extRating.count.toLocaleString()})</Txt>
              </Row>
            ) : (
              <Txt v="small" style={{ fontStyle: 'italic' }}>Not yet rated</Txt>
            )}
            {price ? <Txt v="label">{price}</Txt> : null}
            {open !== undefined ? (
              <Text style={{ color: open ? c.verified : c.danger, fontFamily: F.w700, fontSize: 13 }}>
                {open ? 'Open now' : 'Closed now'} · {l.hours!.open}–{l.hours!.close}
              </Text>
            ) : null}
          </Row>
        </View>

        <Row>
          {external ? (
            <Button title="Directions" icon="navigate" style={{ flex: 1 }} onPress={() => directions && open_(directions)} />
          ) : (
            <Button
              title="Message"
              icon="chatbubble-ellipses-outline"
              style={{ flex: 1 }}
              onPress={() => toast(l.isSample ? 'Sample listing — there is no real owner to message.' : 'Messaging starts working once the backend is connected.')}
            />
          )}
          <Card style={{ padding: 0, width: 50, height: 48, alignItems: 'center', justifyContent: 'center' }}>
            <FavButton id={l.id} size={22} />
          </Card>
          <Card
            onPress={() => Share.share({ message: `${l.title} on TribeMate — ${placeLabel(l.countryId, l.cityId, l.area)}` }).catch(() => {})}
            style={{ padding: 0, width: 50, height: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="share-social-outline" size={21} color={c.text} />
          </Card>
        </Row>

        {l.mine ? (
          <Card style={{ gap: 10 }}>
            <Txt v="h2">Your listing</Txt>
            <Notice>New listings start as Unverified. Submit documents for a verification check once the backend is connected.</Notice>
            <Row style={{ flexWrap: 'wrap' }}>
              <Button small title="Edit" icon="create-outline" variant="secondary" onPress={() => router.push({ pathname: '/create/[kind]', params: { kind: l.category, id: l.id } })} />
              {l.category === 'market' ? (
                <Button small title={l.sold ? 'Mark available' : 'Mark as sold'} icon="pricetag-outline" variant="secondary" onPress={() => setSold(l.id, !l.sold)} />
              ) : null}
              <Button small title="Delete" icon="trash-outline" variant="danger" onPress={() => setConfirmDelete(true)} />
            </Row>
          </Card>
        ) : null}

        <Card style={{ gap: 8 }}>
          <Txt v="h2">About</Txt>
          <Txt>{l.description}</Txt>
          {details.length ? <Divider /> : null}
          {details.map(([k, v]) => (
            <Row key={k} style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Txt v="muted" style={{ width: 120 }}>{k}</Txt>
              <Txt style={{ flex: 1, textAlign: 'right' }}>{v}</Txt>
            </Row>
          ))}
          {l.address ? (
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Txt v="muted" style={{ width: 120 }}>Address</Txt>
              <Txt style={{ flex: 1, textAlign: 'right' }}>{l.address}</Txt>
            </Row>
          ) : null}
          {l.hoursText ? (
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Txt v="muted" style={{ width: 120 }}>Hours</Txt>
              <Txt style={{ flex: 1, textAlign: 'right' }}>{l.hoursText}</Txt>
            </Row>
          ) : null}
          {l.tags?.length ? (
            <Row style={{ flexWrap: 'wrap' }} gap={6}>
              {l.tags.map((t) => (
                <Chip key={t} label={t.replace(/-/g, ' ')} />
              ))}
            </Row>
          ) : null}
          <Divider />
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt v="muted">Listed by</Txt>
            <Txt>{l.ownerName}</Txt>
          </Row>
          {l.website || l.phone ? (
            <Row style={{ flexWrap: 'wrap' }}>
              {l.website ? <Button small variant="secondary" icon="globe-outline" title="Website" onPress={() => open_(l.website!)} /> : null}
              {l.phone ? <Button small variant="secondary" icon="call-outline" title={l.phone} onPress={() => Linking.openURL(`tel:${l.phone}`).catch(() => {})} /> : null}
            </Row>
          ) : null}
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt v="muted">Location</Txt>
            <Txt style={{ flex: 1, textAlign: 'right' }}>{placeLabel(l.countryId, l.cityId, l.area)}</Txt>
          </Row>
          {l.category === 'stay' ? <Txt v="small">Exact address is shared by the owner after you make contact.</Txt> : null}
        </Card>

        <Card style={{ gap: 10 }}>
          <Txt v="h2">Verification</Txt>
          {external ? (
            <>
              <SourceBadge source={l.source} />
              <Txt v="muted">
                This place comes from {l.source === 'google' ? 'Google Maps' : 'OpenStreetMap, a free map made by volunteers'}. TribeMate has not checked it. Owners can claim it and get verified.
              </Txt>
              {l.sourceUrl ? <Button small variant="secondary" icon="open-outline" title={`View on ${l.source === 'google' ? 'Google Maps' : 'OpenStreetMap'}`} onPress={() => open_(l.sourceUrl!)} /> : null}
              {l.source === 'osm' ? <Txt v="small">Map data © OpenStreetMap contributors, ODbL.</Txt> : null}
            </>
          ) : checks.length === 0 ? (
            <>
              <VerifyBadge kind="unverified" />
              <Txt v="muted">None of this listing’s details have been checked by TribeMate. Ratings come from the community and don’t mean the business is verified.</Txt>
            </>
          ) : (
            checks.map((v, i) => (
              <View key={i} style={{ gap: 4 }}>
                <VerifyBadge kind={v.kind} />
                <Txt v="muted">{v.checked}</Txt>
                <Txt v="small">{v.kind === 'under_review' ? 'Review opened' : 'Checked'} on {fmtDate(v.date)}</Txt>
              </View>
            ))
          )}
          <Txt v="small">Verification reflects only the checks listed. TribeMate does not guarantee quality, safety or legality.</Txt>
        </Card>

        {l.extReviews?.length ? (
          <Card style={{ gap: 10 }}>
            <Row gap={8}>
              <Ionicons name="logo-google" size={18} color={c.text} />
              <Txt v="h2">Reviews from Google</Txt>
            </Row>
            {l.extReviews.map((rv, i) => (
              <View key={i} style={{ gap: 4 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Txt v="label">{rv.author}</Txt>
                  <Stars value={rv.rating} size={12} />
                </Row>
                <Txt v="small">{rv.when}</Txt>
                <Txt>{rv.text}</Txt>
                <Divider />
              </View>
            ))}
            {l.sourceUrl ? <Button small variant="ghost" title="See all reviews on Google Maps" icon="open-outline" onPress={() => open_(l.sourceUrl!)} /> : null}
          </Card>
        ) : null}

        <Card style={{ gap: 12 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt v="h2">{external ? 'TribeMate reviews' : 'Ratings & reviews'}</Txt>
            {!l.mine ? <Button small title="Write a review" icon="create-outline" variant="secondary" onPress={() => setReviewOpen(true)} /> : null}
          </Row>
          {r.count === 0 ? (
            <EmptyState icon="star-outline" title="Not yet rated" body="Be the first to share your experience." />
          ) : (
            <>
              <Row gap={18} style={{ alignItems: 'center' }}>
                <View style={{ alignItems: 'center' }}>
                  <Text style={{ color: c.text, fontSize: 40, fontFamily: F.w800 }}>{r.avg.toFixed(1)}</Text>
                  <Stars value={r.avg} />
                  <Txt v="small" style={{ marginTop: 4 }}>{r.count} review{r.count === 1 ? '' : 's'}</Txt>
                  <Txt v="small">{r.verifiedCount} verified</Txt>
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  {[5, 4, 3, 2, 1].map((s) => (
                    <Row key={s} gap={6}>
                      <Txt v="small" style={{ width: 10 }}>{s}</Txt>
                      <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: c.surfaceAlt }}>
                        <View style={{ width: `${(r.dist[s - 1] / r.count) * 100}%`, height: 8, borderRadius: 4, backgroundColor: c.accent }} />
                      </View>
                      <Txt v="small" style={{ width: 16, textAlign: 'right' }}>{r.dist[s - 1]}</Txt>
                    </Row>
                  ))}
                </View>
              </Row>
              <Divider />
              {rs.map((rv) => (
                <View key={rv.id} style={{ gap: 6, paddingVertical: 4 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Row>
                      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ color: c.text, fontFamily: F.w700 }}>{rv.author[0]}</Text>
                      </View>
                      <View>
                        <Txt v="label">{rv.mine ? `${rv.author} (you)` : rv.author}</Txt>
                        <Txt v="small">{fmtDate(rv.date)}</Txt>
                      </View>
                    </Row>
                    <Stars value={rv.rating} size={12} />
                  </Row>
                  {rv.verifiedExperience ? (
                    <VerifyBadge kind="experience" compact />
                  ) : (
                    <Txt v="small" style={{ fontFamily: F.w600 }}>Community review · experience not verified</Txt>
                  )}
                  <Txt>{rv.text}</Txt>
                  {rv.response ? (
                    <View style={{ backgroundColor: c.surfaceAlt, borderRadius: 10, padding: 10, gap: 2, marginLeft: 12 }}>
                      <Txt v="label" style={{ fontSize: 12 }}>Response from the owner · {fmtDate(rv.response.date)}</Txt>
                      <Txt v="muted">{rv.response.text}</Txt>
                    </View>
                  ) : null}
                  {!rv.mine ? (
                    <Pressable onPress={() => setReportReview(rv.id)} hitSlop={6}>
                      <Txt v="small" style={{ color: c.link }}>Report review</Txt>
                    </Pressable>
                  ) : null}
                  <Divider />
                </View>
              ))}
            </>
          )}
          <Txt v="small">
            {VERIFY_LABEL.experience.label} means a genuine visit, booking or transaction was evidenced. Businesses can’t pay to change ratings or hide negative reviews.
          </Txt>
        </Card>

        {similar.length ? (
          <>
            <SectionHeader title="Similar nearby" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 8 }}>
              {similar.map((s) => (
                <ListingTile key={s.id} l={s} />
              ))}
            </ScrollView>
          </>
        ) : null}

        {!l.mine && !external ? <Button title="Report listing" icon="flag-outline" variant="ghost" onPress={() => setReportOpen(true)} /> : null}
      </Screen>

      <Sheet visible={reviewOpen} onClose={() => setReviewOpen(false)} title="Write a review">
        <Txt v="muted">Rate {l.title}. Your review is labelled as a community review because the visit isn’t verified yet.</Txt>
        <Row gap={6} style={{ justifyContent: 'center', paddingVertical: 6 }}>
          {[1, 2, 3, 4, 5].map((s) => (
            <Pressable key={s} onPress={() => setStars(s)} accessibilityLabel={`${s} star${s > 1 ? 's' : ''}`} hitSlop={4}>
              <Ionicons name={stars >= s ? 'star' : 'star-outline'} size={36} color={c.accent} />
            </Pressable>
          ))}
        </Row>
        <Field label="Your experience" value={text} onChangeText={setText} multiline placeholder="What was good? What could be better?" error={err} hint={`${text.trim().length}/20 characters minimum`} />
        <Button title="Post review" icon="send" onPress={submitReview} />
        <Txt v="small">Posting as {profile?.name}. One review per place; up to 5 reviews per day.</Txt>
      </Sheet>

      <ReportSheet visible={reportOpen} onClose={() => setReportOpen(false)} targetId={l.id} targetType="listing" />
      <ReportSheet visible={!!reportReview} onClose={() => setReportReview(null)} targetId={reportReview ?? ''} targetType="review" />
      <ConfirmDialog
        visible={confirmDelete}
        title="Delete this listing?"
        body="It will be removed from TribeMate and from everyone’s saved lists. This can’t be undone."
        confirm="Delete"
        danger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          deleteListing(l.id);
          toast('Listing deleted');
          router.back();
        }}
      />
    </>
  );
}
