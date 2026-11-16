import { api } from '@/shared/api';
import type { GoogleLoginRequest, LoginRequest, LoginResponse, RegisterRequest } from '@/shared/types/api';

const authApi = api.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<LoginResponse, LoginRequest>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    googleLogin: build.mutation<LoginResponse, GoogleLoginRequest>({
      query: (body) => ({ url: '/auth/google', method: 'POST', body }),
    }),
    register: build.mutation<unknown, RegisterRequest>({
      query: (body) => ({ url: '/users', method: 'POST', body }),
    }),
    logout: build.mutation<unknown, void>({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
    }),
  }),
});

export const { useLoginMutation, useGoogleLoginMutation, useRegisterMutation, useLogoutMutation } =
  authApi;
