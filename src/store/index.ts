// store/index.ts
// Redux store configuration with RTK Query

import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import authSlice from './auth.slice';
import contactsSlice from './contacts.slice';
import companiesSlice from './companies.slice';
import activitiesSlice from './activities.slice';
import realtimeSlice from './realtime.slice';
import { apiSlice } from './api.slice';

export const store = configureStore({
  reducer: {
    auth: authSlice,
    contacts: contactsSlice,
    companies: companiesSlice,
    activities: activitiesSlice,
    realtime: realtimeSlice,
    api: apiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [
          'persist/PERSIST',
          'persist/REHYDRATE',
          'realtime/addEvent',
        ],
        ignoredPaths: ['api.queries', 'api.mutations'],
      },
    }).concat(apiSlice.middleware),
  devTools: process.env.NODE_ENV !== 'production',
});

// Enable automatic refetching on reconnect and focus
setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Re-export hooks for components
export { useAppDispatch, useAppSelector } from './hooks';

export default store;