import type { Category, Listing } from './types';

type IconName = string;

export type FilterDef =
  | { key: string; label: string; kind: 'toggle'; test: (l: Listing) => boolean }
  | { key: string; label: string; kind: 'choice'; options: string[]; test: (l: Listing, v: string) => boolean };

const has = (l: Listing, t: string) => !!l.tags?.includes(t);
const tagToggle = (key: string, label: string, tag = key): FilterDef => ({ key, label, kind: 'toggle', test: (l) => has(l, tag) });

export type CategoryMeta = {
  id: Category;
  label: string;
  short: string;
  icon: IconName;
  color: string;
  colorDark: string;
  subcats: string[];
  filters: FilterDef[];
  /** OpenStreetMap tags used for live places (key=value). */
  osm: string[];
  /** Google Places (New) types used when a Google key is set. */
  google: string[];
};

export const CATEGORIES: Record<Category, CategoryMeta> = {
  food: {
    id: 'food',
    label: 'Food & Groceries',
    short: 'Food',
    icon: 'restaurant',
    color: '#FF5A3C',
    colorDark: '#FF7A5E',
    subcats: ['Restaurant', 'Home cook', 'Grocery', 'Bakery', 'Cafe', 'Fast food', 'Catering'],
    filters: [
      { key: 'cuisine', label: 'Cuisine', kind: 'choice', options: ['Indian', 'Pakistani', 'Filipino', 'Saudi', 'Arabic', 'Seafood', 'Cafe', 'Chinese', 'Singaporean', 'Bakery'], test: (l, v) => (l.cuisine ?? '').toLowerCase().includes(v.toLowerCase()) },
      { key: 'veg', label: 'Vegetarian', kind: 'toggle', test: (l) => l.diet === 'veg' || has(l, 'veg-options') },
      { key: 'halal', label: 'Halal', kind: 'toggle', test: (l) => !!l.halal },
      { key: 'delivery', label: 'Delivery', kind: 'toggle', test: (l) => !!l.delivery },
      tagToggle('family', 'Family section'),
      tagToggle('takeaway', 'Takeaway'),
      tagToggle('budget', 'Budget friendly'),
      tagToggle('late', 'Open late'),
      tagToggle('wheelchair', 'Wheelchair access'),
    ],
    osm: ['amenity=restaurant', 'amenity=cafe', 'amenity=fast_food', 'shop=supermarket', 'shop=bakery'],
    google: ['restaurant', 'cafe', 'bakery', 'grocery_store'],
  },
  stay: {
    id: 'stay',
    label: 'Stays & Rooms',
    short: 'Stays',
    icon: 'bed',
    color: '#2F7BFF',
    colorDark: '#6AA2FF',
    subcats: ['Apartment', 'Private room', 'Shared room', 'Bed space', 'Hostel', 'Hotel', 'Short-term stay', 'Roommate wanted'],
    filters: [
      { key: 'furnished', label: 'Furnished', kind: 'toggle', test: (l) => !!l.furnished },
      { key: 'private', label: 'Private (not shared)', kind: 'toggle', test: (l) => l.shared === false },
      { key: 'term', label: 'Stay length', kind: 'choice', options: ['Short-term', 'Long-term'], test: (l, v) => l.term === 'both' || l.term === (v === 'Short-term' ? 'short' : 'long') },
      { key: 'rooms', label: 'Bedrooms', kind: 'choice', options: ['1', '2', '3+'], test: (l, v) => (v === '3+' ? (l.bedrooms ?? 0) >= 3 : l.bedrooms === Number(v)) },
      tagToggle('bills', 'Bills included'),
      tagToggle('metro', 'Near metro'),
      tagToggle('ladies', 'Ladies only'),
      tagToggle('family', 'Family'),
      tagToggle('parking', 'Parking'),
      tagToggle('pets', 'Pets allowed'),
    ],
    osm: ['tourism=hotel', 'tourism=hostel', 'tourism=guest_house', 'tourism=apartment'],
    google: ['lodging'],
  },
  shopping: {
    id: 'shopping',
    label: 'Shopping & Malls',
    short: 'Shopping',
    icon: 'bag-handle',
    color: '#E8458B',
    colorDark: '#FF77AE',
    subcats: ['Mall', 'Clothing', 'Shoes', 'Electronics', 'Supermarket', 'Home & furniture', 'Jewellery', 'Kids'],
    filters: [
      tagToggle('sale', 'Sale now'),
      tagToggle('budget', 'Budget friendly'),
      tagToggle('premium', 'Premium brands'),
      tagToggle('parking', 'Parking'),
      tagToggle('late', 'Open late'),
      tagToggle('kids', 'Kids section'),
      tagToggle('winter', 'Winter wear'),
      tagToggle('ethnic', 'Ethnic wear'),
    ],
    osm: ['shop=mall', 'shop=clothes', 'shop=department_store', 'shop=shoes', 'shop=electronics'],
    google: ['shopping_mall', 'clothing_store', 'department_store', 'shoe_store', 'electronics_store'],
  },
  health: {
    id: 'health',
    label: 'Health & Fitness',
    short: 'Health',
    icon: 'fitness',
    color: '#12B886',
    colorDark: '#3DDBA8',
    subcats: ['Gym', 'Yoga & pilates', 'Clinic', 'Pharmacy', 'Hospital', 'Dental', 'Physio', 'Sports academy'],
    filters: [
      tagToggle('women-only', 'Women only'),
      tagToggle('24h', 'Open 24 hours'),
      tagToggle('insurance', 'Accepts insurance'),
      tagToggle('trainer', 'Personal trainer'),
      tagToggle('pool', 'Swimming pool'),
      tagToggle('kids', 'Kids classes'),
      { key: 'lang', label: 'Staff language', kind: 'choice', options: ['English', 'Arabic', 'Hindi', 'Urdu', 'Malayalam', 'Tagalog'], test: (l, v) => !!l.languages?.includes(v) },
    ],
    osm: ['leisure=fitness_centre', 'amenity=pharmacy', 'amenity=clinic', 'amenity=hospital', 'amenity=dentist'],
    google: ['gym', 'pharmacy', 'hospital', 'dental_clinic', 'physiotherapist'],
  },
  service: {
    id: 'service',
    label: 'Local Services',
    short: 'Services',
    icon: 'construct',
    color: '#F59F00',
    colorDark: '#FFC14D',
    subcats: ['Electrician', 'Plumber', 'AC repair', 'Car repair', 'Cleaning', 'Laundry', 'Moving', 'Tutoring', 'Translation', 'Beauty', 'Other'],
    filters: [
      tagToggle('same-day', 'Same-day'),
      tagToggle('home-visit', 'Home visit'),
      tagToggle('licensed', 'Licensed (owner-stated)'),
      tagToggle('weekend', 'Works weekends'),
      { key: 'lang', label: 'Language spoken', kind: 'choice', options: ['English', 'Arabic', 'Hindi', 'Urdu', 'Malayalam', 'Telugu', 'Tagalog'], test: (l, v) => !!l.languages?.includes(v) },
    ],
    osm: ['shop=laundry', 'shop=dry_cleaning', 'craft=electrician', 'craft=plumber', 'shop=car_repair', 'shop=hairdresser'],
    google: ['laundry', 'electrician', 'plumber', 'car_repair', 'hair_salon', 'moving_company'],
  },
  market: {
    id: 'market',
    label: 'Marketplace',
    short: 'Market',
    icon: 'pricetags',
    color: '#0FA3A3',
    colorDark: '#38D1CF',
    subcats: ['Clothing', 'Furniture', 'Electronics', 'Household', 'Appliances', 'Books', 'Vehicles', 'Free giveaway', 'Other'],
    filters: [
      { key: 'condition', label: 'Condition', kind: 'choice', options: ['new', 'like new', 'good', 'fair'], test: (l, v) => l.condition === v },
      { key: 'free', label: 'Free only', kind: 'toggle', test: (l) => l.condition === 'free' },
      tagToggle('negotiable', 'Price negotiable'),
      tagToggle('delivery', 'Can deliver'),
      { key: 'available', label: 'Hide sold', kind: 'toggle', test: (l) => !l.sold },
    ],
    osm: [],
    google: [],
  },
  embassy: {
    id: 'embassy',
    label: 'Embassies & Help',
    short: 'Embassy',
    icon: 'flag',
    color: '#0B84D6',
    colorDark: '#4DB3FF',
    subcats: ['Embassy', 'Consulate', 'Community help desk'],
    filters: [],
    osm: ['office=diplomatic', 'amenity=embassy'],
    google: ['embassy'],
  },
};

