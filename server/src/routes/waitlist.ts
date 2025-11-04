import { Router } from 'express';
import waitlistController from '../controllers/waitlist.js';
import { authenticateToken, optionalAuth, requireAdmin } from '../middleware/auth.js';
import rateLimiter from '../middleware/rateLimiter.js';
import { 
  validateBody, 
  validateQuery, 
  validateParams,
  signupSchema,
  updateProfileSchema,
  verifyEmailSchema,
  paginationSchema,
  bulkInviteSchema,
  inviteUserSchema
} from '../utils/validation.js';
import { z } from 'zod';

const router = Router();

// Public routes (no authentication required)

// POST /signup - Join the waitlist
router.post('/signup',
  rateLimiter.signupLimiter(),
  validateBody(signupSchema),
  waitlistController.signup
);

// POST /verify-email - Verify email address
router.post('/verify-email',
  rateLimiter.emailVerificationLimiter(),
  validateBody(verifyEmailSchema),
  waitlistController.verifyEmail
);

// GET /stats - Get public waitlist statistics
router.get('/stats',
  rateLimiter.apiLimiter(),
  waitlistController.getStats
);

// GET /validate-referral/:code - Validate a referral code
router.get('/validate-referral/:code',
  rateLimiter.apiLimiter(),
  validateParams(z.object({ code: z.string().regex(/^[A-F0-9]{8}$/) })),
  waitlistController.validateReferral
);

// GET /leaderboard - Get referral leaderboard
router.get('/leaderboard',
  rateLimiter.apiLimiter(),
  validateQuery(z.object({ 
    limit: z.string().regex(/^\d+$/).transform(val => Math.min(50, Math.max(1, parseInt(val)))).default('10')
  })),
  waitlistController.getLeaderboard
);

// Protected routes (authentication required)

// PUT /:id/profile - Update user profile
router.put('/:id/profile',
  authenticateToken,
  rateLimiter.profileUpdateLimiter(),
  validateParams(z.object({ id: z.string().uuid() })),
  validateBody(updateProfileSchema),
  waitlistController.updateProfile
);

// GET /:id/position - Get user's queue position
router.get('/:id/position',
  authenticateToken,
  rateLimiter.apiLimiter(),
  validateParams(z.object({ id: z.string().uuid() })),
  waitlistController.getPosition
);

// GET /:id/referrals - Get user's referral statistics
router.get('/:id/referrals',
  authenticateToken,
  rateLimiter.apiLimiter(),
  validateParams(z.object({ id: z.string().uuid() })),
  waitlistController.getReferralStats
);

// POST /:id/resend-verification - Resend verification email
router.post('/:id/resend-verification',
  authenticateToken,
  rateLimiter.emailVerificationLimiter(),
  validateParams(z.object({ id: z.string().uuid() })),
  waitlistController.resendVerification
);

// DELETE /:id - Remove user from waitlist
router.delete('/:id',
  authenticateToken,
  rateLimiter.apiLimiter(),
  validateParams(z.object({ id: z.string().uuid() })),
  waitlistController.removeFromWaitlist
);

// Admin routes (admin authentication required)

// GET /export - Export waitlist data
router.get('/export',
  authenticateToken,
  requireAdmin,
  rateLimiter.adminLimiter(),
  validateQuery(z.object({ 
    format: z.enum(['csv', 'json']).default('csv')
  })),
  waitlistController.exportWaitlist
);

// POST /bulk-invite - Send bulk invitations
router.post('/bulk-invite',
  authenticateToken,
  requireAdmin,
  rateLimiter.adminLimiter(),
  validateBody(bulkInviteSchema),
  waitlistController.bulkInvite
);

// GET /search - Search waitlist entries
router.get('/search',
  authenticateToken,
  requireAdmin,
  rateLimiter.adminLimiter(),
  validateQuery(z.object({
    q: z.string().max(100).optional(),
    status: z.enum(['ACTIVE', 'INVITED', 'REGISTERED', 'INACTIVE', 'BLOCKED']).optional(),
    industry: z.string().max(50).optional(),
    companySize: z.string().max(20).optional(),
    verified: z.enum(['true', 'false']).transform(val => val === 'true').optional(),
    page: z.string().regex(/^\d+$/).transform(val => Math.max(1, parseInt(val))).default('1'),
    limit: z.string().regex(/^\d+$/).transform(val => Math.min(100, Math.max(1, parseInt(val)))).default('20')
  })),
  waitlistController.searchWaitlist
);

export default router;