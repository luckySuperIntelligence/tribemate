import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CITIES, city as cityOf, nearestCity } from '../data/locations';
import { SAMPLE_EVENTS, SAMPLE_GROUPS, SAMPLE_LISTINGS, SAMPLE_POSTS, SAMPLE_REQUESTS, SAMPLE_REVIEWS, SAMPLE_RIDES } from '../data/sample';
import type { Checks, CommunityRequest, GroupPost, Listing, Profile, RequestStatus, Review, Ride } from '../data/types';
import { getLive } from '../services/places';

/**
 * Prototype store: everything the user creates is saved on this device only
 * (AsyncStorage). Swapping this file for Supabase calls is the next step.
 */

type Report = { targetId: string; targetType: string; reason: string; date: string };

type Persisted = {
  profile: Profile | null;
  location: { countryId: string; cityId: string | null };
  favorites: string[];
  myListings: Listing[];
  myReviews: Review[];
  requests: CommunityRequest[];
  joinedGroups: string[];
  myPosts: GroupPost[];
  joinedEvents: string[];
  reports: Report[];
  recentSearches: string[];
  recentlyViewed: string[];
  myRides: Ride[];
  /** Last GPS fix the user allowed (rounded), or null when browsing by chosen city. */
  here: { lat: number; lng: number; at: string } | null;
  useGps: boolean;
};

const initial: Persisted = {
  profile: null,
  location: { countryId: 'SA', cityId: 'riyadh' },
  favorites: [],
  myListings: [],
  myReviews: [],
  requests: SAMPLE_REQUESTS,
  joinedGroups: [],
  myPosts: [],
  joinedEvents: [],
  reports: [],
  recentSearches: [],
  recentlyViewed: [],
  myRides: [],
  here: null,
  useGps: false,
};

const KEY = 'tm-state-v1';
const today = () => new Date().toISOString().slice(0, 10);
const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export type RatingStats = { avg: number; count: number; dist: number[]; verifiedCount: number };

type Store = Persisted & {
  ready: boolean;
  listings: Listing[];
  reviews: Review[];
  groups: typeof SAMPLE_GROUPS;
  posts: GroupPost[];
  events: typeof SAMPLE_EVENTS;
  rides: Ride[];
  /** Where distances are measured from: GPS when allowed, otherwise the chosen city's centre. */
  origin: { lat: number; lng: number };
  findListing: (id: string) => Listing | undefined;
  setHere: (p: { lat: number; lng: number } | null) => void;
  setChecks: (c: Partial<Checks>) => void;
  addRide: (r: Omit<Ride, 'id' | 'isSample' | 'mine' | 'driver'>) => void;
  deleteRide: (id: string) => void;
  completeOnboarding: (p: Profile) => void;
  updateProfile: (p: Partial<Profile>) => void;
  setLocation: (countryId: string, cityId: string | null) => void;
  toggleFavorite: (id: string) => void;
  saveListing: (l: Omit<Listing, 'id' | 'createdAt' | 'popularity' | 'isSample' | 'verifications' | 'ownerName' | 'source'> & { id?: string }) => string;
  deleteListing: (id: string) => void;
  setSold: (id: string, sold: boolean) => void;
  addReview: (listingId: string, rating: number, text: string) => { ok: boolean; error?: string };
  ratingFor: (listingId: string) => RatingStats;
  addRequest: (r: Omit<CommunityRequest, 'id' | 'status' | 'createdAt' | 'author' | 'responses' | 'isSample' | 'mine'>) => { ok: boolean; id?: string; error?: string };
  respond: (requestId: string, text: string) => void;
  markHelpful: (requestId: string, responseId: string) => void;
  setRequestStatus: (requestId: string, status: RequestStatus) => void;
  effectiveStatus: (r: CommunityRequest) => RequestStatus;
  toggleGroup: (id: string) => void;
  addPost: (groupId: string, text: string) => void;
  toggleEvent: (id: string) => void;
  report: (targetId: string, targetType: string, reason: string) => void;
  addRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;
  viewListing: (id: string) => void;
  resetAll: () => void;
};

