// store/api.slice.ts
// RTK Query API slice for all backend communications

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from './index';
import {
  User,
  Contact,
  Company,
  Activity,
  AuthTokens,
  LoginRequest,
  CreateUserRequest,
  CreateContactRequest,
  UpdateContactRequest,
  CreateCompanyRequest,
  UpdateCompanyRequest,
  CreateActivityRequest,
  PaginatedResponse,
  ApiResponse,
  SearchParams,
} from '@/types';

// Base query with authentication
const baseQuery = fetchBaseQuery({
  baseUrl: '/api',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.tokens?.accessToken;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    headers.set('content-type', 'application/json');
    return headers;
  },
});

// Base query with token refresh
const baseQueryWithReauth = async (args: any, api: any, extraOptions: any) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    // Try to get a new token
    const refreshToken = (api.getState() as RootState).auth.tokens?.refreshToken;
    
    if (refreshToken) {
      const refreshResult = await baseQuery(
        {
          url: '/auth/refresh',
          method: 'POST',
          body: { refreshToken },
        },
        api,
        extraOptions
      );

      if (refreshResult.data) {
        // Store the new tokens
        api.dispatch(
          apiSlice.util.updateQueryData('refreshToken', undefined, (draft) => {
            return refreshResult.data;
          })
        );

        // Retry the original request
        result = await baseQuery(args, api, extraOptions);
      } else {
        // Refresh failed - redirect to login
        api.dispatch({ type: 'auth/logout' });
      }
    }
  }

  return result;
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['User', 'Contact', 'Company', 'Activity'],
  endpoints: (builder) => ({
    // Authentication endpoints
    login: builder.mutation<
      ApiResponse<{ user: User; tokens: AuthTokens; sessionId: string }>,
      LoginRequest
    >({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
    }),

    refreshToken: builder.mutation<
      ApiResponse<{ user: User; tokens: AuthTokens }>,
      { refreshToken: string }
    >({
      query: (body) => ({
        url: '/auth/refresh',
        method: 'POST',
        body,
      }),
    }),

    logout: builder.mutation<ApiResponse, void>({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
    }),

    getProfile: builder.query<ApiResponse<{ user: User }>, void>({
      query: () => '/auth/profile',
      providesTags: ['User'],
    }),

    updateProfile: builder.mutation<
      ApiResponse<{ user: User }>,
      { firstName?: string; lastName?: string }
    >({
      query: (data) => ({
        url: '/auth/profile',
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['User'],
    }),

    changePassword: builder.mutation<
      ApiResponse,
      { currentPassword: string; newPassword: string }
    >({
      query: (data) => ({
        url: '/auth/change-password',
        method: 'POST',
        body: data,
      }),
    }),

    // User management endpoints
    createUser: builder.mutation<ApiResponse<{ user: User }>, CreateUserRequest>({
      query: (data) => ({
        url: '/users',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['User'],
    }),

    getUsers: builder.query<PaginatedResponse<User>, SearchParams>({
      query: (params) => ({
        url: '/users',
        params,
      }),
      providesTags: ['User'],
    }),

    getUserById: builder.query<ApiResponse<{ user: User }>, string>({
      query: (id) => `/users/${id}`,
      providesTags: (result, error, id) => [{ type: 'User', id }],
    }),

    updateUser: builder.mutation<
      ApiResponse<{ user: User }>,
      { id: string; data: Partial<CreateUserRequest> }
    >({
      query: ({ id, data }) => ({
        url: `/users/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'User', id }],
    }),

    deleteUser: builder.mutation<ApiResponse, string>({
      query: (id) => ({
        url: `/users/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [{ type: 'User', id }],
    }),

    // Contact endpoints
    getContacts: builder.query<PaginatedResponse<Contact>, SearchParams>({
      query: (params) => ({
        url: '/contacts',
        params,
      }),
      providesTags: ['Contact'],
    }),

    getContactById: builder.query<ApiResponse<{ contact: Contact }>, string>({
      query: (id) => `/contacts/${id}`,
      providesTags: (result, error, id) => [{ type: 'Contact', id }],
    }),

    createContact: builder.mutation<
      ApiResponse<{ contact: Contact }>,
      CreateContactRequest
    >({
      query: (data) => ({
        url: '/contacts',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Contact'],
    }),

    updateContact: builder.mutation<
      ApiResponse<{ contact: Contact }>,
      { id: string; data: UpdateContactRequest }
    >({
      query: ({ id, data }) => ({
        url: `/contacts/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Contact', id }],
    }),

    deleteContact: builder.mutation<ApiResponse, string>({
      query: (id) => ({
        url: `/contacts/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [{ type: 'Contact', id }],
    }),

    // Company endpoints
    getCompanies: builder.query<PaginatedResponse<Company>, SearchParams>({
      query: (params) => ({
        url: '/companies',
        params,
      }),
      providesTags: ['Company'],
    }),

    getCompanyById: builder.query<ApiResponse<{ company: Company }>, string>({
      query: (id) => `/companies/${id}`,
      providesTags: (result, error, id) => [{ type: 'Company', id }],
    }),

    createCompany: builder.mutation<
      ApiResponse<{ company: Company }>,
      CreateCompanyRequest
    >({
      query: (data) => ({
        url: '/companies',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Company'],
    }),

    updateCompany: builder.mutation<
      ApiResponse<{ company: Company }>,
      { id: string; data: UpdateCompanyRequest }
    >({
      query: ({ id, data }) => ({
        url: `/companies/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Company', id }],
    }),

    deleteCompany: builder.mutation<ApiResponse, string>({
      query: (id) => ({
        url: `/companies/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [{ type: 'Company', id }],
    }),

    // Activity endpoints
    getActivities: builder.query<PaginatedResponse<Activity>, SearchParams>({
      query: (params) => ({
        url: '/activities',
        params,
      }),
      providesTags: ['Activity'],
    }),

    getActivityById: builder.query<ApiResponse<{ activity: Activity }>, string>({
      query: (id) => `/activities/${id}`,
      providesTags: (result, error, id) => [{ type: 'Activity', id }],
    }),

    createActivity: builder.mutation<
      ApiResponse<{ activity: Activity }>,
      CreateActivityRequest
    >({
      query: (data) => ({
        url: '/activities',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Activity'],
    }),

    updateActivity: builder.mutation<
      ApiResponse<{ activity: Activity }>,
      { id: string; data: Partial<CreateActivityRequest> }
    >({
      query: ({ id, data }) => ({
        url: `/activities/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Activity', id }],
    }),

    deleteActivity: builder.mutation<ApiResponse, string>({
      query: (id) => ({
        url: `/activities/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [{ type: 'Activity', id }],
    }),

    // Dashboard and analytics endpoints
    getDashboardStats: builder.query<
      ApiResponse<{
        totalContacts: number;
        totalCompanies: number;
        totalActivities: number;
        recentActivities: Activity[];
        upcomingActivities: Activity[];
        topLeads: Contact[];
      }>,
      void
    >({
      query: () => '/dashboard/stats',
      providesTags: ['Contact', 'Company', 'Activity'],
    }),

    // Search endpoints
    globalSearch: builder.query<
      ApiResponse<{
        contacts: Contact[];
        companies: Company[];
        activities: Activity[];
      }>,
      { query: string; limit?: number }
    >({
      query: ({ query, limit = 10 }) => ({
        url: '/search',
        params: { query, limit },
      }),
    }),

    // Import/Export endpoints
    importContacts: builder.mutation<
      ApiResponse<{ imported: number; errors: string[] }>,
      FormData
    >({
      query: (formData) => ({
        url: '/contacts/import',
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: ['Contact'],
    }),

    exportContacts: builder.query<Blob, SearchParams>({
      query: (params) => ({
        url: '/contacts/export',
        params,
        responseHandler: (response) => response.blob(),
      }),
    }),

    importCompanies: builder.mutation<
      ApiResponse<{ imported: number; errors: string[] }>,
      FormData
    >({
      query: (formData) => ({
        url: '/companies/import',
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: ['Company'],
    }),

    exportCompanies: builder.query<Blob, SearchParams>({
      query: (params) => ({
        url: '/companies/export',
        params,
        responseHandler: (response) => response.blob(),
      }),
    }),
  }),
});

// Export hooks for components
export const {
  // Auth hooks
  useLoginMutation,
  useRefreshTokenMutation,
  useLogoutMutation,
  useGetProfileQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,

  // User hooks
  useCreateUserMutation,
  useGetUsersQuery,
  useGetUserByIdQuery,
  useUpdateUserMutation,
  useDeleteUserMutation,

  // Contact hooks
  useGetContactsQuery,
  useGetContactByIdQuery,
  useCreateContactMutation,
  useUpdateContactMutation,
  useDeleteContactMutation,

  // Company hooks
  useGetCompaniesQuery,
  useGetCompanyByIdQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useDeleteCompanyMutation,

  // Activity hooks
  useGetActivitiesQuery,
  useGetActivityByIdQuery,
  useCreateActivityMutation,
  useUpdateActivityMutation,
  useDeleteActivityMutation,

  // Dashboard hooks
  useGetDashboardStatsQuery,

  // Search hooks
  useGlobalSearchQuery,

  // Import/Export hooks
  useImportContactsMutation,
  useLazyExportContactsQuery,
  useImportCompaniesMutation,
  useLazyExportCompaniesQuery,
} = apiSlice;