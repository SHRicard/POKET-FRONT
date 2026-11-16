import { createSlice, type PayloadAction, type WithSlice } from '@reduxjs/toolkit';

import { rootReducer } from '@/shared/store';

import type { UploadPhase, UploadRequest } from './types';

export interface UploadJob {
  id: string;
  title: string;
  phase: UploadPhase | 'failed';
  /** 0..1 progress of the file transfer. */
  progress: number;
  /** Current attempt (1 = first try). */
  attempt: number;
  errorMessage?: string;
  /** Kept so a failed job can be retried. */
  request: UploadRequest;
}

interface UploadsState {
  jobs: UploadJob[];
}

const initialState: UploadsState = { jobs: [] };

const uploadsSlice = createSlice({
  name: 'uploads',
  initialState,
  reducers: {
    jobStarted(state, action: PayloadAction<Pick<UploadJob, 'id' | 'title' | 'request'>>) {
      const fresh: UploadJob = { ...action.payload, phase: 'hashing', progress: 0, attempt: 1 };
      const index = state.jobs.findIndex((job) => job.id === fresh.id);
      if (index >= 0) state.jobs[index] = fresh;
      else state.jobs.push(fresh);
    },
    jobUpdated(state, action: PayloadAction<{ id: string; changes: Partial<Omit<UploadJob, 'id'>> }>) {
      const job = state.jobs.find((candidate) => candidate.id === action.payload.id);
      if (job) Object.assign(job, action.payload.changes);
    },
    jobRemoved(state, action: PayloadAction<string>) {
      state.jobs = state.jobs.filter((job) => job.id !== action.payload);
    },
  },
  selectors: {
    selectUploadJobs: (state) => state.jobs,
  },
});

declare module '@/shared/store/store' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface LazyLoadedSlices extends WithSlice<typeof uploadsSlice> {}
}

const injectedUploadsSlice = uploadsSlice.injectInto(rootReducer);

export const { jobStarted, jobUpdated, jobRemoved } = uploadsSlice.actions;
export const { selectUploadJobs } = injectedUploadsSlice.selectors;
