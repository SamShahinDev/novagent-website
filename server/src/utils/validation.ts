import { z } from 'zod';

// Base validation schemas
export const emailSchema = z.string()
  .email('Invalid email address')
  .max(255, 'Email too long');

export const phoneSchema = z.string()
  .regex(/^\+?[\d\s\-\(\)]{10,}$/, 'Invalid phone number format')
  .optional();

export const urlSchema = z.string()
  .url('Invalid URL format')
  .optional();

export const industrySchema = z.enum([
  'Technology',
  'Healthcare',
  'Finance',
  'Education',
  'E-commerce',
  'Manufacturing',
  'Marketing',
  'Consulting',
  'Real Estate',
  'Media',
  'Non-profit',
  'Government',
  'Other'
]).optional();

export const companySizeSchema = z.enum([
  '1-10',
  '11-50',
  '51-200',
  '201-500',
  '501-1000',
  '1000+'
]).optional();

export const budgetSchema = z.enum([
  'Under $1K',
  '$1K - $5K',
  '$5K - $10K',
  '$10K - $50K',
  '$50K - $100K',
  'Over $100K',
  'Enterprise'
]).optional();

export const timelineSchema = z.enum([
  'Immediately',
  'Within 1 month',
  'Within 3 months',
  'Within 6 months',
  'Within 1 year',
  'Just exploring'
]).optional();

export const teamSizeSchema = z.enum([
  '1',
  '2-5',
  '6-10',
  '11-25',
  '26-50',
  '50+'
]).optional();

// Signup validation schema
export const signupSchema = z.object({
  email: emailSchema,
  firstName: z.string()
    .min(1, 'First name is required')
    .max(50, 'First name too long')
    .optional(),
  lastName: z.string()
    .min(1, 'Last name is required')
    .max(50, 'Last name too long')
    .optional(),
  company: z.string()
    .min(1, 'Company name is required')
    .max(100, 'Company name too long')
    .optional(),
  jobTitle: z.string()
    .min(1, 'Job title is required')
    .max(100, 'Job title too long')
    .optional(),
  industry: industrySchema,
  companySize: companySizeSchema,
  useCase: z.string()
    .max(500, 'Use case description too long')
    .optional(),
  phoneNumber: phoneSchema,
  linkedinUrl: urlSchema.refine(
    (url) => !url || url.includes('linkedin.com'),
    'Must be a LinkedIn URL'
  ),
  twitterHandle: z.string()
    .regex(/^@?[A-Za-z0-9_]{1,15}$/, 'Invalid Twitter handle')
    .optional()
    .transform(val => val && !val.startsWith('@') ? `@${val}` : val),
  websiteUrl: urlSchema,
  
  // UTM and tracking parameters
  source: z.string().max(100).optional(),
  utmSource: z.string().max(100).optional(),
  utmMedium: z.string().max(100).optional(),
  utmCampaign: z.string().max(100).optional(),
  utmContent: z.string().max(100).optional(),
  utmTerm: z.string().max(100).optional(),
  referrerUrl: z.string().max(500).optional(),
  referralCode: z.string()
    .regex(/^[A-F0-9]{8}$/, 'Invalid referral code format')
    .optional()
});

// Profile update validation schema
export const updateProfileSchema = z.object({
  firstName: z.string()
    .min(1, 'First name is required')
    .max(50, 'First name too long')
    .optional(),
  lastName: z.string()
    .min(1, 'Last name is required')
    .max(50, 'Last name too long')
    .optional(),
  company: z.string()
    .min(1, 'Company name is required')
    .max(100, 'Company name too long')
    .optional(),
  jobTitle: z.string()
    .min(1, 'Job title is required')
    .max(100, 'Job title too long')
    .optional(),
  industry: industrySchema,
  companySize: companySizeSchema,
  useCase: z.string()
    .max(500, 'Use case description too long')
    .optional(),
  phoneNumber: phoneSchema,
  linkedinUrl: urlSchema.refine(
    (url) => !url || url.includes('linkedin.com'),
    'Must be a LinkedIn URL'
  ),
  twitterHandle: z.string()
    .regex(/^@?[A-Za-z0-9_]{1,15}$/, 'Invalid Twitter handle')
    .optional()
    .transform(val => val && !val.startsWith('@') ? `@${val}` : val),
  websiteUrl: urlSchema,
  
  // Progressive profiling fields
  interests: z.array(z.string().max(100))
    .max(10, 'Too many interests')
    .optional(),
  painPoints: z.array(z.string().max(200))
    .max(5, 'Too many pain points')
    .optional(),
  budget: budgetSchema,
  timeline: timelineSchema,
  teamSize: teamSizeSchema,
  currentTools: z.array(z.string().max(50))
    .max(20, 'Too many tools')
    .optional()
});

