import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

type OrientationEv = DeviceOrientationEvent & { webkitCompassHeading?: number };
type OrientationCtor = { requestPermission?: () => Promise<'granted' | 'denied'> };

/**
 * Web only: iPhone Safari gives compass data only after the user allows it, and the request must come from a tap.
 * Call this inside the button's onPress before turning heading on. Native and Android browsers need nothing.
 */
export async function requestHeadingPermission(): Promise<boolean> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return true;
  const ctor = (window as unknown as { DeviceOrientationEvent?: OrientationCtor }).DeviceOrientationEvent;
  if (!ctor) return false;
  if (typeof ctor.requestPermission !== 'function') return true;
  try {
    return (await ctor.requestPermission()) === 'granted';
  } catch {
    return false;
  }
}

/** Phone compass heading in degrees (0 = north, clockwise), or null when there is no compass. */
export function useHeading(enabled: boolean): number | null {
  const [heading, setHeading] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled) return;

    // browsers: expo-location has no heading on the web, read the device orientation sensor directly
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return;
      const onIos = (e: Event) => {
        const h = (e as OrientationEv).webkitCompassHeading;
        if (typeof h === 'number' && h >= 0) setHeading(h);
      };
      const onAbsolute = (e: Event) => {
        const a = (e as DeviceOrientationEvent).alpha;
        if (typeof a === 'number') setHeading((360 - a) % 360);
      };
      window.addEventListener('deviceorientation', onIos);
      window.addEventListener('deviceorientationabsolute', onAbsolute);
      return () => {
        window.removeEventListener('deviceorientation', onIos);
        window.removeEventListener('deviceorientationabsolute', onAbsolute);
      };
    }

    let sub: Location.LocationSubscription | null = null;
    let alive = true;
    void (async () => {
      try {
        const s = await Location.watchHeadingAsync((h) => {
          if (!alive) return;
          setHeading(h.trueHeading >= 0 ? h.trueHeading : h.magHeading);
        });
        if (alive) sub = s;
        else s.remove();
      } catch {
        // no compass on this device: the screen falls back to the distance only
      }
    })();
    return () => {
      alive = false;
      sub?.remove();
    };
  }, [enabled]);
  return heading;
}
