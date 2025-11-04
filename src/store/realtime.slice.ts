// store/realtime.slice.ts
// Real-time events and notifications state management

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { RealtimeState, RealtimeEvent, Notification } from '@/types';

const initialState: RealtimeState = {
  isConnected: false,
  events: [],
  notifications: [],
};

const realtimeSlice = createSlice({
  name: 'realtime',
  initialState,
  reducers: {
    // Connection status
    setConnected: (state, action: PayloadAction<boolean>) => {
      state.isConnected = action.payload;
    },

    // Events
    addEvent: (state, action: PayloadAction<RealtimeEvent>) => {
      state.events.unshift(action.payload);
      
      // Keep only the last 100 events
      if (state.events.length > 100) {
        state.events = state.events.slice(0, 100);
      }
    },

    clearEvents: (state) => {
      state.events = [];
    },

    removeEvent: (state, action: PayloadAction<string>) => {
      state.events = state.events.filter((event) => event.timestamp !== action.payload);
    },

    // Notifications
    addNotification: (state, action: PayloadAction<Notification>) => {
      state.notifications.unshift(action.payload);
    },

    removeNotification: (state, action: PayloadAction<string>) => {
      state.notifications = state.notifications.filter((n) => n.id !== action.payload);
    },

    markNotificationRead: (state, action: PayloadAction<string>) => {
      const notification = state.notifications.find((n) => n.id === action.payload);
      if (notification) {
        notification.read = true;
      }
    },

    markAllNotificationsRead: (state) => {
      state.notifications.forEach((notification) => {
        notification.read = true;
      });
    },

    clearNotifications: (state) => {
      state.notifications = [];
    },

    clearReadNotifications: (state) => {
      state.notifications = state.notifications.filter((n) => !n.read);
    },

    // Handle specific real-time events
    handleContactCreated: (state, action: PayloadAction<RealtimeEvent>) => {
      const event = action.payload;
      state.events.unshift(event);
      
      // Create notification
      const notification: Notification = {
        id: `contact-created-${Date.now()}`,
        type: 'info',
        title: 'New Contact Created',
        message: `${event.data.firstName} ${event.data.lastName} has been added`,
        timestamp: event.timestamp,
        read: false,
      };
      state.notifications.unshift(notification);
    },

    handleContactUpdated: (state, action: PayloadAction<RealtimeEvent>) => {
      const event = action.payload;
      state.events.unshift(event);
      
      // Only notify if it's not the current user's update
      if (event.userId !== event.data.updatedBy) {
        const notification: Notification = {
          id: `contact-updated-${Date.now()}`,
          type: 'info',
          title: 'Contact Updated',
          message: `${event.data.firstName} ${event.data.lastName} has been updated`,
          timestamp: event.timestamp,
          read: false,
        };
        state.notifications.unshift(notification);
      }
    },

    handleContactDeleted: (state, action: PayloadAction<RealtimeEvent>) => {
      const event = action.payload;
      state.events.unshift(event);
      
      const notification: Notification = {
        id: `contact-deleted-${Date.now()}`,
        type: 'warning',
        title: 'Contact Deleted',
        message: `A contact has been removed from the system`,
        timestamp: event.timestamp,
        read: false,
      };
      state.notifications.unshift(notification);
    },

    handleCompanyCreated: (state, action: PayloadAction<RealtimeEvent>) => {
      const event = action.payload;
      state.events.unshift(event);
      
      const notification: Notification = {
        id: `company-created-${Date.now()}`,
        type: 'info',
        title: 'New Company Created',
        message: `${event.data.name} has been added`,
        timestamp: event.timestamp,
        read: false,
      };
      state.notifications.unshift(notification);
    },

    handleCompanyUpdated: (state, action: PayloadAction<RealtimeEvent>) => {
      const event = action.payload;
      state.events.unshift(event);
      
      // Only notify if it's not the current user's update
      if (event.userId !== event.data.updatedBy) {
        const notification: Notification = {
          id: `company-updated-${Date.now()}`,
          type: 'info',
          title: 'Company Updated',
          message: `${event.data.name} has been updated`,
          timestamp: event.timestamp,
          read: false,
        };
        state.notifications.unshift(notification);
      }
    },

    handleCompanyDeleted: (state, action: PayloadAction<RealtimeEvent>) => {
      const event = action.payload;
      state.events.unshift(event);
      
      const notification: Notification = {
        id: `company-deleted-${Date.now()}`,
        type: 'warning',
        title: 'Company Deleted',
        message: `A company has been removed from the system`,
        timestamp: event.timestamp,
        read: false,
      };
      state.notifications.unshift(notification);
    },

    handleActivityCreated: (state, action: PayloadAction<RealtimeEvent>) => {
      const event = action.payload;
      state.events.unshift(event);
      
      // Only notify if it's assigned to the current user but created by someone else
      const notification: Notification = {
        id: `activity-created-${Date.now()}`,
        type: 'info',
        title: 'New Activity',
        message: `New ${event.data.type}: ${event.data.subject}`,
        timestamp: event.timestamp,
        read: false,
      };
      state.notifications.unshift(notification);
    },

    handleActivityUpdated: (state, action: PayloadAction<RealtimeEvent>) => {
      const event = action.payload;
      state.events.unshift(event);
      
      // Only notify for status changes or if assigned to current user
      if (event.data.status === 'completed' || event.data.status === 'cancelled') {
        const notification: Notification = {
          id: `activity-updated-${Date.now()}`,
          type: event.data.status === 'completed' ? 'success' : 'warning',
          title: 'Activity Updated',
          message: `Activity "${event.data.subject}" has been ${event.data.status}`,
          timestamp: event.timestamp,
          read: false,
        };
        state.notifications.unshift(notification);
      }
    },

    handleActivityDeleted: (state, action: PayloadAction<RealtimeEvent>) => {
      const event = action.payload;
      state.events.unshift(event);
      
      const notification: Notification = {
        id: `activity-deleted-${Date.now()}`,
        type: 'warning',
        title: 'Activity Deleted',
        message: `An activity has been removed`,
        timestamp: event.timestamp,
        read: false,
      };
      state.notifications.unshift(notification);
    },

    handleUserStatusChanged: (state, action: PayloadAction<RealtimeEvent>) => {
      const event = action.payload;
      state.events.unshift(event);
      
      // Only notify for important status changes
      if (event.data.isActive === false) {
        const notification: Notification = {
          id: `user-deactivated-${Date.now()}`,
          type: 'warning',
          title: 'User Deactivated',
          message: `${event.data.firstName} ${event.data.lastName} has been deactivated`,
          timestamp: event.timestamp,
          read: false,
        };
        state.notifications.unshift(notification);
      }
    },

    // Bulk operations
    addMultipleEvents: (state, action: PayloadAction<RealtimeEvent[]>) => {
      state.events.unshift(...action.payload);
      
      // Keep only the last 100 events
      if (state.events.length > 100) {
        state.events = state.events.slice(0, 100);
      }
    },

    addMultipleNotifications: (state, action: PayloadAction<Notification[]>) => {
      state.notifications.unshift(...action.payload);
    },

    // Reset state
    resetRealtime: (state) => {
      return initialState;
    },
  },
});