// Email verification schema
export const verifyEmailSchema = z.object({
  token: z.string()
    .min(20, 'Invalid token')
    .max(100, 'Invalid token')
});

// Query parameter schemas
export const paginationSchema = z.object({
  page: z.string()
    .regex(/^\d+$/, 'Page must be a number')
    .transform(val => Math.max(1, parseInt(val)))
    .default('1'),
  limit: z.string()
    .regex(/^\d+$/, 'Limit must be a number')
    .transform(val => Math.min(100, Math.max(1, parseInt(val))))
    .default('20')
});

export const statsQuerySchema = z.object({
  timeframe: z.enum(['hour', 'day', 'week', 'month'])
    .default('day'),
  days: z.string()
    .regex(/^\d+$/, 'Days must be a number')
    .transform(val => Math.min(365, Math.max(1, parseInt(val))))
    .default('30')
});

export const analyticsQuerySchema = z.object({
  event: z.string().max(100).optional(),
  startDate: z.string()
    .datetime('Invalid start date format')
    .optional(),
  endDate: z.string()
    .datetime('Invalid end date format')
    .optional(),
  userId: z.string().uuid('Invalid user ID format').optional(),
  limit: z.string()
    .regex(/^\d+$/, 'Limit must be a number')
    .transform(val => Math.min(1000, Math.max(1, parseInt(val))))
    .default('100')
});

// Admin schemas
export const inviteUserSchema = z.object({
  id: z.string().uuid('Invalid user ID'),
  sendEmail: z.boolean().default(true)
});

export const bulkInviteSchema = z.object({
  count: z.number()
    .int('Count must be an integer')
    .min(1, 'Count must be at least 1')
    .max(1000, 'Count cannot exceed 1000'),
  criteria: z.object({
    minCompletionScore: z.number().min(0).max(100).optional(),
    industries: z.array(industrySchema).optional(),
    companySizes: z.array(companySizeSchema).optional(),
    verified: z.boolean().optional()
  }).optional()
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INVITED', 'REGISTERED', 'INACTIVE', 'BLOCKED']),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'VIP']).optional(),
  notes: z.string().max(1000).optional()
});

// Rate limiting validation
export const rateLimitSchema = z.object({
  windowMs: z.number()
    .int('Window must be an integer')
    .min(1000, 'Window must be at least 1 second')
    .max(86400000, 'Window cannot exceed 24 hours'),
  maxRequests: z.number()
    .int('Max requests must be an integer')
    .min(1, 'Max requests must be at least 1')
    .max(10000, 'Max requests cannot exceed 10000')
});

// Webhook validation
export const webhookSchema = z.object({
  event: z.string().max(100),
  data: z.record(z.any()),
  timestamp: z.string().datetime(),
  signature: z.string().optional()
});

// Configuration validation
export const configSchema = z.object({
  key: z.string()
    .min(1, 'Key is required')
    .max(100, 'Key too long')
    .regex(/^[a-zA-Z0-9_.-]+$/, 'Invalid key format'),
  value: z.string()
    .max(10000, 'Value too long'),
  description: z.string()
    .max(500, 'Description too long')
    .optional()
});

// Export validation middleware factory
export function validateBody<T extends z.ZodSchema>(schema: T) {
  return (req: any, res: any, next: any) => {
    try {
      const validatedData = schema.parse(req.body);
      req.body = validatedData;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          errors: error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message
          }))
        });
      }
      next(error);
    }
  };
}

export function validateQuery<T extends z.ZodSchema>(schema: T) {
  return (req: any, res: any, next: any) => {
    try {
      const validatedData = schema.parse(req.query);
      req.query = validatedData;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Query validation failed',
          errors: error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message
          }))
        });
      }
      next(error);
    }
  };
}

export function validateParams<T extends z.ZodSchema>(schema: T) {
  return (req: any, res: any, next: any) => {
    try {
      const validatedData = schema.parse(req.params);
      req.params = validatedData;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Parameter validation failed',
          errors: error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message
          }))
        });
      }
      next(error);
    }
  };
}