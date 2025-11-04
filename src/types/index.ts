// types/index.ts
// Frontend type definitions matching backend API

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'manager' | 'user';
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
  contactsCount?: number;
  companiesCount?: number;
  activitiesCount?: number;
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  title?: string;
  department?: string;
  status: 'active' | 'inactive' | 'prospect' | 'customer';
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country: string;
  linkedinUrl?: string;
  website?: string;
  companyId?: string;
  company?: Company;
  assignedUserId: string;
  assignedUser?: User;
  notes?: string;
  tags: string[];
  customFields: Record<string, any>;
  leadSource?: string;
  leadScore: number;
  lastContactedAt?: string;
  createdBy: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Company {
  id: string;
  name: string;
  domain?: string;
  industry?: string;
  sizeCategory?: 'startup' | 'small' | 'medium' | 'large' | 'enterprise';
  employeeCount?: number;
  annualRevenue?: number;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country: string;
  phone?: string;
  website?: string;
  linkedinUrl?: string;
  foundedYear?: number;
  businessModel?: string;
  status: 'active' | 'inactive' | 'prospect' | 'customer';
  assignedUserId: string;
  assignedUser?: User;
  parentCompanyId?: string;
  parentCompany?: Company;
  description?: string;
  notes?: string;
  tags: string[];
  customFields: Record<string, any>;
  leadSource?: string;
  leadScore: number;
  lastContactedAt?: string;
  createdBy: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
  contactsCount?: number;
}

export interface Activity {
  id: string;
  type: 'email' | 'call' | 'meeting' | 'note' | 'task';
  status: 'scheduled' | 'completed' | 'cancelled';
  subject: string;
  description?: string;
  priority: 1 | 2 | 3;
  scheduledAt?: string;
  startedAt?: string;
  completedAt?: string;
  durationMinutes?: number;
  contactId?: string;
  contact?: Contact;
  companyId?: string;
  company?: Company;
  assignedUserId: string;
  assignedUser?: User;
  outcome?: string;
  nextAction?: string;
  nextActionDate?: string;
  tags: string[];
  customFields: Record<string, any>;
  createdBy: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

// API Request/Response types
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: 'admin' | 'manager' | 'user';
}

export interface CreateContactRequest {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  title?: string;
  department?: string;
  status?: 'active' | 'inactive' | 'prospect' | 'customer';
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  linkedinUrl?: string;
  website?: string;
  companyId?: string;
  assignedUserId: string;
  notes?: string;
  tags?: string[];
  customFields?: Record<string, any>;
  leadSource?: string;
  leadScore?: number;
}

export interface UpdateContactRequest extends Partial<CreateContactRequest> {
  lastContactedAt?: string;
}

export interface CreateCompanyRequest {
  name: string;
  domain?: string;
  industry?: string;
  sizeCategory?: 'startup' | 'small' | 'medium' | 'large' | 'enterprise';
  employeeCount?: number;
  annualRevenue?: number;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  phone?: string;
  website?: string;
  linkedinUrl?: string;
  foundedYear?: number;
  businessModel?: string;
  status?: 'active' | 'inactive' | 'prospect' | 'customer';
  assignedUserId: string;
  parentCompanyId?: string;
  description?: string;
  notes?: string;
  tags?: string[];
  customFields?: Record<string, any>;
  leadSource?: string;
  leadScore?: number;
}

export interface UpdateCompanyRequest extends Partial<CreateCompanyRequest> {
  lastContactedAt?: string;
}

export interface CreateActivityRequest {
  type: 'email' | 'call' | 'meeting' | 'note' | 'task';
  subject: string;
  description?: string;
  priority?: 1 | 2 | 3;
  scheduledAt?: string;
  contactId?: string;
  companyId?: string;
  assignedUserId: string;
  tags?: string[];
  customFields?: Record<string, any>;
}

// Pagination and search
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface SearchParams extends PaginationParams {
  query?: string;
  filters?: Record<string, any>;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
}

// UI State types
export interface TableColumn<T = any> {
  id: string;
  header: string;
  accessorKey?: keyof T;
  cell?: (row: T) => React.ReactNode;
  sortable?: boolean;
  filterable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

export interface FilterOption {
  label: string;
  value: string;
}

export interface SortOption {
  label: string;
  value: string;
  field: string;
  direction: 'asc' | 'desc';
}

// Form types
export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'password' | 'select' | 'textarea' | 'checkbox' | 'date' | 'number';
  placeholder?: string;
  required?: boolean;
  options?: { label: string; value: string }[];
  validation?: any;
  disabled?: boolean;
  hidden?: boolean;
}

// WebSocket types
export interface WebSocketMessage {
  type: string;
  payload: any;
  timestamp: string;
  userId?: string;
}

export interface RealtimeEvent {
  type: 'contact_created' | 'contact_updated' | 'contact_deleted' |
        'company_created' | 'company_updated' | 'company_deleted' |
        'activity_created' | 'activity_updated' | 'activity_deleted' |
        'user_status_changed';
  data: any;
  userId?: string;
  timestamp: string;
}

// Redux state types
export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface ContactsState {
  contacts: Contact[];
  selectedContact: Contact | null;
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: Record<string, any>;
  searchQuery: string;
}

export interface CompaniesState {
  companies: Company[];
  selectedCompany: Company | null;
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: Record<string, any>;
  searchQuery: string;
}

export interface ActivitiesState {
  activities: Activity[];
  selectedActivity: Activity | null;
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: Record<string, any>;
  searchQuery: string;
}

export interface RealtimeState {
  isConnected: boolean;
  events: RealtimeEvent[];
  notifications: Notification[];
}

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  actions?: {
    label: string;
    action: () => void;
  }[];
}

// Route types
export interface RouteParams {
  id?: string;
  contactId?: string;
  companyId?: string;
  activityId?: string;
}

// Layout types
export interface SidebarItem {
  id: string;
  label: string;
  icon: React.ComponentType<any>;
  path: string;
  badge?: string | number;
  children?: SidebarItem[];
  permission?: string[];
}

export interface BreadcrumbItem {
  label: string;
  path?: string;
}

// Component prop types
export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
}

export interface DataTableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  isLoading?: boolean;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  onPageChange?: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  onSortChange?: (field: string, direction: 'asc' | 'desc') => void;
  onRowClick?: (row: T) => void;
  selectedRows?: string[];
  onRowSelect?: (ids: string[]) => void;
  actions?: {
    label: string;
    action: (rows: T[]) => void;
    icon?: React.ComponentType<any>;
    variant?: 'primary' | 'secondary' | 'danger';
  }[];
}

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  children: React.ReactNode;
}

export interface FormModalProps<T = any> extends Omit<ModalProps, 'children'> {
  data?: T;
  onSubmit: (data: T) => void | Promise<void>;
  isLoading?: boolean;
  fields: FormField[];
}