// store/contacts.slice.ts
// Contacts state management

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Contact, ContactsState } from '@/types';

const initialState: ContactsState = {
  contacts: [],
  selectedContact: null,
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

const contactsSlice = createSlice({
  name: 'contacts',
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

    // Contacts data
    setContacts: (state, action: PayloadAction<Contact[]>) => {
      state.contacts = action.payload;
      state.isLoading = false;
      state.error = null;
    },

    addContact: (state, action: PayloadAction<Contact>) => {
      state.contacts.unshift(action.payload);
      state.pagination.total += 1;
    },

    updateContact: (state, action: PayloadAction<Contact>) => {
      const index = state.contacts.findIndex((c) => c.id === action.payload.id);
      if (index !== -1) {
        state.contacts[index] = action.payload;
      }
      
      // Update selected contact if it's the same one
      if (state.selectedContact?.id === action.payload.id) {
        state.selectedContact = action.payload;
      }
    },

    removeContact: (state, action: PayloadAction<string>) => {
      state.contacts = state.contacts.filter((c) => c.id !== action.payload);
      state.pagination.total -= 1;
      
      // Clear selected contact if it was deleted
      if (state.selectedContact?.id === action.payload) {
        state.selectedContact = null;
      }
    },

    // Selected contact
    setSelectedContact: (state, action: PayloadAction<Contact | null>) => {
      state.selectedContact = action.payload;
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
    updateMultipleContacts: (
      state,
      action: PayloadAction<{ ids: string[]; updates: Partial<Contact> }>
    ) => {
      const { ids, updates } = action.payload;
      
      state.contacts = state.contacts.map((contact) =>
        ids.includes(contact.id)
          ? { ...contact, ...updates, updatedAt: new Date().toISOString() }
          : contact
      );
    },

    removeMultipleContacts: (state, action: PayloadAction<string[]>) => {
      const idsToRemove = action.payload;
      state.contacts = state.contacts.filter(
        (contact) => !idsToRemove.includes(contact.id)
      );
      state.pagination.total -= idsToRemove.length;
      
      // Clear selected contact if it was deleted
      if (
        state.selectedContact &&
        idsToRemove.includes(state.selectedContact.id)
      ) {
        state.selectedContact = null;
      }
    },

    // Sort
    sortContacts: (
      state,
      action: PayloadAction<{ field: keyof Contact; direction: 'asc' | 'desc' }>
    ) => {
      const { field, direction } = action.payload;
      
      state.contacts.sort((a, b) => {
        const aValue = a[field];
        const bValue = b[field];
        
        if (aValue === null || aValue === undefined) return 1;
        if (bValue === null || bValue === undefined) return -1;
        
        const comparison = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
        return direction === 'asc' ? comparison : -comparison;
      });
    },

    // Reset state
    resetContacts: (state) => {
      return initialState;
    },
  },
});

export const {
  setLoading,
  setError,
  setContacts,
  addContact,
  updateContact,
  removeContact,
  setSelectedContact,
  setPagination,
  setPage,
  setLimit,
  setSearchQuery,
  setFilters,
  updateFilter,
  clearFilters,
  updateMultipleContacts,
  removeMultipleContacts,
  sortContacts,
  resetContacts,
} = contactsSlice.actions;

// Selectors
export const selectContacts = (state: { contacts: ContactsState }) => state.contacts.contacts;
export const selectSelectedContact = (state: { contacts: ContactsState }) => state.contacts.selectedContact;
export const selectContactsLoading = (state: { contacts: ContactsState }) => state.contacts.isLoading;
export const selectContactsError = (state: { contacts: ContactsState }) => state.contacts.error;
export const selectContactsPagination = (state: { contacts: ContactsState }) => state.contacts.pagination;
export const selectContactsFilters = (state: { contacts: ContactsState }) => state.contacts.filters;
export const selectContactsSearchQuery = (state: { contacts: ContactsState }) => state.contacts.searchQuery;

// Complex selectors
export const selectFilteredContacts = (state: { contacts: ContactsState }) => {
  const { contacts, filters, searchQuery } = state.contacts;
  
  let filtered = contacts;
  
  // Apply search query
  if (searchQuery) {
    const query = searchQuery.toLowerCase();
    filtered = filtered.filter(
      (contact) =>
        contact.firstName.toLowerCase().includes(query) ||
        contact.lastName.toLowerCase().includes(query) ||
        contact.email?.toLowerCase().includes(query) ||
        contact.title?.toLowerCase().includes(query) ||
        contact.company?.name.toLowerCase().includes(query)
    );
  }
  
  // Apply filters
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      if (key === 'status') {
        filtered = filtered.filter((contact) => contact.status === value);
      } else if (key === 'assignedUserId') {
        filtered = filtered.filter((contact) => contact.assignedUserId === value);
      } else if (key === 'companyId') {
        filtered = filtered.filter((contact) => contact.companyId === value);
      } else if (key === 'leadScoreMin') {
        filtered = filtered.filter((contact) => contact.leadScore >= value);
      } else if (key === 'leadScoreMax') {
        filtered = filtered.filter((contact) => contact.leadScore <= value);
      } else if (key === 'tags') {
        const tags = Array.isArray(value) ? value : [value];
        filtered = filtered.filter((contact) =>
          tags.some((tag) => contact.tags.includes(tag))
        );
      }
    }
  });
  
  return filtered;
};

export const selectContactById = (contactId: string) => (state: { contacts: ContactsState }) => {
  return state.contacts.contacts.find((contact) => contact.id === contactId) || null;
};

export const selectContactsByCompany = (companyId: string) => (state: { contacts: ContactsState }) => {
  return state.contacts.contacts.filter((contact) => contact.companyId === companyId);
};

export const selectContactsByUser = (userId: string) => (state: { contacts: ContactsState }) => {
  return state.contacts.contacts.filter((contact) => contact.assignedUserId === userId);
};

export const selectContactsStats = (state: { contacts: ContactsState }) => {
  const contacts = state.contacts.contacts;
  
  return {
    total: contacts.length,
    active: contacts.filter((c) => c.status === 'active').length,
    prospects: contacts.filter((c) => c.status === 'prospect').length,
    customers: contacts.filter((c) => c.status === 'customer').length,
    averageLeadScore: contacts.length > 0 
      ? contacts.reduce((sum, c) => sum + c.leadScore, 0) / contacts.length 
      : 0,
    withEmail: contacts.filter((c) => c.email).length,
    withPhone: contacts.filter((c) => c.phone).length,
  };
};

export default contactsSlice.reducer;