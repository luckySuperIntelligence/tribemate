/**
 * TribeMate Assistant — an on-device intent engine (no paid AI service).
 * It reads what the person typed, works out what they need, and answers from
 * the app's own data: listings, live places, marketplace prices, groups, events and rides.
 * A cloud language model can be plugged in later behind the same `assist()` output.
 */
import { CATEGORIES } from '../data/categories';
import { CITIES, city, country, distanceKm } from '../data/locations';
import { seasonsNow } from '../data/seasonal';
import type { Category, CommunityEvent, Group, Listing, Profile, Ride } from '../data/types';
import { haystack, isOpenNow, listingWords, matchesTokens } from './search';

type Intent = {
  id: string;
  label: string;
  icon: string;
  words: string[];
  cat?: Category;
  subs?: string[];
  marketSubs?: string[];
  tags?: string[];
  to?: string;
  ask: string;
};

const INTENTS: Intent[] = [
  { id: 'sell', label: 'Sell or give away', icon: 'cash', words: ['sell', 'selling', 'give away', 'giveaway', 'get rid of'], to: '/create/market', ask: 'Anyone interested in {q}?' },
  { id: 'clothes', label: 'Clothes shopping', icon: 'shirt', words: ['jacket', 'jackets', 'coat', 'hoodie', 'sweater', 'sweatshirt', 'thermal', 'clothes', 'clothing', 'dress', 'shirt', 'jeans', 'abaya', 'kurta', 'saree', 'sari', 'shoes', 'sneakers', 'boots', 'winter wear', 'shalwar'], cat: 'shopping', subs: ['Mall', 'Clothing', 'Shoes'], marketSubs: ['Clothing'], ask: 'Where can I buy {q}?' },
  { id: 'electronics', label: 'Electronics', icon: 'phone-portrait', words: ['phone', 'mobile', 'laptop', 'tv', 'monitor', 'charger', 'headphones', 'iphone', 'samsung', 'computer'], cat: 'shopping', subs: ['Electronics', 'Mall'], marketSubs: ['Electronics'], ask: 'Best place for {q}?' },
  { id: 'home', label: 'Home & furniture', icon: 'home', words: ['sofa', 'bed', 'mattress', 'table', 'chair', 'furniture', 'heater', 'fridge', 'washing machine', 'cupboard', 'curtains'], cat: 'market', marketSubs: ['Furniture', 'Appliances', 'Household'], ask: 'Anyone selling {q}?' },
  { id: 'grocery', label: 'Groceries', icon: 'basket', words: ['grocery', 'groceries', 'supermarket', 'vegetables', 'spices', 'dates', 'rice', 'atta', 'paneer'], cat: 'food', subs: ['Grocery'], ask: 'Where do you buy {q}?' },
  { id: 'food', label: 'Food', icon: 'restaurant', words: ['restaurant', 'eat', 'food', 'dinner', 'lunch', 'breakfast', 'biryani', 'karahi', 'kabsa', 'pizza', 'burger', 'shawarma', 'coffee', 'cafe', 'tea', 'dosa', 'adobo', 'sinigang', 'tiffin', 'iftar', 'thali', 'home food'], cat: 'food', subs: ['Restaurant', 'Home cook', 'Cafe', 'Fast food', 'Bakery'], ask: 'Recommend a place for {q}?' },
  { id: 'stay', label: 'Room or stay', icon: 'bed', words: ['room', 'rent', 'flat', 'apartment', 'bed space', 'bedspace', 'hostel', 'hotel', 'stay', 'roommate', 'accommodation', 'house', 'villa', 'studio'], cat: 'stay', ask: 'Looking for {q}' },
  { id: 'ride', label: 'Ride / carpool', icon: 'car-sport', words: ['ride', 'carpool', 'lift', 'drive', 'travel to', 'going to', 'trip to', 'bus to', 'car pool'], to: '/rides', ask: 'Need a ride: {q}' },
  { id: 'health', label: 'Health & fitness', icon: 'fitness', words: ['gym', 'fitness', 'yoga', 'doctor', 'clinic', 'pharmacy', 'hospital', 'dentist', 'medicine', 'physio', 'workout', 'swimming', 'pilates'], cat: 'health', ask: 'Can anyone recommend {q}?' },
  { id: 'service', label: 'Local service', icon: 'construct', words: ['electrician', 'plumber', 'ac repair', 'ac service', 'ac', 'cleaning', 'cleaner', 'maid', 'laundry', 'movers', 'moving', 'tutor', 'tuition', 'translation', 'translator', 'mechanic', 'car repair', 'salon', 'haircut', 'barber'], cat: 'service', ask: 'Need a reliable {q}' },
  { id: 'embassy', label: 'Embassy & papers', icon: 'flag', words: ['embassy', 'consulate', 'passport', 'visa', 'attestation', 'iqama', 'residency', 'oci', 'renewal'], to: '/embassy', ask: 'Help with {q}' },
  { id: 'sports', label: 'Sports', icon: 'football', words: ['cricket', 'football', 'badminton', 'running', 'hiking', 'volleyball', 'basketball', 'tennis', 'cycling', 'match', 'players'], to: '/community?tab=events&kind=sports', ask: 'Looking for {q}' },
  { id: 'events', label: 'Events', icon: 'calendar', words: ['event', 'events', 'festival', 'celebration', 'party', 'diwali', 'christmas', 'sankranti', 'pongal', 'onam', 'eid', 'republic day', 'concert', 'mushaira', 'camping', 'weekend'], to: '/community?tab=events', ask: 'What’s on for {q}?' },
  { id: 'people', label: 'People & communities', icon: 'people', words: ['people', 'community', 'friends', 'group', 'meet', 'from', 'speaking', 'telugu', 'malayali', 'tamil', 'filipino', 'pakistani', 'bangladeshi', 'indian', 'kannada'], to: '/community', ask: 'Looking to connect: {q}' },
];

