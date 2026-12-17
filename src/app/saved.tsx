import { router } from 'expo-router';
import React from 'react';
import { ListingRow } from '../components/listing';
import { Card, EmptyState, Screen, SectionHeader } from '../components/ui';
import { useStore } from '../state/AppStore';

export default function Saved() {
  const { favorites, recentlyViewed, listings } = useStore();
  const saved = favorites.map((id) => listings.find((l) => l.id === id)).filter(Boolean) as typeof listings;
  const recent = recentlyViewed.map((id) => listings.find((l) => l.id === id)).filter(Boolean) as typeof listings;
  return (
    <Screen edges={[]}>
      <SectionHeader title={`Saved (${saved.length})`} />
      {saved.length ? (
        saved.map((l) => <ListingRow key={l.id} l={l} />)
      ) : (
        <Card>
          <EmptyState icon="heart-outline" title="Nothing saved yet" body="Tap the heart on any place to keep it here." action="Explore" onAction={() => router.push('/explore')} />
        </Card>
      )}
      {recent.length ? (
        <>
          <SectionHeader title="Recently viewed" />
          {recent.map((l) => (
            <ListingRow key={l.id} l={l} />
          ))}
        </>
      ) : null}
    </Screen>
  );
}
