import { createSlice, type PayloadAction, type WithSlice } from '@reduxjs/toolkit';

import type { Capabilities, DeviceStatus } from '@/devices';
import { rootReducer } from '@/shared/store';
import type { SyncProgress, SyncSkipReason } from '@/sync';

export type ConnectionPhase = 'disconnected' | 'connecting' | 'connected';

/** Serializable part of the sync progress (the engine also reports the file object). */
export type SyncProgressSummary = Pick<SyncProgress, 'phase' | 'current' | 'total'>;

export interface SyncResultSummary {
  skipped?: SyncSkipReason;
  imported: number;
  failedCount: number;
}

/**
 * Serializable view of the device session. The adapter itself (not serializable) lives in
 * `services/device-session.ts`; the UI only reads this state and `capabilities`.
 */
interface DeviceConnectionState {
  /** Backend id of the device being connected / connected. */
  deviceId: string | null;
  phase: ConnectionPhase;
  capabilities: Capabilities | null;
  status: DeviceStatus | null;
  errorMessage: string | null;
  isSyncing: boolean;
  syncProgress: SyncProgressSummary | null;
  lastSyncResult: SyncResultSummary | null;
}

const initialState: DeviceConnectionState = {
  deviceId: null,
  phase: 'disconnected',
  capabilities: null,
  status: null,
  errorMessage: null,
  isSyncing: false,
  syncProgress: null,
  lastSyncResult: null,
};

const connectionSlice = createSlice({
  name: 'deviceConnection',
  initialState,
  reducers: {
    connectionStarted(_state, action: PayloadAction<string | null>) {
      return { ...initialState, deviceId: action.payload, phase: 'connecting' };
    },
    connectionEstablished(state, action: PayloadAction<{ deviceId: string; capabilities: Capabilities }>) {
      state.deviceId = action.payload.deviceId;
      state.capabilities = action.payload.capabilities;
      state.phase = 'connected';
      state.errorMessage = null;
    },
    connectionFailed(_state, action: PayloadAction<string>) {
      return { ...initialState, errorMessage: action.payload };
    },
    connectionClosed() {
      return initialState;
    },
    statusUpdated(state, action: PayloadAction<Partial<DeviceStatus>>) {
      state.status = { recording: 'unknown', ...state.status, ...action.payload };
    },
    deviceErrorReported(state, action: PayloadAction<string | null>) {
      state.errorMessage = action.payload;
    },
    syncStarted(state) {
      state.isSyncing = true;
      state.syncProgress = null;
      state.lastSyncResult = null;
    },
    syncProgressed(state, action: PayloadAction<SyncProgressSummary>) {
      state.syncProgress = action.payload;
    },
    syncFinished(state, action: PayloadAction<SyncResultSummary | null>) {
      state.isSyncing = false;
      state.syncProgress = null;
      state.lastSyncResult = action.payload;
    },
  },
  selectors: {
    selectDeviceConnection: (state) => state,
  },
});

declare module '@/shared/store/store' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface LazyLoadedSlices extends WithSlice<typeof connectionSlice> {}
}

const injectedConnectionSlice = connectionSlice.injectInto(rootReducer);

export const connectionActions = connectionSlice.actions;
export const { selectDeviceConnection } = injectedConnectionSlice.selectors;