const CUISINE_WORDS: Record<string, string> = {
  biryani: 'Indian', dosa: 'Indian', thali: 'Indian', tiffin: 'Indian', paneer: 'Indian', karahi: 'Pakistani', kabab: 'Pakistani', kebab: 'Pakistani',
  kabsa: 'Saudi', mandi: 'Saudi', shawarma: 'Arabic', adobo: 'Filipino', sinigang: 'Filipino', laksa: 'Singaporean', indian: 'Indian', pakistani: 'Pakistani', filipino: 'Filipino', saudi: 'Saudi', arabic: 'Arabic',
};

/** Words that point at one kind of place inside a category. */
const SUBWORDS: [RegExp, string][] = [
  [/pharmac|chemist|medicine/, 'Pharmacy'],
  [/\bgym\b|workout|fitness/, 'Gym'],
  [/yoga|pilates/, 'Yoga & pilates'],
  [/doctor|clinic|gp\b/, 'Clinic'],
  [/dentist|dental|teeth/, 'Dental'],
  [/hospital/, 'Hospital'],
  [/electrician|wiring/, 'Electrician'],
  [/plumber|leak/, 'Plumber'],
  [/\bac\b|air ?con/, 'AC repair'],
  [/clean|maid/, 'Cleaning'],
  [/laundry/, 'Laundry'],
  [/mover|moving|shift/, 'Moving'],
  [/tutor|tuition/, 'Tutoring'],
  [/translat/, 'Translation'],
  [/\bmall\b/, 'Mall'],
  [/grocer|supermarket/, 'Grocery'],
  [/cafe|coffee/, 'Cafe'],
  [/bakery|bread/, 'Bakery'],
  [/hostel/, 'Hostel'],
  [/hotel/, 'Hotel'],
  [/bed ?space/, 'Bed space'],
  [/roommate/, 'Roommate wanted'],
];

