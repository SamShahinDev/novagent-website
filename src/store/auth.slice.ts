// store/auth.slice.ts
// Authentication state management

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { User, AuthTokens, AuthState } from '@/types';

const initialState: AuthState = {
  user: null,
  tokens: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

// Load persisted auth state from localStorage
const loadPersistedAuth = (): Partial<AuthState> => {
  try {
    const persistedTokens = localStorage.getItem('aris_auth_tokens');
    const persistedUser = localStorage.getItem('aris_auth_user');
    
    if (persistedTokens && persistedUser) {
      return {
        tokens: JSON.parse(persistedTokens),
        user: JSON.parse(persistedUser),
        isAuthenticated: true,
      };
    }
  } catch (error) {
    console.error('Failed to load persisted auth state:', error);
    localStorage.removeItem('aris_auth_tokens');
    localStorage.removeItem('aris_auth_user');
  }
  
  return {};
};

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    ...initialState,
    ...loadPersistedAuth(),
  },
  reducers: {
    loginStart: (state) => {
      state.isLoading = true;
      state.error = null;
    },

    loginSuccess: (
      state,
      action: PayloadAction<{ user: User; tokens: AuthTokens }>
    ) => {
      const { user, tokens } = action.payload;
      
      state.user = user;
      state.tokens = tokens;
      state.isAuthenticated = true;
      state.isLoading = false;
      state.error = null;

      // Persist to localStorage
      localStorage.setItem('aris_auth_tokens', JSON.stringify(tokens));
      localStorage.setItem('aris_auth_user', JSON.stringify(user));
    },

    loginFailure: (state, action: PayloadAction<string>) => {
      state.user = null;
      state.tokens = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.error = action.payload;

      // Clear localStorage
      localStorage.removeItem('aris_auth_tokens');
      localStorage.removeItem('aris_auth_user');
    },

    logout: (state) => {
      state.user = null;
      state.tokens = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.error = null;

      // Clear localStorage
      localStorage.removeItem('aris_auth_tokens');
      localStorage.removeItem('aris_auth_user');
    },

    updateTokens: (state, action: PayloadAction<AuthTokens>) => {
      state.tokens = action.payload;
      
      // Update localStorage
      localStorage.setItem('aris_auth_tokens', JSON.stringify(action.payload));
    },

    updateUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      
      // Update localStorage
      localStorage.setItem('aris_auth_user', JSON.stringify(action.payload));
    },

    clearError: (state) => {
      state.error = null;
    },

    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
  },
});

export const {
  loginStart,
  loginSuccess,
  loginFailure,
  logout,
  updateTokens,
  updateUser,
  clearError,
  setLoading,
} = authSlice.actions;

// Selectors
export const selectAuth = (state: { auth: AuthState }) => state.auth;
export const selectUser = (state: { auth: AuthState }) => state.auth.user;
export const selectIsAuthenticated = (state: { auth: AuthState }) => state.auth.isAuthenticated;
export const selectAuthTokens = (state: { auth: AuthState }) => state.auth.tokens;
export const selectAuthLoading = (state: { auth: AuthState }) => state.auth.isLoading;
export const selectAuthError = (state: { auth: AuthState }) => state.auth.error;

// Helper function to check if user has required role
export const selectHasRole = (requiredRoles: string[]) => (state: { auth: AuthState }) => {
  const user = state.auth.user;
  return user ? requiredRoles.includes(user.role) : false;
};

// Helper function to check if user can access resource
export const selectCanAccessResource = (resourceUserId?: string) => (state: { auth: AuthState }) => {
  const user = state.auth.user;
  if (!user) return false;
  
  // Admins can access any resource
  if (user.role === 'admin') return true;
  
  // Users can access their own resources
  if (resourceUserId && resourceUserId === user.id) return true;
  
  // Managers can access resources assigned to them
  if (user.role === 'manager' && resourceUserId) return true;
  
  return false;
};

export default authSlice.reducer;