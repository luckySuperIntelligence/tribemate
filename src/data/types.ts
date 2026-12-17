/** Categories that hold place-like listings. */
export type Category = 'food' | 'stay' | 'shopping' | 'health' | 'service' | 'market' | 'embassy';

export type VerificationKind = 'identity' | 'business' | 'listing' | 'experience' | 'under_review';

export type Verification = { kind: VerificationKind; checked: string; date: string };

export type PriceUnit = 'night' | 'month' | 'item' | 'per person' | 'from' | 'per hour' | 'per visit';

/** Where a listing came from. Shown on every card. */
export type Source = 'homecircle' | 'sample' | 'osm' | 'google';

export type ExternalReview = { author: string; rating: number; text: string; when: string };

export type Listing = {
  id: string;
  category: Category;
  subcategory: string;
  title: string;
  description: string;
  countryId: string;
  cityId: string;
  area?: string;
  lat?: number;
  lng?: number;
  address?: string;
  price?: { amount: number; unit: PriceUnit };
  /** 1–4 ($ to $$$$). */
  priceLevel?: number;
  hours?: { open: string; close: string };
  /** Raw opening_hours text from OpenStreetMap or Google. */
  hoursText?: string;
  openNowKnown?: boolean;
  cuisine?: string;
  diet?: 'veg' | 'non-veg' | 'both';
  halal?: boolean;
  delivery?: boolean;
  bedrooms?: number;
  bathrooms?: number;
  furnished?: boolean;
  shared?: boolean;
  term?: 'short' | 'long' | 'both';
  availableFrom?: string;
  deposit?: string;
  facilities?: string[];
  languages?: string[];
  condition?: 'new' | 'like new' | 'good' | 'fair' | 'free';
  sold?: boolean;
  /** Free-form tags used by filters and the assistant, e.g. "women-only", "24h", "family". */
  tags?: string[];
  phone?: string;
  website?: string;
  ownerName: string;
  verifications: Verification[];
  createdAt: string;
  popularity: number;
  source: Source;
  sourceUrl?: string;
  /** For Google places: their rating, kept in memory only (never stored). */
  extRating?: { avg: number; count: number };
  extReviews?: ExternalReview[];
  photoUrls?: string[];
  isSample: boolean;
  mine?: boolean;
  /** Countries whose communities this place is especially popular with (sample data). */
  communityOf?: string[];
};

export type Review = {
  id: string;
  listingId: string;
  author: string;
  rating: number;
  text: string;
  date: string;
  verifiedExperience: boolean;
  response?: { text: string; date: string };
  isSample: boolean;
  mine?: boolean;
};

export type Group = {
  id: string;
  name: string;
  countryId: string;
  cityId?: string;
  description: string;
  members: number;
  tags: string[];
  /** Home country / language / hometown the group is about. */
  forCountry?: string;
  forLanguage?: string;
  privacy: 'public' | 'private';
  isSample: boolean;
};

export type GroupPost = { id: string; groupId: string; author: string; text: string; date: string; isSample: boolean; mine?: boolean };

export type RequestStatus = 'open' | 'responses' | 'in_progress' | 'fulfilled' | 'closed';

export type CommunityResponse = { id: string; author: string; text: string; date: string; helpful?: boolean; mine?: boolean };

export type CommunityRequest = {
  id: string;
  title: string;
  category: string;
  description: string;
  countryId: string;
  cityId: string;
  area?: string;
  dateNeeded?: string;
  budget?: string;
  language: string;
  visibility: 'public' | 'groups';
  status: RequestStatus;
  createdAt: string;
  author: string;
  responses: CommunityResponse[];
  isSample: boolean;
  mine?: boolean;
};

export type EventKind = 'sports' | 'festival' | 'cultural' | 'community' | 'embassy' | 'seasonal' | 'health';

export type CommunityEvent = {
  id: string;
  kind: EventKind;
  sport?: string;
  title: string;
  description?: string;
  countryId: string;
  cityId: string;
  venue: string;
  date: string;
  time: string;
  slots?: number;
  taken?: number;
  level?: 'Beginner' | 'Intermediate' | 'Advanced' | 'All levels';
  free: boolean;
  price?: string;
  /** Home country this event celebrates, for "home-country events". */
  homeCountryId?: string;
  language?: string;
  familyFriendly?: boolean;
  organizer: string;
  isSample: boolean;
};

export type Ride = {
  id: string;
  kind: 'offer' | 'request';
  countryId: string;
  fromCityId: string;
  toCityId: string;
  date: string;
  time: string;
  seats: number;
  costShare?: number;
  driver: string;
  car?: string;
  womenOnly?: boolean;
  luggage?: boolean;
  smoking?: boolean;
  languages: string[];
  note?: string;
  isSample: boolean;
  mine?: boolean;
};

export type AccountType = 'resident' | 'non-resident' | 'business';

export type Checks = {
  phone?: { number: string; dial: string; verifiedAt: string; testMode: boolean; local: boolean };
  location?: { countryId: string; at: string; inCountry: boolean };
};

export type Profile = {
  name: string;
  accountType: AccountType;
  nationality: string;
  homeCountryId: string;
  currentCountryId?: string;
  currentCityId?: string;
  hometown?: string;
  language: string;
  interests: string[];
  citiesOfInterest: string[];
  businessName?: string;
  checks?: Checks;
};
