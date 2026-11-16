import { api } from '@/shared/api';
import type { AudioUrl } from '@/shared/types/api';

const playerApi = api.injectEndpoints({
  endpoints: (build) => ({
    getRecordingAudio: build.query<AudioUrl, string>({
      query: (recordingId) => `/recordings/${recordingId}/audio`,
      // The URL is time-limited: never serve a stale one from the cache.
      keepUnusedDataFor: 0,
    }),
  }),
});

export const { useGetRecordingAudioQuery } = playerApi;
