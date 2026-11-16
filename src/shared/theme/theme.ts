/**
 * Design tokens. Screens must use these tokens (through `useTheme`) instead of hard-coded colors.
 */

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
    border: '#D9D9E0',
    accent: '#2563EB',
    accentSoft: '#DBEAFE',
    onAccent: '#ffffff',
    /** Featured card (latest recording): deep blue with white text in both themes. */
    featured: '#2563EB',
    onFeatured: '#ffffff',
    success: '#15803D',
    successSoft: '#DCFCE7',
    warning: '#B45309',
    warningSoft: '#FEF3C7',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
    overlay: 'rgba(0, 0, 0, 0.45)',
    shadow: '#000000',
    brand: '#1673CC',
    brandGradientStart: '#1E40AF',
    brandGradientEnd: '#0EA5E9',
    brandText: '#0B1220',
    brandTagline: '#64748B',
  },
  /** Graphite: neutral dark-grey surfaces (no blue tint), off-white text. */
  dark: {
    text: '#EDEDED',
    background: '#121212',
    backgroundElement: '#1E1E1E',
    backgroundSelected: '#2C2C2C',
    textSecondary: '#A3A3A3',
    border: '#333333',
    accent: '#60A5FA',
    accentSoft: '#1C2B4A',
    onAccent: '#0A0A0A',
    featured: '#1D4ED8',
    onFeatured: '#ffffff',
    success: '#4ADE80',
    successSoft: '#12301F',
    warning: '#FBBF24',
    warningSoft: '#3A2A10',
    danger: '#F87171',
    dangerSoft: '#3D1A1C',
    overlay: 'rgba(0, 0, 0, 0.6)',
    shadow: '#000000',
    brand: '#2091E3',
    brandGradientStart: '#1D4ED8',
    brandGradientEnd: '#22D3EE',
    brandText: '#EDEDED',
    brandTagline: '#A3A3A3',
  },
} as const;

/** Brand colors that do not change with the color scheme. */
export const BrandColors = {
  /** Background of the launch screens (native splash and the in-app launch screen). */
  night: '#05070D',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export type Theme = Record<ThemeColor, string>;

/** Rotating palette used to tell speakers apart in a transcript. */
export const SpeakerColors = {
  light: ['#2563EB', '#C2410C', '#15803D', '#9333EA', '#BE123C', '#0E7490', '#A16207'],
  dark: ['#60A5FA', '#FB923C', '#4ADE80', '#C084FC', '#FB7185', '#22D3EE', '#FACC15'],
} as const;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  small: 8,
  medium: 12,
  large: 20,
  pill: 999,
} as const;

export const IconSize = {
  small: 16,
  medium: 20,
  large: 24,
  hero: 40,
} as const;

/** Minimum touch target recommended by both platforms' accessibility guidelines. */
export const MinTouchSize = 44;

export const MaxContentWidth = 800;