export const CATEGORY_LIST = Object.values(CATEGORIES);

/** Home screen tiles: listing categories plus the other parts of the app. */
export type Tile = { key: string; label: string; icon: IconName; color: string; colorDark: string; to: string };
export const TILES: Tile[] = [
  { key: 'food', label: 'Food', icon: 'restaurant', color: CATEGORIES.food.color, colorDark: CATEGORIES.food.colorDark, to: '/explore?cat=food' },
  { key: 'stay', label: 'Stays', icon: 'bed', color: CATEGORIES.stay.color, colorDark: CATEGORIES.stay.colorDark, to: '/explore?cat=stay' },
  { key: 'shopping', label: 'Shopping', icon: 'bag-handle', color: CATEGORIES.shopping.color, colorDark: CATEGORIES.shopping.colorDark, to: '/explore?cat=shopping' },
  { key: 'health', label: 'Health & Fit', icon: 'fitness', color: CATEGORIES.health.color, colorDark: CATEGORIES.health.colorDark, to: '/explore?cat=health' },
  { key: 'rides', label: 'Rides', icon: 'car-sport', color: '#7C4DFF', colorDark: '#A88BFF', to: '/rides' },
  { key: 'events', label: 'Events', icon: 'calendar', color: '#F03E3E', colorDark: '#FF7070', to: '/community?tab=events' },
  { key: 'service', label: 'Services', icon: 'construct', color: CATEGORIES.service.color, colorDark: CATEGORIES.service.colorDark, to: '/explore?cat=service' },
  { key: 'embassy', label: 'Embassy', icon: 'flag', color: CATEGORIES.embassy.color, colorDark: CATEGORIES.embassy.colorDark, to: '/embassy' },
  { key: 'market', label: 'Market', icon: 'pricetags', color: CATEGORIES.market.color, colorDark: CATEGORIES.market.colorDark, to: '/explore?cat=market' },
  { key: 'groups', label: 'Groups', icon: 'people', color: '#4C6EF5', colorDark: '#8299FF', to: '/community' },
  { key: 'sports', label: 'Sports', icon: 'football', color: '#2FB344', colorDark: '#5FD873', to: '/community?tab=events&kind=sports' },
  { key: 'seasonal', label: 'Seasonal', icon: 'sparkles', color: '#FF8A00', colorDark: '#FFAB4D', to: '/seasonal' },
];
