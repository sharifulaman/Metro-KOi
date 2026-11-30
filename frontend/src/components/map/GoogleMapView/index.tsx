import { useEffect, useMemo, useRef, useState, type ComponentType, type Ref } from 'react';
import { Linking, View, useWindowDimensions } from 'react-native';
import { WebView as RNWebView } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';
import type { WebViewSharedProps } from 'react-native-webview/lib/WebViewTypes';

import { config } from '@/lib/config';
import { getTile, putTile } from '@/lib/tileCache';
import { useSettings } from '@/store/settings';
import { layout } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { cityPage } from './cityPage';
import { mapPage } from './page';
import { scenePage } from './scenePage';
import { CompassButton } from './CompassButton';
import { buildPayload } from './payload';
import type { GoogleMapViewProps } from './types';

// The package types WebView as IOS & Android & Windows props, which collapses
// to `never` under this TypeScript; use the shared props plus what we set.
type WebViewHandle = { injectJavaScript(js: string): void };
const WebView = RNWebView as unknown as ComponentType<
  WebViewSharedProps & {
    ref?: Ref<WebViewHandle>;
    domStorageEnabled?: boolean;
    setSupportMultipleWindows?: boolean;
  }
>;

/**
 * The live map: Google Maps (Maps JavaScript API) in a WebView, with the line,
 * station pins and trains drawn on top. When Google cannot draw (no
 * EXPO_PUBLIC_GOOGLE_MAPS_API_KEY, key refused, not loading) the same map is drawn
 * on OpenStreetMap. Works in Expo Go. The web build uses an iframe instead (index.web.tsx).
 *
 * `zoom` and `focus` choose what is framed (the whole line, or a street-level
 * stretch around a station or a train to follow); the user can also pan and
 * pinch the map freely. Taps on pins come back from the page as messages.
 */
export function GoogleMapView(props: GoogleMapViewProps) {
  const { children, height, testID, onStationPress, onTrainPress, onGatePress } = props;
  const { c, dark } = useTheme();
  const lang = useSettings((s) => s.lang);
  const win = useWindowDimensions();
  const ref = useRef<WebViewHandle>(null);
  const [loaded, setLoaded] = useState(false);
  const reserved = (props.bottomInset ?? 0) + (props.reserveSheet ? win.height * layout.dockedSheet : 0);

  const base = { ...buildPayload(props, c, dark, reserved), lang };
  // 3D: our own scene (no Google Maps, no key needed); otherwise the Google map
  const city = base.view.tilt;
  // the three.js scene needs its library from the CDN; offline it reports an error and the canvas page takes over
  const [engineFailed, setEngineFailed] = useState(false);
  // 2D: Google first; no key / rejected / not loading -> OpenStreetMap; no map tiles either -> the offline drawing.
  // Leaving 3D tries Google again.
  const [googleFailed, setGoogleFailed] = useState(false);
  const [osmFailed, setOsmFailed] = useState(false);
  useEffect(() => {
    if (!city) return;
    setGoogleFailed(false);
    setOsmFailed(false);
  }, [city]);
  const noGoogle = googleFailed || !config.googleMapsKey;
  const mode = city ? (engineFailed ? 'city' : 'scene') : !noGoogle ? 'google' : !osmFailed ? 'osm' : engineFailed ? 'city' : 'flat';
  const payload = mode === 'flat' ? { ...base, view: { ...base.view, flat: true } } : base;
  const html = useMemo(
    () =>
      mode === 'scene' || mode === 'flat'
        ? scenePage(dark)
        : mode === 'city'
          ? cityPage(dark)
          : mapPage(config.googleMapsKey, lang, config.googleMapId, dark, mode === 'osm' ? config.osmTileUrl : undefined),
    [mode, lang, dark],
  );
  const script = `window.__set(${JSON.stringify(payload)});true;`;
  useEffect(() => {
    if (loaded) ref.current?.injectJavaScript(script);
  });

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const m = JSON.parse(e.nativeEvent.data) as { type: string; id?: string; kind?: string; state?: string; n?: number; key?: string; data?: string };
      if (m.type === 'error' && m.kind === 'engine') setEngineFailed(true);
      else if (m.type === 'error' && (m.kind === 'load' || m.kind === 'auth')) {
        if (__DEV__) console.warn(`Google Maps ${m.kind === 'auth' ? 'rejected the API key' : 'script failed to load'}; 2D falls back to the offline map`);
        setGoogleFailed(true);
      }
      else if (m.type === 'error' && m.kind === 'tiles') setOsmFailed(true);
      else if (m.type === 'copyright') void Linking.openURL('https://www.openstreetmap.org/copyright');
      else if (m.type === 'tileGet' && m.key != null && m.n != null) ref.current?.injectJavaScript(`window.__tile(${m.n},${JSON.stringify(getTile(m.key))});true;`);
      else if (m.type === 'tilePut' && m.key && m.data) putTile(m.key, m.data);
      else if (m.type === 'station' && m.id) onStationPress?.(m.id);
      else if (m.type === 'train' && m.id) onTrainPress?.(m.id);
      else if (m.type === 'gate' && m.id) onGatePress?.(m.id);
      else if (m.type === 'osm' && m.state) props.onMapStatus?.(m.state as 'loading' | 'ok' | 'fail');
    } catch {
      // not ours
    }
  };

  return (
    <View testID={testID} style={[{ overflow: 'hidden', backgroundColor: c.mapGround }, height != null ? { height } : { flex: 1 }]}>
      <WebView
        key={mode}
        ref={ref}
        // a fixed origin so Google sees a referrer: a key restricted to websites must allow https://metro-koi.app/*
        source={{ html, baseUrl: 'https://metro-koi.app/' }}
        onLoadStart={() => setLoaded(false)}
        originWhitelist={['*']}
        injectedJavaScript={script}
        onMessage={onMessage}
        onLoadEnd={() => setLoaded(true)}
        javaScriptEnabled
        domStorageEnabled
        // OpenStreetMap's tile rules ask every app to name itself
        applicationNameForUserAgent={mode === 'osm' ? config.mapUserAgent : undefined}
        setSupportMultipleWindows={false}
        style={{ flex: 1, backgroundColor: c.mapGround }}
      />
      {children}
      {props.compass ? <CompassButton headingUp={props.compass.headingUp} heading={props.user?.heading ?? null} onPress={props.compass.onPress} label={props.compass.label} top={(props.topInset ?? 0) + 12} /> : null}
    </View>
  );
}

export { ZOOM_NEAR } from './payload';
export type { GoogleMapViewProps, MapGate, MapHints, MapStation, MapTrain, MapUser } from './types';
