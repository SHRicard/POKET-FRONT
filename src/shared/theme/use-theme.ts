import { Colors, SpeakerColors, type Theme } from '@/shared/theme/theme';
import { useColorScheme } from '@/shared/theme/use-color-scheme';

type SchemeName = keyof typeof Colors;

function useSchemeName(): SchemeName {
  return useColorScheme() === 'dark' ? 'dark' : 'light';
}

export function useTheme(): Theme {
  return Colors[useSchemeName()];
}

export function useSpeakerPalette(): readonly string[] {
  return SpeakerColors[useSchemeName()];
}
