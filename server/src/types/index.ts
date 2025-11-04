import { Request } from 'express';
import { WaitlistEntry, WaitlistStatus, Priority } from '@prisma/client';

export interface SignupRequest {
  email: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  jobTitle?: string;
  industry?: string;
  companySize?: string;
  useCase?: string;
  phoneNumber?: string;
  linkedinUrl?: string;
  twitterHandle?: string;
  websiteUrl?: string;
  
  // UTM and tracking
  source?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  referrerUrl?: string;
  referralCode?: string;
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  company?: string;
  jobTitle?: string;
  industry?: string;
  companySize?: string;
  useCase?: string;
  phoneNumber?: string;
  linkedinUrl?: string;
  twitterHandle?: string;
  websiteUrl?: string;
  interests?: string[];
  painPoints?: string[];
  budget?: string;
  timeline?: string;
  teamSize?: string;
  currentTools?: string[];
}

export interface WaitlistStats {
  totalSignups: number;
  todaySignups: number;
  weeklySignups: number;
  monthlySignups: number;
  averagePosition: number;
  topIndustries: { industry: string; count: number }[];
  topCompanySizes: { size: string; count: number }[];
  geographicDistribution: { country: string; count: number }[];
  signupTrend: { date: string; count: number }[];
  referralStats: {
    totalReferrals: number;
    topReferrers: { email: string; referralCount: number }[];
  };
  completionStats: {
    averageCompletionScore: number;
    fullyCompleted: number;
    partiallyCompleted: number;
  };
}

export interface ReferralStats {
  referralCode: string;
  referralCount: number;
  bonusPositions: number;
  referrals: Array<{
    email: string;
    createdAt: Date;
    status: WaitlistStatus;
  }>;
}

export interface PositionInfo {
  currentPosition: number;
  totalAhead: number;
  estimatedWaitTime: string;
  positionChange: number;
  lastUpdated: Date;
}

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
}

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export interface QueueJob {
  id: string;
  type: 'email' | 'analytics' | 'position_update';
  data: any;
  priority?: number;
  delay?: number;
  attempts?: number;
}

export interface AnalyticsEvent {
  event: string;
  userId?: string;
  sessionId?: string;
  properties?: Record<string, any>;
  timestamp?: Date;
}

export interface GeolocationData {
  country?: string;
  region?: string;
  city?: string;
  timezone?: string;
  lat?: number;
  lng?: number;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  errors?: ValidationError[];
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Real-time event types
export interface RealtimeEvent {
  type: 'signup' | 'position_update' | 'stats_update' | 'referral';
  data: any;
  timestamp: Date;
}

export interface SignupEvent extends RealtimeEvent {
  type: 'signup';
  data: {
    id: string;
    email: string;
    position: number;
    industry?: string;
    company?: string;
  };
}

export interface StatsUpdateEvent extends RealtimeEvent {
  type: 'stats_update';
  data: Partial<WaitlistStats>;
}

// Queue management
export interface QueueConfig {
  concurrency: number;
  delay: number;
  attempts: number;
  backoff: {
    type: 'exponential' | 'fixed';
    delay: number;
  };
}

// Email configuration
export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  from: {
    name: string;
    address: string;
  };
}

export type { WaitlistEntry, WaitlistStatus, Priority };