/**
 * Live places from the wider world, labelled with their source on every card.
 *
 * - OpenStreetMap (free, no key): queried through an Overpass server and cached on the phone for 24 h.
 *   Data © OpenStreetMap contributors, ODbL. For a public launch, load OSM country extracts
 *   (e.g. from Geofabrik) into your own database instead of calling a shared public server.
 * - Google Places (optional): only when EXPO_PUBLIC_GOOGLE_PLACES_KEY is set. Google data is
 *   kept in memory only (never saved), shown with Google attribution and a link to Google Maps.
 * - Airbnb, Booking and similar sites have no open listing API and forbid scraping, so the app
 *   links out to them instead of copying their listings.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CATEGORIES } from '../data/categories';
import { nearestCity } from '../data/locations';
import type { Category, Listing } from '../data/types';
import type { Coords } from './location';

export const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_KEY ?? '';
const OVERPASS_URL = process.env.EXPO_PUBLIC_OVERPASS_URL ?? 'https://overpass-api.de/api/interpreter';
const CONTACT = process.env.EXPO_PUBLIC_CONTACT_EMAIL ?? 'set-EXPO_PUBLIC_CONTACT_EMAIL';
const DAY = 24 * 3600 * 1000;

export const googleEnabled = () => GOOGLE_KEY.length > 10;

/** Live results are held here so detail pages can open them. Google results are never persisted. */
const memory = new Map<string, Listing>();
export const getLive = (id: string) => memory.get(id);
const remember = (ls: Listing[]) => ls.forEach((l) => memory.set(l.id, l));

export type LiveResult = { items: Listing[]; errors: string[]; fromCache?: boolean };

export async function fetchLive(cat: Category, at: Coords, radiusKm = 3): Promise<LiveResult> {
  const out: Listing[] = [];
  const errors: string[] = [];
  const meta = CATEGORIES[cat];
  let fromCache = false;
  if (meta.osm.length) {
    try {
      const r = await osmNearby(cat, at, radiusKm);
      out.push(...r.items);
      fromCache = r.fromCache;
    } catch (e) {
      errors.push(`OpenStreetMap: ${e instanceof Error ? e.message : 'not reachable'}`);
    }
  }
  if (googleEnabled() && meta.google.length) {
    try {
      out.push(...(await googleNearby(cat, at, radiusKm)));
    } catch (e) {
      errors.push(`Google: ${e instanceof Error ? e.message : 'not reachable'}`);
    }
  }
  remember(out);
  return { items: dedupe(out), errors, fromCache };
}

/** Same place from two sources (same name within ~80 m): keep the Google copy, which has ratings. */
function dedupe(ls: Listing[]) {
  const keep: Listing[] = [];
  for (const l of ls.sort((a, b) => (a.source === 'google' ? -1 : 1) - (b.source === 'google' ? -1 : 1))) {
    const dup = keep.find(
      (k) => k.title.toLowerCase() === l.title.toLowerCase() && Math.abs((k.lat ?? 0) - (l.lat ?? 0)) < 0.0008 && Math.abs((k.lng ?? 0) - (l.lng ?? 0)) < 0.0008,
    );
    if (!dup) keep.push(l);
  }
  return keep;
}

/* ---------------- OpenStreetMap ---------------- */

type OsmEl = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

async function osmNearby(cat: Category, at: Coords, radiusKm: number) {
  const key = `tm-osm:${cat}:${at.lat.toFixed(2)},${at.lng.toFixed(2)}:${radiusKm}`;
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw) {
      const c = JSON.parse(raw) as { at: number; items: Listing[] };
      if (Date.now() - c.at < DAY) return { items: c.items, fromCache: true };
    }
  } catch {}
  const r = Math.round(radiusKm * 1000);
  const parts = CATEGORIES[cat].osm.map((kv) => {
    const [k, v] = kv.split('=');
    return `nwr["${k}"="${v}"]["name"](around:${r},${at.lat},${at.lng});`;
  });
  const query = `[out:json][timeout:20];(${parts.join('')});out center tags 80;`;
  const res = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: '*/*',
      // Overpass servers ask clients to identify themselves.
      'User-Agent': `TribeMate/0.2 (${CONTACT})`,
    },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (res.status === 429 || res.status === 504 || res.status === 502) throw new Error('server busy, try again in a minute');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = (await res.json()) as { elements?: OsmEl[] };
  const items = (json.elements ?? []).map((e) => osmToListing(e, cat)).filter(Boolean) as Listing[];
  AsyncStorage.setItem(key, JSON.stringify({ at: Date.now(), items })).catch(() => {});
  return { items, fromCache: false };
}

