import { useMemo } from 'react';

import type { StationServices } from '@/components/metro/StationDetailView/types';
import file from '@/data/station_services.json';
import { useT } from '@/i18n';
import { fmtNum } from '@/lib/fmt';

type Entry = { shops: string[]; unconfirmed?: string[]; atms: { bank: string; gates: string[] }[] };
const STATIONS = file.stations as Record<string, Entry>;

/** The station page's shop and ATM dropdowns: what was reported at this station (sources and check date are in the data file). */
export function useStationServices(stationId: string): StationServices | undefined {
  const { t, lang } = useT();
  return useMemo(() => {
    const e = STATIONS[stationId];
    if (!e) return undefined;
    return {
      shopsTitle: t('services.shops'),
      shopsCount: fmtNum(e.shops.length, lang),
      shops: e.shops.map((name) => ({ name, where: e.unconfirmed?.includes(name) ? t('services.unconfirmed') : '' })),
      noShops: t('services.noShops'),
      atmsTitle: t('services.atms'),
      atmsCount: fmtNum(e.atms.length, lang),
      atms: e.atms.map((a) => ({ name: a.bank, where: a.gates.length ? t('gates.gate', { g: a.gates.join(', ') }) : '' })),
      noAtms: t('services.noAtms'),
    };
  }, [stationId, t, lang]);
}
