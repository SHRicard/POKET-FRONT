// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

/**
 * Screaming-architecture import rules (see CLAUDE.md):
 *  - a feature is consumed only through its public `index.ts`;
 *  - `shared` never depends on a feature;
 *  - the device layer (`@/devices`, `@/sync`) is wired to the app only by `features/device`.
 */
const FEATURE_INTERNALS = {
  group: ['@/features/*/*'],
  message: 'Import features through their public index: "@/features/<domain>".',
};
const ANY_FEATURE = {
  group: ['@/features/*', '@/features/*/**'],
  message: '`shared` must not depend on features.',
};
const DEVICE_LAYER = {
  group: ['@/devices', '@/devices/**', '@/sync', '@/sync/**'],
  message: 'Only `features/device` may talk to the device and sync layers.',
};

/** The lucide root bundles every icon (~2000 modules): icons come from `@/shared/icons`. */
const ICON_LIBRARY_ROOT = {
  name: 'lucide-react-native',
  allowTypeImports: true,
  message: 'Import icons from "@/shared/icons" (the lucide root bundles every icon).',
};

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    files: ['src/app/**/*.{ts,tsx}', 'src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [ICON_LIBRARY_ROOT], patterns: [FEATURE_INTERNALS, DEVICE_LAYER] },
      ],
    },
  },
  {
    files: ['src/features/device/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { paths: [ICON_LIBRARY_ROOT], patterns: [FEATURE_INTERNALS] }],
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [ICON_LIBRARY_ROOT], patterns: [ANY_FEATURE, DEVICE_LAYER] },
      ],
    },
  },
]);
