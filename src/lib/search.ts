import { CITIES, COUNTRIES, city, country } from '../data/locations';
import { CATEGORIES } from '../data/categories';
import type { Listing } from '../data/types';

export { CATEGORIES as CATEGORY_META } from '../data/categories';

const STOP = new Set(['in', 'near', 'the', 'a', 'an', 'at', 'for', 'of', 'and', 'to', 'me', 'find', 'show', 'with']);

function lev(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
    {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // Swapped neighbouring letters ("indain" → "indian") count as one typo.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
    }
  return dp[a.length][b.length];
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ');
const singular = (w: string) => (w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w);

/** Typo-tolerant token match: prefix match, or edit distance 1 (2 for long words). */
function tokenMatches(token: string, words: string[]) {
  const t = singular(token);
  return words.some((w) => {
    const ws = singular(w);
    if (ws.startsWith(t) || w.startsWith(token)) return true;
    if (t.length < 4) return false;
    return lev(t, ws.slice(0, Math.max(t.length, ws.length))) <= (t.length >= 7 ? 2 : 1);
  });
}

export type ParsedQuery = { tokens: string[]; countryId?: string; cityId?: string };

/** Pulls a city or country out of queries like "indian restaurants in riyadh". */
export function parseQuery(q: string): ParsedQuery {
  let text = ` ${norm(q)} `;
  let cityId: string | undefined;
  let countryId: string | undefined;
  for (const c of CITIES) {
    const n = ` ${norm(c.name)} `;
    if (text.includes(n)) {
      cityId = c.id;
      countryId = c.countryId;
      text = text.replace(n, ' ');
      break;
    }
  }
  if (!countryId)
    for (const c of COUNTRIES) {
      const n = ` ${norm(c.name)} `;
      if (text.includes(n)) {
        countryId = c.id;
        text = text.replace(n, ' ');
        break;
      }
    }
  const tokens = text
    .split(/\s+/)
    .filter((t) => t && !STOP.has(t))
    // "restaurants" etc. are category words — matched through the subcategory text.
    .map((t) => (t === 'restaurant' || t === 'restaurants' ? 'restaurant' : t));
  return { tokens, countryId, cityId };
}

export function haystack(parts: (string | undefined | null | false)[]) {
  return norm(parts.filter(Boolean).join(' ')).split(/\s+/).filter(Boolean);
}

export function matchesTokens(tokens: string[], words: string[]) {
  return tokens.every((t) => tokenMatches(t, words));
}

export function listingWords(l: Listing) {
  return haystack([
    l.title,
    l.description,
    l.subcategory,
    l.cuisine,
    l.area,
    city(l.cityId)?.name,
    country(l.countryId)?.name,
    CATEGORIES[l.category].label,
    l.category === 'food' ? 'food restaurant eat' : '',
    l.category === 'stay' ? 'accommodation room stay rent' : '',
    l.category === 'service' ? 'service' : '',
    l.category === 'shopping' ? 'shop shopping buy store' : '',
    l.category === 'health' ? 'health fitness' : '',
    l.category === 'embassy' ? 'embassy consulate passport visa' : '',
    ...(l.tags ?? []).map((t) => t.replace(/-/g, ' ')),
    l.tags?.includes('winter') ? 'jacket jackets coat hoodie sweater warm' : '',
    l.diet === 'veg' ? 'vegetarian veg' : '',
    l.halal ? 'halal' : '',
    ...(l.languages ?? []),
    ...(l.facilities ?? []),
  ]);
}

/** Open-now check in the listing city's local time. */
export function isOpenNow(l: Listing, now = new Date()) {
  if (l.openNowKnown !== undefined) return l.openNowKnown;
  if (l.hoursText === '24/7') return true;
  if (!l.hours) return undefined;
  const off = city(l.cityId)?.utcOffset ?? 0;
  const local = new Date(now.getTime() + off * 3600_000);
  const mins = local.getUTCHours() * 60 + local.getUTCMinutes();
  const toMin = (h: string) => {
    const [a, b] = h.split(':').map(Number);
    return a * 60 + b;
  };
  const o = toMin(l.hours.open);
  let c = toMin(l.hours.close);
  if (c <= o) c += 24 * 60; // closes after midnight
  return (mins >= o && mins < c) || (mins + 24 * 60 >= o && mins + 24 * 60 < c);
}

export function formatPrice(l: Listing) {
  if (!l.price) return l.priceLevel ? '$'.repeat(l.priceLevel) : undefined;
  if (l.category === 'market' && l.price.amount === 0) return 'Free';
  const cur = country(l.countryId)?.currency ?? '';
  const amt = l.price.amount.toLocaleString('en-US');
  const unit = l.price.unit;
  if (unit === 'item') return `${cur} ${amt}`;
  if (unit === 'from') return `From ${cur} ${amt}`;
  return `${cur} ${amt} / ${unit === 'per person' ? 'person' : unit === 'per hour' ? 'hour' : unit === 'per visit' ? 'visit' : unit}`;
}

export const timeAgo = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (d <= 0) return 'Today';
  if (d === 1) return 'Yesterday';
  if (d < 30) return `${d} days ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