const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<Persisted>(initial);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setS({ ...initial, ...(JSON.parse(raw) as Partial<Persisted>) });
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
  }, [s]);

  const update = useCallback((fn: (p: Persisted) => Persisted) => setS((p) => fn(p)), []);

  const listings = useMemo(() => [...s.myListings, ...SAMPLE_LISTINGS], [s.myListings]);
  const reviews = useMemo(() => [...s.myReviews, ...SAMPLE_REVIEWS], [s.myReviews]);
  const posts = useMemo(() => [...s.myPosts, ...SAMPLE_POSTS], [s.myPosts]);
  const rides = useMemo(() => [...s.myRides, ...SAMPLE_RIDES], [s.myRides]);
  const origin = useMemo(() => {
    if (s.useGps && s.here) return { lat: s.here.lat, lng: s.here.lng };
    const c = cityOf(s.location.cityId) ?? CITIES.find((x) => x.countryId === s.location.countryId);
    return c ? { lat: c.lat, lng: c.lng } : { lat: 24.7136, lng: 46.6753 };
  }, [s.useGps, s.here, s.location.cityId, s.location.countryId]);

  const ratingFor = useCallback(
    (listingId: string): RatingStats => {
      const rs = reviews.filter((r) => r.listingId === listingId);
      const dist = [0, 0, 0, 0, 0];
      rs.forEach((r) => (dist[r.rating - 1] += 1));
      const avg = rs.length ? rs.reduce((a, r) => a + r.rating, 0) / rs.length : 0;
      return { avg, count: rs.length, dist, verifiedCount: rs.filter((r) => r.verifiedExperience).length };
    },
    [reviews],
  );

  const effectiveStatus = useCallback((r: CommunityRequest): RequestStatus => {
    if (r.status === 'fulfilled' || r.status === 'closed') return r.status;
    // Automatically close requests whose needed-by date passed more than 7 days ago.
    if (r.dateNeeded) {
      const expiry = new Date(r.dateNeeded);
      expiry.setDate(expiry.getDate() + 7);
      if (expiry < new Date()) return 'closed';
    }
    return r.status;
  }, []);

  const value: Store = {
    ...s,
    ready,
    listings,
    reviews,
    groups: SAMPLE_GROUPS,
    posts,
    events: SAMPLE_EVENTS,
    rides,
    origin,
    ratingFor,
    findListing: (id) => listings.find((l) => l.id === id) ?? getLive(id),
    setHere: (p) =>
      update((x) => {
        if (!p) return { ...x, useGps: false };
        // Store only a rounded position (~100 m), and move browsing to the nearest city.
        const here = { lat: Math.round(p.lat * 1000) / 1000, lng: Math.round(p.lng * 1000) / 1000, at: today() };
        const n = nearestCity(here);
        return { ...x, here, useGps: true, location: n.km < 80 ? { countryId: n.city.countryId, cityId: n.city.id } : x.location };
      }),
    setChecks: (c) =>
      update((x) => (x.profile ? { ...x, profile: { ...x.profile, checks: { ...x.profile.checks, ...c } } } : x)),
    addRide: (r) =>
      update((x) => ({ ...x, myRides: [{ ...r, id: uid('rd'), driver: x.profile?.name || 'You', isSample: false, mine: true }, ...x.myRides] })),
    deleteRide: (id) => update((x) => ({ ...x, myRides: x.myRides.filter((r) => r.id !== id) })),
    effectiveStatus,

    completeOnboarding: (p) =>
      update((x) => ({
        ...x,
        profile: p,
        location: p.currentCountryId
          ? { countryId: p.currentCountryId, cityId: p.currentCityId ?? null }
          : x.location,
      })),
    updateProfile: (p) => update((x) => ({ ...x, profile: x.profile ? { ...x.profile, ...p } : x.profile })),
    setLocation: (countryId, cityId) => update((x) => ({ ...x, location: { countryId, cityId }, useGps: false })),
    toggleFavorite: (id) =>
      update((x) => ({
        ...x,
        favorites: x.favorites.includes(id) ? x.favorites.filter((f) => f !== id) : [id, ...x.favorites],
      })),

    saveListing: (l) => {
      const id = l.id ?? uid('my');
      update((x) => {
        const existing = x.myListings.find((m) => m.id === id);
        const owner = x.profile?.businessName || x.profile?.name || 'You';
        const next: Listing = existing
          ? { ...existing, ...l, id }
          : { ...l, id, createdAt: today(), popularity: 0, isSample: false, mine: true, verifications: [], ownerName: owner, source: 'homecircle', ...(cityOf(l.cityId) ? { lat: cityOf(l.cityId)!.lat, lng: cityOf(l.cityId)!.lng } : {}) };
        return {
          ...x,
          myListings: existing ? x.myListings.map((m) => (m.id === id ? next : m)) : [next, ...x.myListings],
        };
      });
      return id;
    },
    deleteListing: (id) =>
      update((x) => ({
        ...x,
        myListings: x.myListings.filter((m) => m.id !== id),
        favorites: x.favorites.filter((f) => f !== id),
      })),
    setSold: (id, sold) => update((x) => ({ ...x, myListings: x.myListings.map((m) => (m.id === id ? { ...m, sold } : m)) })),

    addReview: (listingId, rating, text) => {
      const t = text.trim();
      if (rating < 1 || rating > 5) return { ok: false, error: 'Choose a star rating from 1 to 5.' };
      if (t.length < 20) return { ok: false, error: 'Please write at least 20 characters about your experience.' };
      if (s.myListings.some((m) => m.id === listingId)) return { ok: false, error: 'You can’t review your own listing.' };
      if (s.myReviews.some((r) => r.listingId === listingId))
        return { ok: false, error: 'You have already reviewed this place. One review per person keeps ratings fair.' };
      const todays = s.myReviews.filter((r) => r.date === today()).length;
      if (todays >= 5) return { ok: false, error: 'Daily review limit reached (5 per day). This helps prevent spam.' };
      const dup = reviews.some((r) => r.text.trim().toLowerCase() === t.toLowerCase());
      if (dup) return { ok: false, error: 'This text matches an existing review. Please describe your own experience.' };
      update((x) => ({
        ...x,
        myReviews: [
          {
            id: uid('rv'),
            listingId,
            author: x.profile?.name || 'You',
            rating,
            text: t,
            date: today(),
            verifiedExperience: false,
            isSample: false,
            mine: true,
          },
          ...x.myReviews,
        ],
      }));
      return { ok: true };
    },

    addRequest: (r) => {
      const recent = s.requests.filter((q) => q.mine && q.createdAt === today()).length;
      if (recent >= 3) return { ok: false, error: 'You can post up to 3 requests per day. This limit helps prevent spam.' };
      const id = uid('rq');
      update((x) => ({
        ...x,
        requests: [
          {
            ...r,
            id,
            status: 'open',
            createdAt: today(),
            author: x.profile?.name || 'You',
            responses: [],
            isSample: false,
            mine: true,
          },
          ...x.requests,
        ],
      }));
      return { ok: true, id };
    },
    respond: (requestId, text) =>
      update((x) => ({
        ...x,
        requests: x.requests.map((q) =>
          q.id === requestId
            ? {
                ...q,
                status: q.status === 'open' ? 'responses' : q.status,
                responses: [...q.responses, { id: uid('rs'), author: x.profile?.name || 'You', text, date: today(), mine: true }],
              }
            : q,
        ),
      })),
    markHelpful: (requestId, responseId) =>
      update((x) => ({
        ...x,
        requests: x.requests.map((q) =>
          q.id === requestId
            ? { ...q, responses: q.responses.map((rr) => (rr.id === responseId ? { ...rr, helpful: !rr.helpful } : rr)) }
            : q,
        ),
      })),
    setRequestStatus: (requestId, status) =>
      update((x) => ({ ...x, requests: x.requests.map((q) => (q.id === requestId ? { ...q, status } : q)) })),

    toggleGroup: (id) =>
      update((x) => ({
        ...x,
        joinedGroups: x.joinedGroups.includes(id) ? x.joinedGroups.filter((g) => g !== id) : [...x.joinedGroups, id],
      })),
    addPost: (groupId, text) =>
      update((x) => ({
        ...x,
        myPosts: [{ id: uid('gp'), groupId, author: x.profile?.name || 'You', text, date: today(), isSample: false, mine: true }, ...x.myPosts],
      })),
    toggleEvent: (id) =>
      update((x) => ({
        ...x,
        joinedEvents: x.joinedEvents.includes(id) ? x.joinedEvents.filter((e) => e !== id) : [...x.joinedEvents, id],
      })),
    report: (targetId, targetType, reason) =>
      update((x) => ({ ...x, reports: [...x.reports, { targetId, targetType, reason, date: today() }] })),
    addRecentSearch: (q) => {
      const t = q.trim();
      if (!t) return;
      update((x) => ({ ...x, recentSearches: [t, ...x.recentSearches.filter((r) => r.toLowerCase() !== t.toLowerCase())].slice(0, 8) }));
    },
    clearRecentSearches: () => update((x) => ({ ...x, recentSearches: [] })),
    viewListing: (id) =>
      update((x) => ({ ...x, recentlyViewed: [id, ...x.recentlyViewed.filter((v) => v !== id)].slice(0, 12) })),
    resetAll: () => setS(initial),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside AppStoreProvider');
  return v;
}
