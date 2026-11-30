import { ActivityIndicator, Pressable, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { Icon } from '../Icon';
import { Text } from '../Text';

import type { GlassPillProps } from './types';

/** Small floating pill over the map: a status count, a zoom badge, "train at the station". */
export function GlassPill({ label, dot, icon, size = 'md', status, loading, active, onPress, testID, accessibilityLabel }: GlassPillProps) {
  const { c, space, shadow } = useTheme();
  const h = size === 'sm' ? 28 : 32;
  return (
    <Pressable
      testID={testID}
      disabled={!onPress || loading}
      hitSlop={onPress ? 8 : undefined}
      accessibilityState={status ? { selected: status === 'on', busy: !!loading } : undefined}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        { height: h, borderRadius: h / 2, paddingHorizontal: space[3], flexDirection: 'row', alignItems: 'center', gap: space[2], alignSelf: 'flex-start', backgroundColor: active ? c.brand : c.glass, opacity: pressed ? 0.85 : 1 },
        shadow.float,
      ]}
    >
      {dot === 'live' ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.live }} /> : null}
      {dot === 'estimated' ? <View style={{ width: 8, height: 8, borderRadius: 4, borderWidth: 1.6, borderStyle: 'dashed', borderColor: c.inkMuted }} /> : null}
      {loading ? <ActivityIndicator size={14} color={c.brand} /> : icon ? <Icon name={icon} size={14} /> : null}
      <Text variant={size === 'sm' ? 'micro' : 'label'} weight={700} numberOfLines={1} color={active ? c.onBrand : undefined}>
        {label}
      </Text>
      {status ? <View testID={testID ? `${testID}-${status}` : undefined} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: status === 'on' ? c.brand : c.inkMuted }} /> : null}
    </Pressable>
  );
}

export type { GlassPillProps } from './types';
