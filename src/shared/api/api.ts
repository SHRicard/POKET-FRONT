import { createApi } from '@reduxjs/toolkit/query/react';

import { baseQuery } from './base-query';

/** Id used for "the whole collection" tags. */
export const LIST_ID = 'LIST';

const API_TAG_TYPES = [
  'Settings',
  'AppDefaults',
  'Device',
  'DeviceFiles',
  'Recording',
  'Trash',
  'Transcript',
  'Summary',
  'Template',
  'ActionItem',
  'ChatSession',
  'ChatMessage',
  'MindMap',
  'AiConnection',
  'Integration',
] as const;

/**
 * Root RTK Query API. Feature endpoints are injected from `src/services/*.ts`
 * with `api.injectEndpoints(...)` to keep the code split by domain.
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: API_TAG_TYPES,
  endpoints: () => ({}),
});
