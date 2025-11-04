// store/activities.slice.ts
// Activities state management

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Activity, ActivitiesState } from '@/types';

const initialState: ActivitiesState = {
  activities: [],
  selectedActivity: null,
  isLoading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 0,
  },
  filters: {},
  searchQuery: '',
};

const activitiesSlice = createSlice({
  name: 'activities',
  initialState,
  reducers: {
    // Loading states
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },

    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
      state.isLoading = false;
    },

    // Activities data
    setActivities: (state, action: PayloadAction<Activity[]>) => {
      state.activities = action.payload;
      state.isLoading = false;
      state.error = null;
    },

    addActivity: (state, action: PayloadAction<Activity>) => {
      state.activities.unshift(action.payload);
      state.pagination.total += 1;
    },

    updateActivity: (state, action: PayloadAction<Activity>) => {
      const index = state.activities.findIndex((a) => a.id === action.payload.id);
      if (index !== -1) {
        state.activities[index] = action.payload;
      }
      
      // Update selected activity if it's the same one
      if (state.selectedActivity?.id === action.payload.id) {
        state.selectedActivity = action.payload;
      }
    },

    removeActivity: (state, action: PayloadAction<string>) => {
      state.activities = state.activities.filter((a) => a.id !== action.payload);
      state.pagination.total -= 1;
      
      // Clear selected activity if it was deleted
      if (state.selectedActivity?.id === action.payload) {
        state.selectedActivity = null;
      }
    },

    // Selected activity
    setSelectedActivity: (state, action: PayloadAction<Activity | null>) => {
      state.selectedActivity = action.payload;
    },

    // Pagination
    setPagination: (
      state,
      action: PayloadAction<{
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      }>
    ) => {
      state.pagination = action.payload;
    },

    setPage: (state, action: PayloadAction<number>) => {
      state.pagination.page = action.payload;
    },

    setLimit: (state, action: PayloadAction<number>) => {
      state.pagination.limit = action.payload;
      state.pagination.page = 1; // Reset to first page when changing limit
    },

    // Search and filters
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
      state.pagination.page = 1; // Reset to first page when searching
    },

    setFilters: (state, action: PayloadAction<Record<string, any>>) => {
      state.filters = action.payload;
      state.pagination.page = 1; // Reset to first page when filtering
    },

    updateFilter: (
      state,
      action: PayloadAction<{ key: string; value: any }>
    ) => {
      const { key, value } = action.payload;
      
      if (value === null || value === undefined || value === '') {
        delete state.filters[key];
      } else {
        state.filters[key] = value;
      }
      
      state.pagination.page = 1; // Reset to first page when updating filter
    },

    clearFilters: (state) => {
      state.filters = {};
      state.searchQuery = '';
      state.pagination.page = 1;
    },

    // Bulk operations
    updateMultipleActivities: (
      state,
      action: PayloadAction<{ ids: string[]; updates: Partial<Activity> }>
    ) => {
      const { ids, updates } = action.payload;
      
      state.activities = state.activities.map((activity) =>
        ids.includes(activity.id)
          ? { ...activity, ...updates, updatedAt: new Date().toISOString() }
          : activity
      );
    },

    removeMultipleActivities: (state, action: PayloadAction<string[]>) => {
      const idsToRemove = action.payload;
      state.activities = state.activities.filter(
        (activity) => !idsToRemove.includes(activity.id)
      );
      state.pagination.total -= idsToRemove.length;
      
      // Clear selected activity if it was deleted
      if (
        state.selectedActivity &&
        idsToRemove.includes(state.selectedActivity.id)
      ) {
        state.selectedActivity = null;
      }
    },

    // Sort
    sortActivities: (
      state,
      action: PayloadAction<{ field: keyof Activity; direction: 'asc' | 'desc' }>
    ) => {
      const { field, direction } = action.payload;
      
      state.activities.sort((a, b) => {
        const aValue = a[field];
        const bValue = b[field];
        
        if (aValue === null || aValue === undefined) return 1;
        if (bValue === null || bValue === undefined) return -1;
        
        const comparison = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
        return direction === 'asc' ? comparison : -comparison;
      });
    },

    // Reset state
    resetActivities: (state) => {
      return initialState;
    },
  },
});

export const {
  setLoading,
  setError,
  setActivities,
  addActivity,
  updateActivity,
  removeActivity,
  setSelectedActivity,
  setPagination,
  setPage,
  setLimit,
  setSearchQuery,
  setFilters,
  updateFilter,
  clearFilters,
  updateMultipleActivities,
  removeMultipleActivities,
  sortActivities,
  resetActivities,
} = activitiesSlice.actions;

// Selectors
export const selectActivities = (state: { activities: ActivitiesState }) => state.activities.activities;
export const selectSelectedActivity = (state: { activities: ActivitiesState }) => state.activities.selectedActivity;
export const selectActivitiesLoading = (state: { activities: ActivitiesState }) => state.activities.isLoading;
export const selectActivitiesError = (state: { activities: ActivitiesState }) => state.activities.error;
export const selectActivitiesPagination = (state: { activities: ActivitiesState }) => state.activities.pagination;
export const selectActivitiesFilters = (state: { activities: ActivitiesState }) => state.activities.filters;
export const selectActivitiesSearchQuery = (state: { activities: ActivitiesState }) => state.activities.searchQuery;