const MODIFIERS = {
  cheap: ['cheap', 'budget', 'affordable', 'low price', 'inexpensive', 'under'],
  near: ['near me', 'nearby', 'close', 'around me', 'walking distance'],
  open: ['open now', 'right now', 'tonight', 'now'],
  best: ['best', 'top', 'highest rated', 'good'],
  women: ['women', 'ladies', 'female'],
  family: ['family', 'kids', 'children'],
  halal: ['halal'],
  veg: ['veg', 'vegetarian'],
  h24: ['24 hour', '24 hours', '24h', '24/7', 'all night'],
};

export type AssistContext = {
  listings: Listing[];
  groups: Group[];
  events: CommunityEvent[];
  rides: Ride[];
  profile: Profile | null;
  origin: { lat: number; lng: number };
  countryId: string;
  cityId: string | null;
  ratingFor: (id: string) => { avg: number; count: number };
};

export type Chip = { label: string; icon: string };

export type AssistResult = {
  chips: Chip[];
  intent?: { id: string; label: string; icon: string; to?: string; cat?: Category };
  places: { l: Listing; km: number }[];
  market: Listing[];
  price?: { min: number; max: number; currency: string; n: number };
  priceLevels?: { budget: number; mid: number; premium: number };
  groups: Group[];
  events: CommunityEvent[];
  rides: Ride[];
  ask: string;
  destination?: string;
  cityId: string | null;
  countryId: string;
  liveCat?: Category;
};

const lower = (s: string) => s.toLowerCase();
const containsWord = (q: string, w: string) => new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(q);

