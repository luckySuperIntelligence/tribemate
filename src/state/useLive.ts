import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { CATEGORIES } from '../data/categories';
import type { Category, Listing } from '../data/types';
import { fetchLive, googleEnabled } from '../services/places';

/** Live places are fetched in the phone app. The web preview's host blocks outside requests. */
export const LIVE_SUPPORTED = Platform.OS !== 'web';

type LiveState = { items: Listing[]; loading: boolean; errors: string[]; fromCache?: boolean };
const session = new Map<string, { at: number; v: LiveState }>();

export function useLive(cat: Category | undefined, origin: { lat: number; lng: number }, radiusKm = 3): LiveState {
  const can = !!cat && LIVE_SUPPORTED && (CATEGORIES[cat].osm.length > 0 || googleEnabled());
  const key = cat ? `${cat}:${origin.lat.toFixed(2)},${origin.lng.toFixed(2)}:${radiusKm}` : '';
  const [state, set] = useState<LiveState>(() => session.get(key)?.v ?? { items: [], loading: can, errors: [] });

  useEffect(() => {
    if (!can || !cat) return;
    const hit = session.get(key);
    if (hit && Date.now() - hit.at < 10 * 60 * 1000) {
      set(hit.v);
      return;
    }
    let alive = true;
    set((s) => ({ ...s, loading: true }));
    fetchLive(cat, origin, radiusKm)
      .then((r) => {
        const v = { items: r.items, loading: false, errors: r.errors, fromCache: r.fromCache };
        session.set(key, { at: Date.now(), v });
        if (alive) set(v);
      })
      .catch(() => alive && set({ items: [], loading: false, errors: ['not reachable'] }));
    return () => {
      alive = false;
    };
  }, [key, can]); // eslint-disable-line react-hooks/exhaustive-deps

  return can ? state : { items: [], loading: false, errors: [] };
}