export const {
  setConnected,
  addEvent,
  clearEvents,
  removeEvent,
  addNotification,
  removeNotification,
  markNotificationRead,
  markAllNotificationsRead,
  clearNotifications,
  clearReadNotifications,
  handleContactCreated,
  handleContactUpdated,
  handleContactDeleted,
  handleCompanyCreated,
  handleCompanyUpdated,
  handleCompanyDeleted,
  handleActivityCreated,
  handleActivityUpdated,
  handleActivityDeleted,
  handleUserStatusChanged,
  addMultipleEvents,
  addMultipleNotifications,
  resetRealtime,
} = realtimeSlice.actions;

// Selectors
export const selectRealtimeConnection = (state: { realtime: RealtimeState }) => 
  state.realtime.isConnected;

export const selectRealtimeEvents = (state: { realtime: RealtimeState }) => 
  state.realtime.events;

export const selectNotifications = (state: { realtime: RealtimeState }) => 
  state.realtime.notifications;

export const selectUnreadNotifications = (state: { realtime: RealtimeState }) =>
  state.realtime.notifications.filter((n) => !n.read);

export const selectUnreadNotificationCount = (state: { realtime: RealtimeState }) =>
  state.realtime.notifications.filter((n) => !n.read).length;

export const selectRecentEvents = (limit: number = 10) => (state: { realtime: RealtimeState }) =>
  state.realtime.events.slice(0, limit);

export const selectEventsByType = (eventType: string) => (state: { realtime: RealtimeState }) =>
  state.realtime.events.filter((event) => event.type === eventType);

export const selectNotificationsByType = (notificationType: 'info' | 'success' | 'warning' | 'error') => 
  (state: { realtime: RealtimeState }) =>
    state.realtime.notifications.filter((notification) => notification.type === notificationType);

export default realtimeSlice.reducer;