const OSM_SUB: Record<string, string> = {
  'amenity=restaurant': 'Restaurant',
  'amenity=cafe': 'Cafe',
  'amenity=fast_food': 'Fast food',
  'shop=supermarket': 'Grocery',
  'shop=bakery': 'Bakery',
  'tourism=hotel': 'Hotel',
  'tourism=hostel': 'Hostel',
  'tourism=guest_house': 'Short-term stay',
  'tourism=apartment': 'Apartment',
  'shop=mall': 'Mall',
  'shop=clothes': 'Clothing',
  'shop=department_store': 'Mall',
  'shop=shoes': 'Shoes',
  'shop=electronics': 'Electronics',
  'leisure=fitness_centre': 'Gym',
  'amenity=pharmacy': 'Pharmacy',
  'amenity=clinic': 'Clinic',
  'amenity=hospital': 'Hospital',
  'amenity=dentist': 'Dental',
  'shop=laundry': 'Laundry',
  'shop=dry_cleaning': 'Laundry',
  'craft=electrician': 'Electrician',
  'craft=plumber': 'Plumber',
  'shop=car_repair': 'Car repair',
  'shop=hairdresser': 'Beauty',
  'office=diplomatic': 'Embassy',
  'amenity=embassy': 'Embassy',
};

/** Exported for tests. */
export function osmToListing(e: OsmEl, cat: Category): Listing | null {
  const t = e.tags ?? {};
  const name = t['name:en'] || t.name;
  const lat = e.lat ?? e.center?.lat;
  const lng = e.lon ?? e.center?.lon;
  if (!name || lat === undefined || lng === undefined) return null;
  const kv = CATEGORIES[cat].osm.find((x) => {
    const [k, v] = x.split('=');
    return t[k] === v;
  });
  const near = nearestCity({ lat, lng });
  const tags: string[] = [];
  if (t.wheelchair === 'yes') tags.push('wheelchair');
  if (t.takeaway === 'yes') tags.push('takeaway');
  if (t.opening_hours === '24/7') tags.push('24h');
  if (t['diet:vegetarian'] === 'yes' || t['diet:vegetarian'] === 'only') tags.push('veg-options');
  const sub = t.diplomatic === 'consulate' ? 'Consulate' : (kv && OSM_SUB[kv]) || CATEGORIES[cat].subcats[0];
  const addr = [t['addr:housenumber'], t['addr:street'], t['addr:suburb'] || t['addr:district']].filter(Boolean).join(' ');
  return {
    id: `osm-${e.type[0]}${e.id}`,
    category: cat,
    subcategory: sub,
    title: name,
    description:
      cat === 'embassy'
        ? `${t.diplomatic === 'consulate' ? 'Consulate' : 'Embassy'}${t.country ? ` of ${t.country}` : ''}. Check its official website for current notices and appointment rules.`
        : [t.cuisine ? `Cuisine: ${t.cuisine.replace(/;/g, ', ')}` : '', t.brand ? `Brand: ${t.brand}` : '', t.description ?? ''].filter(Boolean).join(' · ') || 'Place from OpenStreetMap.',
    countryId: near.city.countryId,
    cityId: near.city.id,
    area: t['addr:suburb'] || t['addr:district'] || undefined,
    address: addr || undefined,
    lat,
    lng,
    hoursText: t.opening_hours,
    cuisine: t.cuisine ? t.cuisine.replace(/_/g, ' ').replace(/;/g, ', ') : undefined,
    diet: t['diet:vegetarian'] === 'only' ? 'veg' : undefined,
    halal: t['diet:halal'] === 'yes' || undefined,
    delivery: t.delivery === 'yes' || undefined,
    tags,
    phone: t.phone || t['contact:phone'],
    website: t.website || t['contact:website'],
    ownerName: 'OpenStreetMap contributors',
    verifications: [],
    createdAt: '2026-01-01',
    popularity: 30,
    source: 'osm',
    sourceUrl: `https://www.openstreetmap.org/${e.type}/${e.id}`,
    isSample: false,
    // ISO code of the represented country, for the embassy screen.
    communityOf: t.country ? [t.country.toUpperCase()] : undefined,
  };
}

/* ---------------- Google Places (New) ---------------- */

