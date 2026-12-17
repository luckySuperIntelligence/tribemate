import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';

/** Load these once in the root layout. */
export const FONT_FILES = {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
};

/** One family per weight — Android ignores fontWeight on custom fonts, so pick the file instead. */
export const F = {
  w400: 'PlusJakartaSans_400Regular',
  w500: 'PlusJakartaSans_500Medium',
  w600: 'PlusJakartaSans_600SemiBold',
  w700: 'PlusJakartaSans_700Bold',
  w800: 'PlusJakartaSans_800ExtraBold',
};
