import * as Location from 'expo-location';

export type Coords = { lat: number; lng: number };

/** Asks for permission (only when the user taps), then reads the position once. Never required to use the app. */
export async function getCurrentCoords(): Promise<Coords | { error: 'denied' | 'unavailable' }> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return { error: 'denied' };
    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((r) => setTimeout(() => r(null), 15000)),
    ]);
    if (!pos) return { error: 'unavailable' };
    return { lat: pos.coords.latitude, lng: pos.coords.longitude };
  } catch {
    return { error: 'unavailable' };
  }
}
