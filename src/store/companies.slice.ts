// store/companies.slice.ts
// Companies state management

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Company, CompaniesState } from '@/types';

const initialState: CompaniesState = {
  companies: [],
  selectedCompany: null,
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

const companiesSlice = createSlice({
  name: 'companies',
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

    // Companies data
    setCompanies: (state, action: PayloadAction<Company[]>) => {
      state.companies = action.payload;
      state.isLoading = false;
      state.error = null;
    },

    addCompany: (state, action: PayloadAction<Company>) => {
      state.companies.unshift(action.payload);
      state.pagination.total += 1;
    },

    updateCompany: (state, action: PayloadAction<Company>) => {
      const index = state.companies.findIndex((c) => c.id === action.payload.id);
      if (index !== -1) {
        state.companies[index] = action.payload;
      }
      
      // Update selected company if it's the same one
      if (state.selectedCompany?.id === action.payload.id) {
        state.selectedCompany = action.payload;
      }
    },

    removeCompany: (state, action: PayloadAction<string>) => {
      state.companies = state.companies.filter((c) => c.id !== action.payload);
      state.pagination.total -= 1;
      
      // Clear selected company if it was deleted
      if (state.selectedCompany?.id === action.payload) {
        state.selectedCompany = null;
      }
    },

    // Selected company
    setSelectedCompany: (state, action: PayloadAction<Company | null>) => {
      state.selectedCompany = action.payload;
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
    updateMultipleCompanies: (
      state,
      action: PayloadAction<{ ids: string[]; updates: Partial<Company> }>
    ) => {
      const { ids, updates } = action.payload;
      
      state.companies = state.companies.map((company) =>
        ids.includes(company.id)
          ? { ...company, ...updates, updatedAt: new Date().toISOString() }
          : company
      );
    },

    removeMultipleCompanies: (state, action: PayloadAction<string[]>) => {
      const idsToRemove = action.payload;
      state.companies = state.companies.filter(
        (company) => !idsToRemove.includes(company.id)
      );
      state.pagination.total -= idsToRemove.length;
      
      // Clear selected company if it was deleted
      if (
        state.selectedCompany &&
        idsToRemove.includes(state.selectedCompany.id)
      ) {
        state.selectedCompany = null;
      }
    },

    // Sort
    sortCompanies: (
      state,
      action: PayloadAction<{ field: keyof Company; direction: 'asc' | 'desc' }>
    ) => {
      const { field, direction } = action.payload;
      
      state.companies.sort((a, b) => {
        const aValue = a[field];
        const bValue = b[field];
        
        if (aValue === null || aValue === undefined) return 1;
        if (bValue === null || bValue === undefined) return -1;
        
        const comparison = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
        return direction === 'asc' ? comparison : -comparison;
      });
    },

    // Reset state
    resetCompanies: (state) => {
      return initialState;
    },
  },
});

export const {
  setLoading,
  setError,
  setCompanies,
  addCompany,
  updateCompany,
  removeCompany,
  setSelectedCompany,
  setPagination,
  setPage,
  setLimit,
  setSearchQuery,
  setFilters,
  updateFilter,
  clearFilters,
  updateMultipleCompanies,
  removeMultipleCompanies,
  sortCompanies,
  resetCompanies,
} = companiesSlice.actions;

// Selectors
export const selectCompanies = (state: { companies: CompaniesState }) => state.companies.companies;
export const selectSelectedCompany = (state: { companies: CompaniesState }) => state.companies.selectedCompany;
export const selectCompaniesLoading = (state: { companies: CompaniesState }) => state.companies.isLoading;
export const selectCompaniesError = (state: { companies: CompaniesState }) => state.companies.error;
export const selectCompaniesPagination = (state: { companies: CompaniesState }) => state.companies.pagination;
export const selectCompaniesFilters = (state: { companies: CompaniesState }) => state.companies.filters;
export const selectCompaniesSearchQuery = (state: { companies: CompaniesState }) => state.companies.searchQuery;

// Complex selectors
export const selectFilteredCompanies = (state: { companies: CompaniesState }) => {
  const { companies, filters, searchQuery } = state.companies;
  
  let filtered = companies;
  
  // Apply search query
  if (searchQuery) {
    const query = searchQuery.toLowerCase();
    filtered = filtered.filter(
      (company) =>
        company.name.toLowerCase().includes(query) ||
        company.domain?.toLowerCase().includes(query) ||
        company.industry?.toLowerCase().includes(query) ||
        company.description?.toLowerCase().includes(query)
    );
  }
  
  // Apply filters
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      if (key === 'status') {
        filtered = filtered.filter((company) => company.status === value);
      } else if (key === 'assignedUserId') {
        filtered = filtered.filter((company) => company.assignedUserId === value);
      } else if (key === 'industry') {
        filtered = filtered.filter((company) => company.industry === value);
      } else if (key === 'sizeCategory') {
        filtered = filtered.filter((company) => company.sizeCategory === value);
      } else if (key === 'leadScoreMin') {
        filtered = filtered.filter((company) => company.leadScore >= value);
      } else if (key === 'leadScoreMax') {
        filtered = filtered.filter((company) => company.leadScore <= value);
      } else if (key === 'employeeCountMin') {
        filtered = filtered.filter((company) => 
          company.employeeCount !== null && 
          company.employeeCount !== undefined && 
          company.employeeCount >= value
        );
      } else if (key === 'employeeCountMax') {
        filtered = filtered.filter((company) => 
          company.employeeCount !== null && 
          company.employeeCount !== undefined && 
          company.employeeCount <= value
        );
      } else if (key === 'tags') {
        const tags = Array.isArray(value) ? value : [value];
        filtered = filtered.filter((company) =>
          tags.some((tag) => company.tags.includes(tag))
        );
      }
    }
  });
  
  return filtered;
};

export const selectCompanyById = (companyId: string) => (state: { companies: CompaniesState }) => {
  return state.companies.companies.find((company) => company.id === companyId) || null;
};

export const selectCompaniesByUser = (userId: string) => (state: { companies: CompaniesState }) => {
  return state.companies.companies.filter((company) => company.assignedUserId === userId);
};

export const selectCompaniesByIndustry = (industry: string) => (state: { companies: CompaniesState }) => {
  return state.companies.companies.filter((company) => company.industry === industry);
};

export const selectCompaniesStats = (state: { companies: CompaniesState }) => {
  const companies = state.companies.companies;
  
  const industries = companies.reduce((acc, company) => {
    if (company.industry) {
      acc[company.industry] = (acc[company.industry] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const sizeCounts = companies.reduce((acc, company) => {
    if (company.sizeCategory) {
      acc[company.sizeCategory] = (acc[company.sizeCategory] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const totalEmployees = companies.reduce((sum, company) => 
    sum + (company.employeeCount || 0), 0
  );

  const totalRevenue = companies.reduce((sum, company) => 
    sum + (company.annualRevenue || 0), 0
  );
  
  return {
    total: companies.length,
    active: companies.filter((c) => c.status === 'active').length,
    prospects: companies.filter((c) => c.status === 'prospect').length,
    customers: companies.filter((c) => c.status === 'customer').length,
    averageLeadScore: companies.length > 0 
      ? companies.reduce((sum, c) => sum + c.leadScore, 0) / companies.length 
      : 0,
    industries,
    sizeCounts,
    totalEmployees,
    totalRevenue,
    averageEmployeeCount: companies.length > 0 
      ? totalEmployees / companies.length 
      : 0,
    withWebsite: companies.filter((c) => c.website).length,
    withPhone: companies.filter((c) => c.phone).length,
  };
};

export default companiesSlice.reducer;