// Complex selectors
export const selectFilteredActivities = (state: { activities: ActivitiesState }) => {
  const { activities, filters, searchQuery } = state.activities;
  
  let filtered = activities;
  
  // Apply search query
  if (searchQuery) {
    const query = searchQuery.toLowerCase();
    filtered = filtered.filter(
      (activity) =>
        activity.subject.toLowerCase().includes(query) ||
        activity.description?.toLowerCase().includes(query) ||
        activity.outcome?.toLowerCase().includes(query) ||
        activity.contact?.firstName.toLowerCase().includes(query) ||
        activity.contact?.lastName.toLowerCase().includes(query) ||
        activity.company?.name.toLowerCase().includes(query)
    );
  }
  
  // Apply filters
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      if (key === 'type') {
        filtered = filtered.filter((activity) => activity.type === value);
      } else if (key === 'status') {
        filtered = filtered.filter((activity) => activity.status === value);
      } else if (key === 'assignedUserId') {
        filtered = filtered.filter((activity) => activity.assignedUserId === value);
      } else if (key === 'contactId') {
        filtered = filtered.filter((activity) => activity.contactId === value);
      } else if (key === 'companyId') {
        filtered = filtered.filter((activity) => activity.companyId === value);
      } else if (key === 'priority') {
        filtered = filtered.filter((activity) => activity.priority === value);
      } else if (key === 'scheduledAfter') {
        filtered = filtered.filter((activity) => 
          activity.scheduledAt && new Date(activity.scheduledAt) >= new Date(value)
        );
      } else if (key === 'scheduledBefore') {
        filtered = filtered.filter((activity) => 
          activity.scheduledAt && new Date(activity.scheduledAt) <= new Date(value)
        );
      } else if (key === 'tags') {
        const tags = Array.isArray(value) ? value : [value];
        filtered = filtered.filter((activity) =>
          tags.some((tag) => activity.tags.includes(tag))
        );
      }
    }
  });
  
  return filtered;
};

export const selectActivityById = (activityId: string) => (state: { activities: ActivitiesState }) => {
  return state.activities.activities.find((activity) => activity.id === activityId) || null;
};

export const selectActivitiesByContact = (contactId: string) => (state: { activities: ActivitiesState }) => {
  return state.activities.activities.filter((activity) => activity.contactId === contactId);
};

export const selectActivitiesByCompany = (companyId: string) => (state: { activities: ActivitiesState }) => {
  return state.activities.activities.filter((activity) => activity.companyId === companyId);
};

export const selectActivitiesByUser = (userId: string) => (state: { activities: ActivitiesState }) => {
  return state.activities.activities.filter((activity) => activity.assignedUserId === userId);
};

export const selectUpcomingActivities = (state: { activities: ActivitiesState }) => {
  const now = new Date().toISOString();
  return state.activities.activities
    .filter((activity) => 
      activity.status === 'scheduled' && 
      activity.scheduledAt && 
      activity.scheduledAt >= now
    )
    .sort((a, b) => 
      new Date(a.scheduledAt!).getTime() - new Date(b.scheduledAt!).getTime()
    );
};

export const selectOverdueActivities = (state: { activities: ActivitiesState }) => {
  const now = new Date().toISOString();
  return state.activities.activities
    .filter((activity) => 
      activity.status === 'scheduled' && 
      activity.scheduledAt && 
      activity.scheduledAt < now
    )
    .sort((a, b) => 
      new Date(b.scheduledAt!).getTime() - new Date(a.scheduledAt!).getTime()
    );
};

export const selectTodaysActivities = (state: { activities: ActivitiesState }) => {
  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();
  const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toISOString();
  
  return state.activities.activities
    .filter((activity) => 
      activity.scheduledAt && 
      activity.scheduledAt >= startOfDay && 
      activity.scheduledAt < endOfDay
    )
    .sort((a, b) => 
      new Date(a.scheduledAt!).getTime() - new Date(b.scheduledAt!).getTime()
    );
};

export const selectActivitiesStats = (state: { activities: ActivitiesState }) => {
  const activities = state.activities.activities;
  
  const typeCounts = activities.reduce((acc, activity) => {
    acc[activity.type] = (acc[activity.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statusCounts = activities.reduce((acc, activity) => {
    acc[activity.status] = (acc[activity.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const priorityCounts = activities.reduce((acc, activity) => {
    acc[activity.priority] = (acc[activity.priority] || 0) + 1;
    return acc;
  }, {} as Record<number, number>);

  const now = new Date().toISOString();
  
  return {
    total: activities.length,
    scheduled: activities.filter((a) => a.status === 'scheduled').length,
    completed: activities.filter((a) => a.status === 'completed').length,
    cancelled: activities.filter((a) => a.status === 'cancelled').length,
    overdue: activities.filter((a) => 
      a.status === 'scheduled' && 
      a.scheduledAt && 
      a.scheduledAt < now
    ).length,
    today: activities.filter((a) => {
      if (!a.scheduledAt) return false;
      const activityDate = new Date(a.scheduledAt).toDateString();
      const today = new Date().toDateString();
      return activityDate === today;
    }).length,
    typeCounts,
    statusCounts,
    priorityCounts,
    averageDuration: activities.length > 0 && activities.some(a => a.durationMinutes)
      ? activities
          .filter(a => a.durationMinutes)
          .reduce((sum, a) => sum + (a.durationMinutes || 0), 0) / 
        activities.filter(a => a.durationMinutes).length
      : 0,
  };
};

export default activitiesSlice.reducer;