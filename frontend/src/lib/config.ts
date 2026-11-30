// Runtime configuration (EXPO_PUBLIC_* variables from .env).
export const config = {
  /** Supabase project URL + anon key (Project Settings -> API). Without them the app runs offline on the bundled timetable. */
  supabaseUrl: (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, ''),
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  /** Google Maps JavaScript API key for the Live map (EXPO_PUBLIC_GOOGLE_MAPS_API_KEY in .env). */
  googleMapsKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
  /** Optional Google Map ID (vector map: tilt, rotation, 3D buildings). Falls back to Google's DEMO_MAP_ID. */
  googleMapId: process.env.EXPO_PUBLIC_GOOGLE_MAP_ID ?? 'DEMO_MAP_ID',
  /** Map tiles of the OpenStreetMap backup map; another provider can be set without a code change. */
  osmTileUrl: process.env.EXPO_PUBLIC_OSM_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  /** How the app names itself to the tile server. */
  mapUserAgent: 'MetroKOI/1.0 (+https://github.com/sharifulaman/Metro-KOi)',
  /** Default station for "Next trains near you" until location is known. */
  defaultStationId: 'farmgate',
};