type GPlace = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  photos?: { name: string }[];
  googleMapsUri?: string;
  websiteUri?: string;
  nationalPhoneNumber?: string;
  primaryTypeDisplayName?: { text: string };
  regularOpeningHours?: { openNow?: boolean; weekdayDescriptions?: string[] };
  reviews?: { rating: number; text?: { text: string }; authorAttribution?: { displayName: string }; relativePublishTimeDescription?: string }[];
};

const PRICE: Record<string, number> = { PRICE_LEVEL_INEXPENSIVE: 1, PRICE_LEVEL_MODERATE: 2, PRICE_LEVEL_EXPENSIVE: 3, PRICE_LEVEL_VERY_EXPENSIVE: 4 };
const photoUrl = (name: string, w = 800) => `https://places.googleapis.com/v1/${name}/media?maxWidthPx=${w}&key=${GOOGLE_KEY}`;

async function googleNearby(cat: Category, at: Coords, radiusKm: number) {
  const res = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': GOOGLE_KEY,
      'X-Goog-FieldMask':
        'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.priceLevel,places.photos,places.googleMapsUri,places.primaryTypeDisplayName,places.regularOpeningHours.openNow',
    },
    body: JSON.stringify({
      includedTypes: CATEGORIES[cat].google,
      maxResultCount: 20,
      locationRestriction: { circle: { center: { latitude: at.lat, longitude: at.lng }, radius: Math.min(50000, radiusKm * 1000) } },
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = (await res.json()) as { places?: GPlace[] };
  return (json.places ?? []).map((p) => googleToListing(p, cat)).filter(Boolean) as Listing[];
}

function googleToListing(p: GPlace, cat: Category): Listing | null {
  if (!p.displayName?.text || !p.location) return null;
  const near = nearestCity({ lat: p.location.latitude, lng: p.location.longitude });
  return {
    id: `g-${p.id}`,
    category: cat,
    subcategory: p.primaryTypeDisplayName?.text ?? CATEGORIES[cat].subcats[0],
    title: p.displayName.text,
    description: p.formattedAddress ?? '',
    countryId: near.city.countryId,
    cityId: near.city.id,
    address: p.formattedAddress,
    lat: p.location.latitude,
    lng: p.location.longitude,
    priceLevel: p.priceLevel ? PRICE[p.priceLevel] : undefined,
    openNowKnown: p.regularOpeningHours?.openNow,
    ownerName: 'Google Maps',
    verifications: [],
    createdAt: '2026-01-01',
    popularity: Math.min(100, (p.userRatingCount ?? 0) / 20),
    source: 'google',
    sourceUrl: p.googleMapsUri,
    extRating: p.rating ? { avg: p.rating, count: p.userRatingCount ?? 0 } : undefined,
    photoUrls: (p.photos ?? []).slice(0, 4).map((ph) => photoUrl(ph.name)),
    isSample: false,
  };
}

/** Up to 5 Google reviews and more photos, fetched when a Google place is opened. Not stored. */
export async function googleDetails(listingId: string) {
  if (!googleEnabled() || !listingId.startsWith('g-')) return null;
  const id = listingId.slice(2);
  const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}`, {
    headers: {
      'X-Goog-Api-Key': GOOGLE_KEY,
      'X-Goog-FieldMask': 'reviews,photos,websiteUri,nationalPhoneNumber,regularOpeningHours.weekdayDescriptions',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const p = (await res.json()) as GPlace;
  const extra = {
    extReviews: (p.reviews ?? []).slice(0, 5).map((r) => ({
      author: r.authorAttribution?.displayName ?? 'Google user',
      rating: r.rating,
      text: r.text?.text ?? '',
      when: r.relativePublishTimeDescription ?? '',
    })),
    photoUrls: (p.photos ?? []).slice(0, 8).map((ph) => photoUrl(ph.name)),
    website: p.websiteUri,
    phone: p.nationalPhoneNumber,
    hoursText: p.regularOpeningHours?.weekdayDescriptions?.join('\n'),
  };
  const cur = memory.get(listingId);
  if (cur) memory.set(listingId, { ...cur, ...extra });
  return extra;
}

/* ---------------- Link-outs (no data copied) ---------------- */
export const linkOuts = (cityName: string) => [
  { label: 'Airbnb', url: `https://www.airbnb.com/s/${encodeURIComponent(cityName)}/homes` },
  { label: 'Booking.com', url: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(cityName)}` },
  { label: 'Google Maps', url: `https://www.google.com/maps/search/${encodeURIComponent(`hotels in ${cityName}`)}` },
];
