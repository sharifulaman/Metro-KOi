import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useT } from '@/i18n';
import { openAppSettings, showAlert } from '@/lib/alert';
import { useRider } from '@/store/rider';

import { useRiderSession, type RideOptions } from './useRiderSession';

/**
 * "I'm on this train": starts the ride at once (location is already allowed from the first launch) and lands
 * on Journey (unless `stay`). No explainer page: if the rider is not near the metro line, or location is off, a short message
 * says so instead.
 */
export function useStartRide() {
  const rider = useRiderSession();
  const router = useRouter();
  const { t } = useT();
  return useCallback(
    async (opts: RideOptions = {}, { stay = false }: { stay?: boolean } = {}) => {
      let ok: boolean;
      try {
        ok = await rider.start(opts);
      } catch {
        // no position at all (GPS switched off): never leave a half-started ride behind
        if (useRider.getState().phase === 'active') rider.stop('user');
        showAlert(t('rider.cantLive'), t('live.gpsOff'), t('rider.ok'));
        return;
      }
      if (ok) {
        if (!stay) router.navigate('/journey');
        return;
      }
      const st = useRider.getState();
      showAlert(
        t('rider.cantLive'),
        st.permissionDenied ? t('rider.denied') : st.tooFar ? t('rider.tooFar') : t('rider.refused'),
        t('rider.ok'),
        st.permissionDenied ? { label: t('rider.openSettings'), onPress: openAppSettings } : undefined,
      );
    },
    [rider, router, t],
  );
}
