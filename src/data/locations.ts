export type City = { id: string; name: string; countryId: string; utcOffset: number; lat: number; lng: number };
export type Country = {
  id: string;
  name: string;
  flag: string;
  currency: string;
  dial: string;
  /** Demonym used in community names, e.g. "Indians". */
  people: string;
  cuisine: string;
  /** Present only for countries where TribeMate has cities (residence countries). */
  emergency?: string;
  /** Rough bounding box [latMin, latMax, lngMin, lngMax] for the one-time location check. */
  box?: [number, number, number, number];
};

export const COUNTRIES: Country[] = [
  { id: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', currency: 'SAR', dial: '+966', people: 'Saudis', cuisine: 'Saudi', emergency: '911', box: [16.3, 32.2, 34.5, 55.7] },
  { id: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', currency: 'AED', dial: '+971', people: 'Emiratis', cuisine: 'Emirati', emergency: '999 police · 998 ambulance', box: [22.6, 26.1, 51.5, 56.4] },
  { id: 'QA', name: 'Qatar', flag: '🇶🇦', currency: 'QAR', dial: '+974', people: 'Qataris', cuisine: 'Qatari', emergency: '999', box: [24.4, 26.2, 50.7, 51.7] },
  { id: 'IN', name: 'India', flag: '🇮🇳', currency: 'INR', dial: '+91', people: 'Indians', cuisine: 'Indian', emergency: '112', box: [6.5, 35.7, 68.1, 97.4] },
  { id: 'GB', name: 'United Kingdom', flag: '🇬🇧', currency: 'GBP', dial: '+44', people: 'Brits', cuisine: 'British', emergency: '999', box: [49.8, 60.9, -8.7, 1.8] },
  { id: 'CA', name: 'Canada', flag: '🇨🇦', currency: 'CAD', dial: '+1', people: 'Canadians', cuisine: 'Canadian', emergency: '911', box: [41.6, 83.1, -141, -52.6] },
  { id: 'SG', name: 'Singapore', flag: '🇸🇬', currency: 'SGD', dial: '+65', people: 'Singaporeans', cuisine: 'Singaporean', emergency: '999 police · 995 ambulance', box: [1.15, 1.48, 103.6, 104.1] },
  { id: 'US', name: 'United States', flag: '🇺🇸', currency: 'USD', dial: '+1', people: 'Americans', cuisine: 'American', emergency: '911', box: [24.4, 49.4, -125, -66.9] },
  // Home countries only (no cities yet)
  { id: 'PK', name: 'Pakistan', flag: '🇵🇰', currency: 'PKR', dial: '+92', people: 'Pakistanis', cuisine: 'Pakistani' },
  { id: 'PH', name: 'Philippines', flag: '🇵🇭', currency: 'PHP', dial: '+63', people: 'Filipinos', cuisine: 'Filipino' },
  { id: 'BD', name: 'Bangladesh', flag: '🇧🇩', currency: 'BDT', dial: '+880', people: 'Bangladeshis', cuisine: 'Bangladeshi' },
  { id: 'EG', name: 'Egypt', flag: '🇪🇬', currency: 'EGP', dial: '+20', people: 'Egyptians', cuisine: 'Egyptian' },
  { id: 'NP', name: 'Nepal', flag: '🇳🇵', currency: 'NPR', dial: '+977', people: 'Nepalis', cuisine: 'Nepali' },
  { id: 'LK', name: 'Sri Lanka', flag: '🇱🇰', currency: 'LKR', dial: '+94', people: 'Sri Lankans', cuisine: 'Sri Lankan' },
];

export const RESIDENCE_COUNTRIES = COUNTRIES.filter((c) => c.box);

export const CITIES: City[] = [
  { id: 'riyadh', name: 'Riyadh', countryId: 'SA', utcOffset: 3, lat: 24.7136, lng: 46.6753 },
  { id: 'jeddah', name: 'Jeddah', countryId: 'SA', utcOffset: 3, lat: 21.5433, lng: 39.1728 },
  { id: 'dammam', name: 'Dammam', countryId: 'SA', utcOffset: 3, lat: 26.4207, lng: 50.0888 },
  { id: 'dubai', name: 'Dubai', countryId: 'AE', utcOffset: 4, lat: 25.2048, lng: 55.2708 },
  { id: 'abudhabi', name: 'Abu Dhabi', countryId: 'AE', utcOffset: 4, lat: 24.4539, lng: 54.3773 },
  { id: 'doha', name: 'Doha', countryId: 'QA', utcOffset: 3, lat: 25.2854, lng: 51.531 },
  { id: 'hyderabad', name: 'Hyderabad', countryId: 'IN', utcOffset: 5.5, lat: 17.385, lng: 78.4867 },
  { id: 'bengaluru', name: 'Bengaluru', countryId: 'IN', utcOffset: 5.5, lat: 12.9716, lng: 77.5946 },
  { id: 'london', name: 'London', countryId: 'GB', utcOffset: 0, lat: 51.5074, lng: -0.1278 },
  { id: 'manchester', name: 'Manchester', countryId: 'GB', utcOffset: 0, lat: 53.4808, lng: -2.2426 },
  { id: 'toronto', name: 'Toronto', countryId: 'CA', utcOffset: -5, lat: 43.6532, lng: -79.3832 },
  { id: 'vancouver', name: 'Vancouver', countryId: 'CA', utcOffset: -8, lat: 49.2827, lng: -123.1207 },
  { id: 'singapore', name: 'Singapore', countryId: 'SG', utcOffset: 8, lat: 1.3521, lng: 103.8198 },
  { id: 'newyork', name: 'New York', countryId: 'US', utcOffset: -5, lat: 40.7128, lng: -74.006 },
];

export const LANGUAGES = ['English', 'Arabic', 'Hindi', 'Telugu', 'Malayalam', 'Tamil', 'Urdu', 'Bengali', 'Tagalog', 'Nepali', 'Sinhala', 'French'];

/** A friendly hello in the person's own language, for the Home greeting. */
export const GREETING: Record<string, string> = {
  English: 'Hello',
  Arabic: 'Marhaba',
  Hindi: 'Namaste',
  Telugu: 'Namaskaram',
  Malayalam: 'Namaskaram',
  Tamil: 'Vanakkam',
  Urdu: 'Adaab',
  Bengali: 'Nomoshkar',
  Tagalog: 'Kumusta',
  Nepali: 'Namaste',
  Sinhala: 'Ayubowan',
  French: 'Bonjour',
};

export const country = (id?: string) => COUNTRIES.find((c) => c.id === id);
export const city = (id?: string | null) => CITIES.find((c) => c.id === id);
export const citiesOf = (countryId: string) => CITIES.filter((c) => c.countryId === countryId);

export function placeLabel(countryId?: string, cityId?: string | null, area?: string) {
  return [area, city(cityId)?.name, country(countryId)?.name].filter(Boolean).join(', ');
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export const fmtKm = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`);

export function nearestCity(p: { lat: number; lng: number }) {
  let best = CITIES[0];
  let d = Infinity;
  for (const c of CITIES) {
    const k = distanceKm(p, c);
    if (k < d) {
      d = k;
      best = c;
    }
  }
  return { city: best, km: d };
}

/** Rough country check from a bounding box; smallest box wins where boxes overlap. */
export function countryAt(p: { lat: number; lng: number }) {
  const hits = RESIDENCE_COUNTRIES.filter((c) => {
    const [a, b, x, y] = c.box!;
    return p.lat >= a && p.lat <= b && p.lng >= x && p.lng <= y;
  });
  hits.sort((m, n) => {
    const area = (c: Country) => (c.box![1] - c.box![0]) * (c.box![3] - c.box![2]);
    return area(m) - area(n);
  });
  return hits[0];
}
