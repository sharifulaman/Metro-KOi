import { NotoSansBengali_400Regular } from '@expo-google-fonts/noto-sans-bengali/400Regular';
import { NotoSansBengali_500Medium } from '@expo-google-fonts/noto-sans-bengali/500Medium';
import { NotoSansBengali_600SemiBold } from '@expo-google-fonts/noto-sans-bengali/600SemiBold';
import { NotoSansBengali_700Bold } from '@expo-google-fonts/noto-sans-bengali/700Bold';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';

import type { Lang } from '@/models';

export const fontAssets = {
  NotoSansBengali_400Regular,
  NotoSansBengali_500Medium,
  NotoSansBengali_600SemiBold,
  NotoSansBengali_700Bold,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
};

export function useAppFonts(): boolean {
  const [loaded, error] = useFonts(fontAssets);
  // If fonts fail to load we still render with the system font.
  return loaded || error != null;
}

const suffix = { 400: '400Regular', 500: '500Medium', 600: '600SemiBold', 700: '700Bold' } as const;

const BENGALI = /[ঀ-৿]/;

/** True when the text contains any Bangla letter or digit. */
export function hasBengali(text: string | undefined | null): boolean {
  return !!text && BENGALI.test(text);
}

/**
 * Bangla → Noto Sans Bengali, Latin/digits → Plus Jakarta Sans. (The spec's Hind Siliguri was replaced: riders
 * could not read its digit ১.)
 * Text that contains Bangla always gets Noto Sans Bengali, even in English mode (e.g. the Bangla station name shown
 * under the English one): Plus Jakarta Sans has no Bangla glyphs, so the phone would otherwise fall back to
 * whatever Bangla font it happens to have, and some phones have none or a poor one.
 */
export function fontFamily(lang: Lang, weight: 400 | 500 | 600 | 700, numeric = false, text?: string | null): string {
  const bangla = lang === 'bn' || hasBengali(text);
  void numeric; // Bangla digits need the Bangla font, which is what Bangla text already uses
  return `${bangla ? 'NotoSansBengali' : 'PlusJakartaSans'}_${suffix[weight]}`;
}

/** Very small Bangla text is hard to read, so it never goes below 12. (Noto Sans Bengali needs no other enlarging.) */
export function bnSize(size: number): number {
  if (size > 18) return size;
  return Math.max(12, size);
}
