import { createSlice, type WithSlice } from '@reduxjs/toolkit';

import { rootReducer } from '@/shared/store';

interface GuideState {
  /** The step-by-step guide is running (started from Ajustes). */
  isActive: boolean;
  /** The bubbles are read aloud (on by default; the speaker button turns it off). */
  isVoiceOn: boolean;
}

const initialState: GuideState = { isActive: false, isVoiceOn: true };

const guideSlice = createSlice({
  name: 'guide',
  initialState,
  reducers: {
    startGuide(state) {
      state.isActive = true;
    },
    stopGuide(state) {
      state.isActive = false;
    },
    toggleGuideVoice(state) {
      state.isVoiceOn = !state.isVoiceOn;
    },
  },
  selectors: {
    selectIsGuideActive: (state) => state.isActive,
    selectIsGuideVoiceOn: (state) => state.isVoiceOn,
  },
});

declare module '@/shared/store/store' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface LazyLoadedSlices extends WithSlice<typeof guideSlice> {}
}

const injectedGuideSlice = guideSlice.injectInto(rootReducer);

export const { startGuide, stopGuide, toggleGuideVoice } = guideSlice.actions;
export const { selectIsGuideActive, selectIsGuideVoiceOn } = injectedGuideSlice.selectors;
