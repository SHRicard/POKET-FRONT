import { api, LIST_ID } from '@/shared/api';
import type {
  Device,
  DeviceUploadedPaths,
  LinkDeviceRequest,
  UpdateDeviceRequest,
} from '@/shared/types/api';

const DEVICE_LIST_TAG = { type: 'Device', id: LIST_ID } as const;

export const devicesApi = api.injectEndpoints({
  endpoints: (build) => ({
    listDevices: build.query<Device[], void>({
      query: () => '/devices',
      providesTags: [DEVICE_LIST_TAG],
    }),
    /** Re-posting an already linked `hardware_id` returns the existing device. */
    linkDevice: build.mutation<Device, LinkDeviceRequest>({
      query: (body) => ({ url: '/devices', method: 'POST', body }),
      invalidatesTags: [DEVICE_LIST_TAG],
    }),
    updateDevice: build.mutation<Device, UpdateDeviceRequest>({
      query: ({ id, ...body }) => ({ url: `/devices/${id}`, method: 'PATCH', body }),
      invalidatesTags: [DEVICE_LIST_TAG],
    }),
    unlinkDevice: build.mutation<void, string>({
      query: (id) => ({ url: `/devices/${id}`, method: 'DELETE' }),
      invalidatesTags: [DEVICE_LIST_TAG],
    }),
    /** Device paths (`folder/file`) whose audio is already in the cloud. */
    getUploadedPaths: build.query<string[], string>({
      query: (deviceId) => `/devices/${deviceId}/files`,
      transformResponse: (response: DeviceUploadedPaths) => response.paths,
      providesTags: (_result, _error, deviceId) => [{ type: 'DeviceFiles', id: deviceId }],
    }),
  }),
});

export const {
  useListDevicesQuery,
  useGetUploadedPathsQuery,
} = devicesApi;
