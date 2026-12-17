import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { ListingRow, RequestCard } from '../components/listing';
import { Card, EmptyState, Row, Screen, Segmented, Stars, Txt } from '../components/ui';
import { fmtDate } from '../lib/search';
import { useStore } from '../state/AppStore';

type Tab = 'listings' | 'reviews' | 'requests';

export default function Mine() {
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'listings');
  const { myListings, myReviews, requests, listings } = useStore();
  const myReqs = requests.filter((r) => r.mine);

  return (
    <Screen edges={[]}>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'listings', label: `Listings (${myListings.length})` },
          { value: 'reviews', label: `Reviews (${myReviews.length})` },
          { value: 'requests', label: `Requests (${myReqs.length})` },
        ]}
      />
      {tab === 'listings' &&
        (myListings.length ? (
          myListings.map((l) => <ListingRow key={l.id} l={l} />)
        ) : (
          <Card><EmptyState icon="albums-outline" title="No listings yet" body="Publish a place, room, service or item." action="Post something" onAction={() => router.push('/post')} /></Card>
        ))}
      {tab === 'reviews' &&
        (myReviews.length ? (
          myReviews.map((r) => {
            const l = listings.find((x) => x.id === r.listingId);
            return (
              <Card key={r.id} onPress={() => l && router.push(`/listing/${l.id}`)} style={{ gap: 6 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Txt v="label">{l?.title ?? 'Removed listing'}</Txt>
                  <Stars value={r.rating} size={12} />
                </Row>
                <Txt>{r.text}</Txt>
                <Txt v="small">{fmtDate(r.date)} · Community review</Txt>
              </Card>
            );
          })
        ) : (
          <Card><EmptyState icon="star-outline" title="No reviews yet" body="Share your experience on any place you’ve visited." /></Card>
        ))}
      {tab === 'requests' &&
        (myReqs.length ? (
          myReqs.map((q) => <RequestCard key={q.id} q={q} />)
        ) : (
          <Card><EmptyState icon="megaphone-outline" title="No requests yet" action="Ask the Community" onAction={() => router.push('/ask')} /></Card>
        ))}
    </Screen>
  );
}