export function assist(raw: string, ctx: AssistContext): AssistResult {
  const q = ` ${lower(raw).replace(/[^\p{L}\p{N}\s/]/gu, ' ')} `;
  const chips: Chip[] = [];

  // Place: a city named in the text wins over the selected one. "to <city>" is a ride destination.
  let cityId = ctx.cityId;
  let countryId = ctx.countryId;
  let destination: string | undefined;
  for (const c of CITIES) {
    const n = lower(c.name);
    if (containsWord(q, `to ${n}`)) {
      destination = c.id;
      continue;
    }
    if (containsWord(q, n)) {
      cityId = c.id;
      countryId = c.countryId;
    }
  }
  const cityName = city(cityId)?.name ?? country(countryId)?.name ?? 'your area';

  const intent = INTENTS.map((i) => ({ i, score: i.words.filter((w) => containsWord(q, w)).length * (i.id === 'sell' ? 3 : 1) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)[0]?.i;
  if (intent) chips.push({ label: intent.label, icon: intent.icon });

  const mod = Object.fromEntries(Object.entries(MODIFIERS).map(([k, ws]) => [k, ws.some((w) => containsWord(q, w))])) as Record<keyof typeof MODIFIERS, boolean>;
  if (destination) chips.push({ label: `To ${city(destination)?.name}`, icon: 'navigate' });
  chips.push({ label: cityName, icon: 'location' });
  if (mod.cheap) chips.push({ label: 'Budget', icon: 'cash' });
  if (mod.near) chips.push({ label: 'Closest first', icon: 'walk' });
  if (mod.open) chips.push({ label: 'Open now', icon: 'time' });
  if (mod.best) chips.push({ label: 'Top rated', icon: 'star' });
  if (mod.women) chips.push({ label: 'Women only', icon: 'woman' });
  if (mod.family) chips.push({ label: 'Family', icon: 'people' });
  if (mod.halal) chips.push({ label: 'Halal', icon: 'checkmark-circle' });
  if (mod.veg) chips.push({ label: 'Vegetarian', icon: 'leaf' });
  if (mod.h24) chips.push({ label: '24 hours', icon: 'moon' });
  const cuisine = Object.entries(CUISINE_WORDS).find(([w]) => containsWord(q, w))?.[1];
  if (cuisine) chips.push({ label: cuisine, icon: 'restaurant' });

  // Words that describe the thing itself, e.g. "jacket" from "I want to buy a jacket".
  const STOP = new Set(['i', 'want', 'to', 'buy', 'a', 'an', 'the', 'need', 'find', 'me', 'for', 'in', 'near', 'nearby', 'looking', 'some', 'where', 'can', 'get', 'good', 'best', 'cheap', 'my', 'please', 'show', 'any', 'is', 'there', 'of', 'and', 'with', 'now', 'open', 'from', 'people', 'top']);
  const cityWords = new Set(CITIES.map((c) => lower(c.name)));
  const thing = q.trim().split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w) && !cityWords.has(w));

  const inPlace = (l: { countryId: string; cityId?: string }) => l.countryId === countryId && (!cityId || l.cityId === cityId);
  const km = (l: Listing) => (l.lat !== undefined && l.lng !== undefined ? distanceKm(ctx.origin, { lat: l.lat, lng: l.lng }) : 99);

  const subWanted = SUBWORDS.find(([re]) => re.test(q))?.[1];

  // ---- Places
  let places: { l: Listing; km: number; s: number }[] = [];
  if (!intent || intent.cat) {
    places = ctx.listings
      .filter((l) => inPlace(l) && l.category !== 'market' && !l.sold)
      .filter((l) => {
        if (intent?.cat && l.category !== intent.cat) return false;
        if (intent?.subs && !intent.subs.includes(l.subcategory)) return false;
        if (subWanted && intent?.cat && ctx.listings.some((x) => x.category === intent.cat && x.subcategory === subWanted && inPlace(x)) && l.subcategory !== subWanted) return false;
        if (mod.women && !l.tags?.includes('women-only') && !l.tags?.includes('ladies')) return false;
        if (mod.h24 && !l.tags?.includes('24h')) return false;
        if (mod.halal && !l.halal) return false;
        if (mod.veg && l.diet !== 'veg' && !l.tags?.includes('veg-options')) return false;
        if (mod.open && isOpenNow(l) === false) return false;
        if (cuisine && !(l.cuisine ?? '').includes(cuisine)) return false;
        if (!intent) return thing.length > 0 && matchesTokens(thing, listingWords(l));
        return true;
      })
      .map((l) => {
        const r = ctx.ratingFor(l.id);
        const words = listingWords(l);
        const hits = thing.filter((t) => matchesTokens([t], words)).length;
        const d = km(l);
        const mine = ctx.profile && l.communityOf?.includes(ctx.profile.homeCountryId) ? 1.5 : 0;
        const s =
          hits * 3 + (r.avg || 3) + mine + (l.verifications.length ? 0.5 : 0) -
          (mod.near ? d * 0.8 : d * 0.15) +
          (mod.cheap ? (l.tags?.includes('budget') ? 3 : 0) - (l.priceLevel ?? 2) : 0) +
          (mod.best ? r.avg * 1.5 : 0) +
          (intent?.id === 'clothes' && /jacket|coat|hoodie|sweater|thermal|winter/.test(q) && l.tags?.includes('winter') ? 3 : 0);
        return { l, km: d, s };
      })
      .sort((a, b) => b.s - a.s)
      .slice(0, 8);
  }

  // ---- Marketplace items + real price range from listings in the app
  const marketPool = ctx.listings.filter((l) => l.category === 'market' && inPlace(l) && !l.sold);
  const market = marketPool
    .filter((l) => (thing.length && matchesTokens(thing.slice(0, 2), listingWords(l))) || (intent?.marketSubs?.includes(l.subcategory) && thing.some((t) => matchesTokens([t], listingWords(l)))))
    .slice(0, 6);
  const priced = market.filter((l) => l.price && l.price.amount > 0);
  const price = priced.length
    ? { min: Math.min(...priced.map((l) => l.price!.amount)), max: Math.max(...priced.map((l) => l.price!.amount)), currency: country(countryId)?.currency ?? '', n: priced.length }
    : undefined;
  const shops = places.map((p) => p.l).filter((l) => l.priceLevel);
  const priceLevels = shops.length
    ? { budget: shops.filter((l) => (l.priceLevel ?? 0) <= 1).length, mid: shops.filter((l) => l.priceLevel === 2).length, premium: shops.filter((l) => (l.priceLevel ?? 0) >= 3).length }
    : undefined;

  // ---- Communities, events, rides
  const lang = ctx.profile?.language;
  const home = ctx.profile?.homeCountryId;
  const groups = ctx.groups
    .filter((g) => g.countryId === countryId && (!cityId || !g.cityId || g.cityId === cityId))
    .map((g) => {
      const words = haystack([g.name, g.description, ...g.tags]);
      const hits = thing.filter((t) => t.length > 2 && matchesTokens([t], words)).length;
      const mine = (g.forLanguage && g.forLanguage === lang ? 1.5 : 0) + (g.forCountry && g.forCountry === home ? 1 : 0);
      const wanted = hits > 0 || ((intent?.id === 'people' || intent?.id === 'embassy') && mine > 0);
      return { g, s: wanted ? hits * 2 + mine : 0 };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.g)
    .slice(0, 4);

  const today = new Date().toISOString().slice(0, 10);
  const events = ctx.events
    .filter((e) => e.date >= today && e.countryId === countryId && (!cityId || e.cityId === cityId))
    .filter((e) => {
      const words = haystack([e.title, e.description, e.sport, e.kind, e.language, e.homeCountryId ? country(e.homeCountryId)?.people : '']);
      if (intent?.id === 'sports') return e.kind === 'sports' && (!thing.length || thing.some((t) => matchesTokens([t], words)) || true);
      if (intent?.id === 'events') return !thing.length || thing.some((t) => matchesTokens([t], words)) || /event|weekend/.test(q);
      return thing.length > 0 && thing.some((t) => t.length > 3 && matchesTokens([t], words));
    })
    .slice(0, 4);

  const rides =
    intent?.id === 'ride' || destination
      ? ctx.rides.filter((r) => r.countryId === countryId && (!destination || r.toCityId === destination) && (!cityId || r.fromCityId === cityId || !!destination)).slice(0, 4)
      : [];

  const what = raw
    .trim()
    .replace(/^(i want to buy|i want to sell|i want to|i want|i need|need|looking for|where can i buy|where to buy)\s+/i, '')
    .replace(/^(sell|selling)\s+(my\s+)?/i, intent?.id === 'sell' ? 'my ' : '')
    .replace(/\s+(near me|nearby)$/i, '');
  const named = CITIES.some((c) => containsWord(q, lower(c.name)));
  const ask = (intent?.ask ?? 'Can anyone help with {q}?').replace('{q}', `${what}${cityId && !named ? ` in ${cityName}` : ''}`);

  return {
    chips,
    intent: intent ? { id: intent.id, label: intent.label, icon: intent.icon, to: intent.to, cat: intent.cat } : undefined,
    places: places.map(({ l, km }) => ({ l, km })),
    market,
    price,
    priceLevels,
    groups,
    events,
    rides,
    ask,
    destination,
    cityId,
    countryId,
    liveCat: intent?.cat && intent.cat !== 'market' ? intent.cat : undefined,
  };
}

/** Prompt ideas for the highlighted chips — tuned to the person, their city and the season. */
export function promptIdeas(profile: Profile | null, cityId: string | null) {
  const home = country(profile?.homeCountryId);
  const cityName = city(cityId)?.name ?? 'my city';
  const ideas = [
    'I want to buy a winter jacket',
    home ? `${home.cuisine} food near me` : 'Best food near me',
    `Ride to ${cityId === 'riyadh' ? 'Dammam' : cityId === 'dubai' ? 'Abu Dhabi' : cityId === 'london' ? 'Manchester' : 'the next city'} this weekend`,
    profile?.language && profile.language !== 'English' ? `${profile.language} community in ${cityName}` : `Communities in ${cityName}`,
    '24 hour pharmacy near me',
    'Cheap room near metro',
    'Women-only gym',
    'Electrician today',
    home ? `${home.people.replace(/s$/, '')} events this month` : 'Events this weekend',
    'Embassy passport renewal',
  ];
  seasonsNow().forEach((s) => ideas.splice(2, 0, s.prompts[0]));
  return Array.from(new Set(ideas)).slice(0, 10);
}
